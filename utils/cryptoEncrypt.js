const crypto = require("crypto")

class StringCipher {
  constructor() {
    this.encrypt = this.encrypt.bind(this)
    this.decrypt = this.decrypt.bind(this)
  }

  static encrypt(clearText, saltKey) {
    try {
      const salt = Buffer.from([
        0x49, 0x76, 0x61, 0x6e, 0x20, 0x4d, 0x65, 0x64, 0x76, 0x65, 0x64, 0x65,
        0x76,
      ])

      const clearTextBuffer = Buffer.from(clearText, "utf16le")

      const keyIterations = 1000
      const keyBytes = crypto.pbkdf2Sync(
        saltKey,
        salt,
        keyIterations,
        32,
        "sha1"
      )
      const ivBytes = crypto.pbkdf2Sync(
        saltKey,
        salt,
        keyIterations,
        16,
        "sha1"
      )

      const cipher = crypto.createCipheriv("aes-256-cbc", keyBytes, ivBytes)

      const firstChunk = cipher.update(clearTextBuffer)
      const finalChunk = cipher.final()
      const encryptedBuffer = Buffer.concat([firstChunk, finalChunk])

      return encryptedBuffer.toString("base64")
    } catch (error) {
      console.error("Lỗi khi mã hóa:", error)
      throw error
    }
  }

  static decrypt(encryptedText, saltKey) {
    try {
      const salt = Buffer.from([
        0x49, 0x76, 0x61, 0x6e, 0x20, 0x4d, 0x65, 0x64, 0x76, 0x65, 0x64, 0x65,
        0x76,
      ])

      const encryptedBuffer = Buffer.from(encryptedText, "base64")

      const keyIterations = 1000
      const keyBytes = crypto.pbkdf2Sync(
        saltKey,
        salt,
        keyIterations,
        32,
        "sha1"
      )
      const ivBytes = crypto.pbkdf2Sync(
        saltKey,
        salt,
        keyIterations,
        16,
        "sha1"
      )

      const decipher = crypto.createDecipheriv("aes-256-cbc", keyBytes, ivBytes)

      const firstChunk = decipher.update(encryptedBuffer)
      const finalChunk = decipher.final()
      const decryptedBuffer = Buffer.concat([firstChunk, finalChunk])

      return decryptedBuffer.toString("utf16le")
    } catch (error) {
      console.error("Lỗi khi giải mã:", error)
      throw error
    }
  }
}

module.exports = StringCipher
