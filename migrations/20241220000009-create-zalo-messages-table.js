'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('zalo_messages', {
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
        comment: 'Type của message (0 = UserMessage)'
      },
      action_id: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'Action ID của message'
      },
      msg_id: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'Message ID'
      },
      cli_msg_id: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'Client Message ID'
      },
      msg_type: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'Message type (webchat, text, etc.)'
      },
      uid_from: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'User ID người gửi'
      },
      id_to: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'User ID người nhận'
      },
      d_name: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'Display name người gửi'
      },
      ts: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'Timestamp'
      },
      status: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Status của message'
      },
      content: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Nội dung tin nhắn (có thể là text, object, hoặc array)'
      },
      notify: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'Notify flag'
      },
      ttl: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Time to live'
      },
      user_id: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'User ID'
      },
      uin: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'UIN'
      },
      top_out: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'Top out flag'
      },
      top_out_time_out: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'Top out timeout'
      },
      top_out_impr_time_out: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'Top out impression timeout'
      },
      property_ext: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Property extension data'
      },
      params_ext: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Parameters extension data'
      },
      cmd: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Command'
      },
      st: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Status'
      },
      at: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'At flag'
      },
      real_msg_id: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'Real message ID'
      },
      thread_id: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'Thread ID'
      },
      is_self: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Có phải tin nhắn từ chính mình không'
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

    // Tạo indexes cho performance
    await queryInterface.addIndex('zalo_messages', ['odoo_request_id'], {
      name: 'idx_zalo_messages_odoo_request_id'
    });

    await queryInterface.addIndex('zalo_messages', ['uid_from'], {
      name: 'idx_zalo_messages_uid_from'
    });

    await queryInterface.addIndex('zalo_messages', ['id_to'], {
      name: 'idx_zalo_messages_id_to'
    });

    await queryInterface.addIndex('zalo_messages', ['thread_id'], {
      name: 'idx_zalo_messages_thread_id'
    });

    await queryInterface.addIndex('zalo_messages', ['msg_id'], {
      name: 'idx_zalo_messages_msg_id'
    });

    await queryInterface.addIndex('zalo_messages', ['created_at'], {
      name: 'idx_zalo_messages_created_at'
    });

    // Composite indexes
    await queryInterface.addIndex('zalo_messages', ['odoo_request_id', 'created_at'], {
      name: 'idx_zalo_messages_odoo_request_created'
    });

    await queryInterface.addIndex('zalo_messages', ['thread_id', 'created_at'], {
      name: 'idx_zalo_messages_thread_created'
    });
  },

  async down(queryInterface, Sequelize) {
    // Xóa indexes trước
    await queryInterface.removeIndex('zalo_messages', 'idx_zalo_messages_thread_created');
    await queryInterface.removeIndex('zalo_messages', 'idx_zalo_messages_odoo_request_created');
    await queryInterface.removeIndex('zalo_messages', 'idx_zalo_messages_created_at');
    await queryInterface.removeIndex('zalo_messages', 'idx_zalo_messages_msg_id');
    await queryInterface.removeIndex('zalo_messages', 'idx_zalo_messages_thread_id');
    await queryInterface.removeIndex('zalo_messages', 'idx_zalo_messages_id_to');
    await queryInterface.removeIndex('zalo_messages', 'idx_zalo_messages_uid_from');
    await queryInterface.removeIndex('zalo_messages', 'idx_zalo_messages_odoo_request_id');
    
    // Xóa table
    await queryInterface.dropTable('zalo_messages');
  }
};
