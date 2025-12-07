const Sequelize = require('sequelize');
module.exports = function(sequelize, DataTypes) {
  return sequelize.define('OdooRequests', {
    odoo_id: {
      type: DataTypes.STRING(255),
      allowNull: false,
      comment: "Odoo ID từ request (có thể là int hoặc string)",
      unique: "odoo_requests_odoo_id_key"
    },
    ip: {
      type: DataTypes.STRING(45),
      allowNull: true,
      comment: "IP address của request (hỗ trợ cả IPv4 và IPv6)"
    },
    domain: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Domain của request"
    },
    id: {
      autoIncrement: true,
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true
    }
  }, {
    sequelize,
    tableName: 'odoo_requests',
    schema: 'public',
    hasTrigger: true,
    timestamps: true,
    indexes: [
      {
        name: "idx_odoo_requests_created_at",
        fields: [
          { name: "created_at" },
        ]
      },
      {
        name: "idx_odoo_requests_domain",
        fields: [
          { name: "domain" },
        ]
      },
      {
        name: "idx_odoo_requests_ip",
        fields: [
          { name: "ip" },
        ]
      },
      {
        name: "idx_odoo_requests_odoo_created",
        fields: [
          { name: "odoo_id" },
          { name: "created_at" },
        ]
      },
      {
        name: "idx_odoo_requests_odoo_id",
        unique: true,
        fields: [
          { name: "odoo_id" },
        ]
      },
      {
        name: "odoo_requests_odoo_id_key",
        unique: true,
        fields: [
          { name: "odoo_id" },
        ]
      },
      {
        name: "odoo_requests_pkey",
        unique: true,
        fields: [
          { name: "id" },
        ]
      },
    ]
  });
};
