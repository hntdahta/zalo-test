const { ClientCredentials, sequelize } = require("../models");
const { Op } = require("sequelize");

class ClientCredentialsDAL {
  /**
   * Tạo client credentials mới
   * @param {Object} credentialData - Dữ liệu client credentials
   * @returns {Promise<Object>} Client credentials đã tạo
   */
  async create(credentialData) {
    try {
      return await ClientCredentials.create(credentialData);
    } catch (error) {
      console.error("ClientCredentialsDAL.create error:", error);
      throw error;
    }
  }

  /**
   * Lấy client credentials theo client_id
   * @param {string} client_id - Client ID (UUID)
   * @returns {Promise<Object|null>} Client credentials hoặc null
   */
  async getByClientId(client_id) {
    try {
      return await ClientCredentials.findOne({
        where: {
          client_id: client_id,
          is_active: true
        }
      });
    } catch (error) {
      console.error("ClientCredentialsDAL.getByClientId error:", error);
      throw error;
    }
  }

  /**
   * Lấy client credentials theo client_id và client_secret
   * @param {string} client_id - Client ID (UUID)
   * @param {string} client_secret - Client Secret (UUID)
   * @returns {Promise<Object|null>} Client credentials hoặc null
   */
  async getByClientIdAndSecret(client_id, client_secret) {
    try {
      return await ClientCredentials.findOne({
        where: {
          client_id: client_id,
          client_secret: client_secret,
          is_active: true
        }
      });
    } catch (error) {
      console.error("ClientCredentialsDAL.getByClientIdAndSecret error:", error);
      throw error;
    }
  }

  /**
   * Lấy client credentials theo ID
   * @param {number} id - Client credentials ID
   * @returns {Promise<Object|null>} Client credentials hoặc null
   */
  async getById(id) {
    try {
      return await ClientCredentials.findByPk(id);
    } catch (error) {
      console.error("ClientCredentialsDAL.getById error:", error);
      throw error;
    }
  }

  /**
   * Cập nhật client credentials
   * @param {string} client_id - Client ID
   * @param {Object} updateData - Dữ liệu cần cập nhật
   * @returns {Promise<Object>} Client credentials đã cập nhật
   */
  async updateByClientId(client_id, updateData) {
    try {
      const credential = await ClientCredentials.findOne({
        where: {
          client_id: client_id
        }
      });

      if (!credential) {
        throw new Error(`Client credentials not found for client_id: ${client_id}`);
      }

      await credential.update(updateData);
      return credential;
    } catch (error) {
      console.error("ClientCredentialsDAL.updateByClientId error:", error);
      throw error;
    }
  }
}

module.exports = new ClientCredentialsDAL();

