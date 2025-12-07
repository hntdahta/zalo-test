'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('odoo_requests', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      odoo_id: {
        type: Sequelize.STRING(255),
        allowNull: false,
        unique: true,
        comment: 'Odoo ID từ request (có thể là int hoặc string)'
      },
      ip: {
        type: Sequelize.STRING(45),
        allowNull: true,
        comment: 'IP address của request (hỗ trợ cả IPv4 và IPv6)'
      },
      domain: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Domain của request'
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

    // Tạo unique index cho odoo_id
    await queryInterface.addIndex('odoo_requests', ['odoo_id'], {
      name: 'idx_odoo_requests_odoo_id',
      unique: true
    });

    // Tạo index cho ip để filter theo IP
    await queryInterface.addIndex('odoo_requests', ['ip'], {
      name: 'idx_odoo_requests_ip'
    });

    // Tạo index cho domain để filter theo domain
    await queryInterface.addIndex('odoo_requests', ['domain'], {
      name: 'idx_odoo_requests_domain'
    });

    // Tạo index cho created_at để query theo thời gian
    await queryInterface.addIndex('odoo_requests', ['created_at'], {
      name: 'idx_odoo_requests_created_at'
    });

    // Composite index cho query phổ biến: odoo_id và created_at
    await queryInterface.addIndex('odoo_requests', ['odoo_id', 'created_at'], {
      name: 'idx_odoo_requests_odoo_created'
    });

    // Tạo trigger để tự động cập nhật updated_at khi có UPDATE
    await queryInterface.sequelize.query(`
      CREATE TRIGGER update_odoo_requests_updated_at
      BEFORE UPDATE ON odoo_requests
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
    `);
  },

  async down(queryInterface, Sequelize) {
    // Xóa trigger trước
    await queryInterface.sequelize.query(`
      DROP TRIGGER IF EXISTS update_odoo_requests_updated_at ON odoo_requests;
    `);

    // Xóa indexes trước
    await queryInterface.removeIndex('odoo_requests', 'idx_odoo_requests_odoo_created');
    await queryInterface.removeIndex('odoo_requests', 'idx_odoo_requests_created_at');
    await queryInterface.removeIndex('odoo_requests', 'idx_odoo_requests_domain');
    await queryInterface.removeIndex('odoo_requests', 'idx_odoo_requests_ip');
    await queryInterface.removeIndex('odoo_requests', 'idx_odoo_requests_odoo_id');
    
    // Xóa table
    await queryInterface.dropTable('odoo_requests');
  }
};

