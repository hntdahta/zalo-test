const Sequelize = require('sequelize');
module.exports = function(sequelize, DataTypes) {
  return sequelize.define('ZaloMessages', {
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
      comment: "Type của message (0 = UserMessage)"
    },
    action_id: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Action ID của message"
    },
    msg_id: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Message ID"
    },
    cli_msg_id: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Client Message ID"
    },
    msg_type: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Message type (webchat, text, etc.)"
    },
    uid_from: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "User ID người gửi"
    },
    id_to: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "User ID người nhận"
    },
    d_name: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Display name người gửi"
    },
    ts: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Timestamp"
    },
    status: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "Status của message"
    },
    content: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Nội dung tin nhắn (có thể là text, object, hoặc array)"
    },
    notify: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Notify flag"
    },
    ttl: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "Time to live"
    },
    user_id: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "User ID"
    },
    uin: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "UIN"
    },
    top_out: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Top out flag"
    },
    top_out_time_out: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Top out timeout"
    },
    top_out_impr_time_out: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Top out impression timeout"
    },
    property_ext: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Property extension data"
    },
    params_ext: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Parameters extension data"
    },
    cmd: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "Command"
    },
    st: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "Status"
    },
    at: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "At flag"
    },
    real_msg_id: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Real message ID"
    },
    thread_id: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Thread ID"
    },
    id: {
      autoIncrement: true,
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true
    },
    is_self: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: "Có phải tin nhắn từ chính mình không"
    },
    zalo_login_success_actions_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "Foreign key đến bảng zalo_login_success_actions để xác định phiên đăng nhập",
      references: {
        model: 'zalo_login_success_actions',
        key: 'id'
      }
    },
    message_class: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: "Loại message: UserMessage hoặc GroupMessage"
    },
    client_data: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Data JSON tùy biến từ client để lưu thông tin bổ sung"
    },
    read_at: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: "Thời điểm đọc tin nhắn (null nếu chưa đọc). Chỉ áp dụng cho tin nhắn từ người khác (is_self = false)"
    }
  }, {
    sequelize,
    tableName: 'zalo_messages',
    schema: 'public',
    timestamps: true,
    indexes: [
      {
        name: "idx_zalo_messages_created_at",
        fields: [
          { name: "created_at" },
        ]
      },
      {
        name: "idx_zalo_messages_id_to",
        fields: [
          { name: "id_to" },
        ]
      },
      {
        name: "idx_zalo_messages_is_self_read_at",
        fields: [
          { name: "is_self" },
          { name: "read_at" },
        ]
      },
      {
        name: "idx_zalo_messages_login_action_created",
        fields: [
          { name: "zalo_login_success_actions_id" },
          { name: "created_at" },
        ]
      },
      {
        name: "idx_zalo_messages_login_success_action_id",
        fields: [
          { name: "zalo_login_success_actions_id" },
        ]
      },
      {
        name: "idx_zalo_messages_message_class",
        fields: [
          { name: "message_class" },
        ]
      },
      {
        name: "idx_zalo_messages_msg_id",
        fields: [
          { name: "msg_id" },
        ]
      },
      {
        name: "idx_zalo_messages_odoo_request_created",
        fields: [
          { name: "odoo_request_id" },
          { name: "created_at" },
        ]
      },
      {
        name: "idx_zalo_messages_odoo_request_id",
        fields: [
          { name: "odoo_request_id" },
        ]
      },
      {
        name: "idx_zalo_messages_read_at",
        fields: [
          { name: "read_at" },
        ]
      },
      {
        name: "idx_zalo_messages_thread_created",
        fields: [
          { name: "thread_id" },
          { name: "created_at" },
        ]
      },
      {
        name: "idx_zalo_messages_thread_id",
        fields: [
          { name: "thread_id" },
        ]
      },
      {
        name: "idx_zalo_messages_uid_from",
        fields: [
          { name: "uid_from" },
        ]
      },
      {
        name: "zalo_messages_pkey",
        unique: true,
        fields: [
          { name: "id" },
        ]
      },
    ]
  });
};
