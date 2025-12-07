const Sequelize = require('sequelize');
module.exports = function(sequelize, DataTypes) {
  return sequelize.define('ZaloQrCodeActions', {
    odoo_request_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: "Foreign key đến bảng odoo_requests",
      references: {
        model: 'odoo_requests',
        key: 'id'
      }
    },
    type: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: "Type của action (0 = QR code generation)"
    },
    image: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "Base64 encoded QR code image"
    },
    code: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "QR code identifier"
    },
    options: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "QR code generation options (enabledMultiLayer, enabledCheckOCR, etc.)"
    },
    token: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "QR code token URL"
    },
    actions: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Actions data (usually empty object)"
    },
    id: {
      autoIncrement: true,
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true
    },
    is_logged_in: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: "Đánh dấu QR code đã được scan và login thành công"
    },
    login_success_at: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: "Thời điểm login thành công"
    }
  }, {
    sequelize,
    tableName: 'zalo_qr_code_actions',
    schema: 'public',
    hasTrigger: true,
    timestamps: true,
    indexes: [
      {
        name: "idx_zalo_qr_code_actions_code",
        fields: [
          { name: "code" },
        ]
      },
      {
        name: "idx_zalo_qr_code_actions_created_at",
        fields: [
          { name: "created_at" },
        ]
      },
      {
        name: "idx_zalo_qr_code_actions_is_logged_in",
        fields: [
          { name: "is_logged_in" },
        ]
      },
      {
        name: "idx_zalo_qr_code_actions_login_success_at",
        fields: [
          { name: "login_success_at" },
        ]
      },
      {
        name: "idx_zalo_qr_code_actions_odoo_request_id",
        fields: [
          { name: "odoo_request_id" },
        ]
      },
      {
        name: "idx_zalo_qr_code_actions_request_created",
        fields: [
          { name: "odoo_request_id" },
          { name: "created_at" },
        ]
      },
      {
        name: "idx_zalo_qr_code_actions_type",
        fields: [
          { name: "type" },
        ]
      },
      {
        name: "zalo_qr_code_actions_pkey",
        unique: true,
        fields: [
          { name: "id" },
        ]
      },
    ]
  });
};
