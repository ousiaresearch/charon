# Charon

![Charon, an Apache Kafka client for Node.js by Ousia Research](https://raw.githubusercontent.com/ousiaresearch/charon/main/docs/assets/charon-crossing.svg)

Charon is a JavaScript client for Apache Kafka. It forks KafkaJS and keeps its familiar producer, consumer, and admin APIs, without adding mandatory native dependencies. Ousia Research maintains Charon. The npm package name stays `@ousiaresearch/kafkajs`.

[npm package](https://www.npmjs.com/package/@ousiaresearch/kafkajs) · [Releases](https://github.com/ousiaresearch/charon/releases) · [Issues](https://github.com/ousiaresearch/charon/issues) · [Maintenance](https://github.com/ousiaresearch/charon/blob/main/MAINTAINING.md)

## Try it against Kafka

The package declares Node.js 18 or newer. Use a supported Node.js release for new projects. The version currently tagged `latest` on npm is a **beta**:

```sh
npm install @ousiaresearch/kafkajs@3.2.0-beta.0
```

With a Kafka broker running and a topic named `events` already created, save this as `send.cjs` and run `node send.cjs`:

```js
const { Kafka, Partitioners } = require('@ousiaresearch/kafkajs')

const kafka = new Kafka({
  clientId: 'charon-demo',
  brokers: [process.env.KAFKA_BROKER || '127.0.0.1:9092'],
})

async function send() {
  const producer = kafka.producer({ createPartitioner: Partitioners.DefaultPartitioner })
  await producer.connect()
  try {
    await producer.send({ topic: 'events', messages: [{ key: 'order-1', value: 'created' }] })
  } finally {
    await producer.disconnect()
  }
}

send().catch(error => {
  console.error(error)
  process.exitCode = 1
})
```

## Coming from KafkaJS?

Install the scoped package and change the import from `kafkajs` to `@ousiaresearch/kafkajs`. Test your application against a staging broker before swapping it in production. Pay particular attention to authentication, partitioning, and where consumers resume. The fork keeps the KafkaJS API shape, but a beta is not a guarantee of identical behavior.

- [Configuration](docs/Configuration.md) for connections, TLS, and authentication
- [Producing](docs/Producing.md), [consuming](docs/Consuming.md), and [admin](docs/Admin.md) guides inherited from KafkaJS
- [Contributing](CONTRIBUTING.md) for local checks and how to report a reproducible issue

## Credits

Charon is an independent [MIT-licensed](LICENSE) fork of [KafkaJS](https://github.com/tulios/kafkajs). Thanks to Túlio Ornelas, Tommy Brunn, and the KafkaJS contributors who built the client it starts from.

<p align="center">
  <a href="https://ousiaresearch.xyz">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/ousia-seal-masthead-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./docs/assets/ousia-seal-masthead-light.svg" />
      <img src="./docs/assets/ousia-seal-masthead-light.svg" alt="Ousia Research — orbital seal with masthead" width="240" />
    </picture>
  </a>
</p>
<p align="center">
  <sub>Built by <a href="https://ousiaresearch.xyz">Ousia Research</a> · What we study, we build.</sub>
</p>
