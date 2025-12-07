const { ZaloUserProfiles, sequelize } = require("../models");
const { Op } = require("sequelize");

class ZaloUserProfilesDAL {
  /**
   * Tạo hoặc cập nhật user profile
   * @param {Object} profileData - Dữ liệu user profile
   * @returns {Promise<Object>} User profile đã tạo/cập nhật
   */
  async createOrUpdate(profileData) {
    try {
      const [profile, created] = await ZaloUserProfiles.findOrCreate({
        where: {
          user_id: profileData.user_id
        },
        defaults: profileData
      });

      if (!created) {
        // Nếu đã tồn tại, cập nhật
        await profile.update(profileData);
      }

      return profile;
    } catch (error) {
      console.error("ZaloUserProfilesDAL.createOrUpdate error:", error);
      throw error;
    }
  }

  /**
   * Lấy user profile theo user_id
   * @param {string} user_id - Zalo User ID
   * @returns {Promise<Object|null>} User profile hoặc null
   */
  async getByUserId(user_id) {
    try {
      return await ZaloUserProfiles.findOne({
        where: {
          user_id: user_id
        }
      });
    } catch (error) {
      console.error("ZaloUserProfilesDAL.getByUserId error:", error);
      throw error;
    }
  }

  /**
   * Lấy user profile theo ID
   * @param {number} id - Profile ID
   * @returns {Promise<Object|null>} User profile hoặc null
   */
  async getById(id) {
    try {
      return await ZaloUserProfiles.findByPk(id);
    } catch (error) {
      console.error("ZaloUserProfilesDAL.getById error:", error);
      throw error;
    }
  }

  /**
   * Lấy user profiles theo zalo_login_success_actions_id
   * @param {number} zalo_login_success_actions_id - Login success action ID
   * @returns {Promise<Array>} Danh sách user profiles
   */
  async getByLoginSuccessActionId(zalo_login_success_actions_id) {
    try {
      return await ZaloUserProfiles.findAll({
        where: {
          zalo_login_success_actions_id: zalo_login_success_actions_id
        }
      });
    } catch (error) {
      console.error("ZaloUserProfilesDAL.getByLoginSuccessActionId error:", error);
      throw error;
    }
  }

  /**
   * Cập nhật user profile
   * @param {string} user_id - Zalo User ID
   * @param {Object} updateData - Dữ liệu cần cập nhật
   * @returns {Promise<Object>} User profile đã cập nhật
   */
  async updateByUserId(user_id, updateData) {
    try {
      const profile = await ZaloUserProfiles.findOne({
        where: {
          user_id: user_id
        }
      });

      if (!profile) {
        throw new Error(`User profile not found for user_id: ${user_id}`);
      }

      await profile.update(updateData);
      return profile;
    } catch (error) {
      console.error("ZaloUserProfilesDAL.updateByUserId error:", error);
      throw error;
    }
  }

  /**
   * Xóa user profile theo user_id
   * @param {string} user_id - Zalo User ID
   * @returns {Promise<boolean>} True nếu xóa thành công
   */
  async deleteByUserId(user_id) {
    try {
      const result = await ZaloUserProfiles.destroy({
        where: {
          user_id: user_id
        }
      });
      return result > 0;
    } catch (error) {
      console.error("ZaloUserProfilesDAL.deleteByUserId error:", error);
      throw error;
    }
  }
}

module.exports = new ZaloUserProfilesDAL();

