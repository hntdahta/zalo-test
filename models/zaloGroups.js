const Sequelize = require('sequelize');
module.exports = function(sequelize, DataTypes) {
  return sequelize.define('ZaloGroups', {
    group_id: {
      type: DataTypes.STRING(255),
      allowNull: false,
      comment: "Zalo Group ID"
    },
    zalo_cn_user_id: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Zalo CN User ID - ID của tài khoản Zalo CN đã lấy thông tin group này"
    },
    name: {
      type: DataTypes.STRING(500),
      allowNull: true,
      comment: "Tên nhóm"
    },
    desc: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "Mô tả nhóm"
    },
    type: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "Loại nhóm"
    },
    creator_id: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "ID người tạo nhóm"
    },
    version: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Version của group"
    },
    avt: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "URL avatar nhóm"
    },
    full_avt: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "URL full avatar nhóm"
    },
    member_ids: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Danh sách member IDs (array)"
    },
    admin_ids: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Danh sách admin IDs (array)"
    },
    current_mems: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Current members (array)"
    },
    update_mems: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Update members (array)"
    },
    mem_ver_list: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Member version list (array of strings)"
    },
    admins: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Admins information (array)"
    },
    sub_type: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "Sub type của nhóm"
    },
    total_member: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "Tổng số thành viên"
    },
    max_member: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "Số thành viên tối đa"
    },
    setting: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Cài đặt nhóm (object)"
    },
    created_time: {
      type: DataTypes.BIGINT,
      allowNull: true,
      comment: "Thời gian tạo (timestamp)"
    },
    visibility: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "Visibility của nhóm"
    },
    global_id: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Global ID của nhóm"
    },
    pending_approve: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Pending approve information (object với time và uids)"
    },
    extra_info: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Extra information (object)"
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
    has_more_member: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      comment: "Has more member (0 = No, 1 = Yes)"
    },
    e2ee: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      comment: "End-to-end encryption (0 = No, 1 = Yes)"
    }
  }, {
    sequelize,
    tableName: 'zalo_groups',
    schema: 'public',
    hasTrigger: true,
    timestamps: true,
    indexes: [
      {
        name: "idx_zalo_groups_created_at",
        fields: [
          { name: "created_at" },
        ]
      },
      {
        name: "idx_zalo_groups_global_id",
        fields: [
          { name: "global_id" },
        ]
      },
      {
        name: "idx_zalo_groups_group_id",
        fields: [
          { name: "group_id" },
        ]
      },
      {
        name: "idx_zalo_groups_group_id_zalo_cn_user_id",
        unique: true,
        fields: [
          { name: "group_id" },
          { name: "zalo_cn_user_id" },
        ]
      },
      {
        name: "idx_zalo_groups_zalo_cn_user_id",
        fields: [
          { name: "zalo_cn_user_id" },
        ]
      },
      {
        name: "zalo_groups_pkey",
        unique: true,
        fields: [
          { name: "id" },
        ]
      },
    ]
  });
};
