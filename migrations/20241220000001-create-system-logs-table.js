'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('system_logs', {
      id: {
        autoIncrement: true,
        type: Sequelize.INTEGER,
        allowNull: false,
        primaryKey: true
      },
      level: {
        type: Sequelize.STRING(10),
        allowNull: false,
        comment: 'Log level: ERROR, WARN, INFO, DEBUG, SUCCESS'
      },
      message: {
        type: Sequelize.TEXT,
        allowNull: false,
        comment: 'Log message'
      },
      module: {
        type: Sequelize.STRING(100),
        allowNull: true,
        comment: 'Module/Service name (e.g., user-subscription.service, socket.service)'
      },
      function_name: {
        type: Sequelize.STRING(100),
        allowNull: true,
        comment: 'Function name where log was called'
      },
      file_path: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'File path where log was called'
      },
      line_number: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Line number in file where log was called'
      },
      stack_trace: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Stack trace for errors'
      },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'User ID if available (from request context)'
      },
      company_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Company ID if available (from request context)'
      },
      request_id: {
        type: Sequelize.STRING(100),
        allowNull: true,
        comment: 'Request ID for tracking logs across a single request'
      },
      ip_address: {
        type: Sequelize.STRING(45),
        allowNull: true,
        comment: 'IP address of the request'
      },
      user_agent: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'User agent string'
      },
      additional_data: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Additional data/context for the log'
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    // Thêm indexes để tối ưu query
    await queryInterface.addIndex('system_logs', ['level'], {
      name: 'idx_system_logs_level'
    });

    await queryInterface.addIndex('system_logs', ['module'], {
      name: 'idx_system_logs_module'
    });

    await queryInterface.addIndex('system_logs', ['created_at'], {
      name: 'idx_system_logs_created_at'
    });

    await queryInterface.addIndex('system_logs', ['user_id'], {
      name: 'idx_system_logs_user_id'
    });

    await queryInterface.addIndex('system_logs', ['company_id'], {
      name: 'idx_system_logs_company_id'
    });

    await queryInterface.addIndex('system_logs', ['request_id'], {
      name: 'idx_system_logs_request_id'
    });

    // Composite index cho query phổ biến
    await queryInterface.addIndex('system_logs', ['level', 'created_at'], {
      name: 'idx_system_logs_level_created_at'
    });

    await queryInterface.addIndex('system_logs', ['module', 'created_at'], {
      name: 'idx_system_logs_module_created_at'
    });
  },

  async down(queryInterface, Sequelize) {
    // Xóa indexes trước
    await queryInterface.removeIndex('system_logs', 'idx_system_logs_level_created_at');
    await queryInterface.removeIndex('system_logs', 'idx_system_logs_module_created_at');
    await queryInterface.removeIndex('system_logs', 'idx_system_logs_request_id');
    await queryInterface.removeIndex('system_logs', 'idx_system_logs_company_id');
    await queryInterface.removeIndex('system_logs', 'idx_system_logs_user_id');
    await queryInterface.removeIndex('system_logs', 'idx_system_logs_created_at');
    await queryInterface.removeIndex('system_logs', 'idx_system_logs_module');
    await queryInterface.removeIndex('system_logs', 'idx_system_logs_level');
    
    // Xóa bảng
    await queryInterface.dropTable('system_logs');
  }
};
