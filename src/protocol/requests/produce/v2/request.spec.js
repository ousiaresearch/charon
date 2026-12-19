const RequestV2Protocol = require('./request')
const Decoder = require('../../../decoder')
const decodeMessage = require('../../../message/decoder')
const decodeMessageSet = require('../../../messageSet/decoder')
const { Types } = require('../../../message/compression')

describe('Protocol > Requests > Produce > v2', () => {
  let args

  beforeEach(() => {
    args = {
      acks: -1,
      timeout: 30000,
      compression: 0,
      topicData: [
        {
          topic: 'test-topic-9f825c3f60bb0b4db583',
          partitions: [
            {
              partition: 0,
              messages: [
                {
                  key: 'key-bb252ae5801883c12bbd',
                  value: 'some-value-10340c6329f8bbf5b4a2',
                  timestamp: 1509819296569,
                },
              ],
            },
          ],
        },
      ],
    }
  })

  describe('when acks=0', () => {
    test('expectResponse returns false', () => {
      const request = RequestV2Protocol({ ...args, acks: 0 })
      expect(request.expectResponse()).toEqual(false)
    })
  })

  test('request', async () => {
    const { buffer } = await RequestV2Protocol({
      acks: -1,
      timeout: 30000,
      compression: 0,
      topicData: [
        {
          topic: 'test-topic-9f825c3f60bb0b4db583',
          partitions: [
            {
              partition: 0,
              messages: [
                {
                  key: 'key-bb252ae5801883c12bbd',
                  value: 'some-value-10340c6329f8bbf5b4a2',
                  timestamp: 1509819296569,
                },
                {
                  key: 'key-8a14e73a88e93f7c3a39',
                  value: 'some-value-4fa91513bffbcc0e34b3',
                  timestamp: 1509819296569,
                },
                {
                  key: 'key-183a2d8eb3683f080b82',
                  value: 'some-value-938afcf1f2ef0439c752',
                  timestamp: 1509819296569,
                },
              ],
            },
          ],
        },
      ],
    }).encode()
    expect(buffer).toEqual(Buffer.from(require('../fixtures/v2_request.json')))
  })

  test('request with gzip', async () => {
    const { buffer } = await RequestV2Protocol({
      acks: -1,
      timeout: 30000,
      compression: Types.GZIP,
      topicData: [
        {
          topic: 'test-topic-43395f618a885920238c',
          partitions: [
            {
              partition: 0,
              messages: [
                {
                  key: 'key-d27f2271f5447fe62503',
                  value: 'some-value-e64a333e986853959623',
                  timestamp: 1509928155660,
                },
                {
                  key: 'key-3be6f0b8e6c987d0aedc',
                  value: 'some-value-7259046cfda805b0172e',
                  timestamp: 1509928155660,
                },
                {
                  key: 'key-af98821b43a80d6aa4e8',
                  value: 'some-value-94b9e769ec3e401bfd57',
                  timestamp: 1509928155660,
                },
              ],
            },
          ],
        },
      ],
    }).encode()
    // zlib versions may encode the same payload differently. Check the Kafka
    // envelope and decoded records instead of comparing compressed bytes.
    const decoder = new Decoder(buffer)
    expect(decoder.readInt16()).toBe(-1)
    expect(decoder.readInt32()).toBe(30000)
    expect(decoder.readInt32()).toBe(1)
    expect(decoder.readString()).toBe('test-topic-43395f618a885920238c')
    expect(decoder.readInt32()).toBe(1)
    expect(decoder.readInt32()).toBe(0)

    const outer = decoder.slice(buffer.length - decoder.offset)
    const length = outer.readInt32()
    const offset = outer.readInt64().toString()
    const message = decodeMessage(offset, outer.readInt32(), outer)
    expect(message.magicByte).toBe(1)
    expect(message.attributes).toBe(Types.GZIP)
    expect(outer.offset).toBe(length + 4)

    const records = await decodeMessageSet(decoder)
    expect(
      records.map(({ key, value, timestamp }) => [key.toString(), value.toString(), timestamp])
    ).toEqual([
      ['key-d27f2271f5447fe62503', 'some-value-e64a333e986853959623', '1509928155660'],
      ['key-3be6f0b8e6c987d0aedc', 'some-value-7259046cfda805b0172e', '1509928155660'],
      ['key-af98821b43a80d6aa4e8', 'some-value-94b9e769ec3e401bfd57', '1509928155660'],
    ])
    expect(decoder.offset).toBe(buffer.length)
  })
})
