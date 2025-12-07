const { ZaloMessages } = require("../models");
const db = require("../models");
const sequelize = db.sequelize;
const { Op } = require("sequelize");

class ZaloMessagesDAL {
  /**
   * Tạo message mới
   * @param {Object} messageData - Dữ liệu message
   * @returns {Promise<Object>} Message đã tạo
   */
  async create(messageData) {
    try {
      const message = await ZaloMessages.create(messageData);
      return message;
    } catch (error) {
      console.error("ZaloMessagesDAL.create error:", error);
      throw error;
    }
  }

  /**
   * Lấy messages theo odoo_request_id
   * @param {number} odoo_request_id - Odoo request ID
   * @param {Object} options - Options (limit, offset, thread_id)
   * @returns {Promise<Object>} Kết quả với pagination
   */
  async getByOdooRequestId(odoo_request_id, options = {}) {
    try {
      const { limit = 50, offset = 0, thread_id = null } = options;
      
      const where = { odoo_request_id: odoo_request_id };
      if (thread_id) {
        where.thread_id = thread_id;
      }

      const { count, rows } = await ZaloMessages.findAndCountAll({
        where: where,
        order: [['created_at', 'DESC']],
        limit: limit,
        offset: offset
      });

      return {
        messages: rows,
        total: count,
        limit: limit,
        offset: offset
      };
    } catch (error) {
      console.error("ZaloMessagesDAL.getByOdooRequestId error:", error);
      throw error;
    }
  }

  /**
   * Lấy messages theo thread_id
   * @param {number} odoo_request_id - Odoo request ID
   * @param {string} thread_id - Thread ID
   * @param {Object} options - Options (limit, offset)
   * @returns {Promise<Object>} Kết quả với pagination
   */
  async getByThreadId(odoo_request_id, thread_id, options = {}) {
    try {
      return this.getByOdooRequestId(odoo_request_id, { ...options, thread_id });
    } catch (error) {
      console.error("ZaloMessagesDAL.getByThreadId error:", error);
      throw error;
    }
  }

  /**
   * Lấy message theo msg_id
   * @param {string} msg_id - Message ID
   * @returns {Promise<Object|null>} Message hoặc null
   */
  async getByMsgId(msg_id) {
    try {
      const message = await ZaloMessages.findOne({
        where: {
          msg_id: msg_id
        }
      });
      
      return message;
    } catch (error) {
      console.error("ZaloMessagesDAL.getByMsgId error:", error);
      throw error;
    }
  }


  /**
   * Lấy message theo msg_id
   * @param {string} msg_id - Message ID
   * @returns {Promise<Object|null>} Message hoặc null
   */
  async getByMsgIdAndIsSelf(msg_id, is_self) {
    try {
      const message = await ZaloMessages.findOne({
        where: {
          msg_id: msg_id,
          is_self: is_self
        }
      });
      
      return message;
    } catch (error) {
      console.error("ZaloMessagesDAL.getByMsgIdAndIsSelf error:", error);
      throw error;
    }
  }

  /**
   * Lấy messages theo uid_from
   * @param {number} odoo_request_id - Odoo request ID
   * @param {string} uid_from - User ID người gửi
   * @param {Object} options - Options (limit, offset)
   * @returns {Promise<Object>} Kết quả với pagination
   */
  async getByUidFrom(odoo_request_id, uid_from, options = {}) {
    try {
      const { limit = 50, offset = 0 } = options;
      
      const { count, rows } = await ZaloMessages.findAndCountAll({
        where: {
          odoo_request_id: odoo_request_id,
          uid_from: uid_from
        },
        order: [['created_at', 'DESC']],
        limit: limit,
        offset: offset
      });

      return {
        messages: rows,
        total: count,
        limit: limit,
        offset: offset
      };
    } catch (error) {
      console.error("ZaloMessagesDAL.getByUidFrom error:", error);
      throw error;
    }
  }

  /**
   * Lấy messages theo id_to
   * @param {number} odoo_request_id - Odoo request ID
   * @param {string} id_to - User ID người nhận
   * @param {Object} options - Options (limit, offset)
   * @returns {Promise<Object>} Kết quả với pagination
   */
  async getByIdTo(odoo_request_id, id_to, options = {}) {
    try {
      const { limit = 50, offset = 0 } = options;
      
      const { count, rows } = await ZaloMessages.findAndCountAll({
        where: {
          odoo_request_id: odoo_request_id,
          id_to: id_to
        },
        order: [['created_at', 'DESC']],
        limit: limit,
        offset: offset
      });

      return {
        messages: rows,
        total: count,
        limit: limit,
        offset: offset
      };
    } catch (error) {
      console.error("ZaloMessagesDAL.getByIdTo error:", error);
      throw error;
    }
  }

  /**
   * Lấy thống kê messages
   * @param {number} odoo_request_id - Odoo request ID (optional)
   * @returns {Promise<Object>} Thống kê
   */
  async getStats(odoo_request_id = null) {
    try {
      const where = odoo_request_id ? { odoo_request_id: odoo_request_id } : {};
      
      const [total, selfMessages, receivedMessages] = await Promise.all([
        ZaloMessages.count({ where }),
        ZaloMessages.count({ where: { ...where, is_self: true } }),
        ZaloMessages.count({ where: { ...where, is_self: false } })
      ]);
      
      return {
        total,
        selfMessages,
        receivedMessages
      };
    } catch (error) {
      console.error("ZaloMessagesDAL.getStats error:", error);
      throw error;
    }
  }

  /**
   * Lấy danh sách thread_ids
   * @param {number} odoo_request_id - Odoo request ID
   * @returns {Promise<Array>} Danh sách thread_ids
   */
  async getThreadIds(odoo_request_id) {
    try {
      const threads = await ZaloMessages.findAll({
        where: {
          odoo_request_id: odoo_request_id
        },
        attributes: ['thread_id'],
        group: ['thread_id'],
        order: [['thread_id', 'ASC']]
      });
      
      return threads.map(thread => thread.thread_id).filter(Boolean);
    } catch (error) {
      console.error("ZaloMessagesDAL.getThreadIds error:", error);
      throw error;
    }
  }

  /**
   * Xóa messages theo odoo_request_id
   * @param {number} odoo_request_id - Odoo request ID
   * @returns {Promise<number>} Số lượng messages đã xóa
   */
  async deleteByOdooRequestId(odoo_request_id) {
    try {
      const deletedRows = await ZaloMessages.destroy({
        where: {
          odoo_request_id: odoo_request_id
        }
      });
      
      return deletedRows;
    } catch (error) {
      console.error("ZaloMessagesDAL.deleteByOdooRequestId error:", error);
      throw error;
    }
  }

  /**
   * Xóa messages theo thread_id
   * @param {number} odoo_request_id - Odoo request ID
   * @param {string} thread_id - Thread ID
   * @returns {Promise<number>} Số lượng messages đã xóa
   */
  async deleteByThreadId(odoo_request_id, thread_id) {
    try {
      const deletedRows = await ZaloMessages.destroy({
        where: {
          odoo_request_id: odoo_request_id,
          thread_id: thread_id
        }
      });
      
      return deletedRows;
    } catch (error) {
      console.error("ZaloMessagesDAL.deleteByThreadId error:", error);
      throw error;
    }
  }

  /**
   * Xóa message theo ID
   * @param {number} messageId - Message ID
   * @returns {Promise<boolean>} True nếu xóa thành công
   */
  async deleteById(messageId) {
    try {
      const deletedRows = await ZaloMessages.destroy({
        where: {
          id: messageId
        }
      });
      
      return deletedRows > 0;
    } catch (error) {
      console.error("ZaloMessagesDAL.deleteById error:", error);
      throw error;
    }
  }

  /**
   * Lấy tất cả messages của một user (cả tin nhắn gửi và nhận)
   * @param {number} odoo_request_id - Odoo request ID
   * @param {string} user_id - Zalo user ID
   * @param {Object} options - Options (limit, offset)
   * @returns {Promise<Object>} Kết quả với pagination
   */
  async getByUserId(odoo_request_id, user_id, options = {}) {
    try {
      const { limit = 1000, offset = 0 } = options;
      
      const { count, rows } = await ZaloMessages.findAndCountAll({
        where: {
          odoo_request_id: odoo_request_id,
          [Op.or]: [
            { uid_from: user_id },
            { id_to: user_id }
          ]
        },
        order: [['created_at', 'DESC']],
        limit: limit,
        offset: offset
      });

      return {
        messages: rows,
        total: count,
        limit: limit,
        offset: offset
      };
    } catch (error) {
      console.error("ZaloMessagesDAL.getByUserId error:", error);
      throw error;
    }
  }

  /**
   * Lấy messages theo thread_id với filter theo user_id và odoo_request_id
   * Logic: Join với zalo_login_success_actions để lọc theo user_id và odoo_request_id,
   * sau đó lấy messages từ zalo_messages dựa vào zalo_login_success_actions_id và thread_id
   * @param {number} odoo_request_id - Odoo request ID
   * @param {string} user_id - Zalo user ID
   * @param {string} thread_id - Thread ID
   * @param {Object} options - Options (limit, offset)
   * @returns {Promise<Object>} Kết quả với pagination
   */
  async getMessagesByThreadId(odoo_request_id, user_id, thread_id, options = {}) {
    try {
      const { limit = 1000, offset = 0 } = options;
      
      // Lấy messages với join zalo_login_success_actions để lọc theo user_id và odoo_request_id
      const messages = await sequelize.query(`
        SELECT zm.*
        FROM zalo_messages zm
        INNER JOIN zalo_login_success_actions zlsa 
          ON zm.zalo_login_success_actions_id = zlsa.id
        WHERE zlsa.user_id = :user_id
          AND zlsa.odoo_request_id = :odoo_request_id
          AND zm.thread_id = :thread_id
        ORDER BY zm.created_at DESC
        LIMIT :limit OFFSET :offset
      `, {
        replacements: { 
          odoo_request_id: odoo_request_id,
          user_id: user_id,
          thread_id: thread_id,
          limit: limit,
          offset: offset
        },
        type: sequelize.QueryTypes.SELECT,
      });

      // Lấy tổng số messages (không có limit/offset)
      const [totalResult] = await sequelize.query(`
        SELECT COUNT(*) AS total
        FROM zalo_messages zm
        INNER JOIN zalo_login_success_actions zlsa 
          ON zm.zalo_login_success_actions_id = zlsa.id
        WHERE zlsa.user_id = :user_id
          AND zlsa.odoo_request_id = :odoo_request_id
          AND zm.thread_id = :thread_id
      `, {
        replacements: { 
          odoo_request_id: odoo_request_id,
          user_id: user_id,
          thread_id: thread_id
        },
        type: sequelize.QueryTypes.SELECT,
      });

      const total = totalResult?.total || 0;

      return {
        messages: messages,
        total: parseInt(total),
        limit: limit,
        offset: offset
      };
    } catch (error) {
      console.error("ZaloMessagesDAL.getMessagesByThreadId error:", error);
      throw error;
    }
  }

  /**
   * Lấy danh sách threads của một user với thông tin chi tiết
   * Logic: Tìm tất cả zalo_login_success_actions của user_id trong odoo_request_id,
   * sau đó lấy threads từ zalo_messages dựa vào zalo_login_success_actions_id
   * @param {number} odoo_request_id - Odoo request ID
   * @param {string} user_id - Zalo user ID
   * @param {Object} options - Options (limit, offset)
   * @returns {Promise<Object>} Kết quả với pagination
   */
  async getThreadsByUserId(odoo_request_id, user_id, options = {}) {
    try {
      const { limit = 50, offset = 0 } = options;
      
      // Bước 1 & 2: Lấy threads từ zalo_messages dựa vào zalo_login_success_actions_id
      // Join với zalo_login_success_actions để lọc theo user_id và odoo_request_id
      const threads = await sequelize.query(`
        SELECT 
          zm.thread_id,
          COUNT(*) AS message_count,
          MAX(zm.created_at) AS last_message_at,
          MIN(zm.created_at) AS first_message_at,
          (
            SELECT content 
            FROM zalo_messages zm2
            INNER JOIN zalo_login_success_actions zlsa2 
              ON zm2.zalo_login_success_actions_id = zlsa2.id
            WHERE zm2.thread_id = zm.thread_id 
              AND zlsa2.user_id = :user_id
              AND zlsa2.odoo_request_id = :odoo_request_id
              AND zm2.thread_id IS NOT NULL
            ORDER BY zm2.created_at DESC 
            LIMIT 1
          ) AS last_message_content,
          (
            SELECT uid_from
            FROM zalo_messages zm2
            INNER JOIN zalo_login_success_actions zlsa2 
              ON zm2.zalo_login_success_actions_id = zlsa2.id
            WHERE zm2.thread_id = zm.thread_id 
              AND zlsa2.user_id = :user_id
              AND zlsa2.odoo_request_id = :odoo_request_id
              AND zm2.thread_id IS NOT NULL
            ORDER BY zm2.created_at DESC 
            LIMIT 1
          ) AS uid_from,
          (
            SELECT msg_type
            FROM zalo_messages zm2
            INNER JOIN zalo_login_success_actions zlsa2 
              ON zm2.zalo_login_success_actions_id = zlsa2.id
            WHERE zm2.thread_id = zm.thread_id 
              AND zlsa2.user_id = :user_id
              AND zlsa2.odoo_request_id = :odoo_request_id
              AND zm2.thread_id IS NOT NULL
            ORDER BY zm2.created_at DESC 
            LIMIT 1
          ) AS last_message_type,
          (
            SELECT message_class
            FROM zalo_messages zm2
            INNER JOIN zalo_login_success_actions zlsa2 
              ON zm2.zalo_login_success_actions_id = zlsa2.id
            WHERE zm2.thread_id = zm.thread_id 
              AND zlsa2.user_id = :user_id
              AND zlsa2.odoo_request_id = :odoo_request_id
              AND zm2.thread_id IS NOT NULL
            ORDER BY zm2.created_at DESC 
            LIMIT 1
          ) AS message_class,
          (
            SELECT zm2.d_name 
            FROM zalo_messages zm2
            INNER JOIN zalo_login_success_actions zlsa2 
              ON zm2.zalo_login_success_actions_id = zlsa2.id
            WHERE zm2.thread_id = zm.thread_id 
              AND zlsa2.user_id = :user_id
              AND zlsa2.odoo_request_id = :odoo_request_id
              AND zm2.d_name IS NOT NULL
              AND zm2.thread_id IS NOT NULL
            ORDER BY zm2.created_at DESC 
            LIMIT 1
          ) AS last_message_sender_name,
          (
            SELECT COUNT(*)
            FROM zalo_messages zm3
            INNER JOIN zalo_login_success_actions zlsa3 
              ON zm3.zalo_login_success_actions_id = zlsa3.id
            WHERE zm3.thread_id = zm.thread_id 
              AND zlsa3.user_id = :user_id
              AND zlsa3.odoo_request_id = :odoo_request_id
              AND zm3.is_self = false
              AND zm3.read_at IS NULL
          ) AS unread_count
        FROM zalo_messages zm
        INNER JOIN zalo_login_success_actions zlsa 
          ON zm.zalo_login_success_actions_id = zlsa.id
        WHERE zlsa.user_id = :user_id
          AND zlsa.odoo_request_id = :odoo_request_id
          AND zm.thread_id IS NOT NULL
        GROUP BY zm.thread_id
        ORDER BY last_message_at DESC
        LIMIT :limit OFFSET :offset
      `, {
        replacements: { 
          odoo_request_id: odoo_request_id,
          user_id: user_id,
          limit: limit,
          offset: offset
        },
        type: sequelize.QueryTypes.SELECT,
      });

      // Lấy tổng số threads (không có limit/offset)
      const [totalResult] = await sequelize.query(`
        SELECT COUNT(DISTINCT zm.thread_id) AS total
        FROM zalo_messages zm
        INNER JOIN zalo_login_success_actions zlsa 
          ON zm.zalo_login_success_actions_id = zlsa.id
        WHERE zlsa.user_id = :user_id
          AND zlsa.odoo_request_id = :odoo_request_id
          AND zlsa.is_revoked = FALSE
          AND zm.thread_id IS NOT NULL
      `, {
        replacements: { 
          odoo_request_id: odoo_request_id,
          user_id: user_id
        },
        type: sequelize.QueryTypes.SELECT,
      });

      const total = totalResult?.total || 0;

      // Parse unread_count thành integer cho mỗi thread
      const threadsWithParsedCount = threads.map(thread => ({
        ...thread,
        unread_count: parseInt(thread.unread_count || 0),
        message_count: parseInt(thread.message_count || 0)
      }));

      return {
        threads: threadsWithParsedCount,
        total: parseInt(total),
        limit: limit,
        offset: offset
      };
    } catch (error) {
      console.error("ZaloMessagesDAL.getThreadsByUserId error:", error);
      throw error;
    }
  }

  /**
   * Lấy thông tin cơ bản của một thread theo thread_id
   * @param {number} odoo_request_id - Odoo request ID
   * @param {string} user_id - Zalo user ID
   * @param {string} thread_id - Thread ID
   * @returns {Promise<Object|null>} Thông tin thread hoặc null nếu không tìm thấy
   */
  async getThreadById(odoo_request_id, user_id, thread_id) {
    try {
      const [thread] = await sequelize.query(`
        SELECT 
          zm.thread_id,
          COUNT(*) AS message_count,
          MAX(zm.created_at) AS last_message_at,
          MIN(zm.created_at) AS first_message_at,
          (
            SELECT content 
            FROM zalo_messages zm2
            INNER JOIN zalo_login_success_actions zlsa2 
              ON zm2.zalo_login_success_actions_id = zlsa2.id
            WHERE zm2.thread_id = :thread_id 
              AND zlsa2.user_id = :user_id
              AND zlsa2.odoo_request_id = :odoo_request_id
              AND zm2.thread_id IS NOT NULL
            ORDER BY zm2.created_at DESC 
            LIMIT 1
          ) AS last_message_content,
          (
            SELECT uid_from
            FROM zalo_messages zm2
            INNER JOIN zalo_login_success_actions zlsa2 
              ON zm2.zalo_login_success_actions_id = zlsa2.id
            WHERE zm2.thread_id = :thread_id 
              AND zlsa2.user_id = :user_id
              AND zlsa2.odoo_request_id = :odoo_request_id
              AND zm2.thread_id IS NOT NULL
            ORDER BY zm2.created_at DESC 
            LIMIT 1
          ) AS uid_from,
          (
            SELECT msg_type
            FROM zalo_messages zm2
            INNER JOIN zalo_login_success_actions zlsa2 
              ON zm2.zalo_login_success_actions_id = zlsa2.id
            WHERE zm2.thread_id = :thread_id 
              AND zlsa2.user_id = :user_id
              AND zlsa2.odoo_request_id = :odoo_request_id
              AND zm2.thread_id IS NOT NULL
            ORDER BY zm2.created_at DESC 
            LIMIT 1
          ) AS last_message_type,
          (
            SELECT message_class
            FROM zalo_messages zm2
            INNER JOIN zalo_login_success_actions zlsa2 
              ON zm2.zalo_login_success_actions_id = zlsa2.id
            WHERE zm2.thread_id = :thread_id 
              AND zlsa2.user_id = :user_id
              AND zlsa2.odoo_request_id = :odoo_request_id
              AND zm2.thread_id IS NOT NULL
            ORDER BY zm2.created_at DESC 
            LIMIT 1
          ) AS message_class,
          (
            SELECT zm2.d_name 
            FROM zalo_messages zm2
            INNER JOIN zalo_login_success_actions zlsa2 
              ON zm2.zalo_login_success_actions_id = zlsa2.id
            WHERE zm2.thread_id = :thread_id 
              AND zlsa2.user_id = :user_id
              AND zlsa2.odoo_request_id = :odoo_request_id
              AND zm2.d_name IS NOT NULL
              AND zm2.thread_id IS NOT NULL
            ORDER BY zm2.created_at DESC 
            LIMIT 1
          ) AS last_message_sender_name
        FROM zalo_messages zm
        INNER JOIN zalo_login_success_actions zlsa 
          ON zm.zalo_login_success_actions_id = zlsa.id
        WHERE zlsa.user_id = :user_id
          AND zlsa.odoo_request_id = :odoo_request_id
          AND zm.thread_id = :thread_id
          AND zm.thread_id IS NOT NULL
        GROUP BY zm.thread_id
        LIMIT 1
      `, {
        replacements: { 
          odoo_request_id: odoo_request_id,
          user_id: user_id,
          thread_id: thread_id
        },
        type: sequelize.QueryTypes.SELECT,
      });

      return thread || null;
    } catch (error) {
      console.error("ZaloMessagesDAL.getThreadById error:", error);
      throw error;
    }
  }

  /**
   * Lấy last message của một user_id trong tất cả threads
   * @param {number} odoo_request_id - Odoo request ID
   * @param {string} user_id - Zalo user ID
   * @returns {Promise<Object|null>} Last message hoặc null
   */
  async getLastMessageByUserId(odoo_request_id, user_id) {
    try {
      const [result] = await sequelize.query(`
        SELECT 
          zm.id,
          zm.msg_id,
          zm.msg_type,
          zm.content,
          zm.d_name,
          zm.uid_from,
          zm.is_self,
          zm.thread_id,
          zm.created_at,
          zm.updated_at
        FROM zalo_messages zm
        INNER JOIN zalo_login_success_actions zlsa 
          ON zm.zalo_login_success_actions_id = zlsa.id
        WHERE zlsa.user_id = :user_id
          AND zlsa.odoo_request_id = :odoo_request_id
          AND zm.thread_id IS NOT NULL
        ORDER BY zm.created_at DESC 
        LIMIT 1
      `, {
        replacements: { 
          odoo_request_id: odoo_request_id,
          user_id: user_id
        },
        type: sequelize.QueryTypes.SELECT,
      });

      return result || null;
    } catch (error) {
      console.error("ZaloMessagesDAL.getLastMessageByUserId error:", error);
      throw error;
    }
  }

  /**
   * Tạo message tạm với msg_id (trước khi nhận được từ Zalo)
   * @param {Object} messageData - Dữ liệu message tạm
   * @returns {Promise<Object>} Message đã tạo
   */
  async createTemporaryMessage(messageData) {
    try {
      const message = await ZaloMessages.create(messageData);
      return message;
    } catch (error) {
      console.error("ZaloMessagesDAL.createTemporaryMessage error:", error);
      throw error;
    }
  }

  /**
   * Cập nhật message theo msg_id
   * @param {string} msg_id - Message ID
   * @param {Object} updateData - Dữ liệu cần cập nhật
   * @returns {Promise<Object|null>} Message đã cập nhật hoặc null nếu không tìm thấy
   */
  async updateById(id, updateData) {
    try {
      const [updatedCount, updatedMessages] = await ZaloMessages.update(
        updateData,
        {
          where: {
            id: id
          },
          returning: true
        }
      );

      if (updatedCount === 0) {
        return null;
      }

      return updatedMessages[0];
    } catch (error) {
      console.error("ZaloMessagesDAL.updateById error:", error);
      throw error;
    }
  }

  /**
   * Cập nhật read_at cho các messages
   * @param {Array<number>} message_ids - Mảng message IDs
   * @returns {Promise<number>} Số lượng messages đã cập nhật
   */
  async updateReadAt(message_ids) {
    try {
      if (!Array.isArray(message_ids) || message_ids.length === 0) {
        return 0;
      }

      // Chỉ cập nhật read_at cho các tin nhắn từ người khác (is_self = false)
      const [updatedCount] = await ZaloMessages.update(
        {
          read_at: new Date()
        },
        {
          where: {
            id: {
              [Op.in]: message_ids
            },
            is_self: false,
            read_at: null // Chỉ cập nhật những tin nhắn chưa đọc
          }
        }
      );

      return updatedCount;
    } catch (error) {
      console.error("ZaloMessagesDAL.updateReadAt error:", error);
      throw error;
    }
  }

  /**
   * Cập nhật read_at cho tất cả messages chưa đọc trong một thread
   * @param {number} odoo_request_id - Odoo request ID
   * @param {string} user_id - Zalo CN User ID
   * @param {string} thread_id - Thread ID
   * @returns {Promise<number>} Số lượng messages đã cập nhật
   */
  async updateReadAtByThread(odoo_request_id, user_id, thread_id) {
    try {
      // Lấy danh sách zalo_login_success_actions_id trước
      const loginActions = await sequelize.query(`
        SELECT id 
        FROM zalo_login_success_actions 
        WHERE user_id = :user_id 
          AND odoo_request_id = :odoo_request_id
      `, {
        replacements: {
          odoo_request_id: odoo_request_id,
          user_id: user_id
        },
        type: sequelize.QueryTypes.SELECT,
      });

      if (loginActions.length === 0) {
        return 0;
      }

      const loginActionIds = loginActions.map(a => a.id);

      // Cập nhật read_at
      const [updatedCount] = await ZaloMessages.update(
        {
          read_at: new Date()
        },
        {
          where: {
            zalo_login_success_actions_id: {
              [Op.in]: loginActionIds
            },
            thread_id: thread_id,
            is_self: false,
            read_at: null
          }
        }
      );

      return updatedCount;
    } catch (error) {
      console.error("ZaloMessagesDAL.updateReadAtByThread error:", error);
      throw error;
    }
  }

  /**
   * Đếm số tin nhắn chưa đọc của một user
   * @param {number} odoo_request_id - Odoo request ID
   * @param {string} user_id - Zalo CN User ID
   * @returns {Promise<number>} Số lượng tin nhắn chưa đọc
   */
  async getUnreadCountByUserId(odoo_request_id, user_id) {
    try {
      const [result] = await sequelize.query(`
        SELECT COUNT(*) as unread_count
        FROM zalo_messages zm
        INNER JOIN zalo_login_success_actions zlsa 
          ON zm.zalo_login_success_actions_id = zlsa.id
        WHERE zlsa.user_id = :user_id
          AND zlsa.odoo_request_id = :odoo_request_id
          AND zm.is_self = false
          AND zm.read_at IS NULL
      `, {
        replacements: {
          odoo_request_id: odoo_request_id,
          user_id: user_id
        },
        type: sequelize.QueryTypes.SELECT,
      });

      return parseInt(result?.unread_count || 0);
    } catch (error) {
      console.error("ZaloMessagesDAL.getUnreadCountByUserId error:", error);
      throw error;
    }
  }
}

module.exports = new ZaloMessagesDAL();
