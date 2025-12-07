const Sequelize = require('sequelize');
module.exports = function(sequelize, DataTypes) {
  return sequelize.define('AccessTokens', {
    token: {
      type: DataTypes.TEXT,
      allowNull: false,
      comment: "JWT Access Token",
      unique: "access_tokens_token_key"
    },
    client_id: {
      type: DataTypes.UUID,
      allowNull: false,
      comment: "Client ID tạo ra token này",
      references: {
        model: 'client_credentials',
        key: 'client_id'
      }
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: false,
      comment: "Thời gian hết hạn của token (24 giờ)"
    },
    revoked_at: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: "Thời gian revoke token"
    },
    id: {
      autoIncrement: true,
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true
    },
    is_revoked: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: "Token đã bị revoke hay chưa"
    },
    odoo_user_id: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Odoo User ID để xác định user nào đang request token"
    }
  }, {
    sequelize,
    tableName: 'access_tokens',
    schema: 'public',
    hasTrigger: true,
    timestamps: true,
    indexes: [
      {
        name: "access_tokens_pkey",
        unique: true,
        fields: [
          { name: "id" },
        ]
      },
      {
        name: "access_tokens_token_key",
        unique: true,
        fields: [
          { name: "token" },
        ]
      },
      {
        name: "idx_access_tokens_client_id",
        fields: [
          { name: "client_id" },
        ]
      },
      {
        name: "idx_access_tokens_expires_at",
        fields: [
          { name: "expires_at" },
        ]
      },
      {
        name: "idx_access_tokens_is_revoked",
        fields: [
          { name: "is_revoked" },
        ]
      },
      {
        name: "idx_access_tokens_odoo_user_id",
        fields: [
          { name: "odoo_user_id" },
        ]
      },
      {
        name: "idx_access_tokens_token",
        unique: true,
        fields: [
          { name: "token" },
        ]
      },
      {
        name: "idx_access_tokens_token_status",
        fields: [
          { name: "token" },
          { name: "is_revoked" },
          { name: "expires_at" },
        ]
      },
    ]
  });
};
