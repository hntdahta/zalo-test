'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Thêm cột zalo_cn_user_id vào bảng zalo_friends
    await queryInterface.addColumn('zalo_friends', 'zalo_cn_user_id', {
      type: Sequelize.STRING(255),
      allowNull: true,
      comment: 'Zalo CN User ID - ID của tài khoản Zalo CN đã lấy danh sách bạn bè này'
    });

    // Thêm index cho zalo_cn_user_id để query nhanh
    await queryInterface.addIndex('zalo_friends', ['zalo_cn_user_id'], {
      name: 'idx_zalo_friends_zalo_cn_user_id'
    });
  },

  async down(queryInterface, Sequelize) {
    // Xóa index trước
    await queryInterface.removeIndex('zalo_friends', 'idx_zalo_friends_zalo_cn_user_id');
    
    // Xóa cột
    await queryInterface.removeColumn('zalo_friends', 'zalo_cn_user_id');
  }
};

