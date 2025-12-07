const Sequelize = require('sequelize');
module.exports = function(sequelize, DataTypes) {
  return sequelize.define('ZaloLoginSuccessActions', {
    odoo_request_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: "Foreign key đến bảng odoo_requests",
      references: {
        model: 'odoo_requests',
        key: 'id'
      }
    },
    zalo_qr_code_action_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "Foreign key đến bảng zalo_qr_code_actions",
      references: {
        model: 'zalo_qr_code_actions',
        key: 'id'
      }
    },
    type: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: "Type của action (4 = Login success with cookies)"
    },
    cookie: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Array of cookie objects from login success"
    },
    imei: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "IMEI device identifier"
    },
    user_agent: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "User agent string"
    },
    user_id: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Zalo user ID"
    },
    actions: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Actions data (usually null)"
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
      comment: "Đánh dấu phiên đăng nhập đã bị revoked (bị thay thế bởi phiên mới cùng user_id)"
    }
  }, {
    sequelize,
    tableName: 'zalo_login_success_actions',
    schema: 'public',
    hasTrigger: true,
    timestamps: true,
    paranoid: true,
    indexes: [
      {
        name: "idx_zalo_login_success_actions_created_at",
        fields: [
          { name: "created_at" },
        ]
      },
      {
        name: "idx_zalo_login_success_actions_deleted_at",
        fields: [
          { name: "deleted_at" },
        ]
      },
      {
        name: "idx_zalo_login_success_actions_imei",
        fields: [
          { name: "imei" },
        ]
      },
      {
        name: "idx_zalo_login_success_actions_is_revoked",
        fields: [
          { name: "is_revoked" },
        ]
      },
      {
        name: "idx_zalo_login_success_actions_odoo_request_id",
        fields: [
          { name: "odoo_request_id" },
        ]
      },
      {
        name: "idx_zalo_login_success_actions_qr_code_action_id",
        fields: [
          { name: "zalo_qr_code_action_id" },
        ]
      },
      {
        name: "idx_zalo_login_success_actions_request_created",
        fields: [
          { name: "odoo_request_id" },
          { name: "created_at" },
        ]
      },
      {
        name: "idx_zalo_login_success_actions_type",
        fields: [
          { name: "type" },
        ]
      },
      {
        name: "idx_zalo_login_success_actions_user_id",
        fields: [
          { name: "user_id" },
        ]
      },
      {
        name: "idx_zalo_login_success_actions_user_revoked",
        fields: [
          { name: "user_id" },
          { name: "is_revoked" },
        ]
      },
      {
        name: "zalo_login_success_actions_pkey",
        unique: true,
        fields: [
          { name: "id" },
        ]
      },
    ]
  });
};
