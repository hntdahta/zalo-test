'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('zalo_user_info_actions', {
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
        comment: 'Type của action (2 = User info received)'
      },
      avatar: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Avatar URL của user'
      },
      display_name: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Display name của user'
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
    await queryInterface.addIndex('zalo_user_info_actions', ['odoo_request_id'], {
      name: 'idx_zalo_user_info_actions_odoo_request_id'
    });

    // Tạo index cho zalo_qr_code_action_id để tìm kiếm nhanh
    await queryInterface.addIndex('zalo_user_info_actions', ['zalo_qr_code_action_id'], {
      name: 'idx_zalo_user_info_actions_qr_code_action_id'
    });

    // Tạo index cho type để filter theo type
    await queryInterface.addIndex('zalo_user_info_actions', ['type'], {
      name: 'idx_zalo_user_info_actions_type'
    });

    // Tạo index cho display_name để tìm kiếm theo tên
    await queryInterface.addIndex('zalo_user_info_actions', ['display_name'], {
      name: 'idx_zalo_user_info_actions_display_name'
    });

    // Tạo index cho created_at để query theo thời gian
    await queryInterface.addIndex('zalo_user_info_actions', ['created_at'], {
      name: 'idx_zalo_user_info_actions_created_at'
    });

    // Composite index cho query phổ biến: odoo_request_id và created_at
    await queryInterface.addIndex('zalo_user_info_actions', ['odoo_request_id', 'created_at'], {
      name: 'idx_zalo_user_info_actions_request_created'
    });

    // Tạo trigger để tự động cập nhật updated_at khi có UPDATE
    await queryInterface.sequelize.query(`
      CREATE TRIGGER update_zalo_user_info_actions_updated_at
      BEFORE UPDATE ON zalo_user_info_actions
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
    `);
  },

  async down(queryInterface, Sequelize) {
    // Xóa trigger trước
    await queryInterface.sequelize.query(`
      DROP TRIGGER IF EXISTS update_zalo_user_info_actions_updated_at ON zalo_user_info_actions;
    `);

    // Xóa indexes trước
    await queryInterface.removeIndex('zalo_user_info_actions', 'idx_zalo_user_info_actions_request_created');
    await queryInterface.removeIndex('zalo_user_info_actions', 'idx_zalo_user_info_actions_created_at');
    await queryInterface.removeIndex('zalo_user_info_actions', 'idx_zalo_user_info_actions_display_name');
    await queryInterface.removeIndex('zalo_user_info_actions', 'idx_zalo_user_info_actions_type');
    await queryInterface.removeIndex('zalo_user_info_actions', 'idx_zalo_user_info_actions_qr_code_action_id');
    await queryInterface.removeIndex('zalo_user_info_actions', 'idx_zalo_user_info_actions_odoo_request_id');
    
    // Xóa table
    await queryInterface.dropTable('zalo_user_info_actions');
  }
};

