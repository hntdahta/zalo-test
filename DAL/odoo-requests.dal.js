const { OdooRequests } = require("../models");

class OdooRequestsDAL {
  /**
   * Tạo request mới
   * @param {Object} requestData - Dữ liệu request
   * @returns {Promise<Object>} Request đã tạo
   */
  async create(requestData) {
    try {
      const request = await OdooRequests.create(requestData);
      return request;
    } catch (error) {
      console.error("OdooRequestsDAL.create error:", error);
      throw error;
    }
  }

  /**
   * Lấy request theo ID
   * @param {number} id - Request ID
   * @returns {Promise<Object|null>} Request hoặc null
   */
  async getById(id) {
    try {
      const request = await OdooRequests.findByPk(id);
      return request;
    } catch (error) {
      console.error("OdooRequestsDAL.getById error:", error);
      throw error;
    }
  }

  /**
   * Lấy request theo odoo_id (latest)
   * @param {string} odoo_id - Odoo ID
   * @returns {Promise<Object|null>} Request hoặc null
   */
  async getLatestByOdooId(odoo_id) {
    try {
      const request = await OdooRequests.findOne({
        where: {
          odoo_id: odoo_id
        },
        order: [['created_at', 'DESC']]
      });
      return request;
    } catch (error) {
      console.error("OdooRequestsDAL.getLatestByOdooId error:", error);
      throw error;
    }
  }

  /**
   * Lấy requests theo odoo_id với pagination
   * @param {string} odoo_id - Odoo ID
   * @param {Object} options - Options (limit, offset)
   * @returns {Promise<Object>} Kết quả với pagination
   */
  async getByOdooId(odoo_id) {
    try {
      const odooRequest = await OdooRequests.findOne({
        where: {
          odoo_id: odoo_id
        },
      });

      return odooRequest;
    } catch (error) {
      console.error("OdooRequestsDAL.getByOdooId error:", error);
      throw error;
    }
  }

  /**
   * Tìm hoặc tạo request theo odoo_id (vì odoo_id là unique)
   * @param {string} odoo_id - Odoo ID
   * @param {Object} requestData - Dữ liệu request (ip, domain)
   * @returns {Promise<Object>} Request (existing hoặc newly created)
   */
  async findOrCreateByOdooId(odoo_id, requestData = {}) {
    try {
      const [request, created] = await OdooRequests.findOrCreate({
        where: {
          odoo_id: odoo_id
        },
        defaults: {
          odoo_id: odoo_id,
          ip: requestData.ip || null,
          domain: requestData.domain || null
        }
      });

      // Nếu record đã tồn tại, update ip và domain nếu có thay đổi
      if (!created && (requestData.ip || requestData.domain)) {
        const updateData = {};
        if (requestData.ip) updateData.ip = requestData.ip;
        if (requestData.domain) updateData.domain = requestData.domain;
        
        if (Object.keys(updateData).length > 0) {
          await request.update(updateData);
          await request.reload();
        }
      }

      return request;
    } catch (error) {
      console.error("OdooRequestsDAL.findOrCreateByOdooId error:", error);
      throw error;
    }
  }
}

module.exports = new OdooRequestsDAL();

