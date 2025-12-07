const { RefreshTokens, sequelize } = require("../models");
const { Op } = require("sequelize");

class RefreshTokensDAL {
  /**
   * Tạo refresh token mới
   * @param {Object} tokenData - Dữ liệu refresh token
   * @returns {Promise<Object>} Refresh token đã tạo
   */
  async create(tokenData) {
    try {
      return await RefreshTokens.create(tokenData);
    } catch (error) {
      console.error("RefreshTokensDAL.create error:", error);
      throw error;
    }
  }

  /**
   * Lấy refresh token theo token string
   * @param {string} token - JWT token string
   * @returns {Promise<Object|null>} Refresh token hoặc null
   */
  async getByToken(token) {
    try {
      return await RefreshTokens.findOne({
        where: {
          token: token,
          is_revoked: false,
          expires_at: {
            [Op.gt]: new Date()
          }
        }
      });
    } catch (error) {
      console.error("RefreshTokensDAL.getByToken error:", error);
      throw error;
    }
  }

  /**
   * Lấy refresh tokens theo client_id
   * @param {string} client_id - Client ID
   * @returns {Promise<Array>} Danh sách refresh tokens
   */
  async getByClientId(client_id) {
    try {
      return await RefreshTokens.findAll({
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
      console.error("RefreshTokensDAL.getByClientId error:", error);
      throw error;
    }
  }

  /**
   * Cập nhật refresh token
   * @param {string} token - JWT token string
   * @param {Object} updateData - Dữ liệu cần cập nhật
   * @returns {Promise<boolean>} True nếu cập nhật thành công
   */
  async updateByToken(token, updateData) {
    try {
      const result = await RefreshTokens.update(
        updateData,
        {
          where: {
            token: token
          }
        }
      );
      return result[0] > 0;
    } catch (error) {
      console.error("RefreshTokensDAL.updateByToken error:", error);
      throw error;
    }
  }

  /**
   * Revoke refresh token
   * @param {string} token - JWT token string
   * @returns {Promise<boolean>} True nếu revoke thành công
   */
  async revokeToken(token) {
    try {
      const result = await RefreshTokens.update(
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
      console.error("RefreshTokensDAL.revokeToken error:", error);
      throw error;
    }
  }

  /**
   * Revoke tất cả refresh tokens của một client
   * @param {string} client_id - Client ID
   * @returns {Promise<number>} Số lượng tokens đã revoke
   */
  async revokeAllByClientId(client_id) {
    try {
      const result = await RefreshTokens.update(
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
      console.error("RefreshTokensDAL.revokeAllByClientId error:", error);
      throw error;
    }
  }

  /**
   * Xóa các tokens đã hết hạn
   * @returns {Promise<number>} Số lượng tokens đã xóa
   */
  async deleteExpiredTokens() {
    try {
      const result = await RefreshTokens.destroy({
        where: {
          expires_at: {
            [Op.lt]: new Date()
          }
        }
      });
      return result;
    } catch (error) {
      console.error("RefreshTokensDAL.deleteExpiredTokens error:", error);
      throw error;
    }
  }
}

module.exports = new RefreshTokensDAL();

