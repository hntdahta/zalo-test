'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('zalo_friends', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      user_id: {
        type: Sequelize.STRING(255),
        allowNull: false,
        comment: 'Zalo User ID của bạn bè'
      },
      username: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Username của bạn bè'
      },
      display_name: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Display name của bạn bè'
      },
      zalo_name: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Zalo name của bạn bè'
      },
      avatar: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'URL avatar của bạn bè'
      },
      bgavatar: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'URL background avatar'
      },
      cover: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'URL cover image'
      },
      gender: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Giới tính (0 = Nữ, 1 = Nam, ...)'
      },
      dob: {
        type: Sequelize.BIGINT,
        allowNull: true,
        comment: 'Date of birth (timestamp)'
      },
      sdob: {
        type: Sequelize.STRING(50),
        allowNull: true,
        comment: 'String date of birth'
      },
      status: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Status message của bạn bè'
      },
      phone_number: {
        type: Sequelize.STRING(50),
        allowNull: true,
        comment: 'Số điện thoại'
      },
      is_fr: {
        type: Sequelize.INTEGER,
        allowNull: true,
        defaultValue: 0,
        comment: 'Is friend (0 = No, 1 = Yes)'
      },
      is_blocked: {
        type: Sequelize.INTEGER,
        allowNull: true,
        defaultValue: 0,
        comment: 'Is blocked (0 = No, 1 = Yes)'
      },
      last_action_time: {
        type: Sequelize.BIGINT,
        allowNull: true,
        comment: 'Last action time (timestamp)'
      },
      last_update_time: {
        type: Sequelize.BIGINT,
        allowNull: true,
        comment: 'Last update time (timestamp)'
      },
      is_active: {
        type: Sequelize.INTEGER,
        allowNull: true,
        defaultValue: 0,
        comment: 'Is active (0 = No, 1 = Yes)'
      },
      key: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Key'
      },
      type: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Type'
      },
      is_active_pc: {
        type: Sequelize.INTEGER,
        allowNull: true,
        defaultValue: 0,
        comment: 'Is active on PC (0 = No, 1 = Yes)'
      },
      is_active_web: {
        type: Sequelize.INTEGER,
        allowNull: true,
        defaultValue: 0,
        comment: 'Is active on Web (0 = No, 1 = Yes)'
      },
      is_valid: {
        type: Sequelize.INTEGER,
        allowNull: true,
        defaultValue: 0,
        comment: 'Is valid (0 = No, 1 = Yes)'
      },
      user_key: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'User key'
      },
      account_status: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Account status'
      },
      oa_info: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'OA (Official Account) information'
      },
      user_mode: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'User mode'
      },
      global_id: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Global ID'
      },
      biz_pkg: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Business package info'
      },
      created_ts: {
        type: Sequelize.BIGINT,
        allowNull: true,
        comment: 'Created timestamp from Zalo'
      },
      oa_status: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'OA status'
      },
      raw_data: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Raw data từ API để lưu toàn bộ thông tin'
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

    // Index cho user_id để query nhanh
    await queryInterface.addIndex('zalo_friends', ['user_id'], {
      name: 'idx_zalo_friends_user_id'
    });

    // Index cho phone_number để tìm kiếm theo số điện thoại
    await queryInterface.addIndex('zalo_friends', ['phone_number'], {
      name: 'idx_zalo_friends_phone_number'
    });

    // Index cho global_id
    await queryInterface.addIndex('zalo_friends', ['global_id'], {
      name: 'idx_zalo_friends_global_id'
    });

    // Composite index cho query theo created_at
    await queryInterface.addIndex('zalo_friends', ['created_at'], {
      name: 'idx_zalo_friends_created_at'
    });

    // Áp dụng trigger để tự động update updated_at
    await queryInterface.sequelize.query(`
      CREATE TRIGGER update_zalo_friends_updated_at
      BEFORE UPDATE ON zalo_friends
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
    `);
  },

  async down(queryInterface, Sequelize) {
    // Xóa trigger trước
    await queryInterface.sequelize.query(`
      DROP TRIGGER IF EXISTS update_zalo_friends_updated_at ON zalo_friends;
    `);

    // Xóa indexes
    await queryInterface.removeIndex('zalo_friends', 'idx_zalo_friends_created_at');
    await queryInterface.removeIndex('zalo_friends', 'idx_zalo_friends_global_id');
    await queryInterface.removeIndex('zalo_friends', 'idx_zalo_friends_phone_number');
    await queryInterface.removeIndex('zalo_friends', 'idx_zalo_friends_user_id');

    // Xóa bảng
    await queryInterface.dropTable('zalo_friends');
  }
};

