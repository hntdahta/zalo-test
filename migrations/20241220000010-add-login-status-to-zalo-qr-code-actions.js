'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Thêm cột is_logged_in để đánh dấu đã login thành công
    await queryInterface.addColumn('zalo_qr_code_actions', 'is_logged_in', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Đánh dấu QR code đã được scan và login thành công'
    });

    // Thêm cột login_success_at để lưu thời điểm login thành công
    await queryInterface.addColumn('zalo_qr_code_actions', 'login_success_at', {
      type: Sequelize.DATE,
      allowNull: true,
      comment: 'Thời điểm login thành công'
    });

    // Tạo index cho is_logged_in để filter nhanh
    await queryInterface.addIndex('zalo_qr_code_actions', ['is_logged_in'], {
      name: 'idx_zalo_qr_code_actions_is_logged_in'
    });

    // Tạo index cho login_success_at để query theo thời gian
    await queryInterface.addIndex('zalo_qr_code_actions', ['login_success_at'], {
      name: 'idx_zalo_qr_code_actions_login_success_at'
    });
  },

  async down(queryInterface, Sequelize) {
    // Xóa indexes trước
    await queryInterface.removeIndex('zalo_qr_code_actions', 'idx_zalo_qr_code_actions_login_success_at');
    await queryInterface.removeIndex('zalo_qr_code_actions', 'idx_zalo_qr_code_actions_is_logged_in');
    
    // Xóa cột
    await queryInterface.removeColumn('zalo_qr_code_actions', 'login_success_at');
    await queryInterface.removeColumn('zalo_qr_code_actions', 'is_logged_in');
  }
};

