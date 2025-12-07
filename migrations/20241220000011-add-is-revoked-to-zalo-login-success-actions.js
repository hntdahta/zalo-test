'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Thêm cột is_revoked vào bảng zalo_login_success_actions
    await queryInterface.addColumn('zalo_login_success_actions', 'is_revoked', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Đánh dấu phiên đăng nhập đã bị revoked (bị thay thế bởi phiên mới cùng user_id)'
    });

    // Tạo index cho is_revoked để query nhanh hơn
    await queryInterface.addIndex('zalo_login_success_actions', ['is_revoked'], {
      name: 'idx_zalo_login_success_actions_is_revoked'
    });

    // Composite index cho user_id và is_revoked để query các phiên active của user
    await queryInterface.addIndex('zalo_login_success_actions', ['user_id', 'is_revoked'], {
      name: 'idx_zalo_login_success_actions_user_revoked'
    });
  },

  async down(queryInterface, Sequelize) {
    // Xóa indexes trước
    await queryInterface.removeIndex('zalo_login_success_actions', 'idx_zalo_login_success_actions_user_revoked');
    await queryInterface.removeIndex('zalo_login_success_actions', 'idx_zalo_login_success_actions_is_revoked');
    
    // Xóa cột is_revoked
    await queryInterface.removeColumn('zalo_login_success_actions', 'is_revoked');
  }
};

