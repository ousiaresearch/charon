const Encoder = require('../../encoder')

module.exports = payload => ({
  encode: async () => {
    return new Encoder().writeBytes(JSON.stringify(payload)).buffer
  },
})
