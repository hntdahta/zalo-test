const Sequelize = require('sequelize');
module.exports = function(sequelize, DataTypes) {
  return sequelize.define('ZaloGroupProfiles', {
    group_id: {
      type: DataTypes.STRING(255),
      allowNull: false,
      comment: "Zalo Group ID (unique)",
      unique: "zalo_group_profiles_group_id_key"
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Tên group"
    },
    desc: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "Mô tả group"
    },
    type: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "Loại group"
    },
    creator_id: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "ID người tạo group"
    },
    version: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Version của group"
    },
    avt: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "URL avatar group"
    },
    full_avt: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "URL full avatar group"
    },
    sub_type: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "Loại phụ của group"
    },
    setting: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Cài đặt group"
    },
    created_time: {
      type: DataTypes.BIGINT,
      allowNull: true,
      comment: "Thời gian tạo (timestamp)"
    },
    global_id: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Global ID của group"
    },
    pending_approve: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Thông tin chờ phê duyệt"
    },
    extra_info: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Thông tin bổ sung"
    },
    zalo_login_success_actions_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "ID của login success action",
      references: {
        model: 'zalo_login_success_actions',
        key: 'id'
      }
    },
    raw_data: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Raw data từ API response"
    },
    id: {
      autoIncrement: true,
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true
    },
    member_ids: {
      type: DataTypes.JSONB,
      allowNull: true,
      defaultValue: [],
      comment: "Danh sách ID thành viên"
    },
    admin_ids: {
      type: DataTypes.JSONB,
      allowNull: true,
      defaultValue: [],
      comment: "Danh sách ID admin"
    },
    current_mems: {
      type: DataTypes.JSONB,
      allowNull: true,
      defaultValue: [],
      comment: "Danh sách thành viên hiện tại"
    },
    update_mems: {
      type: DataTypes.JSONB,
      allowNull: true,
      defaultValue: [],
      comment: "Danh sách thành viên được cập nhật"
    },
    mem_ver_list: {
      type: DataTypes.JSONB,
      allowNull: true,
      defaultValue: [],
      comment: "Danh sách version của thành viên"
    },
    admins: {
      type: DataTypes.JSONB,
      allowNull: true,
      defaultValue: [],
      comment: "Danh sách admin"
    },
    has_more_member: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      comment: "Có thêm thành viên hay không"
    },
    total_member: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      comment: "Tổng số thành viên"
    },
    max_member: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 1000,
      comment: "Số thành viên tối đa"
    },
    visibility: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      comment: "Độ hiển thị"
    },
    e2ee: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      comment: "End-to-end encryption"
    }
  }, {
    sequelize,
    tableName: 'zalo_group_profiles',
    schema: 'public',
    hasTrigger: true,
    timestamps: true,
    indexes: [
      {
        name: "idx_zalo_group_profiles_creator_id",
        fields: [
          { name: "creator_id" },
        ]
      },
      {
        name: "idx_zalo_group_profiles_group_id",
        unique: true,
        fields: [
          { name: "group_id" },
        ]
      },
      {
        name: "idx_zalo_group_profiles_login_success_action_id",
        fields: [
          { name: "zalo_login_success_actions_id" },
        ]
      },
      {
        name: "zalo_group_profiles_group_id_key",
        unique: true,
        fields: [
          { name: "group_id" },
        ]
      },
      {
        name: "zalo_group_profiles_pkey",
        unique: true,
        fields: [
          { name: "id" },
        ]
      },
    ]
  });
};
