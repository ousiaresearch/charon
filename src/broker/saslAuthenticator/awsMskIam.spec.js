const { newLogger } = require('testHelpers')

describe('Broker > SASL Authenticator > AWS-MSK-IAM', () => {
  beforeEach(() => {
    jest.resetModules()
  })

  afterEach(() => {
    jest.dontMock('./mskPayload')
  })

  const createAuthenticator = ({ saslAuthenticate = jest.fn() } = {}) => {
    const awsMskIamAuthenticatorProvider = require('./awsMskIam')
    return awsMskIamAuthenticatorProvider({ region: 'us-east-1' })({
      host: 'broker.example.com',
      port: 9098,
      logger: newLogger(),
      saslAuthenticate,
    })
  }

  it('authenticates with the payload returned by the payload creator', async () => {
    const payload = { 'x-amz-signature': '<signature>' }
    const create = jest.fn().mockResolvedValue(payload)
    jest.doMock('./mskPayload', () => ({
      AuthenticationPayloadCreator: class {
        create(...args) {
          return create(...args)
        }
      },
    }))

    const saslAuthenticate = jest.fn().mockResolvedValue()
    const awsMskIam = createAuthenticator({ saslAuthenticate })

    await awsMskIam.authenticate()

    expect(create).toHaveBeenCalledWith({ brokerHost: 'broker.example.com' })
    expect(saslAuthenticate).toHaveBeenCalledWith(
      expect.objectContaining({
        request: expect.objectContaining({ encode: expect.any(Function) }),
        response: expect.objectContaining({ decode: expect.any(Function) }),
        authExpectResponse: true,
      })
    )
  })

  it('reuses the payload creator across authenticators for the same region and role', () => {
    let instances = 0
    jest.doMock('./mskPayload', () => ({
      AuthenticationPayloadCreator: class {
        constructor() {
          instances++
        }
      },
    }))

    createAuthenticator()
    createAuthenticator()

    expect(instances).toEqual(1)
  })

  it('throws KafkaJSSASLAuthenticationError when payload creation fails', async () => {
    jest.doMock('./mskPayload', () => ({
      AuthenticationPayloadCreator: class {
        async create() {
          throw new Error('<payload failure>')
        }
      },
    }))

    const awsMskIam = createAuthenticator()

    await expect(awsMskIam.authenticate()).rejects.toThrow(
      'SASL AWS-MSK-IAM authentication failed: <payload failure>'
    )
  })

  it('throws KafkaJSSASLAuthenticationError when the AWS SDK is not installed', () => {
    jest.doMock('./mskPayload', () => {
      const error = new Error("Cannot find module '@smithy/signature-v4'")
      error.code = 'MODULE_NOT_FOUND'
      throw error
    })

    expect(() => createAuthenticator()).toThrow('SASL AWS-MSK-IAM: missing optional dependencies')
  })
})
