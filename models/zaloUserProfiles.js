const Sequelize = require('sequelize');
module.exports = function(sequelize, DataTypes) {
  return sequelize.define('ZaloUserProfiles', {
    user_id: {
      type: DataTypes.STRING(255),
      allowNull: false,
      comment: "Zalo User ID (unique)",
      unique: "zalo_user_profiles_user_id_key"
    },
    username: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Username của user"
    },
    display_name: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Display name của user"
    },
    zalo_name: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Zalo name của user"
    },
    avatar: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "URL avatar của user"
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
      comment: "Status message của user"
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
    zalo_login_success_actions_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "Foreign key đến bảng zalo_login_success_actions",
      references: {
        model: 'zalo_login_success_actions',
        key: 'id'
      }
    },
    phonebook_version: {
      type: DataTypes.BIGINT,
      allowNull: true,
      comment: "Phonebook version"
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
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: false,
      comment: "Is friend"
    },
    is_blocked: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: false,
      comment: "Is blocked"
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: true,
      comment: "Is active"
    },
    is_active_pc: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: false,
      comment: "Is active on PC"
    },
    is_active_web: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: false,
      comment: "Is active on Web"
    },
    is_valid: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: true,
      comment: "Is valid"
    }
  }, {
    sequelize,
    tableName: 'zalo_user_profiles',
    schema: 'public',
    hasTrigger: true,
    timestamps: true,
    indexes: [
      {
        name: "idx_zalo_user_profiles_login_action_id",
        fields: [
          { name: "zalo_login_success_actions_id" },
        ]
      },
      {
        name: "idx_zalo_user_profiles_user_created",
        fields: [
          { name: "user_id" },
          { name: "created_at" },
        ]
      },
      {
        name: "zalo_user_profiles_pkey",
        unique: true,
        fields: [
          { name: "id" },
        ]
      },
      {
        name: "zalo_user_profiles_user_id_key",
        unique: true,
        fields: [
          { name: "user_id" },
        ]
      },
    ]
  });
};
