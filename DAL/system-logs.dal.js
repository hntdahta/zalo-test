"use strict"

const db = require("../models")
const SystemLogs = db.SystemLogs
const { Op } = require("sequelize")

class SystemLogsDAL {
  /**
   * Extract thông tin từ error stack trace
   * @param {Error} error - Error object
   * @param {Object} context - Context data (có thể có functionName)
   * @param {string} defaultFilePath - File path mặc định nếu không extract được
   * @returns {Object} Object chứa file_path, line_number, function_name
   */
  extractErrorInfo(error, context = {}, defaultFilePath = null) {
    const stackLines = error.stack ? error.stack.split('\n') : [];
    const firstStackLine = stackLines.length > 1 ? stackLines[1] : '';
    
    // Extract file path and line number from stack trace
    let filePath = null;
    let lineNumber = null;
    if (firstStackLine) {
      const match = firstStackLine.match(/\((.+):(\d+):(\d+)\)/);
      if (match) {
        filePath = match[1];
        lineNumber = parseInt(match[2]);
      }
    }
    
    // If file path not found, use default or current file
    if (!filePath) {
      filePath = defaultFilePath || null;
    }
    
    // Get function name from context or stack trace
    let functionName = context.functionName || null;
    if (!functionName && firstStackLine) {
      // Try to extract from stack trace: "at FunctionName" or "at ClassName.methodName"
      const funcMatch = firstStackLine.match(/at\s+(?:(\w+)\.)?(\w+)/);
      if (funcMatch) {
        // If has class name, use method name; otherwise use function name
        functionName = funcMatch[2] || funcMatch[1];
      }
    }
    
    return {
      file_path: filePath,
      line_number: lineNumber,
      function_name: functionName
    };
  }

  /**
   * Tạo error log với tự động extract thông tin từ stack trace
   * @param {Error} error - Error object
   * @param {Object} options - Options
   * @param {string} options.module - Module name (e.g., 'zalo.service')
   * @param {string} options.level - Log level (default: 'ERROR')
   * @param {Object} options.context - Context data (có thể có functionName)
   * @param {string} options.defaultFilePath - File path mặc định
   * @returns {Promise<Object>} Created log
   */
  async createErrorLog(error, options = {}) {
    try {
      const {
        module = 'unknown',
        level = 'ERROR',
        context = {},
        defaultFilePath = null
      } = options;

      // Extract thông tin từ stack trace
      const errorInfo = this.extractErrorInfo(error, context, defaultFilePath);

      // Prepare log data
      const logData = {
        level,
        message: error.message || error.toString(),
        module,
        function_name: errorInfo.function_name,
        file_path: errorInfo.file_path,
        line_number: errorInfo.line_number,
        stack_trace: error.stack || null,
        additional_data: {
          ...context,
          errorName: error.name,
          errorMessage: error.message
        }
      };

      const log = await SystemLogs.create(logData);
      return log;
    } catch (logError) {
      // Nếu có lỗi khi log, chỉ console.error để tránh vòng lặp
      console.error('Error in createErrorLog:', logError);
      // Không throw để tránh ảnh hưởng đến flow chính
      return null;
    }
  }

  /**
   * Tạo log mới
   */
  async createLog(logData) {
    try {
      const log = await SystemLogs.create(logData)
      return log
    } catch (error) {
      console.error("Error in createLog:", error)
      throw error
    }
  }

  /**
   * Lấy logs theo level
   */
  async getLogsByLevel(level, options = {}) {
    try {
      const { limit = 100, offset = 0, startDate, endDate } = options
      
      const where = { level }
      
      if (startDate && endDate) {
        where.created_at = {
          [Op.between]: [new Date(startDate), new Date(endDate)]
        }
      }

      const logs = await SystemLogs.findAll({
        where,
        order: [["created_at", "DESC"]],
        limit,
        offset
      })

      return logs
    } catch (error) {
      console.error("Error in getLogsByLevel:", error)
      throw error
    }
  }

  /**
   * Lấy logs theo module
   */
  async getLogsByModule(module, options = {}) {
    try {
      const { limit = 100, offset = 0, startDate, endDate } = options
      
      const where = { module }
      
      if (startDate && endDate) {
        where.created_at = {
          [Op.between]: [new Date(startDate), new Date(endDate)]
        }
      }

      const logs = await SystemLogs.findAll({
        where,
        order: [["created_at", "DESC"]],
        limit,
        offset
      })

      return logs
    } catch (error) {
      console.error("Error in getLogsByModule:", error)
      throw error
    }
  }

  /**
   * Lấy logs theo user ID
   */
  async getLogsByUserId(userId, options = {}) {
    try {
      const { limit = 100, offset = 0, startDate, endDate } = options
      
      const where = { user_id: userId }
      
      if (startDate && endDate) {
        where.created_at = {
          [Op.between]: [new Date(startDate), new Date(endDate)]
        }
      }

      const logs = await SystemLogs.findAll({
        where,
        order: [["created_at", "DESC"]],
        limit,
        offset
      })

      return logs
    } catch (error) {
      console.error("Error in getLogsByUserId:", error)
      throw error
    }
  }

  /**
   * Lấy logs theo company ID
   */
  async getLogsByCompanyId(companyId, options = {}) {
    try {
      const { limit = 100, offset = 0, startDate, endDate } = options
      
      const where = { company_id: companyId }
      
      if (startDate && endDate) {
        where.created_at = {
          [Op.between]: [new Date(startDate), new Date(endDate)]
        }
      }

      const logs = await SystemLogs.findAll({
        where,
        order: [["created_at", "DESC"]],
        limit,
        offset
      })

      return logs
    } catch (error) {
      console.error("Error in getLogsByCompanyId:", error)
      throw error
    }
  }

  /**
   * Lấy logs theo request ID
   */
  async getLogsByRequestId(requestId) {
    try {
      const logs = await SystemLogs.findAll({
        where: { request_id: requestId },
        order: [["created_at", "ASC"]]
      })

      return logs
    } catch (error) {
      console.error("Error in getLogsByRequestId:", error)
      throw error
    }
  }

  /**
   * Lấy tất cả logs với filter
   */
  async getAllLogs(options = {}) {
    try {
      const { 
        limit = 100, 
        offset = 0, 
        level, 
        module, 
        userId, 
        companyId,
        startDate, 
        endDate 
      } = options
      
      const where = {}
      
      if (level) where.level = level
      if (module) where.module = module
      if (userId) where.user_id = userId
      if (companyId) where.company_id = companyId
      
      if (startDate && endDate) {
        where.created_at = {
          [Op.between]: [new Date(startDate), new Date(endDate)]
        }
      }

      const logs = await SystemLogs.findAll({
        where,
        order: [["created_at", "DESC"]],
        limit,
        offset
      })

      return logs
    } catch (error) {
      console.error("Error in getAllLogs:", error)
      throw error
    }
  }

  /**
   * Đếm tổng số logs
   */
  async countLogs(options = {}) {
    try {
      const { level, module, userId, companyId, startDate, endDate } = options
      
      const where = {}
      
      if (level) where.level = level
      if (module) where.module = module
      if (userId) where.user_id = userId
      if (companyId) where.company_id = companyId
      
      if (startDate && endDate) {
        where.created_at = {
          [Op.between]: [new Date(startDate), new Date(endDate)]
        }
      }

      const count = await SystemLogs.count({ where })
      return count
    } catch (error) {
      console.error("Error in countLogs:", error)
      throw error
    }
  }

  /**
   * Xóa logs cũ (older than X days)
   */
  async deleteOldLogs(daysOld = 30) {
    try {
      const cutoffDate = new Date()
      cutoffDate.setDate(cutoffDate.getDate() - daysOld)

      const deletedCount = await SystemLogs.destroy({
        where: {
          created_at: {
            [Op.lt]: cutoffDate
          }
        }
      })

      return deletedCount
    } catch (error) {
      console.error("Error in deleteOldLogs:", error)
      throw error
    }
  }

  /**
   * Lấy thống kê logs theo level
   */
  async getLogStats(options = {}) {
    try {
      const { startDate, endDate } = options
      
      const where = {}
      
      if (startDate && endDate) {
        where.created_at = {
          [Op.between]: [new Date(startDate), new Date(endDate)]
        }
      }

      const stats = await SystemLogs.findAll({
        where,
        attributes: [
          'level',
          [SystemLogs.sequelize.fn('COUNT', SystemLogs.sequelize.col('id')), 'count']
        ],
        group: ['level'],
        order: [['level', 'ASC']]
      })

      return stats
    } catch (error) {
      console.error("Error in getLogStats:", error)
      throw error
    }
  }
}

module.exports = new SystemLogsDAL()
