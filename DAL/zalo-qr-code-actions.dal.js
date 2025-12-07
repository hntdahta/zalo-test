const { ZaloQrCodeActions } = require("../models");

class ZaloQrCodeActionsDAL {
  /**
   * Tạo QR code action mới
   * @param {Object} actionData - Dữ liệu action
   * @returns {Promise<Object>} Action đã tạo
   */
  async create(actionData) {
    try {
      const action = await ZaloQrCodeActions.create(actionData);
      return action;
    } catch (error) {
      console.error("ZaloQrCodeActionsDAL.create error:", error);
      throw error;
    }
  }

  /**
   * Lấy QR code action theo ID
   * @param {number} id - Action ID
   * @returns {Promise<Object|null>} Action hoặc null
   */
  async getById(id) {
    try {
      const action = await ZaloQrCodeActions.findByPk(id);
      return action;
    } catch (error) {
      console.error("ZaloQrCodeActionsDAL.getById error:", error);
      throw error;
    }
  }

  /**
   * Lấy QR code action theo odoo_request_id (latest)
   * @param {number} odoo_request_id - Odoo request ID
   * @returns {Promise<Object|null>} Action hoặc null
   */
  async getLatestByOdooRequestId(odoo_request_id) {
    try {
      const action = await ZaloQrCodeActions.findOne({
        where: {
          odoo_request_id: odoo_request_id
        },
        order: [['created_at', 'DESC']]
      });
      return action;
    } catch (error) {
      console.error("ZaloQrCodeActionsDAL.getLatestByOdooRequestId error:", error);
      throw error;
    }
  }

  /**
   * Lấy QR code actions theo odoo_request_id với pagination
   * @param {number} odoo_request_id - Odoo request ID
   * @param {Object} options - Options (limit, offset)
   * @returns {Promise<Object>} Kết quả với pagination
   */
  async getByOdooRequestId(odoo_request_id, options = {}) {
    try {
      const { limit = 50, offset = 0 } = options;
      
      const { count, rows } = await ZaloQrCodeActions.findAndCountAll({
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
      console.error("ZaloQrCodeActionsDAL.getByOdooRequestId error:", error);
      throw error;
    }
  }
}

module.exports = new ZaloQrCodeActionsDAL();

