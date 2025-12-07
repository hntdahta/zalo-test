'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('zalo_groups', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      group_id: {
        type: Sequelize.STRING(255),
        allowNull: false,
        comment: 'Zalo Group ID'
      },
      zalo_cn_user_id: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Zalo CN User ID - ID của tài khoản Zalo CN đã lấy thông tin group này'
      },
      name: {
        type: Sequelize.STRING(500),
        allowNull: true,
        comment: 'Tên nhóm'
      },
      desc: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Mô tả nhóm'
      },
      type: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Loại nhóm'
      },
      creator_id: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'ID người tạo nhóm'
      },
      version: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Version của group'
      },
      avt: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'URL avatar nhóm'
      },
      full_avt: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'URL full avatar nhóm'
      },
      member_ids: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Danh sách member IDs (array)'
      },
      admin_ids: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Danh sách admin IDs (array)'
      },
      current_mems: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Current members (array)'
      },
      update_mems: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Update members (array)'
      },
      mem_ver_list: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Member version list (array of strings)'
      },
      admins: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Admins information (array)'
      },
      has_more_member: {
        type: Sequelize.INTEGER,
        allowNull: true,
        defaultValue: 0,
        comment: 'Has more member (0 = No, 1 = Yes)'
      },
      sub_type: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Sub type của nhóm'
      },
      total_member: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Tổng số thành viên'
      },
      max_member: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Số thành viên tối đa'
      },
      setting: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Cài đặt nhóm (object)'
      },
      created_time: {
        type: Sequelize.BIGINT,
        allowNull: true,
        comment: 'Thời gian tạo (timestamp)'
      },
      visibility: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Visibility của nhóm'
      },
      global_id: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Global ID của nhóm'
      },
      e2ee: {
        type: Sequelize.INTEGER,
        allowNull: true,
        defaultValue: 0,
        comment: 'End-to-end encryption (0 = No, 1 = Yes)'
      },
      pending_approve: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Pending approve information (object với time và uids)'
      },
      extra_info: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Extra information (object)'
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

    // Index cho group_id để query nhanh
    await queryInterface.addIndex('zalo_groups', ['group_id'], {
      name: 'idx_zalo_groups_group_id'
    });

    // Index cho zalo_cn_user_id để query theo Zalo CN
    await queryInterface.addIndex('zalo_groups', ['zalo_cn_user_id'], {
      name: 'idx_zalo_groups_zalo_cn_user_id'
    });

    // Index cho global_id
    await queryInterface.addIndex('zalo_groups', ['global_id'], {
      name: 'idx_zalo_groups_global_id'
    });

    // Composite index cho query theo created_at
    await queryInterface.addIndex('zalo_groups', ['created_at'], {
      name: 'idx_zalo_groups_created_at'
    });

    // Unique constraint cho group_id + zalo_cn_user_id để tránh duplicate
    await queryInterface.addIndex('zalo_groups', ['group_id', 'zalo_cn_user_id'], {
      name: 'idx_zalo_groups_group_id_zalo_cn_user_id',
      unique: true
    });

    // Áp dụng trigger để tự động update updated_at
    await queryInterface.sequelize.query(`
      CREATE TRIGGER update_zalo_groups_updated_at
      BEFORE UPDATE ON zalo_groups
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
    `);
  },

  async down(queryInterface, Sequelize) {
    // Xóa trigger trước
    await queryInterface.sequelize.query(`
      DROP TRIGGER IF EXISTS update_zalo_groups_updated_at ON zalo_groups;
    `);

    // Xóa indexes
    await queryInterface.removeIndex('zalo_groups', 'idx_zalo_groups_created_at');
    await queryInterface.removeIndex('zalo_groups', 'idx_zalo_groups_global_id');
    await queryInterface.removeIndex('zalo_groups', 'idx_zalo_groups_zalo_cn_user_id');
    await queryInterface.removeIndex('zalo_groups', 'idx_zalo_groups_group_id');
    await queryInterface.removeIndex('zalo_groups', 'idx_zalo_groups_group_id_zalo_cn_user_id');

    // Xóa bảng
    await queryInterface.dropTable('zalo_groups');
  }
};

