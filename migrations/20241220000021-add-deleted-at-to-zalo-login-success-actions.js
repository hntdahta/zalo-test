'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Thêm cột deleted_at vào bảng zalo_login_success_actions
    await queryInterface.addColumn('zalo_login_success_actions', 'deleted_at', {
      type: Sequelize.DATE,
      allowNull: true,
      comment: 'Thời gian xóa (soft delete). NULL nếu chưa bị xóa'
    });

    // Tạo index cho deleted_at để query nhanh hơn (thường dùng để filter các record chưa bị xóa)
    await queryInterface.addIndex('zalo_login_success_actions', ['deleted_at'], {
      name: 'idx_zalo_login_success_actions_deleted_at'
    });
  },

  async down(queryInterface, Sequelize) {
    // Xóa indexes trước
    await queryInterface.removeIndex('zalo_login_success_actions', 'idx_zalo_login_success_actions_deleted_at');
    
    // Xóa cột deleted_at
    await queryInterface.removeColumn('zalo_login_success_actions', 'deleted_at');
  }
};

