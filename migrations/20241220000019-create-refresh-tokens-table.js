'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('refresh_tokens', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      token: {
        type: Sequelize.TEXT,
        allowNull: false,
        unique: true,
        comment: 'JWT Refresh Token'
      },
      client_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'client_credentials',
          key: 'client_id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
        comment: 'Client ID tạo ra token này'
      },
      access_token_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'access_tokens',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
        comment: 'ID của access token liên quan'
      },
      expires_at: {
        type: Sequelize.DATE,
        allowNull: false,
        comment: 'Thời gian hết hạn của token (3 tháng)'
      },
      is_revoked: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Token đã bị revoke hay chưa'
      },
      revoked_at: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Thời gian revoke token'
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

    // Tạo index cho token (đã unique)
    await queryInterface.addIndex('refresh_tokens', ['token'], {
      name: 'idx_refresh_tokens_token',
      unique: true
    });

    // Tạo index cho client_id
    await queryInterface.addIndex('refresh_tokens', ['client_id'], {
      name: 'idx_refresh_tokens_client_id'
    });

    // Tạo index cho access_token_id
    await queryInterface.addIndex('refresh_tokens', ['access_token_id'], {
      name: 'idx_refresh_tokens_access_token_id'
    });

    // Tạo index cho expires_at
    await queryInterface.addIndex('refresh_tokens', ['expires_at'], {
      name: 'idx_refresh_tokens_expires_at'
    });

    // Tạo index cho is_revoked
    await queryInterface.addIndex('refresh_tokens', ['is_revoked'], {
      name: 'idx_refresh_tokens_is_revoked'
    });

    // Composite index cho query nhanh
    await queryInterface.addIndex('refresh_tokens', ['token', 'is_revoked', 'expires_at'], {
      name: 'idx_refresh_tokens_token_status'
    });

    // Áp dụng trigger để tự động update updated_at
    await queryInterface.sequelize.query(`
      CREATE TRIGGER update_refresh_tokens_updated_at
      BEFORE UPDATE ON refresh_tokens
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
    `);
  },

  async down(queryInterface, Sequelize) {
    // Xóa trigger trước
    await queryInterface.sequelize.query(`
      DROP TRIGGER IF EXISTS update_refresh_tokens_updated_at ON refresh_tokens;
    `);

    // Xóa indexes
    await queryInterface.removeIndex('refresh_tokens', 'idx_refresh_tokens_token_status');
    await queryInterface.removeIndex('refresh_tokens', 'idx_refresh_tokens_is_revoked');
    await queryInterface.removeIndex('refresh_tokens', 'idx_refresh_tokens_expires_at');
    await queryInterface.removeIndex('refresh_tokens', 'idx_refresh_tokens_access_token_id');
    await queryInterface.removeIndex('refresh_tokens', 'idx_refresh_tokens_client_id');
    // Note: Index cho token sẽ được xóa cùng với unique constraint khi drop table

    // Xóa bảng
    await queryInterface.dropTable('refresh_tokens');
  }
};

