const Sequelize = require('sequelize');
module.exports = function(sequelize, DataTypes) {
  return sequelize.define('ClientCredentials', {
    name: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Tên của client application"
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "Mô tả client application"
    },
    id: {
      autoIncrement: true,
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true
    },
    client_id: {
      type: DataTypes.UUID,
      allowNull: false,
      defaultValue: DataTypes.UUIDV4,
      comment: "Client ID (UUID)",
      unique: "client_credentials_client_id_key"
    },
    client_secret: {
      type: DataTypes.UUID,
      allowNull: false,
      defaultValue: DataTypes.UUIDV4,
      comment: "Client Secret (UUID)",
      unique: "client_credentials_client_secret_key"
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: "Trạng thái active của client"
    }
  }, {
    sequelize,
    tableName: 'client_credentials',
    schema: 'public',
    hasTrigger: true,
    timestamps: true,
    indexes: [
      {
        name: "client_credentials_client_id_key",
        unique: true,
        fields: [
          { name: "client_id" },
        ]
      },
      {
        name: "client_credentials_client_secret_key",
        unique: true,
        fields: [
          { name: "client_secret" },
        ]
      },
      {
        name: "client_credentials_pkey",
        unique: true,
        fields: [
          { name: "id" },
        ]
      },
      {
        name: "idx_client_credentials_client_id",
        unique: true,
        fields: [
          { name: "client_id" },
        ]
      },
      {
        name: "idx_client_credentials_client_secret",
        unique: true,
        fields: [
          { name: "client_secret" },
        ]
      },
    ]
  });
};
