'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('zalo_login_success_actions', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      odoo_request_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'odoo_requests',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
        comment: 'Foreign key đến bảng odoo_requests'
      },
      zalo_qr_code_action_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'zalo_qr_code_actions',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
        comment: 'Foreign key đến bảng zalo_qr_code_actions'
      },
      type: {
        type: Sequelize.INTEGER,
        allowNull: false,
        comment: 'Type của action (4 = Login success with cookies)'
      },
      cookie: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Array of cookie objects from login success'
      },
      imei: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'IMEI device identifier'
      },
      user_agent: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'User agent string'
      },
      user_id: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Zalo user ID'
      },
      actions: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Actions data (usually null)'
      },
      created_at: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    // Tạo index cho odoo_request_id để tìm kiếm nhanh
    await queryInterface.addIndex('zalo_login_success_actions', ['odoo_request_id'], {
      name: 'idx_zalo_login_success_actions_odoo_request_id'
    });

    // Tạo index cho zalo_qr_code_action_id để tìm kiếm nhanh
    await queryInterface.addIndex('zalo_login_success_actions', ['zalo_qr_code_action_id'], {
      name: 'idx_zalo_login_success_actions_qr_code_action_id'
    });

    // Tạo index cho type để filter theo type
    await queryInterface.addIndex('zalo_login_success_actions', ['type'], {
      name: 'idx_zalo_login_success_actions_type'
    });

    // Tạo index cho imei để tìm kiếm theo IMEI
    await queryInterface.addIndex('zalo_login_success_actions', ['imei'], {
      name: 'idx_zalo_login_success_actions_imei'
    });

    // Tạo index cho user_id để tìm kiếm theo user ID
    await queryInterface.addIndex('zalo_login_success_actions', ['user_id'], {
      name: 'idx_zalo_login_success_actions_user_id'
    });

    // Tạo index cho created_at để query theo thời gian
    await queryInterface.addIndex('zalo_login_success_actions', ['created_at'], {
      name: 'idx_zalo_login_success_actions_created_at'
    });

    // Composite index cho query phổ biến: odoo_request_id và created_at
    await queryInterface.addIndex('zalo_login_success_actions', ['odoo_request_id', 'created_at'], {
      name: 'idx_zalo_login_success_actions_request_created'
    });

    // Tạo trigger để tự động cập nhật updated_at khi có UPDATE
    await queryInterface.sequelize.query(`
      CREATE TRIGGER update_zalo_login_success_actions_updated_at
      BEFORE UPDATE ON zalo_login_success_actions
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
    `);
  },

  async down(queryInterface, Sequelize) {
    // Xóa trigger trước
    await queryInterface.sequelize.query(`
      DROP TRIGGER IF EXISTS update_zalo_login_success_actions_updated_at ON zalo_login_success_actions;
    `);

    // Xóa indexes trước
    await queryInterface.removeIndex('zalo_login_success_actions', 'idx_zalo_login_success_actions_request_created');
    await queryInterface.removeIndex('zalo_login_success_actions', 'idx_zalo_login_success_actions_created_at');
    await queryInterface.removeIndex('zalo_login_success_actions', 'idx_zalo_login_success_actions_user_id');
    await queryInterface.removeIndex('zalo_login_success_actions', 'idx_zalo_login_success_actions_imei');
    await queryInterface.removeIndex('zalo_login_success_actions', 'idx_zalo_login_success_actions_type');
    await queryInterface.removeIndex('zalo_login_success_actions', 'idx_zalo_login_success_actions_qr_code_action_id');
    await queryInterface.removeIndex('zalo_login_success_actions', 'idx_zalo_login_success_actions_odoo_request_id');
    
    // Xóa table
    await queryInterface.dropTable('zalo_login_success_actions');
  }
};

