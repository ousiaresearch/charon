const awsMskIam = require('../../protocol/sasl/awsMskIam')
const { KafkaJSSASLAuthenticationError } = require('../../errors')

const AUTH_PAYLOAD_CREATORS = {}

const MISSING_DEPENDENCIES_MESSAGE =
  'SASL AWS-MSK-IAM: missing optional dependencies. Install @aws-crypto/sha256-js, ' +
  '@aws-sdk/client-sts, @aws-sdk/credential-provider-node, @aws-sdk/credential-providers ' +
  'and @smithy/signature-v4 to use the aws_msk_iam mechanism'

const getPayloadCreator = sasl => {
  const key = `${sasl.region}%${sasl.roleArn}`
  let payloadFactory = AUTH_PAYLOAD_CREATORS[key]

  if (!payloadFactory) {
    let AuthenticationPayloadCreator
    try {
      // The AWS SDK is an optional peer dependency, only required when the
      // aws_msk_iam mechanism is actually used
      AuthenticationPayloadCreator = require('./mskPayload').AuthenticationPayloadCreator
    } catch (e) {
      if (e.code === 'MODULE_NOT_FOUND') {
        throw new KafkaJSSASLAuthenticationError(MISSING_DEPENDENCIES_MESSAGE)
      }
      throw e
    }

    payloadFactory = new AuthenticationPayloadCreator({
      region: sasl.region,
      roleArn: sasl.roleArn,
    })
    AUTH_PAYLOAD_CREATORS[key] = payloadFactory
  }

  return payloadFactory
}

const awsMSKIAMAuthenticatorProvider = sasl => {
  const payloadFactory = getPayloadCreator(sasl)

  return ({ host, port, logger, saslAuthenticate }) => {
    return {
      authenticate: async () => {
        const response = awsMskIam.response
        const broker = `${host}:${port}`

        try {
          logger.debug('Authenticate with SASL AWS-MSK-IAM', { broker })
          const payload = await payloadFactory.create({ brokerHost: host })
          const request = awsMskIam.request(payload)

          await saslAuthenticate({ request, response, authExpectResponse: true })
          logger.debug('SASL AWS-MSK-IAM authentication successful', { broker })
        } catch (e) {
          const error = new KafkaJSSASLAuthenticationError(
            `SASL AWS-MSK-IAM authentication failed: ${e.message}`
          )
          logger.error(error.message, { broker })
          throw error
        }
      },
    }
  }
}

module.exports = awsMSKIAMAuthenticatorProvider
