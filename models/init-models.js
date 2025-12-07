var DataTypes = require("sequelize").DataTypes;
var _SequelizeMeta = require("./sequelizeMeta");
var _AccessTokens = require("./accessTokens");
var _ClientCredentials = require("./clientCredentials");
var _OdooRequests = require("./odooRequests");
var _RefreshTokens = require("./refreshTokens");
var _SystemLogs = require("./systemLogs");
var _ZaloFriends = require("./zaloFriends");
var _ZaloGroupProfiles = require("./zaloGroupProfiles");
var _ZaloGroups = require("./zaloGroups");
var _ZaloLoginSuccessActions = require("./zaloLoginSuccessActions");
var _ZaloMessages = require("./zaloMessages");
var _ZaloQrCodeActions = require("./zaloQrCodeActions");
var _ZaloUserInfoActions = require("./zaloUserInfoActions");
var _ZaloUserProfiles = require("./zaloUserProfiles");

function initModels(sequelize) {
  var SequelizeMeta = _SequelizeMeta(sequelize, DataTypes);
  var AccessTokens = _AccessTokens(sequelize, DataTypes);
  var ClientCredentials = _ClientCredentials(sequelize, DataTypes);
  var OdooRequests = _OdooRequests(sequelize, DataTypes);
  var RefreshTokens = _RefreshTokens(sequelize, DataTypes);
  var SystemLogs = _SystemLogs(sequelize, DataTypes);
  var ZaloFriends = _ZaloFriends(sequelize, DataTypes);
  var ZaloGroupProfiles = _ZaloGroupProfiles(sequelize, DataTypes);
  var ZaloGroups = _ZaloGroups(sequelize, DataTypes);
  var ZaloLoginSuccessActions = _ZaloLoginSuccessActions(sequelize, DataTypes);
  var ZaloMessages = _ZaloMessages(sequelize, DataTypes);
  var ZaloQrCodeActions = _ZaloQrCodeActions(sequelize, DataTypes);
  var ZaloUserInfoActions = _ZaloUserInfoActions(sequelize, DataTypes);
  var ZaloUserProfiles = _ZaloUserProfiles(sequelize, DataTypes);

  RefreshTokens.belongsTo(AccessTokens, { as: "access_token", foreignKey: "access_token_id"});
  AccessTokens.hasMany(RefreshTokens, { as: "refresh_tokens", foreignKey: "access_token_id"});
  AccessTokens.belongsTo(ClientCredentials, { as: "client", foreignKey: "client_id"});
  ClientCredentials.hasMany(AccessTokens, { as: "access_tokens", foreignKey: "client_id"});
  RefreshTokens.belongsTo(ClientCredentials, { as: "client", foreignKey: "client_id"});
  ClientCredentials.hasMany(RefreshTokens, { as: "refresh_tokens", foreignKey: "client_id"});
  ZaloLoginSuccessActions.belongsTo(OdooRequests, { as: "odoo_request", foreignKey: "odoo_request_id"});
  OdooRequests.hasMany(ZaloLoginSuccessActions, { as: "zalo_login_success_actions", foreignKey: "odoo_request_id"});
  ZaloMessages.belongsTo(OdooRequests, { as: "odoo_request", foreignKey: "odoo_request_id"});
  OdooRequests.hasMany(ZaloMessages, { as: "zalo_messages", foreignKey: "odoo_request_id"});
  ZaloQrCodeActions.belongsTo(OdooRequests, { as: "odoo_request", foreignKey: "odoo_request_id"});
  OdooRequests.hasMany(ZaloQrCodeActions, { as: "zalo_qr_code_actions", foreignKey: "odoo_request_id"});
  ZaloUserInfoActions.belongsTo(OdooRequests, { as: "odoo_request", foreignKey: "odoo_request_id"});
  OdooRequests.hasMany(ZaloUserInfoActions, { as: "zalo_user_info_actions", foreignKey: "odoo_request_id"});
  ZaloGroupProfiles.belongsTo(ZaloLoginSuccessActions, { as: "zalo_login_success_action", foreignKey: "zalo_login_success_actions_id"});
  ZaloLoginSuccessActions.hasMany(ZaloGroupProfiles, { as: "zalo_group_profiles", foreignKey: "zalo_login_success_actions_id"});
  ZaloMessages.belongsTo(ZaloLoginSuccessActions, { as: "zalo_login_success_action", foreignKey: "zalo_login_success_actions_id"});
  ZaloLoginSuccessActions.hasMany(ZaloMessages, { as: "zalo_messages", foreignKey: "zalo_login_success_actions_id"});
  ZaloUserProfiles.belongsTo(ZaloLoginSuccessActions, { as: "zalo_login_success_action", foreignKey: "zalo_login_success_actions_id"});
  ZaloLoginSuccessActions.hasMany(ZaloUserProfiles, { as: "zalo_user_profiles", foreignKey: "zalo_login_success_actions_id"});
  ZaloLoginSuccessActions.belongsTo(ZaloQrCodeActions, { as: "zalo_qr_code_action", foreignKey: "zalo_qr_code_action_id"});
  ZaloQrCodeActions.hasMany(ZaloLoginSuccessActions, { as: "zalo_login_success_actions", foreignKey: "zalo_qr_code_action_id"});
  ZaloUserInfoActions.belongsTo(ZaloQrCodeActions, { as: "zalo_qr_code_action", foreignKey: "zalo_qr_code_action_id"});
  ZaloQrCodeActions.hasMany(ZaloUserInfoActions, { as: "zalo_user_info_actions", foreignKey: "zalo_qr_code_action_id"});

  return {
    SequelizeMeta,
    AccessTokens,
    ClientCredentials,
    OdooRequests,
    RefreshTokens,
    SystemLogs,
    ZaloFriends,
    ZaloGroupProfiles,
    ZaloGroups,
    ZaloLoginSuccessActions,
    ZaloMessages,
    ZaloQrCodeActions,
    ZaloUserInfoActions,
    ZaloUserProfiles,
  };
}
module.exports = initModels;
module.exports.initModels = initModels;
module.exports.default = initModels;
