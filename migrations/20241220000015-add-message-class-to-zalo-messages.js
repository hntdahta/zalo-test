'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('zalo_messages', 'message_class', {
      type: Sequelize.STRING(50),
      allowNull: true,
      comment: 'Loại message: UserMessage hoặc GroupMessage'
    });

    // Tạo index cho message_class để tối ưu query
    await queryInterface.addIndex('zalo_messages', ['message_class'], {
      name: 'idx_zalo_messages_message_class'
    });
  },

  async down(queryInterface, Sequelize) {
    // Xóa index trước
    await queryInterface.removeIndex('zalo_messages', 'idx_zalo_messages_message_class');
    
    // Xóa cột
    await queryInterface.removeColumn('zalo_messages', 'message_class');
  }
};

