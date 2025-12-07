const { ZaloLoginSuccessActions, sequelize } = require("../models");
const { Op } = require("sequelize");

class ZaloLoginSuccessActionsDAL {
  /**
   * Tạo login success action mới
   * @param {Object} actionData - Dữ liệu action
   * @returns {Promise<Object>} Action đã tạo
   */
  async create(actionData) {
    try {
      const action = await ZaloLoginSuccessActions.create(actionData);
      return action;
    } catch (error) {
      console.error("ZaloLoginSuccessActionsDAL.create error:", error);
      throw error;
    }
  }

  /**
   * Lấy login success action theo ID
   * @param {number} id - Action ID
   * @returns {Promise<Object|null>} Action hoặc null
   */
  async getById(id) {
    try {
      const action = await ZaloLoginSuccessActions.findByPk(id);
      return action;
    } catch (error) {
      console.error("ZaloLoginSuccessActionsDAL.getById error:", error);
      throw error;
    }
  }

  /**
   * Lấy login success action theo odoo_request_id (latest)
   * @param {number} odoo_request_id - Odoo request ID
   * @returns {Promise<Object|null>} Action hoặc null
   */
  async getLatestByOdooRequestId(odoo_request_id) {
    try {
      const action = await ZaloLoginSuccessActions.findOne({
        where: {
          odoo_request_id: odoo_request_id
        },
        order: [['created_at', 'DESC']]
      });
      return action;
    } catch (error) {
      console.error("ZaloLoginSuccessActionsDAL.getLatestByOdooRequestId error:", error);
      throw error;
    }
  }

  /**
   * Lấy login success action theo user_id (latest)
   * @param {string} user_id - Zalo user ID
   * @returns {Promise<Object|null>} Action hoặc null
   */
  async getLatestByUserId(user_id) {
    try {
      const action = await ZaloLoginSuccessActions.findOne({
        where: {
          user_id: user_id
        },
        order: [['created_at', 'DESC']]
      });
      return action;
    } catch (error) {
      console.error("ZaloLoginSuccessActionsDAL.getLatestByUserId error:", error);
      throw error;
    }
  }

  /**
   * Lấy login success actions theo odoo_request_id với distinct user_id
   * Chỉ lấy record mới nhất cho mỗi user_id
   * Chỉ lấy các records chưa bị xóa (deleted_at IS NULL)
   * @param {number} odoo_request_id - Odoo request ID
   * @returns {Promise<Object>} Kết quả với actions (đã distinct theo user_id)
   */
  async getByOdooRequestId(odoo_request_id) {
    try {
      // Lấy tất cả records, sắp xếp theo created_at DESC (mới nhất trước)
      // Chỉ lấy các records chưa bị xóa (deleted_at IS NULL)
      const actions = await sequelize.query(`
SELECT DISTINCT ON (zlsa.user_id) zlsa.*, zuia.avatar AS avatar, zuia.display_name AS display_name,
 	CASE 
    	WHEN zlsa.is_revoked = TRUE THEN FALSE 
    ELSE TRUE 
  END AS is_active
FROM zalo_login_success_actions zlsa
LEFT JOIN zalo_user_info_actions zuia ON zuia.zalo_qr_code_action_id = zlsa.zalo_qr_code_action_id
WHERE zlsa.odoo_request_id = :odoo_request_id
  AND zlsa.deleted_at IS NULL
ORDER BY zlsa.user_id, zlsa.created_at DESC
      `, {
        replacements: { odoo_request_id: odoo_request_id },
        type: sequelize.QueryTypes.SELECT,
      });
      return actions;

    } catch (error) {
      console.error("ZaloLoginSuccessActionsDAL.getByOdooRequestId error:", error);
      throw error;
    }
  }

  /**
   * Lấy login success actions theo user_id với pagination
   * @param {string} user_id - Zalo user ID
   * @param {Object} options - Options (limit, offset)
   * @returns {Promise<Object>} Kết quả với pagination
   */
  async getByUserId(user_id, options = {}) {
    try {
      const { limit = 50, offset = 0 } = options;
      
      const { count, rows } = await ZaloLoginSuccessActions.findAndCountAll({
        where: {
          user_id: user_id
        },
        order: [['created_at', 'DESC']],
        limit: limit,
        offset: offset
      });

      return {
        actions: rows,
        total: count,
        limit: limit,
        offset: offset
      };
    } catch (error) {
      console.error("ZaloLoginSuccessActionsDAL.getByUserId error:", error);
      throw error;
    }
  }

  /**
   * Lấy tất cả login success actions có đầy đủ cookie, imei, user_agent để khởi tạo phiên
   * Lấy latest action cho mỗi user_id (nếu có) hoặc odoo_request_id
   * Chỉ lấy các phiên chưa bị revoked (is_revoked = false)
   * @returns {Promise<Array>} Mảng các login success actions
   */
  async getAllValidSessions() {
    try {
      // Lấy tất cả actions có đầy đủ cookie, imei, user_agent và chưa bị revoked
      const allActions = await ZaloLoginSuccessActions.findAll({
        where: {
          cookie: { [Op.ne]: null },
          imei: { [Op.ne]: null },
          user_agent: { [Op.ne]: null },
          is_revoked: false
        },
        order: [['created_at', 'DESC']]
      });

      // Loại bỏ trùng lặp - giữ lại latest cho mỗi user_id hoặc odoo_request_id
      const uniqueSessions = new Map();
      
      for (const action of allActions) {
        const key = action.user_id || `odoo_${action.odoo_request_id}`;
        
        // Nếu chưa có hoặc action này mới hơn, thì giữ lại
        if (!uniqueSessions.has(key) || 
            new Date(action.created_at) > new Date(uniqueSessions.get(key).created_at)) {
          uniqueSessions.set(key, action);
        }
      }

      return Array.from(uniqueSessions.values());
    } catch (error) {
      console.error("ZaloLoginSuccessActionsDAL.getAllValidSessions error:", error);
      throw error;
    }
  }

  /**
   * Revoke tất cả các login success actions cũ của cùng một user_id
   * Đánh dấu is_revoked = true cho tất cả records cũ (trừ record mới nhất nếu excludeCurrentId được truyền)
   * @param {string} user_id - Zalo user ID
   * @param {number|null} excludeCurrentId - ID của record hiện tại cần giữ lại (không revoke)
   * @returns {Promise<number>} Số lượng records đã được revoked
   */
  async revokePreviousSessionsByUserId(user_id, excludeCurrentId = null) {
    try {
      if (!user_id) {
        console.warn("ZaloLoginSuccessActionsDAL.revokePreviousSessionsByUserId: user_id is required");
        return 0;
      }

      const whereCondition = {
        user_id: user_id,
        is_revoked: false
      };

      // Nếu có excludeCurrentId, loại trừ record hiện tại
      if (excludeCurrentId) {
        whereCondition.id = { [Op.ne]: excludeCurrentId };
      }

      const [updatedCount] = await ZaloLoginSuccessActions.update(
        { is_revoked: true },
        { where: whereCondition }
      );

      if (updatedCount > 0) {
        console.log(`✅ Đã revoke ${updatedCount} phiên cũ của user_id: ${user_id}`);
      }

      return updatedCount;
    } catch (error) {
      console.error("ZaloLoginSuccessActionsDAL.revokePreviousSessionsByUserId error:", error);
      throw error;
    }
  }

  /**
   * Revoke một login success action cụ thể (đánh dấu is_revoked = true)
   * @param {number} loginActionId - Login action ID cần revoke
   * @returns {Promise<boolean>} True nếu revoke thành công
   */
  async revokeSession(loginActionId) {
    try {
      const [updatedCount] = await ZaloLoginSuccessActions.update(
        { is_revoked: true },
        { where: { id: loginActionId } }
      );

      return updatedCount > 0;
    } catch (error) {
      console.error("ZaloLoginSuccessActionsDAL.revokeSession error:", error);
      throw error;
    }
  }

  /**
   * Soft delete tất cả login success actions theo user_id
   * Update deleted_at = CURRENT_TIMESTAMP cho tất cả records có user_id đó
   * @param {string} user_id - Zalo user ID
   * @returns {Promise<number>} Số lượng records đã được soft delete
   */
  async softDeleteByUserId(user_id) {
    try {
      if (!user_id) {
        console.warn("ZaloLoginSuccessActionsDAL.softDeleteByUserId: user_id is required");
        return 0;
      }

      const [updatedCount] = await ZaloLoginSuccessActions.update(
        { deleted_at: sequelize.literal('CURRENT_TIMESTAMP') },
        { 
          where: { 
            user_id: user_id,
            deleted_at: null // Chỉ update các records chưa bị xóa
          } 
        }
      );

      if (updatedCount > 0) {
        console.log(`✅ Đã soft delete ${updatedCount} records của user_id: ${user_id}`);
      }

      return updatedCount;
    } catch (error) {
      console.error("ZaloLoginSuccessActionsDAL.softDeleteByUserId error:", error);
      throw error;
    }
  }

  /**
   * Lấy login success action theo zalo_qr_code_action_id (latest)
   * @param {number} zalo_qr_code_action_id - Zalo QR code action ID
   * @returns {Promise<Object|null>} Action hoặc null
   */
  async getByZaloQrCodeActionId(zalo_qr_code_action_id) {
    try {
      const action = await ZaloLoginSuccessActions.findOne({
        where: {
          zalo_qr_code_action_id: zalo_qr_code_action_id,
          deleted_at: null // Chỉ lấy records chưa bị xóa
        },
        order: [['created_at', 'DESC']]
      });
      return action;
    } catch (error) {
      console.error("ZaloLoginSuccessActionsDAL.getByZaloQrCodeActionId error:", error);
      throw error;
    }
  }
}

module.exports = new ZaloLoginSuccessActionsDAL();

