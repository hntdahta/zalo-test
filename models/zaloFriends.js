const Sequelize = require('sequelize');
module.exports = function(sequelize, DataTypes) {
  return sequelize.define('ZaloFriends', {
    user_id: {
      type: DataTypes.STRING(255),
      allowNull: false,
      comment: "Zalo User ID của bạn bè"
    },
    username: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Username của bạn bè"
    },
    display_name: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Display name của bạn bè"
    },
    zalo_name: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Zalo name của bạn bè"
    },
    avatar: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "URL avatar của bạn bè"
    },
    bgavatar: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "URL background avatar"
    },
    cover: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "URL cover image"
    },
    gender: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "Giới tính (0 = Nữ, 1 = Nam, ...)"
    },
    dob: {
      type: DataTypes.BIGINT,
      allowNull: true,
      comment: "Date of birth (timestamp)"
    },
    sdob: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: "String date of birth"
    },
    status: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "Status message của bạn bè"
    },
    phone_number: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: "Số điện thoại"
    },
    last_action_time: {
      type: DataTypes.BIGINT,
      allowNull: true,
      comment: "Last action time (timestamp)"
    },
    last_update_time: {
      type: DataTypes.BIGINT,
      allowNull: true,
      comment: "Last update time (timestamp)"
    },
    key: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "Key"
    },
    type: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "Type"
    },
    user_key: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "User key"
    },
    account_status: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "Account status"
    },
    oa_info: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "OA (Official Account) information"
    },
    user_mode: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "User mode"
    },
    global_id: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Global ID"
    },
    biz_pkg: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Business package info"
    },
    created_ts: {
      type: DataTypes.BIGINT,
      allowNull: true,
      comment: "Created timestamp from Zalo"
    },
    oa_status: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "OA status"
    },
    raw_data: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Raw data từ API để lưu toàn bộ thông tin"
    },
    id: {
      autoIncrement: true,
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true
    },
    is_fr: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      comment: "Is friend (0 = No, 1 = Yes)"
    },
    is_blocked: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      comment: "Is blocked (0 = No, 1 = Yes)"
    },
    is_active: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      comment: "Is active (0 = No, 1 = Yes)"
    },
    is_active_pc: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      comment: "Is active on PC (0 = No, 1 = Yes)"
    },
    is_active_web: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      comment: "Is active on Web (0 = No, 1 = Yes)"
    },
    is_valid: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      comment: "Is valid (0 = No, 1 = Yes)"
    },
    zalo_cn_user_id: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Zalo CN User ID - ID của tài khoản Zalo CN đã lấy danh sách bạn bè này"
    }
  }, {
    sequelize,
    tableName: 'zalo_friends',
    schema: 'public',
    hasTrigger: true,
    timestamps: true,
    indexes: [
      {
        name: "idx_zalo_friends_created_at",
        fields: [
          { name: "created_at" },
        ]
      },
      {
        name: "idx_zalo_friends_global_id",
        fields: [
          { name: "global_id" },
        ]
      },
      {
        name: "idx_zalo_friends_phone_number",
        fields: [
          { name: "phone_number" },
        ]
      },
      {
        name: "idx_zalo_friends_user_id",
        fields: [
          { name: "user_id" },
        ]
      },
      {
        name: "idx_zalo_friends_zalo_cn_user_id",
        fields: [
          { name: "zalo_cn_user_id" },
        ]
      },
      {
        name: "zalo_friends_pkey",
        unique: true,
        fields: [
          { name: "id" },
        ]
      },
    ]
  });
};
