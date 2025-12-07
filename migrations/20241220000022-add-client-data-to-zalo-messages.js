'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Thêm cột client_data vào bảng zalo_messages
    await queryInterface.addColumn('zalo_messages', 'client_data', {
      type: Sequelize.JSONB,
      allowNull: true,
      comment: 'Data JSON tùy biến từ client để lưu thông tin bổ sung'
    });
  },

  async down(queryInterface, Sequelize) {
    // Xóa cột client_data
    await queryInterface.removeColumn('zalo_messages', 'client_data');
  }
};

