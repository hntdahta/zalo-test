const { ZaloFriends, sequelize } = require("../models");
const { Op } = require("sequelize");

class ZaloFriendsDAL {
  /**
   * Tạo hoặc cập nhật friend
   * @param {Object} friendData - Dữ liệu friend
   * @returns {Promise<Object>} Friend đã tạo/cập nhật
   */
  async createOrUpdate(friendData) {
    try {
      const [friend, created] = await ZaloFriends.findOrCreate({
        where: {
          user_id: friendData.user_id
        },
        defaults: friendData
      });

      if (!created) {
        // Nếu đã tồn tại, cập nhật
        await friend.update(friendData);
      }

      return friend;
    } catch (error) {
      console.error("ZaloFriendsDAL.createOrUpdate error:", error);
      throw error;
    }
  }

  /**
   * Tạo hoặc cập nhật nhiều friends cùng lúc
   * Xử lý batch mỗi 10 records để tránh quá tải database
   * @param {Array} friendsData - Mảng dữ liệu friends
   * @param {number} batchSize - Số lượng records mỗi batch (mặc định: 10)
   * @returns {Promise<Array>} Danh sách friends đã tạo/cập nhật
   */
  async createOrUpdateMany(friendsData, batchSize = 10) {
    try {
      const results = [];
      
      // Chia nhỏ mảng thành các batch
      for (let i = 0; i < friendsData.length; i += batchSize) {
        const batch = friendsData.slice(i, i + batchSize);
        
        // Xử lý batch bằng Promise.all
        const batchResults = await Promise.all(
          batch.map(friendData => this.createOrUpdate(friendData))
        );
        
        results.push(...batchResults);
      }

      return results;
    } catch (error) {
      console.error("ZaloFriendsDAL.createOrUpdateMany error:", error);
      throw error;
    }
  }

  /**
   * Lấy friend theo user_id
   * @param {string} user_id - Zalo User ID
   * @returns {Promise<Object|null>} Friend hoặc null
   */
  async getByUserId(user_id) {
    try {
      return await ZaloFriends.findOne({
        where: {
          user_id: user_id
        }
      });
    } catch (error) {
      console.error("ZaloFriendsDAL.getByUserId error:", error);
      throw error;
    }
  }

  /**
   * Lấy friend theo ID
   * @param {number} id - Friend ID
   * @returns {Promise<Object|null>} Friend hoặc null
   */
  async getById(id) {
    try {
      return await ZaloFriends.findByPk(id);
    } catch (error) {
      console.error("ZaloFriendsDAL.getById error:", error);
      throw error;
    }
  }

  /**
   * Lấy friend theo phone_number
   * @param {string} phone_number - Số điện thoại
   * @returns {Promise<Object|null>} Friend hoặc null
   */
  async getByPhoneNumber(phone_number) {
    try {
      return await ZaloFriends.findOne({
        where: {
          phone_number: phone_number
        }
      });
    } catch (error) {
      console.error("ZaloFriendsDAL.getByPhoneNumber error:", error);
      throw error;
    }
  }

  /**
   * Lấy tất cả friends với pagination
   * @param {Object} options - Options (limit, offset, where)
   * @returns {Promise<Object>} Danh sách friends với pagination
   */
  async getAll(options = {}) {
    try {
      const { limit = 100, offset = 0, where = {} } = options;

      const { count, rows } = await ZaloFriends.findAndCountAll({
        where: where,
        limit: limit,
        offset: offset,
        order: [['created_at', 'DESC']]
      });

      return {
        friends: rows,
        total: count,
        limit: limit,
        offset: offset
      };
    } catch (error) {
      console.error("ZaloFriendsDAL.getAll error:", error);
      throw error;
    }
  }

  /**
   * Cập nhật friend
   * @param {string} user_id - Zalo User ID
   * @param {Object} updateData - Dữ liệu cần cập nhật
   * @returns {Promise<Object>} Friend đã cập nhật
   */
  async updateByUserId(user_id, updateData) {
    try {
      const friend = await ZaloFriends.findOne({
        where: {
          user_id: user_id
        }
      });

      if (!friend) {
        throw new Error(`Friend not found for user_id: ${user_id}`);
      }

      await friend.update(updateData);
      return friend;
    } catch (error) {
      console.error("ZaloFriendsDAL.updateByUserId error:", error);
      throw error;
    }
  }

  /**
   * Xóa friend theo user_id
   * @param {string} user_id - Zalo User ID
   * @returns {Promise<boolean>} True nếu xóa thành công
   */
  async deleteByUserId(user_id) {
    try {
      const result = await ZaloFriends.destroy({
        where: {
          user_id: user_id
        }
      });
      return result > 0;
    } catch (error) {
      console.error("ZaloFriendsDAL.deleteByUserId error:", error);
      throw error;
    }
  }

  /**
   * Đếm tổng số friends
   * @param {Object} where - Điều kiện where (optional)
   * @returns {Promise<number>} Tổng số friends
   */
  async count(where = {}) {
    try {
      return await ZaloFriends.count({
        where: where
      });
    } catch (error) {
      console.error("ZaloFriendsDAL.count error:", error);
      throw error;
    }
  }

  /**
   * Lấy updated_at mới nhất trong bảng
   * @returns {Promise<Date|null>} Updated_at mới nhất hoặc null nếu không có dữ liệu
   */
  async getLatestUpdatedAt() {
    try {
      const latestFriend = await ZaloFriends.findOne({
        attributes: ['updated_at'],
        order: [['updated_at', 'DESC']]
      });

      return latestFriend ? latestFriend.updated_at : null;
    } catch (error) {
      console.error("ZaloFriendsDAL.getLatestUpdatedAt error:", error);
      throw error;
    }
  }

  /**
   * Lấy tất cả friends từ DB
   * @param {Object} options - Options (limit, offset, where)
   * @returns {Promise<Array>} Danh sách friends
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

      return await ZaloFriends.findAll(queryOptions);
    } catch (error) {
      console.error("ZaloFriendsDAL.getAllFromDB error:", error);
      throw error;
    }
  }
}

module.exports = new ZaloFriendsDAL();

