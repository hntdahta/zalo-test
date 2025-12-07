const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ZaloMessages extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
    }
  }

  ZaloMessages.init({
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
      allowNull: false,
      comment: 'Type của message (0 = UserMessage)'
    },
    action_id: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Action ID của message'
    },
    msg_id: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Message ID'
    },
    cli_msg_id: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Client Message ID'
    },
    msg_type: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Message type (webchat, text, etc.)'
    },
    uid_from: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'User ID người gửi'
    },
    id_to: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'User ID người nhận'
    },
    d_name: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Display name người gửi'
    },
    ts: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Timestamp'
    },
    status: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Status của message'
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Nội dung tin nhắn'
    },
    notify: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Notify flag'
    },
    ttl: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Time to live'
    },
    user_id: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'User ID'
    },
    uin: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'UIN'
    },
    top_out: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Top out flag'
    },
    top_out_time_out: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Top out timeout'
    },
    top_out_impr_time_out: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Top out impression timeout'
    },
    property_ext: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'Property extension data'
    },
    params_ext: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'Parameters extension data'
    },
    cmd: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Command'
    },
    st: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Status'
    },
    at: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'At flag'
    },
    real_msg_id: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Real message ID'
    },
    thread_id: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Thread ID'
    },
    is_self: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Có phải tin nhắn từ chính mình không'
    }
  }, {
    sequelize,
    modelName: 'ZaloMessages',
    tableName: 'zalo_messages',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        fields: ['odoo_id']
      },
      {
        fields: ['uid_from']
      },
      {
        fields: ['id_to']
      },
      {
        fields: ['thread_id']
      },
      {
        fields: ['msg_id']
      },
      {
        fields: ['created_at']
      },
      {
        fields: ['odoo_id', 'created_at']
      },
      {
        fields: ['thread_id', 'created_at']
      }
    ]
  });

  return ZaloMessages;
};
