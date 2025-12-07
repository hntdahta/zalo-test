const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ZaloSessions extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
    }
  }

  ZaloSessions.init({
    id: {
      allowNull: false,
      autoIncrement: true,
      primaryKey: true,
      type: DataTypes.INTEGER
    },
    odoo_id: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Odoo user ID để xác định user'
    },
    type: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Type của session (4 = login success)'
    },
    cookie: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'Cookie data từ Zalo login'
    },
    imei: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'IMEI device identifier'
    },
    user_agent: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'User agent string'
    },
    actions: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'Actions data từ Zalo'
    },
    expired: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Trạng thái session có hết hạn không'
    }
  }, {
    sequelize,
    modelName: 'ZaloSessions',
    tableName: 'zalo_sessions',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        fields: ['odoo_id']
      },
      {
        fields: ['expired']
      },
      {
        fields: ['odoo_id', 'expired']
      }
    ]
  });

  return ZaloSessions;
};
