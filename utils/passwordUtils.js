const StringCipher = require("./cryptoEncrypt")

/**
 * Tạo salt key ngẫu nhiên
 * @returns {string} Salt key
 */
function generateSaltKey() {
  return Math.random().toString(36).substring(2, 15)
}

/**
 * Hash password với salt key
 * @param {string} password - Password cần hash
 * @param {string} saltKey - Salt key
 * @returns {string} Hashed password
 */
function hashPassword(password, saltKey) {
  return StringCipher.encrypt(password, saltKey)
}

/**
 * Tạo salt key và hash password
 * @param {string} password - Password cần hash
 * @returns {object} Object chứa saltKey và passwordHash
 */
function createPasswordHash(password) {
  const saltKey = generateSaltKey()
  const passwordHash = hashPassword(password, saltKey)
  
  return {
    saltKey,
    passwordHash
  }
}

/**
 * Verify password
 * @param {string} password - Password cần verify
 * @param {string} saltKey - Salt key
 * @param {string} hashedPassword - Password đã hash
 * @returns {boolean} True nếu password đúng
 */
function verifyPassword(password, saltKey, hashedPassword) {
  const encryptedPassword = hashPassword(password, saltKey)
  return hashedPassword === encryptedPassword
}

module.exports = {
  generateSaltKey,
  hashPassword,
  createPasswordHash,
  verifyPassword
}
