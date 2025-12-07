const { ZaloUserInfoActions } = require("../models");

class ZaloUserInfoActionsDAL {
  /**
   * Tạo user info action mới
   * @param {Object} actionData - Dữ liệu action
   * @returns {Promise<Object>} Action đã tạo
   */
  async create(actionData) {
    try {
      const action = await ZaloUserInfoActions.create(actionData);
      return action;
    } catch (error) {
      console.error("ZaloUserInfoActionsDAL.create error:", error);
      throw error;
    }
  }

  /**
   * Lấy user info action theo ID
   * @param {number} id - Action ID
   * @returns {Promise<Object|null>} Action hoặc null
   */
  async getById(id) {
    try {
      const action = await ZaloUserInfoActions.findByPk(id);
      return action;
    } catch (error) {
      console.error("ZaloUserInfoActionsDAL.getById error:", error);
      throw error;
    }
  }

  /**
   * Lấy user info action theo odoo_request_id (latest)
   * @param {number} odoo_request_id - Odoo request ID
   * @returns {Promise<Object|null>} Action hoặc null
   */
  async getLatestByOdooRequestId(odoo_request_id) {
    try {
      const action = await ZaloUserInfoActions.findOne({
        where: {
          odoo_request_id: odoo_request_id
        },
        order: [['created_at', 'DESC']]
      });
      return action;
    } catch (error) {
      console.error("ZaloUserInfoActionsDAL.getLatestByOdooRequestId error:", error);
      throw error;
    }
  }

  /**
   * Lấy user info actions theo odoo_request_id với pagination
   * @param {number} odoo_request_id - Odoo request ID
   * @param {Object} options - Options (limit, offset)
   * @returns {Promise<Object>} Kết quả với pagination
   */
  async getByOdooRequestId(odoo_request_id, options = {}) {
    try {
      const { limit = 50, offset = 0 } = options;
      
      const { count, rows } = await ZaloUserInfoActions.findAndCountAll({
        where: {
          odoo_request_id: odoo_request_id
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
      console.error("ZaloUserInfoActionsDAL.getByOdooRequestId error:", error);
      throw error;
    }
  }

  /**
   * Lấy user info action theo zalo_qr_code_action_id (latest)
   * @param {number} zalo_qr_code_action_id - Zalo QR code action ID
   * @returns {Promise<Object|null>} Action hoặc null
   */
  async getByZaloQrCodeActionId(zalo_qr_code_action_id) {
    try {
      const action = await ZaloUserInfoActions.findOne({
        where: {
          zalo_qr_code_action_id: zalo_qr_code_action_id
        },
        order: [['created_at', 'DESC']]
      });
      return action;
    } catch (error) {
      console.error("ZaloUserInfoActionsDAL.getByZaloQrCodeActionId error:", error);
      throw error;
    }
  }
}

module.exports = new ZaloUserInfoActionsDAL();

