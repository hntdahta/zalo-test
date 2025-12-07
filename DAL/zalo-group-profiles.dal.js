const { ZaloGroupProfiles, sequelize } = require("../models");
const { Op } = require("sequelize");

class ZaloGroupProfilesDAL {
  /**
   * Tạo hoặc cập nhật group profile
   * @param {Object} profileData - Dữ liệu group profile
   * @returns {Promise<Object>} Group profile đã tạo/cập nhật
   */
  async createOrUpdate(profileData) {
    try {
      const [profile, created] = await ZaloGroupProfiles.findOrCreate({
        where: {
          group_id: profileData.group_id
        },
        defaults: profileData
      });

      if (!created) {
        // Nếu đã tồn tại, cập nhật
        await profile.update(profileData);
      }

      return profile;
    } catch (error) {
      console.error("ZaloGroupProfilesDAL.createOrUpdate error:", error);
      throw error;
    }
  }

  /**
   * Lấy group profile theo group_id
   * @param {string} group_id - Zalo Group ID
   * @returns {Promise<Object|null>} Group profile hoặc null
   */
  async getByGroupId(group_id) {
    try {
      return await ZaloGroupProfiles.findOne({
        where: {
          group_id: group_id
        }
      });
    } catch (error) {
      console.error("ZaloGroupProfilesDAL.getByGroupId error:", error);
      throw error;
    }
  }

  /**
   * Lấy group profile theo ID
   * @param {number} id - Profile ID
   * @returns {Promise<Object|null>} Group profile hoặc null
   */
  async getById(id) {
    try {
      return await ZaloGroupProfiles.findByPk(id);
    } catch (error) {
      console.error("ZaloGroupProfilesDAL.getById error:", error);
      throw error;
    }
  }

  /**
   * Lấy group profiles theo zalo_login_success_actions_id
   * @param {number} zalo_login_success_actions_id - Login success action ID
   * @returns {Promise<Array>} Danh sách group profiles
   */
  async getByLoginSuccessActionId(zalo_login_success_actions_id) {
    try {
      return await ZaloGroupProfiles.findAll({
        where: {
          zalo_login_success_actions_id: zalo_login_success_actions_id
        }
      });
    } catch (error) {
      console.error("ZaloGroupProfilesDAL.getByLoginSuccessActionId error:", error);
      throw error;
    }
  }

  /**
   * Cập nhật group profile
   * @param {string} group_id - Zalo Group ID
   * @param {Object} updateData - Dữ liệu cần cập nhật
   * @returns {Promise<Object>} Group profile đã cập nhật
   */
  async updateByGroupId(group_id, updateData) {
    try {
      const profile = await ZaloGroupProfiles.findOne({
        where: {
          group_id: group_id
        }
      });

      if (!profile) {
        throw new Error(`Group profile not found for group_id: ${group_id}`);
      }

      await profile.update(updateData);
      return profile;
    } catch (error) {
      console.error("ZaloGroupProfilesDAL.updateByGroupId error:", error);
      throw error;
    }
  }

  /**
   * Xóa group profile theo group_id
   * @param {string} group_id - Zalo Group ID
   * @returns {Promise<boolean>} True nếu xóa thành công
   */
  async deleteByGroupId(group_id) {
    try {
      const result = await ZaloGroupProfiles.destroy({
        where: {
          group_id: group_id
        }
      });
      return result > 0;
    } catch (error) {
      console.error("ZaloGroupProfilesDAL.deleteByGroupId error:", error);
      throw error;
    }
  }
}

module.exports = new ZaloGroupProfilesDAL();

