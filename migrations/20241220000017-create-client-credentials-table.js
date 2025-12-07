'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('client_credentials', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      client_id: {
        type: Sequelize.UUID,
        allowNull: false,
        unique: true,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
        comment: 'Client ID (UUID)'
      },
      client_secret: {
        type: Sequelize.UUID,
        allowNull: false,
        unique: true,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
        comment: 'Client Secret (UUID)'
      },
      name: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Tên của client application'
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Mô tả client application'
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Trạng thái active của client'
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

    // Tạo index cho client_id (đã unique)
    await queryInterface.addIndex('client_credentials', ['client_id'], {
      name: 'idx_client_credentials_client_id',
      unique: true
    });

    // Tạo index cho client_secret (đã unique)
    await queryInterface.addIndex('client_credentials', ['client_secret'], {
      name: 'idx_client_credentials_client_secret',
      unique: true
    });

    // Áp dụng trigger để tự động update updated_at
    await queryInterface.sequelize.query(`
      CREATE TRIGGER update_client_credentials_updated_at
      BEFORE UPDATE ON client_credentials
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
    `);
  },

  async down(queryInterface, Sequelize) {
    // Xóa trigger trước
    await queryInterface.sequelize.query(`
      DROP TRIGGER IF EXISTS update_client_credentials_updated_at ON client_credentials;
    `);

    // Xóa indexes
    await queryInterface.removeIndex('client_credentials', 'idx_client_credentials_client_secret');
    await queryInterface.removeIndex('client_credentials', 'idx_client_credentials_client_id');
    // Note: Indexes sẽ được xóa cùng với unique constraints khi drop table

    // Xóa bảng
    await queryInterface.dropTable('client_credentials');
  }
};

