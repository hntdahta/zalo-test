const Sequelize = require('sequelize');
module.exports = function(sequelize, DataTypes) {
  return sequelize.define('ZaloUserInfoActions', {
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
      comment: "Type của action (2 = User info received)"
    },
    avatar: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "Avatar URL của user"
    },
    display_name: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Display name của user"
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
    }
  }, {
    sequelize,
    tableName: 'zalo_user_info_actions',
    schema: 'public',
    hasTrigger: true,
    timestamps: true,
    indexes: [
      {
        name: "idx_zalo_user_info_actions_created_at",
        fields: [
          { name: "created_at" },
        ]
      },
      {
        name: "idx_zalo_user_info_actions_display_name",
        fields: [
          { name: "display_name" },
        ]
      },
      {
        name: "idx_zalo_user_info_actions_odoo_request_id",
        fields: [
          { name: "odoo_request_id" },
        ]
      },
      {
        name: "idx_zalo_user_info_actions_qr_code_action_id",
        fields: [
          { name: "zalo_qr_code_action_id" },
        ]
      },
      {
        name: "idx_zalo_user_info_actions_request_created",
        fields: [
          { name: "odoo_request_id" },
          { name: "created_at" },
        ]
      },
      {
        name: "idx_zalo_user_info_actions_type",
        fields: [
          { name: "type" },
        ]
      },
      {
        name: "zalo_user_info_actions_pkey",
        unique: true,
        fields: [
          { name: "id" },
        ]
      },
    ]
  });
};
