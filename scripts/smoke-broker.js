const assert = require('assert').strict
const { randomBytes } = require('crypto')
const { Kafka, Partitioners, logLevel } = require('..')

async function main() {
  const broker = process.env.CHARON_SMOKE_BROKER || '127.0.0.1:19092'
  assert(/^127\.0\.0\.1:[0-9]+$/.test(broker), 'Use a disposable Kafka broker on 127.0.0.1')
  const suffix = randomBytes(8).toString('hex')
  const topic = `charon-smoke-${suffix}`
  const groupId = `${topic}-group`
  const kafka = new Kafka({
    clientId: topic,
    brokers: [broker],
    connectionTimeout: 3000,
    requestTimeout: 5000,
    retry: { retries: 8, maxRetryTime: 1500 },
    logLevel: logLevel.NOTHING,
  })
  const admin = kafka.admin()
  const producer = kafka.producer({ createPartitioner: Partitioners.DefaultPartitioner })
  const consumer = kafka.consumer({ groupId })
  let created = false
  let timer
  try {
    await admin.connect()
    created = await admin.createTopics({
      topics: [{ topic, numPartitions: 1, replicationFactor: 1 }],
      waitForLeaders: true,
    })
    assert.equal(created, true, 'Expected a new smoke-test topic')
    const metadata = await admin.fetchTopicMetadata({ topics: [topic] })
    assert.equal(metadata.topics[0].partitions.length, 1)

    await producer.connect()
    await producer.send({
      topic,
      messages: ['first', 'second'].map(value => ({ key: 'same-key', value })),
    })
    await consumer.connect()
    await consumer.subscribe({ topic, fromBeginning: true })

    const records = []
    const received = new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error('Timed out waiting for smoke-test records')), 30000)
      consumer
        .run({
          autoCommit: false,
          eachMessage: async ({ partition, message }) => {
            records.push({ partition, value: message.value.toString(), offset: message.offset })
            if (records.length === 2) resolve(records)
          },
        })
        .catch(reject)
    })
    assert.deepEqual(await received, [
      { partition: 0, value: 'first', offset: '0' },
      { partition: 0, value: 'second', offset: '1' },
    ])
    await consumer.commitOffsets([{ topic, partition: 0, offset: '2' }])
    const offsets = await admin.fetchOffsets({ groupId, topics: [topic] })
    assert.equal(offsets[0].partitions[0].offset, '2')
    console.log(
      'Charon broker smoke passed: topic metadata, ordered produce/consume, committed offset 2.'
    )
  } finally {
    clearTimeout(timer)
    await Promise.allSettled([consumer.disconnect(), producer.disconnect()])
    try {
      if (created) await admin.deleteTopics({ topics: [topic] })
    } finally {
      await admin.disconnect()
    }
  }
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
