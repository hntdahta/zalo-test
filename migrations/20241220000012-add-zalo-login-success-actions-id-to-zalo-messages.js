'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Thêm cột zalo_login_success_actions_id vào bảng zalo_messages
    await queryInterface.addColumn('zalo_messages', 'zalo_login_success_actions_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: {
        model: 'zalo_login_success_actions',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
      comment: 'Foreign key đến bảng zalo_login_success_actions để xác định phiên đăng nhập'
    });

    // Tạo index cho zalo_login_success_actions_id để query nhanh hơn
    await queryInterface.addIndex('zalo_messages', ['zalo_login_success_actions_id'], {
      name: 'idx_zalo_messages_login_success_action_id'
    });

    // Composite index cho query messages theo login success action và created_at
    await queryInterface.addIndex('zalo_messages', ['zalo_login_success_actions_id', 'created_at'], {
      name: 'idx_zalo_messages_login_action_created'
    });
  },

  async down(queryInterface, Sequelize) {
    // Xóa indexes trước
    await queryInterface.removeIndex('zalo_messages', 'idx_zalo_messages_login_action_created');
    await queryInterface.removeIndex('zalo_messages', 'idx_zalo_messages_login_success_action_id');
    
    // Xóa cột zalo_login_success_actions_id
    await queryInterface.removeColumn('zalo_messages', 'zalo_login_success_actions_id');
  }
};

