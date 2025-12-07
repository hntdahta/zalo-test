'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Thêm cột odoo_user_id vào bảng access_tokens
    await queryInterface.addColumn('access_tokens', 'odoo_user_id', {
      type: Sequelize.STRING,
      allowNull: true,
      comment: 'Odoo User ID để xác định user nào đang request token'
    });

    // Tạo index cho odoo_user_id để query nhanh hơn
    await queryInterface.addIndex('access_tokens', ['odoo_user_id'], {
      name: 'idx_access_tokens_odoo_user_id'
    });
  },

  async down(queryInterface, Sequelize) {
    // Xóa index trước
    await queryInterface.removeIndex('access_tokens', 'idx_access_tokens_odoo_user_id');
    
    // Xóa cột odoo_user_id
    await queryInterface.removeColumn('access_tokens', 'odoo_user_id');
  }
};

