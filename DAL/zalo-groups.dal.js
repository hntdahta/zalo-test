const { ZaloGroups, sequelize } = require("../models");
const { Op } = require("sequelize");

class ZaloGroupsDAL {
  /**
   * Tạo hoặc cập nhật group
   * @param {Object} groupData - Dữ liệu group
   * @returns {Promise<Object>} Group đã tạo/cập nhật
   */
  async createOrUpdate(groupData) {
    try {
      const [group, created] = await ZaloGroups.findOrCreate({
        where: {
          group_id: groupData.group_id,
          zalo_cn_user_id: groupData.zalo_cn_user_id
        },
        defaults: groupData
      });

      if (!created) {
        // Nếu đã tồn tại, cập nhật
        await group.update(groupData);
      }

      return group;
    } catch (error) {
      console.error("ZaloGroupsDAL.createOrUpdate error:", error);
      throw error;
    }
  }

  /**
   * Tạo hoặc cập nhật nhiều groups cùng lúc
   * Xử lý batch mỗi 10 records để tránh quá tải database
   * @param {Array} groupsData - Mảng dữ liệu groups
   * @param {number} batchSize - Số lượng records mỗi batch (mặc định: 10)
   * @returns {Promise<Array>} Danh sách groups đã tạo/cập nhật
   */
  async createOrUpdateMany(groupsData, batchSize = 10) {
    try {
      const results = [];
      
      // Chia nhỏ mảng thành các batch
      for (let i = 0; i < groupsData.length; i += batchSize) {
        const batch = groupsData.slice(i, i + batchSize);
        
        // Xử lý batch bằng Promise.all
        const batchResults = await Promise.all(
          batch.map(groupData => this.createOrUpdate(groupData))
        );
        
        results.push(...batchResults);
      }

      return results;
    } catch (error) {
      console.error("ZaloGroupsDAL.createOrUpdateMany error:", error);
      throw error;
    }
  }

  /**
   * Lấy group theo group_id
   * @param {string} group_id - Zalo Group ID
   * @param {string} zalo_cn_user_id - Zalo CN User ID (optional)
   * @returns {Promise<Object|null>} Group hoặc null
   */
  async getByGroupId(group_id, zalo_cn_user_id = null) {
    try {
      const where = { group_id: group_id };
      if (zalo_cn_user_id) {
        where.zalo_cn_user_id = zalo_cn_user_id;
      }

      return await ZaloGroups.findOne({
        where: where
      });
    } catch (error) {
      console.error("ZaloGroupsDAL.getByGroupId error:", error);
      throw error;
    }
  }

  /**
   * Lấy group theo ID
   * @param {number} id - Group ID
   * @returns {Promise<Object|null>} Group hoặc null
   */
  async getById(id) {
    try {
      return await ZaloGroups.findByPk(id);
    } catch (error) {
      console.error("ZaloGroupsDAL.getById error:", error);
      throw error;
    }
  }

  /**
   * Lấy tất cả groups với pagination
   * @param {Object} options - Options (limit, offset, where)
   * @returns {Promise<Object>} Danh sách groups với pagination
   */
  async getAll(options = {}) {
    try {
      const { limit = 100, offset = 0, where = {} } = options;

      const { count, rows } = await ZaloGroups.findAndCountAll({
        where: where,
        limit: limit,
        offset: offset,
        order: [['created_at', 'DESC']]
      });

      return {
        groups: rows,
        total: count,
        limit: limit,
        offset: offset
      };
    } catch (error) {
      console.error("ZaloGroupsDAL.getAll error:", error);
      throw error;
    }
  }

  /**
   * Lấy groups theo zalo_cn_user_id
   * @param {string} zalo_cn_user_id - Zalo CN User ID
   * @param {Object} options - Options (limit, offset)
   * @returns {Promise<Array>} Danh sách groups
   */
  async getByZaloCnUserId(zalo_cn_user_id, options = {}) {
    try {
      const { limit, offset = 0 } = options;
      
      const queryOptions = {
        where: { zalo_cn_user_id: zalo_cn_user_id },
        order: [['created_at', 'DESC']],
        offset: offset
      };

      if (limit) {
        queryOptions.limit = limit;
      }

      return await ZaloGroups.findAll(queryOptions);
    } catch (error) {
      console.error("ZaloGroupsDAL.getByZaloCnUserId error:", error);
      throw error;
    }
  }

  /**
   * Cập nhật group
   * @param {string} group_id - Zalo Group ID
   * @param {string} zalo_cn_user_id - Zalo CN User ID
   * @param {Object} updateData - Dữ liệu cần cập nhật
   * @returns {Promise<Object>} Group đã cập nhật
   */
  async updateByGroupId(group_id, zalo_cn_user_id, updateData) {
    try {
      const group = await ZaloGroups.findOne({
        where: {
          group_id: group_id,
          zalo_cn_user_id: zalo_cn_user_id
        }
      });

      if (!group) {
        throw new Error(`Group not found for group_id: ${group_id}, zalo_cn_user_id: ${zalo_cn_user_id}`);
      }

      await group.update(updateData);
      return group;
    } catch (error) {
      console.error("ZaloGroupsDAL.updateByGroupId error:", error);
      throw error;
    }
  }

  /**
   * Xóa group theo group_id
   * @param {string} group_id - Zalo Group ID
   * @param {string} zalo_cn_user_id - Zalo CN User ID
   * @returns {Promise<boolean>} True nếu xóa thành công
   */
  async deleteByGroupId(group_id, zalo_cn_user_id) {
    try {
      const result = await ZaloGroups.destroy({
        where: {
          group_id: group_id,
          zalo_cn_user_id: zalo_cn_user_id
        }
      });
      return result > 0;
    } catch (error) {
      console.error("ZaloGroupsDAL.deleteByGroupId error:", error);
      throw error;
    }
  }

  /**
   * Đếm tổng số groups
   * @param {Object} where - Điều kiện where (optional)
   * @returns {Promise<number>} Tổng số groups
   */
  async count(where = {}) {
    try {
      return await ZaloGroups.count({
        where: where
      });
    } catch (error) {
      console.error("ZaloGroupsDAL.count error:", error);
      throw error;
    }
  }

  /**
   * Lấy updated_at mới nhất trong bảng
   * @param {string} zalo_cn_user_id - Zalo CN User ID (optional)
   * @returns {Promise<Date|null>} Updated_at mới nhất hoặc null nếu không có dữ liệu
   */
  async getLatestUpdatedAt(zalo_cn_user_id = null) {
    try {
      const where = {};
      if (zalo_cn_user_id) {
        where.zalo_cn_user_id = zalo_cn_user_id;
      }

      const latestGroup = await ZaloGroups.findOne({
        attributes: ['updated_at'],
        where: where,
        order: [['updated_at', 'DESC']]
      });

      return latestGroup ? latestGroup.updated_at : null;
    } catch (error) {
      console.error("ZaloGroupsDAL.getLatestUpdatedAt error:", error);
      throw error;
    }
  }

  /**
   * Lấy tất cả groups từ DB
   * @param {Object} options - Options (limit, offset, where)
   * @returns {Promise<Array>} Danh sách groups
   */
  async getAllFromDB(options = {}) {
    try {
      const { limit, offset = 0, where = {} } = options;
      
      const queryOptions = {
        where: where,
        order: [['created_at', 'DESC']],
        offset: offset
      };

      if (limit) {
        queryOptions.limit = limit;
      }

      return await ZaloGroups.findAll(queryOptions);
    } catch (error) {
      console.error("ZaloGroupsDAL.getAllFromDB error:", error);
      throw error;
    }
  }
}

module.exports = new ZaloGroupsDAL();

