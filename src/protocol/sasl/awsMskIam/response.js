const INT32_SIZE = 4

module.exports = {
  decode: async rawData => {
    const byteLength = rawData.readInt32BE(0)
    return rawData.slice(INT32_SIZE, INT32_SIZE + byteLength)
  },
  parse: async data => JSON.parse(data.toString()),
}
