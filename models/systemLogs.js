const Sequelize = require('sequelize');
module.exports = function(sequelize, DataTypes) {
  return sequelize.define('SystemLogs', {
    level: {
      type: DataTypes.STRING(10),
      allowNull: false,
      comment: "Log level: ERROR, WARN, INFO, DEBUG, SUCCESS"
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false,
      comment: "Log message"
    },
    module: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: "Module\/Service name (e.g., user-subscription.service, socket.service)"
    },
    function_name: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: "Function name where log was called"
    },
    file_path: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "File path where log was called"
    },
    line_number: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "Line number in file where log was called"
    },
    stack_trace: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "Stack trace for errors"
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "User ID if available (from request context)"
    },
    company_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "Company ID if available (from request context)"
    },
    request_id: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: "Request ID for tracking logs across a single request"
    },
    ip_address: {
      type: DataTypes.STRING(45),
      allowNull: true,
      comment: "IP address of the request"
    },
    user_agent: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "User agent string"
    },
    additional_data: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Additional data\/context for the log"
    },
    id: {
      autoIncrement: true,
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true
    }
  }, {
    sequelize,
    tableName: 'system_logs',
    schema: 'public',
    timestamps: true,
    indexes: [
      {
        name: "idx_system_logs_company_id",
        fields: [
          { name: "company_id" },
        ]
      },
      {
        name: "idx_system_logs_created_at",
        fields: [
          { name: "created_at" },
        ]
      },
      {
        name: "idx_system_logs_level",
        fields: [
          { name: "level" },
        ]
      },
      {
        name: "idx_system_logs_level_created_at",
        fields: [
          { name: "level" },
          { name: "created_at" },
        ]
      },
      {
        name: "idx_system_logs_module",
        fields: [
          { name: "module" },
        ]
      },
      {
        name: "idx_system_logs_module_created_at",
        fields: [
          { name: "module" },
          { name: "created_at" },
        ]
      },
      {
        name: "idx_system_logs_request_id",
        fields: [
          { name: "request_id" },
        ]
      },
      {
        name: "idx_system_logs_user_id",
        fields: [
          { name: "user_id" },
        ]
      },
      {
        name: "system_logs_pkey",
        unique: true,
        fields: [
          { name: "id" },
        ]
      },
    ]
  });
};
