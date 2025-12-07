'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('zalo_group_profiles', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      group_id: {
        type: Sequelize.STRING(255),
        allowNull: false,
        unique: true,
        comment: 'Zalo Group ID (unique)'
      },
      name: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Tên group'
      },
      desc: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Mô tả group'
      },
      type: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Loại group'
      },
      creator_id: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'ID người tạo group'
      },
      version: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Version của group'
      },
      avt: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'URL avatar group'
      },
      full_avt: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'URL full avatar group'
      },
      member_ids: {
        type: Sequelize.JSONB,
        allowNull: true,
        defaultValue: [],
        comment: 'Danh sách ID thành viên'
      },
      admin_ids: {
        type: Sequelize.JSONB,
        allowNull: true,
        defaultValue: [],
        comment: 'Danh sách ID admin'
      },
      current_mems: {
        type: Sequelize.JSONB,
        allowNull: true,
        defaultValue: [],
        comment: 'Danh sách thành viên hiện tại'
      },
      update_mems: {
        type: Sequelize.JSONB,
        allowNull: true,
        defaultValue: [],
        comment: 'Danh sách thành viên được cập nhật'
      },
      mem_ver_list: {
        type: Sequelize.JSONB,
        allowNull: true,
        defaultValue: [],
        comment: 'Danh sách version của thành viên'
      },
      admins: {
        type: Sequelize.JSONB,
        allowNull: true,
        defaultValue: [],
        comment: 'Danh sách admin'
      },
      has_more_member: {
        type: Sequelize.INTEGER,
        allowNull: true,
        defaultValue: 0,
        comment: 'Có thêm thành viên hay không'
      },
      sub_type: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Loại phụ của group'
      },
      total_member: {
        type: Sequelize.INTEGER,
        allowNull: true,
        defaultValue: 0,
        comment: 'Tổng số thành viên'
      },
      max_member: {
        type: Sequelize.INTEGER,
        allowNull: true,
        defaultValue: 1000,
        comment: 'Số thành viên tối đa'
      },
      setting: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Cài đặt group'
      },
      created_time: {
        type: Sequelize.BIGINT,
        allowNull: true,
        comment: 'Thời gian tạo (timestamp)'
      },
      visibility: {
        type: Sequelize.INTEGER,
        allowNull: true,
        defaultValue: 0,
        comment: 'Độ hiển thị'
      },
      global_id: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Global ID của group'
      },
      e2ee: {
        type: Sequelize.INTEGER,
        allowNull: true,
        defaultValue: 0,
        comment: 'End-to-end encryption'
      },
      pending_approve: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Thông tin chờ phê duyệt'
      },
      extra_info: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Thông tin bổ sung'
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
        comment: 'ID của login success action'
      },
      raw_data: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Raw data từ API response'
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

    // Tạo index cho group_id (đã unique)
    await queryInterface.addIndex('zalo_group_profiles', ['group_id'], {
      name: 'idx_zalo_group_profiles_group_id',
      unique: true
    });

    // Tạo index cho creator_id
    await queryInterface.addIndex('zalo_group_profiles', ['creator_id'], {
      name: 'idx_zalo_group_profiles_creator_id'
    });

    // Tạo index cho zalo_login_success_actions_id
    await queryInterface.addIndex('zalo_group_profiles', ['zalo_login_success_actions_id'], {
      name: 'idx_zalo_group_profiles_login_success_action_id'
    });

    // Áp dụng trigger để tự động update updated_at
    await queryInterface.sequelize.query(`
      CREATE TRIGGER update_zalo_group_profiles_updated_at
      BEFORE UPDATE ON zalo_group_profiles
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
    `);
  },

  async down(queryInterface, Sequelize) {
    // Xóa trigger trước
    await queryInterface.sequelize.query(`
      DROP TRIGGER IF EXISTS update_zalo_group_profiles_updated_at ON zalo_group_profiles;
    `);

    // Xóa indexes
    await queryInterface.removeIndex('zalo_group_profiles', 'idx_zalo_group_profiles_login_success_action_id');
    await queryInterface.removeIndex('zalo_group_profiles', 'idx_zalo_group_profiles_creator_id');
    // Note: Index cho group_id sẽ được xóa cùng với unique constraint khi drop table

    // Xóa bảng
    await queryInterface.dropTable('zalo_group_profiles');
  }
};

