'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('zalo_user_profiles', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      user_id: {
        type: Sequelize.STRING(255),
        allowNull: false,
        unique: true,
        comment: 'Zalo User ID (unique)'
      },
      username: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Username của user'
      },
      display_name: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Display name của user'
      },
      zalo_name: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Zalo name của user'
      },
      avatar: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'URL avatar của user'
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
        comment: 'Status message của user'
      },
      phone_number: {
        type: Sequelize.STRING(50),
        allowNull: true,
        comment: 'Số điện thoại'
      },
      is_fr: {
        type: Sequelize.BOOLEAN,
        allowNull: true,
        defaultValue: false,
        comment: 'Is friend'
      },
      is_blocked: {
        type: Sequelize.BOOLEAN,
        allowNull: true,
        defaultValue: false,
        comment: 'Is blocked'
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
        type: Sequelize.BOOLEAN,
        allowNull: true,
        defaultValue: true,
        comment: 'Is active'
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
        type: Sequelize.BOOLEAN,
        allowNull: true,
        defaultValue: false,
        comment: 'Is active on PC'
      },
      is_active_web: {
        type: Sequelize.BOOLEAN,
        allowNull: true,
        defaultValue: false,
        comment: 'Is active on Web'
      },
      is_valid: {
        type: Sequelize.BOOLEAN,
        allowNull: true,
        defaultValue: true,
        comment: 'Is valid'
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
      zalo_login_success_actions_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'zalo_login_success_actions',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
        comment: 'Foreign key đến bảng zalo_login_success_actions'
      },
      phonebook_version: {
        type: Sequelize.BIGINT,
        allowNull: true,
        comment: 'Phonebook version'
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

    // Index cho zalo_login_success_actions_id
    await queryInterface.addIndex('zalo_user_profiles', ['zalo_login_success_actions_id'], {
      name: 'idx_zalo_user_profiles_login_action_id'
    });
    
    // Note: Index cho user_id được tự động tạo bởi unique constraint
    // Vì user_id đã là unique, không cần partial unique index nữa

    // Composite index cho query theo user_id và created_at
    await queryInterface.addIndex('zalo_user_profiles', ['user_id', 'created_at'], {
      name: 'idx_zalo_user_profiles_user_created'
    });

    // Áp dụng trigger để tự động update updated_at
    await queryInterface.sequelize.query(`
      CREATE TRIGGER update_zalo_user_profiles_updated_at
      BEFORE UPDATE ON zalo_user_profiles
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
    `);
  },

  async down(queryInterface, Sequelize) {
    // Xóa trigger trước
    await queryInterface.sequelize.query(`
      DROP TRIGGER IF EXISTS update_zalo_user_profiles_updated_at ON zalo_user_profiles;
    `);

    // Xóa indexes
    await queryInterface.removeIndex('zalo_user_profiles', 'idx_zalo_user_profiles_user_created');
    await queryInterface.removeIndex('zalo_user_profiles', 'idx_zalo_user_profiles_login_action_id');
    // Note: Index cho user_id sẽ được xóa cùng với unique constraint khi drop table

    // Xóa bảng
    await queryInterface.dropTable('zalo_user_profiles');
  }
};

