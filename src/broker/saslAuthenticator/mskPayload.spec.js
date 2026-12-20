jest.mock(
  '@smithy/signature-v4',
  () => ({
    SignatureV4: class {
      async sign() {
        return '<signature>'
      }
    },
  }),
  { virtual: true }
)

jest.mock(
  '@aws-sdk/credential-provider-node',
  () => ({
    defaultProvider: jest.fn(() => async () => ({
      accessKeyId: '<defaultAccessKeyId>',
      secretAccessKey: '<secretAccessKey>',
      sessionToken: '<sessionToken>',
    })),
  }),
  { virtual: true }
)

jest.mock(
  '@aws-sdk/client-sts',
  () => ({
    getDefaultRoleAssumerWithWebIdentity: jest.fn(),
  }),
  { virtual: true }
)

jest.mock(
  '@aws-crypto/sha256-js',
  () => ({
    Sha256: class {},
  }),
  { virtual: true }
)

jest.mock(
  '@aws-sdk/credential-providers',
  () => ({
    fromTemporaryCredentials: jest.fn(() => async () => ({
      accessKeyId: '<roleAccessKeyId>',
      secretAccessKey: '<secretAccessKey>',
      sessionToken: '<sessionToken>',
    })),
  }),
  { virtual: true }
)

const { fromTemporaryCredentials } = require('@aws-sdk/credential-providers')
const { AuthenticationPayloadCreator } = require('./mskPayload')

describe('Broker > SASL Authenticator > AWS-MSK-IAM > AuthenticationPayloadCreator', () => {
  it('throws when brokerHost is missing', async () => {
    const payloadCreator = new AuthenticationPayloadCreator({ region: 'us-east-1' })
    await expect(payloadCreator.create({})).rejects.toThrow('Missing values')
  })

  it('creates a signed payload using the default credential provider chain', async () => {
    const payloadCreator = new AuthenticationPayloadCreator({ region: 'us-east-1' })
    const payload = await payloadCreator.create({ brokerHost: 'broker.example.com' })

    expect(payload).toEqual({
      version: '2020_10_22',
      'user-agent': 'MSK_IAM_v1.0.0',
      host: 'broker.example.com',
      action: 'kafka-cluster:Connect',
      'x-amz-credential': expect.stringMatching(
        /^<defaultAccessKeyId>\/\d{8}\/us-east-1\/kafka-cluster\/aws4_request$/
      ),
      'x-amz-algorithm': 'AWS4-HMAC-SHA256',
      'x-amz-date': expect.stringMatching(/^\d{8}T\d{6}Z$/),
      'x-amz-security-token': '<sessionToken>',
      'x-amz-signedheaders': 'host',
      'x-amz-expires': '900',
      'x-amz-signature': '<signature>',
    })
  })

  it('assumes the configured role when roleArn is provided', async () => {
    const payloadCreator = new AuthenticationPayloadCreator({
      region: 'us-east-1',
      roleArn: 'arn:aws:iam::123456789012:role/msk-access',
    })
    const payload = await payloadCreator.create({ brokerHost: 'broker.example.com' })

    expect(fromTemporaryCredentials).toHaveBeenCalledWith({
      clientConfig: { region: 'us-east-1' },
      params: expect.objectContaining({ RoleArn: 'arn:aws:iam::123456789012:role/msk-access' }),
    })
    expect(payload['x-amz-credential']).toMatch(/^<roleAccessKeyId>\//)
  })
})
