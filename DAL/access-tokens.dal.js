const { AccessTokens, sequelize } = require("../models");
const { Op } = require("sequelize");

class AccessTokensDAL {
  /**
   * Tạo access token mới
   * @param {Object} tokenData - Dữ liệu access token
   * @returns {Promise<Object>} Access token đã tạo
   */
  async create(tokenData) {
    try {
      return await AccessTokens.create(tokenData);
    } catch (error) {
      console.error("AccessTokensDAL.create error:", error);
      throw error;
    }
  }

  /**
   * Lấy access token theo token string
   * @param {string} token - JWT token string
   * @returns {Promise<Object|null>} Access token hoặc null
   */
  async getByToken(token) {
    try {
      return await AccessTokens.findOne({
        where: {
          token: token,
          is_revoked: false,
          expires_at: {
            [Op.gt]: new Date()
          }
        }
      });
    } catch (error) {
      console.error("AccessTokensDAL.getByToken error:", error);
      throw error;
    }
  }

  /**
   * Lấy access token theo ID
   * @param {number} id - Access token ID
   * @returns {Promise<Object|null>} Access token hoặc null
   */
  async getById(id) {
    try {
      return await AccessTokens.findByPk(id);
    } catch (error) {
      console.error("AccessTokensDAL.getById error:", error);
      throw error;
    }
  }

  /**
   * Lấy access tokens theo client_id
   * @param {string} client_id - Client ID
   * @returns {Promise<Array>} Danh sách access tokens
   */
  async getByClientId(client_id) {
    try {
      return await AccessTokens.findAll({
        where: {
          client_id: client_id,
          is_revoked: false,
          expires_at: {
            [Op.gt]: new Date()
          }
        },
        order: [['created_at', 'DESC']]
      });
    } catch (error) {
      console.error("AccessTokensDAL.getByClientId error:", error);
      throw error;
    }
  }

  /**
   * Revoke access token
   * @param {string} token - JWT token string
   * @returns {Promise<boolean>} True nếu revoke thành công
   */
  async revokeToken(token) {
    try {
      const result = await AccessTokens.update(
        {
          is_revoked: true,
          revoked_at: new Date()
        },
        {
          where: {
            token: token,
            is_revoked: false
          }
        }
      );
      return result[0] > 0;
    } catch (error) {
      console.error("AccessTokensDAL.revokeToken error:", error);
      throw error;
    }
  }

  /**
   * Revoke tất cả access tokens của một client
   * @param {string} client_id - Client ID
   * @returns {Promise<number>} Số lượng tokens đã revoke
   */
  async revokeAllByClientId(client_id) {
    try {
      const result = await AccessTokens.update(
        {
          is_revoked: true,
          revoked_at: new Date()
        },
        {
          where: {
            client_id: client_id,
            is_revoked: false
          }
        }
      );
      return result[0];
    } catch (error) {
      console.error("AccessTokensDAL.revokeAllByClientId error:", error);
      throw error;
    }
  }

  /**
   * Xóa các tokens đã hết hạn
   * @returns {Promise<number>} Số lượng tokens đã xóa
   */
  async deleteExpiredTokens() {
    try {
      const result = await AccessTokens.destroy({
        where: {
          expires_at: {
            [Op.lt]: new Date()
          }
        }
      });
      return result;
    } catch (error) {
      console.error("AccessTokensDAL.deleteExpiredTokens error:", error);
      throw error;
    }
  }
}

module.exports = new AccessTokensDAL();

