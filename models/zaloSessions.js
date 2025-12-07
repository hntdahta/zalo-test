const Sequelize = require('sequelize');
module.exports = function(sequelize, DataTypes) {
  return sequelize.define('ZaloSessions', {
    id: {
      autoIncrement: true,
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true
    },
    odoo_id: {
      type: DataTypes.STRING(255),
      allowNull: false,
      comment: "Odoo user ID để xác định user"
    },
    type: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "Type của session (4 = login success)"
    },
    cookie: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Cookie data từ Zalo login"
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
    actions: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Actions data từ Zalo"
    },
    expired: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: "Trạng thái session có hết hạn không"
    }
  }, {
    sequelize,
    tableName: 'zalo_sessions',
    schema: 'public',
    timestamps: true,
    indexes: [
      {
        name: "idx_zalo_sessions_expired",
        fields: [
          { name: "expired" },
        ]
      },
      {
        name: "idx_zalo_sessions_odoo_expired",
        fields: [
          { name: "odoo_id" },
          { name: "expired" },
        ]
      },
      {
        name: "idx_zalo_sessions_odoo_id",
        fields: [
          { name: "odoo_id" },
        ]
      },
      {
        name: "zalo_sessions_pkey",
        unique: true,
        fields: [
          { name: "id" },
        ]
      },
    ]
  });
};
