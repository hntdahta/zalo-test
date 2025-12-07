'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('zalo_qr_code_actions', {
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
      type: {
        type: Sequelize.INTEGER,
        allowNull: false,
        comment: 'Type của action (0 = QR code generation)'
      },
      image: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Base64 encoded QR code image'
      },
      code: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'QR code identifier'
      },
      options: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'QR code generation options (enabledMultiLayer, enabledCheckOCR, etc.)'
      },
      token: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'QR code token URL'
      },
      actions: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Actions data (usually empty object)'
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
    await queryInterface.addIndex('zalo_qr_code_actions', ['odoo_request_id'], {
      name: 'idx_zalo_qr_code_actions_odoo_request_id'
    });

    // Tạo index cho type để filter theo type
    await queryInterface.addIndex('zalo_qr_code_actions', ['type'], {
      name: 'idx_zalo_qr_code_actions_type'
    });

    // Tạo index cho code để tìm kiếm theo code
    await queryInterface.addIndex('zalo_qr_code_actions', ['code'], {
      name: 'idx_zalo_qr_code_actions_code'
    });

    // Tạo index cho created_at để query theo thời gian
    await queryInterface.addIndex('zalo_qr_code_actions', ['created_at'], {
      name: 'idx_zalo_qr_code_actions_created_at'
    });

    // Composite index cho query phổ biến: odoo_request_id và created_at
    await queryInterface.addIndex('zalo_qr_code_actions', ['odoo_request_id', 'created_at'], {
      name: 'idx_zalo_qr_code_actions_request_created'
    });

    // Tạo trigger để tự động cập nhật updated_at khi có UPDATE
    await queryInterface.sequelize.query(`
      CREATE TRIGGER update_zalo_qr_code_actions_updated_at
      BEFORE UPDATE ON zalo_qr_code_actions
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
    `);
  },

  async down(queryInterface, Sequelize) {
    // Xóa trigger trước
    await queryInterface.sequelize.query(`
      DROP TRIGGER IF EXISTS update_zalo_qr_code_actions_updated_at ON zalo_qr_code_actions;
    `);

    // Xóa indexes trước
    await queryInterface.removeIndex('zalo_qr_code_actions', 'idx_zalo_qr_code_actions_request_created');
    await queryInterface.removeIndex('zalo_qr_code_actions', 'idx_zalo_qr_code_actions_created_at');
    await queryInterface.removeIndex('zalo_qr_code_actions', 'idx_zalo_qr_code_actions_code');
    await queryInterface.removeIndex('zalo_qr_code_actions', 'idx_zalo_qr_code_actions_type');
    await queryInterface.removeIndex('zalo_qr_code_actions', 'idx_zalo_qr_code_actions_odoo_request_id');
    
    // Xóa table
    await queryInterface.dropTable('zalo_qr_code_actions');
  }
};

