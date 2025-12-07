const Sequelize = require('sequelize');
module.exports = function(sequelize, DataTypes) {
  return sequelize.define('RefreshTokens', {
    token: {
      type: DataTypes.TEXT,
      allowNull: false,
      comment: "JWT Refresh Token",
      unique: "refresh_tokens_token_key"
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
    access_token_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "ID của access token liên quan",
      references: {
        model: 'access_tokens',
        key: 'id'
      }
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: false,
      comment: "Thời gian hết hạn của token (3 tháng)"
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
    }
  }, {
    sequelize,
    tableName: 'refresh_tokens',
    schema: 'public',
    hasTrigger: true,
    timestamps: true,
    indexes: [
      {
        name: "idx_refresh_tokens_access_token_id",
        fields: [
          { name: "access_token_id" },
        ]
      },
      {
        name: "idx_refresh_tokens_client_id",
        fields: [
          { name: "client_id" },
        ]
      },
      {
        name: "idx_refresh_tokens_expires_at",
        fields: [
          { name: "expires_at" },
        ]
      },
      {
        name: "idx_refresh_tokens_is_revoked",
        fields: [
          { name: "is_revoked" },
        ]
      },
      {
        name: "idx_refresh_tokens_token",
        unique: true,
        fields: [
          { name: "token" },
        ]
      },
      {
        name: "idx_refresh_tokens_token_status",
        fields: [
          { name: "token" },
          { name: "is_revoked" },
          { name: "expires_at" },
        ]
      },
      {
        name: "refresh_tokens_pkey",
        unique: true,
        fields: [
          { name: "id" },
        ]
      },
      {
        name: "refresh_tokens_token_key",
        unique: true,
        fields: [
          { name: "token" },
        ]
      },
    ]
  });
};
