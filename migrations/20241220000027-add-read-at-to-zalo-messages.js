'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Thêm cột read_at vào bảng zalo_messages
    await queryInterface.addColumn('zalo_messages', 'read_at', {
      type: Sequelize.DATE,
      allowNull: true,
      comment: 'Thời điểm đọc tin nhắn (null nếu chưa đọc). Chỉ áp dụng cho tin nhắn từ người khác (is_self = false)'
    });

    // Fill giá trị read_at = now() cho các tin nhắn cũ có is_self = false
    await queryInterface.sequelize.query(`
      UPDATE zalo_messages
      SET read_at = CURRENT_TIMESTAMP
      WHERE read_at IS NULL
    `);

    // Thêm index cho cột read_at để query nhanh hơn
    await queryInterface.addIndex('zalo_messages', ['read_at'], {
      name: 'idx_zalo_messages_read_at'
    });

    // Thêm composite index cho query unread messages (is_self = false AND read_at IS NULL)
    await queryInterface.addIndex('zalo_messages', ['is_self', 'read_at'], {
      name: 'idx_zalo_messages_is_self_read_at'
    });
  },

  async down(queryInterface, Sequelize) {
    // Drop indexes
    await queryInterface.removeIndex('zalo_messages', 'idx_zalo_messages_is_self_read_at');
    await queryInterface.removeIndex('zalo_messages', 'idx_zalo_messages_read_at');

    // Xóa cột read_at
    await queryInterface.removeColumn('zalo_messages', 'read_at');
  }
};

