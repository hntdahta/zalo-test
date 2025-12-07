const { Zalo, GroupEventType, GroupMessage, UserMessage } = require("zca-js");
const { HttpProxyAgent } = require("http-proxy-agent");
const { HttpsProxyAgent } = require("https-proxy-agent");
const nodefetch = require("node-fetch");
// node-fetch v3 exports as ESM, need to use default or the module itself
const fetchPolyfill = nodefetch.default || nodefetch;
const OdooRequestsDAL = require("../DAL/odoo-requests.dal");
const ZaloQrCodeActionsDAL = require("../DAL/zalo-qr-code-actions.dal");
const ZaloMessagesDAL = require("../DAL/zalo-messages.dal");
const ZaloLoginSuccessActionsDAL = require("../DAL/zalo-login-success-actions.dal");
const ZaloUserInfoActionsDAL = require("../DAL/zalo-user-info-actions.dal");
const ZaloUserProfilesDAL = require("../DAL/zalo-user-profiles.dal");
const ZaloGroupProfilesDAL = require("../DAL/zalo-group-profiles.dal");
const ZaloFriendsDAL = require("../DAL/zalo-friends.dal");
const ZaloGroupsDAL = require("../DAL/zalo-groups.dal");
const SystemLogsDAL = require("../DAL/system-logs.dal");
const SocketService = require('./socket.service');
const { ThreadType } = require("zca-js");

class ZaloService {
  constructor() {
    console.log("ZaloService constructor");
    // Mảng để chứa các Zalo API instances
    this.zaloInstances = [];
    
    // Proxy pool configuration
    // Load from environment variables or use empty array
    // Format: PROXY_HOST, PROXY_PORT, PROXY_USERNAME, PROXY_PASSWORD
    this.proxyPool = process.env.PROXY_HOST ? [
      { 
        host: process.env.PROXY_HOST, 
        port: parseInt(process.env.PROXY_PORT) || 0, 
        username: process.env.PROXY_USERNAME || '', 
        password: process.env.PROXY_PASSWORD || '' 
      },
    ] : [];
    
    // Index để track proxy hiện tại (round-robin)
    this.currentProxyIndex = 0;
    
    // Helper function để log errors vào system_logs
    this.logError = async (error, context = {}) => {
      await SystemLogsDAL.createErrorLog(error, {
        module: 'zalo.service',
        level: 'ERROR',
        context: context,
        defaultFilePath: __filename
      });
    };
    
    // Interval để check active sessions mỗi 1 phút
    this.sessionCheckInterval = null;
    
    // Biến cờ để tránh chạy nhiều lần check đồng thời
    this.isCheckingSessions = false;
    
    // Khởi động session check interval
    this.startSessionCheckInterval();
  }

  /**
   * Lấy proxy tiếp theo từ pool (round-robin)
   * @returns {Object} Proxy object với { host, port, username, password }
   */
  getNextProxy() {
    const proxy = this.proxyPool[this.currentProxyIndex];
    this.currentProxyIndex = (this.currentProxyIndex + 1) % this.proxyPool.length;
    return proxy;
  }

  /**
   * Tạo proxy URL string từ proxy object
   * @param {Object} proxy - Proxy object
   * @returns {string} Proxy URL string
   */
  getProxyUrl(proxy) {
    // Proxy URL nên dùng http:// vì proxy server thường chạy trên HTTP
    // Ngay cả khi tunnel HTTPS traffic
    return `http://${proxy.username}:${proxy.password}@${proxy.host}:${proxy.port}`;
  }

  /**
   * Tạo Zalo instance mới với proxy
   * @param {Object} options - Options cho Zalo instance
   * @returns {Zalo} Zalo instance
   */
  createZaloInstance(options = {}) {
    // Lấy proxy tiếp theo
    const proxy = this.getNextProxy();
    const proxyUrl = this.getProxyUrl(proxy);
    
    console.log(`🔐 Tạo Zalo instance với proxy: ${proxy.host}:${proxy.port}`);
    
    // Image metadata getter function
    const imageMetadataGetter = async (filePath) => {
      try {
        const fs = require('fs');
        const path = require('path');
        const imageSize = require('image-size');
        
        // Kiểm tra file có tồn tại không
        if (!fs.existsSync(filePath)) {
          throw new Error(`File not found: ${filePath}`);
        }
        
        // Đọc metadata của image
        // image-size có thể export default hoặc named export
        const sizeOf = imageSize.default || imageSize.imageSize || imageSize;
        const dimensions = sizeOf(filePath);
        const stats = fs.statSync(filePath);
        const ext = path.extname(filePath).toLowerCase();
        
        // Xác định mime type từ extension
        const mimeTypes = {
          '.jpg': 'image/jpeg',
          '.jpeg': 'image/jpeg',
          '.png': 'image/png',
          '.gif': 'image/gif',
          '.webp': 'image/webp',
          '.bmp': 'image/bmp'
        };
        
        const mimeType = mimeTypes[ext] || 'image/jpeg';
        
        return {
          fileName: path.basename(filePath),
          fileSize: stats.size,
          mimeType: mimeType,
          width: dimensions.width,
          height: dimensions.height,
          type: dimensions.type
        };
      } catch (error) {
        console.error('Error getting image metadata:', error);
        // Trả về metadata mặc định nếu có lỗi
        const fs = require('fs');
        const path = require('path');
        const stats = fs.existsSync(filePath) ? fs.statSync(filePath) : null;
        
        return {
          fileName: path.basename(filePath),
          fileSize: stats ? stats.size : 0,
          mimeType: 'image/jpeg',
          width: 0,
          height: 0,
          type: 'unknown'
        };
      }
    };
    
    // Tạo Zalo instance với proxy
    // Sử dụng HttpsProxyAgent vì nó có thể xử lý cả HTTP và HTTPS requests
    // HttpsProxyAgent tự động xử lý CONNECT method cho HTTPS tunneling
    const zaloInstance = new Zalo({
      selfListen: options.selfListen !== undefined ? options.selfListen : true,
      checkUpdate: options.checkUpdate !== undefined ? options.checkUpdate : true,
      logging: options.logging !== undefined ? options.logging : false,
      imageMetadataGetter: imageMetadataGetter,
      agent: new HttpsProxyAgent(proxyUrl),
      // @ts-ignore
      polyfill: fetchPolyfill
    });
    
    return zaloInstance;
  }

  /**
   * Tạo QR code cho Zalo login
   * @param {string} odoo_id - Odoo ID để xác định user
   * @param {Object} requestInfo - Request information (ip, domain)
   * @returns {Promise<string>} Base64 QR code image
   */
  async generateQR(odoo_id, requestInfo = {}) {
    try {
      // Tìm hoặc tạo odoo_request record (vì odoo_id là unique)
      const odooRequest = await OdooRequestsDAL.findOrCreateByOdooId(odoo_id, {
        ip: requestInfo.ip || null,
        domain: requestInfo.domain || null
      });
      let zaloQrCodeAction = null, zaloUserInfoAction = null, zaloLoginSuccessAction = null;

      // Tạo Zalo instance mới với proxy cho mỗi QR generation
      const zalo = this.createZaloInstance();
      
      const base64 = await new Promise(async (resolve, reject) => {
        try {
          const api = await zalo.loginQR({}, async (qrPath) => {
            // đã lưu mã qr
            // console.log(`QR data received:`, JSON.stringify(qrPath, null, 2));

            // Lưu QR code action vào database
            if (qrPath?.type === 0) {
              try {
                zaloQrCodeAction = await ZaloQrCodeActionsDAL.create({
                  odoo_request_id: odooRequest.id,
                  type: qrPath.type || 0,
                  image: qrPath.data?.image || null,
                  code: qrPath.data?.code || null,
                  options: qrPath.data?.options || null,
                  token: qrPath.data?.token || null,
                  actions: qrPath.actions || null
                });
                console.log(`QR code action saved for odoo_request_id: ${odooRequest.id}`);
              } catch (error) {
                console.error("Error saving QR code action:", error);
              }
            }

            if (qrPath?.type === 2) {
              try {
                zaloUserInfoAction = await ZaloUserInfoActionsDAL.create({
                  odoo_request_id: odooRequest.id,
                  zalo_qr_code_action_id: zaloQrCodeAction?.id || null,
                  type: qrPath.type || 2,
                  avatar: qrPath.data?.avatar || null,
                  display_name: qrPath.data?.display_name || null,
                  actions: qrPath.actions || null
                });
                console.log(`User info action saved for odoo_request_id: ${odooRequest.id}`);
              } catch (error) {
                console.error("Error saving user info action:", error);
              }
            }

            if (qrPath?.type === 4) {
              try {
                // Lấy user ID từ API nếu có
                let userId = null;
                try {
                  userId = api.getOwnId();
                } catch (error) {
                  // User ID chưa sẵn sàng, sẽ được cập nhật sau
                }

                // Revoke tất cả các phiên cũ của cùng user_id trước khi tạo phiên mới
                if (userId) {
                  try {
                    await ZaloLoginSuccessActionsDAL.revokePreviousSessionsByUserId(userId);
                  } catch (error) {
                    console.error("Error revoking previous sessions:", error);
                    // Tiếp tục tạo phiên mới dù có lỗi khi revoke
                  }
                }

                zaloLoginSuccessAction = await ZaloLoginSuccessActionsDAL.create({
                  odoo_request_id: odooRequest.id,
                  zalo_qr_code_action_id: zaloQrCodeAction?.id || null,
                  type: qrPath.type || 4,
                  cookie: qrPath.data?.cookie || null,
                  imei: qrPath.data?.imei || null,
                  user_agent: qrPath.data?.userAgent || null,
                  user_id: userId,
                  actions: qrPath.actions || null,
                  is_revoked: false // Mặc định là false
                });
                console.log(`Login success action saved for odoo_request_id: ${odooRequest.id}, user_id: ${userId}`);

                // Nếu user_id được cập nhật sau, revoke các phiên cũ
                if (!userId && zaloLoginSuccessAction.id) {
                  // Lưu lại action ID để revoke sau khi có user_id
                  // Sẽ được xử lý trong setTimeout bên dưới
                }

                // Đánh dấu QR code action đã login thành công
                if (zaloQrCodeAction && zaloQrCodeAction.id) {
                  try {
                    zaloQrCodeAction.is_logged_in = true;
                    zaloQrCodeAction.login_success_at = new Date();
                    await zaloQrCodeAction.save();
                    console.log(`QR code action marked as logged in: ${zaloQrCodeAction.id}`);
                  } catch (error) {
                    console.error("Error updating QR code action login status:", error);
                  }
                }
              } catch (error) {
                console.error("Error saving login success action:", error);
              }
            }

            if (!!qrPath?.data?.image) {
              resolve({
                base64: qrPath.data.image,
                qr_code_action_id: zaloQrCodeAction?.id || null
              });
            }
          });

          console.log(`LoginQR process completed`);
          
          // Thêm API instance vào mảng quản lý
          this.zaloInstances.push({
            api: api,
            odoo_request_id: odooRequest.id, // Odoo request ID
            odoo_request: odooRequest,
            zalo_qr_code_action: zaloQrCodeAction,
            zalo_user_info_action: zaloUserInfoAction,
            zalo_login_success_action: zaloLoginSuccessAction,
            userId: zaloLoginSuccessAction.user_id, // Sẽ được set khi login thành công
            isActive: false,
            createdAt: new Date(),
            userProfilesCache: {}, // Cache cho user profiles để tránh query DB nhiều lần
            groupProfilesCache: {} // Cache cho group profiles để tránh query DB nhiều lần
          });

          // Event listeners
          api.listener.on("message", (message) => {
            // console.log("Zalo message received:", message);
            this.handleMessage(message, api);
          });

          api.listener.on("reaction", (reaction) => {
            // console.log("Zalo reaction received:", JSON.stringify(reaction, null, 2));
            this.handleReaction(reaction, api);
          });

          api.listener.on("undo", (undo) => {
            console.log("Zalo undo received:", undo);
          });

          api.listener.on("group_event", (data) => {
            if (data.type == GroupEventType.JOIN_REQUEST) {
                // sự kiện yêu cầu tham gia
                console.log("Zalo group join request received:", data);
            } else {
                // các sự kiện khác
                console.log("Zalo group event received:", data);
            }
          });

          api.listener.start(); // bắt đầu lắng nghe sự kiện
          
          // Lấy user ID sau khi login thành công
          setTimeout(async () => {
            try {
              const userId = api.getOwnId();
              if (userId) {
                // Cập nhật thông tin user trong mảng
                const instance = this.zaloInstances.find(inst => inst.api === api);
                if (instance) {
                  instance.userId = userId;
                  instance.isActive = true;
                }
                console.log(`Đã đăng nhập vào tài khoản ${userId}`);

                // Cập nhật user_id trong login success action nếu chưa có
                if (instance && instance.zalo_login_success_action) {
                  const loginAction = instance.zalo_login_success_action;
                  const hadUserIdBefore = !!loginAction.user_id;
                  
                  loginAction.user_id = userId;
                  await loginAction.save();

                  // Nếu trước đó chưa có user_id, revoke các phiên cũ của user này
                  if (!hadUserIdBefore) {
                    try {
                      await ZaloLoginSuccessActionsDAL.revokePreviousSessionsByUserId(
                        userId, 
                        loginAction.id
                      );
                    } catch (error) {
                      console.error("Error revoking previous sessions after user_id update:", error);
                    }
                  }
                }

                // Lưu session data vào database
                await this.saveSessionData(api);
              }
            } catch (error) {
              console.error("Error getting user ID:", error);
            }
          }, 2000);

        } catch (error) {
          reject(error);
        }
      });

      return base64;
    } catch (error) {
      console.error('Lỗi khi tạo QR:', error);
      await this.logError(error, {
        functionName: 'createQrCode',
        odoo_id: odoo_id,
        action: 'create_qr_code'
      });
      throw error;
    }
  }

  /**
   * Lưu session data vào database
   * @param {string} odoo_id - Odoo ID
   * @param {string} userId - Zalo user ID
   * @param {Object} api - Zalo API instance
   */
  async saveSessionData(api) {
    try {
      // Lấy session data từ API
      const sessionData = api.getContext();
    } catch (error) {
      console.error("Error saving session data:", error);
    }
  }

  /**
   * Xử lý tin nhắn từ Zalo
   * @param {Object} message - Tin nhắn từ Zalo
   * @param {Object} api - Zalo API instance
   */
  async handleMessage(message, api) {
    console.log('message', message)
    await new Promise(resolve => setTimeout(resolve, 100));
    let messageData = null;

    try {
      
      // Tìm odoo_id từ API instance
      const instance = this.zaloInstances.find(inst => inst.api === api);
      if (!instance) {
        console.log("Instance not found for message");
        return;
      }

      const odoo_request_id = instance.odoo_request_id;
      const zalo_login_success_actions_id = instance.zalo_login_success_action?.id || null;
      
      // Xử lý sticker nếu msgType là chat.sticker
      if (api && message.data?.msgType === 'chat.sticker' && message.data?.content?.id) {
        try {
          console.log(`\n🎨 Đang lấy chi tiết sticker với ID: ${message.data.content.id}`);
          const stickerDetail = await api.getStickersDetail(message.data.content.id);
          console.log(`\n✅ Thông tin sticker (ID: ${message.data.content.id}):`);
          console.log("=".repeat(60));
          console.log(JSON.stringify(stickerDetail, null, 2));
          console.log("=".repeat(60));
          message.data.content = stickerDetail?.[0] ?? message.data.content
        } catch (stickerError) {
          console.error(`\n❌ Lỗi khi lấy thông tin sticker ${message.data.content.id}:`, stickerError.message);
        }
      }

      // Kiểm tra xem có msgId trong message không
      const msgId = message.data?.msgId?.toString() || null;

      let isSelf = !!message?.isSelf;


      if (msgId && isSelf) {
        // Tìm message trong DB theo msgId
        const existingMessage = await ZaloMessagesDAL.getByMsgIdAndIsSelf(msgId, isSelf);

        if (existingMessage) {
          // Nếu tìm thấy, update các field còn lại
          console.log(`🔄 Tìm thấy message tạm với msgId: ${msgId}, đang update...`);
          
          // Chuẩn bị data để update
          const updateData = await this.prepareMessageUpdateData(message, zalo_login_success_actions_id);
          // Update message
          const updatedMessage = await ZaloMessagesDAL.updateById(existingMessage.id, updateData);
          
          if (updatedMessage) {
            messageData = updatedMessage.toJSON ? updatedMessage.toJSON() : updatedMessage;
            console.log(`✅ Đã update message với msgId: ${msgId}`);
          } else {
            console.warn(`⚠️ Không thể update message với msgId: ${msgId}`);
            // Fallback: tạo mới như bình thường
            messageData = await this.saveMessage(odoo_request_id, message, zalo_login_success_actions_id);
          }
        } else {
          // Không tìm thấy, tạo mới như bình thường
          messageData = await this.saveMessage(odoo_request_id, message, zalo_login_success_actions_id);
        }
      } else {
        // Không có msgId, tạo mới như bình thường
        messageData = await this.saveMessage(odoo_request_id, message, zalo_login_success_actions_id);
      }

      // Get user info hoặc group info dựa vào message_class (nếu có api instance)
      if (api) {
        if (messageData.message_class === 'UserMessage') {
          // Xử lý user profile cho uid_from và id_to
          await this.getAndLogUserInfo(api, message.data?.uidFrom, message.data?.idTo, zalo_login_success_actions_id);
        } else if (messageData.message_class === 'GroupMessage') {
          // Xử lý group profile cho thread_id (nếu có)
          const threadId = message.threadId || message.data?.threadId;
          if (threadId) {
            await this.getAndLogGroupInfo(api, threadId, zalo_login_success_actions_id);
          }
          // Vẫn lấy user info cho uid_from (người gửi trong group)
          if (message.data?.uidFrom) {
            await this.getAndLogUserInfo(api, message.data?.uidFrom, null, zalo_login_success_actions_id);
          }
        } else {
          // Fallback: nếu không xác định được message_class, thử lấy user info
          await this.getAndLogUserInfo(api, message.data?.uidFrom, message.data?.idTo, zalo_login_success_actions_id);
        }
      }

      // Emit tin nhắn qua Socket.IO
      const odoo_id = instance.odoo_request?.odoo_id;
      if (odoo_id) {
        // Lấy sender_info nếu có uid_from
        let senderInfo = null;
        if (messageData.uid_from && api) {
          try {
            senderInfo = await this.getUserInfoWithCache(api, messageData.uid_from, zalo_login_success_actions_id);
            if(typeof senderInfo.toJSON === 'function'){
              senderInfo = senderInfo.toJSON()
            }
          } catch (error) {
            console.error(`Error getting sender info for ${messageData.uid_from}:`, error.message);
          }
        }


        // Lấy thread_id và user_id để filter
        const thread_id = messageData.thread_id || message.threadId || message.data?.threadId;
        const user_id = instance.userId || null; // Lấy user_id từ instance
        const thread = await ZaloMessagesDAL.getThreadById(odoo_request_id, user_id, thread_id);
        let thread_info = null;

        if(thread) {
          const threadId = thread.thread_id;
          const messageClass = thread.message_class; // 'UserMessage' hoặc 'GroupMessage'
          let threadInfo = null;

          try {
            // Xác định loại thread dựa vào message_class
            const isUserMessage = messageClass === 'UserMessage';
            const isGroupMessage = messageClass === 'GroupMessage';

            if (isUserMessage) {
              // Xử lý như user: cache → DB → API
              // 1. Check user cache
              if (instance && instance.userProfilesCache && instance.userProfilesCache[threadId]) {
                const userProfile = instance.userProfilesCache[threadId];
                threadInfo = {
                  type: 'user',
                  user_id: userProfile.user_id,
                  display_name: userProfile.display_name,
                  avatar: userProfile.avatar,
                  username: userProfile.username,
                  zalo_name: userProfile.zalo_name
                };
                // console.log(`\n💾 Thread ${threadId} - User profile từ cache`);
              }
              // 2. Check user DB
              else if (!threadInfo) {
                const userProfile = await ZaloUserProfilesDAL.getByUserId(threadId);
                if (userProfile) {
                  threadInfo = {
                    type: 'user',
                    user_id: userProfile.user_id,
                    display_name: userProfile.display_name,
                    avatar: userProfile.avatar,
                    username: userProfile.username,
                    zalo_name: userProfile.zalo_name
                  };
                  // Cache lại
                  if (instance) {
                    instance.userProfilesCache[threadId] = userProfile;
                  }
                  // console.log(`\n💾 Thread ${threadId} - User profile từ DB`);
                }
              }
              // 3. Gọi user API
              if (!threadInfo && instance && instance.api) {
                try {
                  // console.log(`\n🔄 Thread ${threadId} - Đang gọi getUserInfo...`);
                  await this.getAndLogUserInfo(instance.api, threadId, null, instance.zalo_login_success_action?.id);
                  // Lấy lại từ cache sau khi đã lưu
                  if (instance.userProfilesCache[threadId]) {
                    const userProfile = instance.userProfilesCache[threadId];
                    threadInfo = {
                      type: 'user',
                      user_id: userProfile.user_id,
                      display_name: userProfile.display_name,
                      avatar: userProfile.avatar,
                      username: userProfile.username,
                      zalo_name: userProfile.zalo_name
                    };
                    // console.log(`\n✅ Thread ${threadId} - User profile từ API`);
                  }
                } catch (userApiError) {
                  console.log(`\n⚠️ Thread ${threadId} - getUserInfo không thành công: ${userApiError.message}`);
                }
              }
            } else if (isGroupMessage) {
              // Xử lý như group: cache → DB → API
              // 1. Check group cache
              if (instance && instance.groupProfilesCache && instance.groupProfilesCache[threadId]) {
                const groupProfile = instance.groupProfilesCache[threadId];
                threadInfo = {
                  type: 'group',
                  group_id: groupProfile.group_id,
                  name: groupProfile.name,
                  avatar: groupProfile.avt,
                  total_member: groupProfile.total_member,
                  creator_id: groupProfile.creator_id
                };
                // console.log(`\n💾 Thread ${threadId} - Group profile từ cache`);
              }
              // 2. Check group DB
              else if (!threadInfo) {
                const groupProfile = await ZaloGroupProfilesDAL.getByGroupId(threadId);
                if (groupProfile) {
                  threadInfo = {
                    type: 'group',
                    group_id: groupProfile.group_id,
                    name: groupProfile.name,
                    avatar: groupProfile.avt,
                    total_member: groupProfile.total_member,
                    creator_id: groupProfile.creator_id
                  };
                  // Cache lại
                  if (instance) {
                    instance.groupProfilesCache[threadId] = groupProfile;
                  }
                  // console.log(`\n💾 Thread ${threadId} - Group profile từ DB`);
                }
              }
              // 3. Gọi group API
              if (!threadInfo && instance && instance.api) {
                try {
                  // console.log(`\n🔄 Thread ${threadId} - Đang gọi getGroupInfo...`);
                  await this.getAndLogGroupInfo(instance.api, threadId, instance.zalo_login_success_action?.id);
                  // Lấy lại từ cache sau khi đã lưu
                  if (instance.groupProfilesCache[threadId]) {
                    const groupProfile = instance.groupProfilesCache[threadId];
                    threadInfo = {
                      type: 'group',
                      group_id: groupProfile.group_id,
                      name: groupProfile.name,
                      avatar: groupProfile.avt,
                      total_member: groupProfile.total_member,
                      creator_id: groupProfile.creator_id
                    };
                    // console.log(`\n✅ Thread ${threadId} - Group profile từ API`);
                  }
                } catch (groupApiError) {
                  console.log(`\n⚠️ Thread ${threadId} - getGroupInfo không thành công: ${groupApiError.message}`);
                }
              }
            }

            // Thêm thông tin vào thread
            if (threadInfo) {
              thread_info = threadInfo;
            }

          } catch (error) {
            console.error(`\n❌ Lỗi khi xử lý thread ${threadId}:`, error.message);
          }
        }

        const _ = {
          ...messageData,
          id: messageData.id,
          msg_type: messageData.msg_type,
          d_name: messageData.d_name,
          is_self: messageData.is_self,
          created_at: messageData.created_at,
          updated_at: messageData.updated_at,
          content: messageData.content,
          thread_id: thread_id,
          message_class: messageData.message_class,
          uid_from: messageData.uid_from,
          sender_info: senderInfo,
          user_id,
          thread_info: thread_info
        }
        delete _.params_ext;
        delete _.property_ext;
        if(_.sender_info?.raw_data){
          delete _.sender_info.raw_data;
        }

        SocketService.emitToUser(odoo_id, 'zalo:message', {
          message: _,
          timestamp: new Date().toISOString()
        }, user_id, thread_id); // Truyền user_id và thread_id để filter
      }
    } catch (error) {
      console.error("Error handling message:", error);
      await this.logError(error, {
        functionName: 'handleMessage',
        messageData: messageData ? {
          uid_from: messageData.uid_from,
          thread_id: messageData.threadId,
          message_type: messageData.type
        } : null
      });
    }
  }

  async saveMessage(odoo_request_id, message, zalo_login_success_actions_id = null) {
    try {
      // Xác định message_class: UserMessage hoặc GroupMessage
      let messageClass = null;
      if (message instanceof UserMessage) {
        messageClass = 'UserMessage';
      } else if (message instanceof GroupMessage) {
        messageClass = 'GroupMessage';
      } else {
        // Fallback: kiểm tra các thuộc tính khác nếu instanceof không hoạt động
        // Có thể kiểm tra message.constructor.name hoặc các thuộc tính đặc trưng
        if (message.constructor && message.constructor.name === 'UserMessage') {
          messageClass = 'UserMessage';
        } else if (message.constructor && message.constructor.name === 'GroupMessage') {
          messageClass = 'GroupMessage';
        }
      }

      const messageData = {
        odoo_request_id: odoo_request_id,
        zalo_login_success_actions_id: zalo_login_success_actions_id,
        type: message.type || 0,
        message_class: messageClass,
        action_id: message.data?.actionId || null,
        msg_id: message.data?.msgId || null,
        cli_msg_id: message.data?.cliMsgId || null,
        msg_type: message.data?.msgType || null,
        uid_from: message.data?.uidFrom || null,
        id_to: message.data?.idTo || null,
        d_name: message.data?.dName || null,
        ts: message.data?.ts || null,
        status: message.data?.status || null,
        content: message.data?.content || null,
        notify: message.data?.notify || null,
        ttl: message.data?.ttl || null,
        user_id: message.data?.userId || null,
        uin: message.data?.uin || null,
        top_out: message.data?.topOut || null,
        top_out_time_out: message.data?.topOutTimeOut || null,
        top_out_impr_time_out: message.data?.topOutImprTimeOut || null,
        property_ext: message.data?.propertyExt || null,
        params_ext: message.data?.paramsExt || null,
        cmd: message.data?.cmd || null,
        st: message.data?.st || null,
        at: message.data?.at || null,
        real_msg_id: message.data?.realMsgId || null,
        thread_id: message.threadId || null,
        is_self: message.isSelf || false
      };

      await ZaloMessagesDAL.create(messageData);

      return messageData;
    } catch (error) {
      console.error("Error saving message:", error);
      await this.logError(error, {
        functionName: 'saveMessage',
        odoo_request_id: odoo_request_id,
        messageData: message ? {
          threadId: message.threadId,
          type: message.type,
          uid_from: message.data?.uid_from
        } : null
      });
      throw error;
    }
  }

  /**
   * Chuẩn bị data để update message (khi đã có msgId trong DB)
   * @param {Object} message - Message object từ Zalo
   * @param {number} zalo_login_success_actions_id - Zalo login success action ID
   * @returns {Promise<Object>} Data để update
   */
  async prepareMessageUpdateData(message, zalo_login_success_actions_id = null) {
    // Xác định message_class: UserMessage hoặc GroupMessage
    let messageClass = null;
    if (message instanceof UserMessage) {
      messageClass = 'UserMessage';
    } else if (message instanceof GroupMessage) {
      messageClass = 'GroupMessage';
    } else {
      // Fallback: kiểm tra các thuộc tính khác nếu instanceof không hoạt động
      if (message.constructor && message.constructor.name === 'UserMessage') {
        messageClass = 'UserMessage';
      } else if (message.constructor && message.constructor.name === 'GroupMessage') {
        messageClass = 'GroupMessage';
      }
    }

    const updateData = {
      zalo_login_success_actions_id: zalo_login_success_actions_id,
      type: message.type || 0,
      message_class: messageClass,
      action_id: message.data?.actionId || null,
      cli_msg_id: message.data?.cliMsgId || null,
      msg_type: message.data?.msgType || null,
      uid_from: message.data?.uidFrom || null,
      id_to: message.data?.idTo || null,
      d_name: message.data?.dName || null,
      ts: message.data?.ts || null,
      status: message.data?.status || null,
      content: message.data?.content || null,
      notify: message.data?.notify || null,
      ttl: message.data?.ttl || null,
      user_id: message.data?.userId || null,
      uin: message.data?.uin || null,
      top_out: message.data?.topOut || null,
      top_out_time_out: message.data?.topOutTimeOut || null,
      top_out_impr_time_out: message.data?.topOutImprTimeOut || null,
      property_ext: message.data?.propertyExt || null,
      params_ext: message.data?.paramsExt || null,
      cmd: message.data?.cmd || null,
      st: message.data?.st || null,
      at: message.data?.at || null,
      real_msg_id: message.data?.realMsgId || null,
      thread_id: message.threadId || null,
      is_self: message.isSelf || false
    };

    // Loại bỏ các field undefined để không update những field không cần thiết
    // Giữ lại null vì có thể cần set field về null
    Object.keys(updateData).forEach(key => {
      if (updateData[key] === undefined) {
        delete updateData[key];
      }
    });

    return updateData;
  }

  /**
   * Lấy và lưu thông tin user từ Zalo API vào database
   * @param {Object} api - Zalo API instance
   * @param {string} uidFrom - User ID người gửi
   * @param {string} idTo - User ID người nhận
   * @param {number} zalo_login_success_actions_id - Login success action ID
   */
  async getAndLogUserInfo(api, uidFrom = null, idTo = null, zalo_login_success_actions_id = null) {
    try {
      // Tìm instance để lấy zalo_login_success_actions_id và cache
      const instance = this.zaloInstances.find(inst => inst.api === api);
      
      if (!instance) {
        console.error("Instance not found for getAndLogUserInfo");
        return;
      }

      // Khởi tạo cache nếu chưa có
      if (!instance.userProfilesCache) {
        instance.userProfilesCache = {};
      }

      if (!zalo_login_success_actions_id && instance.zalo_login_success_action) {
        zalo_login_success_actions_id = instance.zalo_login_success_action.id;
      }

      // Set để tránh duplicate nếu uidFrom === idTo
      const userIds = new Set();
      
      if (uidFrom) {
        userIds.add(uidFrom);
      }
      
      if (idTo) {
        userIds.add(idTo);
      }

      // Lấy thông tin user cho từng user_id
      for (const userId of userIds) {
        try {
          // Check cache trước
          let existingProfile = instance.userProfilesCache[userId];
          
          // Nếu không có trong cache thì query DB
          if (!existingProfile) {
            existingProfile = await ZaloUserProfilesDAL.getByUserId(userId);
            // Cache lại kết quả (có thể là null)
            instance.userProfilesCache[userId] = existingProfile;
          } else {
            // console.log(`\n💾 User profile ${userId} được lấy từ cache`);
          }
          
          // Kiểm tra nếu cần gọi API (chưa có hoặc đã quá 1 giờ)
          const shouldFetchFromAPI = !existingProfile || this.shouldUpdateProfile(existingProfile.updated_at);
          
          if (!shouldFetchFromAPI && existingProfile) {
            // console.log(`\n✅ User profile ${userId} đã có trong DB và còn mới (${this.getDaysSinceUpdate(existingProfile.updated_at)} giờ), bỏ qua API call.`);
            continue;
          }

          if (existingProfile) {
            // console.log(`\n🔄 User profile ${userId} đã quá 1 giờ (${this.getDaysSinceUpdate(existingProfile.updated_at)} giờ), đang cập nhật...`);
          } else {
            // console.log(`\n📞 User profile ${userId} chưa có trong DB, đang gọi getUserInfo...`);
          }

          const userInfoResponse = await api.getUserInfo(userId);
          
          console.log(`\n✅ Thông tin user (${userId}):`);
          console.log("=".repeat(60));
          console.log(JSON.stringify(userInfoResponse, null, 2));
          console.log("=".repeat(60));
          
          // Parse data từ response (có structure changed_profiles[userId])
          let userProfileData = null;
          
          if (userInfoResponse && userInfoResponse.changed_profiles && userInfoResponse.changed_profiles[userId]) {
            userProfileData = userInfoResponse.changed_profiles[userId];
          } else if (userInfoResponse && userInfoResponse.userId) {
            // Nếu response trả về trực tiếp user data
            userProfileData = userInfoResponse;
          }

          if (userProfileData) {
            // Map data từ API response sang database schema
            const profileData = {
              user_id: userProfileData.userId || userId,
              username: userProfileData.username || null,
              display_name: userProfileData.displayName || null,
              zalo_name: userProfileData.zaloName || null,
              avatar: userProfileData.avatar || null,
              bgavatar: userProfileData.bgavatar || null,
              cover: userProfileData.cover || null,
              gender: userProfileData.gender !== undefined ? userProfileData.gender : null,
              dob: userProfileData.dob !== undefined ? userProfileData.dob : null,
              sdob: userProfileData.sdob || null,
              status: userProfileData.status || null,
              phone_number: userProfileData.phoneNumber || null,
              is_fr: userProfileData.isFr !== undefined ? Boolean(userProfileData.isFr) : null,
              is_blocked: userProfileData.isBlocked !== undefined ? Boolean(userProfileData.isBlocked) : null,
              last_action_time: userProfileData.lastActionTime !== undefined ? userProfileData.lastActionTime : null,
              last_update_time: userProfileData.lastUpdateTime !== undefined ? userProfileData.lastUpdateTime : null,
              is_active: userProfileData.isActive !== undefined ? Boolean(userProfileData.isActive) : null,
              key: userProfileData.key !== undefined ? userProfileData.key : null,
              type: userProfileData.type !== undefined ? userProfileData.type : null,
              is_active_pc: userProfileData.isActivePC !== undefined ? Boolean(userProfileData.isActivePC) : null,
              is_active_web: userProfileData.isActiveWeb !== undefined ? Boolean(userProfileData.isActiveWeb) : null,
              is_valid: userProfileData.isValid !== undefined ? Boolean(userProfileData.isValid) : null,
              user_key: userProfileData.userKey || null,
              account_status: userProfileData.accountStatus !== undefined ? userProfileData.accountStatus : null,
              oa_info: userProfileData.oaInfo || null,
              user_mode: userProfileData.user_mode !== undefined ? userProfileData.user_mode : null,
              global_id: userProfileData.globalId || null,
              biz_pkg: userProfileData.bizPkg || null,
              created_ts: userProfileData.createdTs !== undefined ? userProfileData.createdTs : null,
              oa_status: userProfileData.oa_status || null,
              zalo_login_success_actions_id: zalo_login_success_actions_id,
              phonebook_version: userInfoResponse.phonebook_version || null,
              raw_data: userInfoResponse // Lưu toàn bộ raw response
            };

            // Lưu vào database
            const savedProfile = await ZaloUserProfilesDAL.createOrUpdate(profileData);
            console.log(`\n💾 Đã lưu/cập nhật user profile: user_id=${savedProfile.user_id}, id=${savedProfile.id}`);
            
            // Cập nhật cache
            instance.userProfilesCache[userId] = savedProfile;
            
            // Log thông tin chi tiết
            console.log(`\n📊 Chi tiết user ${userId}:`);
            if (savedProfile.display_name) console.log(`   - Name: ${savedProfile.display_name}`);
            if (savedProfile.avatar) console.log(`   - Avatar: ${savedProfile.avatar}`);
            if (savedProfile.gender !== null) console.log(`   - Gender: ${savedProfile.gender}`);
            if (savedProfile.phone_number) console.log(`   - Phone: ${savedProfile.phone_number}`);
          } else {
            console.log(`\n⚠️ Không tìm thấy user profile data trong response cho user_id: ${userId}`);
          }
          
        } catch (userInfoError) {
          console.error(`\n❌ Lỗi khi lấy thông tin user ${userId}:`, userInfoError.message);
          // Tiếp tục với user tiếp theo, không throw error
        }
      }
      
    } catch (error) {
      console.error("Error in getAndLogUserInfo:", error);
      // Không throw error để không ảnh hưởng đến việc lưu message
    }
  }

  /**
   * Kiểm tra xem có cần cập nhật user profile không
   * @param {Date} updatedAt - Thời gian cập nhật cuối cùng
   * @returns {boolean} True nếu cần cập nhật (đã quá 1 giờ)
   */
  shouldUpdateProfile(updatedAt) {
    if (!updatedAt) {
      return true;
    }

    const now = new Date();
    const lastUpdate = new Date(updatedAt);
    const hoursDiff = Math.floor((now - lastUpdate) / (1000 * 60 * 60));
    
    return hoursDiff >= 1;
  }

  /**
   * Tính số ngày từ lần cập nhật cuối
   * @param {Date} updatedAt - Thời gian cập nhật cuối cùng
   * @returns {number} Số ngày
   */
  getDaysSinceUpdate(updatedAt) {
    if (!updatedAt) {
      return null;
    }

    const now = new Date();
    const lastUpdate = new Date(updatedAt);
    const hoursDiff = Math.floor((now - lastUpdate) / (1000 * 60 * 60));
    
    return hoursDiff;
  }

  /**
   * Lấy và log group info với cache (check cache -> DB -> API nếu cần)
   * @param {Object} api - Zalo API instance
   * @param {string} groupId - Group ID
   * @param {number} zalo_login_success_actions_id - Login success action ID
   * @returns {Promise<void>}
   */
  async getAndLogGroupInfo(api, groupId, zalo_login_success_actions_id = null) {
    try {
      // Tìm instance để lấy cache
      const instance = this.zaloInstances.find(inst => inst.api === api);
      
      if (!instance) {
        console.error("Instance not found for getAndLogGroupInfo");
        return;
      }

      // Khởi tạo cache nếu chưa có
      if (!instance.groupProfilesCache) {
        instance.groupProfilesCache = {};
      }

      if (!zalo_login_success_actions_id && instance.zalo_login_success_action) {
        zalo_login_success_actions_id = instance.zalo_login_success_action.id;
      }

      try {
        // Check cache trước
        let existingProfile = instance.groupProfilesCache[groupId];
        
        // Nếu không có trong cache thì query DB
        if (!existingProfile) {
          existingProfile = await ZaloGroupProfilesDAL.getByGroupId(groupId);
          // Cache lại kết quả (có thể là null)
          instance.groupProfilesCache[groupId] = existingProfile;
        } else {
          console.log(`\n💾 Group profile ${groupId} được lấy từ cache`);
        }
        // Kiểm tra nếu cần gọi API (chưa có hoặc đã quá 1 giờ)
        const shouldFetchFromAPI = !existingProfile || this.shouldUpdateProfile(existingProfile.updated_at);
        
        if (!shouldFetchFromAPI && existingProfile) {
          console.log(`\n✅ Group profile ${groupId} đã có trong DB và còn mới (${this.getDaysSinceUpdate(existingProfile.updated_at)} giờ), bỏ qua API call.`);
          return;
        }

        if (existingProfile) {
          console.log(`\n🔄 Group profile ${groupId} đã quá 1 giờ (${this.getDaysSinceUpdate(existingProfile.updated_at)} giờ), đang cập nhật...`);
        } else {
          console.log(`\n📞 Group profile ${groupId} chưa có trong DB, đang gọi getGroupInfo...`);
        }

        const groupInfoResponse = await api.getGroupInfo(groupId);
        
        console.log(`\n✅ Thông tin group (${groupId}):`);
        console.log("=".repeat(60));
        console.log(JSON.stringify(groupInfoResponse, null, 2));
        console.log("=".repeat(60));
        
        // Parse data từ response (có structure gridInfoMap[groupId])
        let groupProfileData = null;
        
        if (groupInfoResponse && groupInfoResponse.gridInfoMap && groupInfoResponse.gridInfoMap[groupId]) {
          groupProfileData = groupInfoResponse.gridInfoMap[groupId];
        } else if (groupInfoResponse && groupInfoResponse.groupId) {
          // Nếu response trả về trực tiếp group data
          groupProfileData = groupInfoResponse;
        }

        if (groupProfileData) {
          // Map data từ API response sang database schema
          const profileData = {
            group_id: groupProfileData.groupId || groupId,
            name: groupProfileData.name || null,
            desc: groupProfileData.desc || null,
            type: groupProfileData.type !== undefined ? groupProfileData.type : null,
            creator_id: groupProfileData.creatorId || null,
            version: groupProfileData.version || null,
            avt: groupProfileData.avt || null,
            full_avt: groupProfileData.fullAvt || null,
            member_ids: Array.isArray(groupProfileData.memberIds) ? groupProfileData.memberIds : [],
            admin_ids: Array.isArray(groupProfileData.adminIds) ? groupProfileData.adminIds : [],
            current_mems: Array.isArray(groupProfileData.currentMems) ? groupProfileData.currentMems : [],
            update_mems: Array.isArray(groupProfileData.updateMems) ? groupProfileData.updateMems : [],
            mem_ver_list: Array.isArray(groupProfileData.memVerList) ? groupProfileData.memVerList : [],
            admins: Array.isArray(groupProfileData.admins) ? groupProfileData.admins : [],
            has_more_member: groupProfileData.hasMoreMember !== undefined ? groupProfileData.hasMoreMember : 0,
            sub_type: groupProfileData.subType !== undefined ? groupProfileData.subType : null,
            total_member: groupProfileData.totalMember !== undefined ? groupProfileData.totalMember : 0,
            max_member: groupProfileData.maxMember !== undefined ? groupProfileData.maxMember : 1000,
            setting: groupProfileData.setting || null,
            created_time: groupProfileData.createdTime !== undefined ? groupProfileData.createdTime : null,
            visibility: groupProfileData.visibility !== undefined ? groupProfileData.visibility : 0,
            global_id: groupProfileData.globalId || null,
            e2ee: groupProfileData.e2ee !== undefined ? groupProfileData.e2ee : 0,
            pending_approve: groupProfileData.pendingApprove || null,
            extra_info: groupProfileData.extraInfo || null,
            zalo_login_success_actions_id: zalo_login_success_actions_id,
            raw_data: groupInfoResponse // Lưu toàn bộ raw response
          };

          // Lưu vào database
          const savedProfile = await ZaloGroupProfilesDAL.createOrUpdate(profileData);
          console.log(`\n💾 Đã lưu/cập nhật group profile: group_id=${savedProfile.group_id}, id=${savedProfile.id}`);
          
          // Cập nhật cache
          instance.groupProfilesCache[groupId] = savedProfile;
          
          // Log thông tin chi tiết
          console.log(`\n📊 Chi tiết group ${groupId}:`);
          if (savedProfile.name) console.log(`   - Name: ${savedProfile.name}`);
          if (savedProfile.avt) console.log(`   - Avatar: ${savedProfile.avt}`);
          if (savedProfile.total_member !== null) console.log(`   - Total Member: ${savedProfile.total_member}`);
          if (savedProfile.creator_id) console.log(`   - Creator ID: ${savedProfile.creator_id}`);
        } else {
          console.log(`\n⚠️ Không tìm thấy group profile data trong response cho group_id: ${groupId}`);
        }
        
      } catch (groupInfoError) {
        console.error(`\n❌ Lỗi khi lấy thông tin group ${groupId}:`, groupInfoError.message);
        // Không throw error để không ảnh hưởng đến flow chính
      }
      
    } catch (error) {
      console.error("Error in getAndLogGroupInfo:", error);
      // Không throw error để không ảnh hưởng đến việc lưu message
    }
  }

  /**
   * Xử lý reaction từ Zalo
   * @param {Object} reaction - Reaction từ Zalo
   * @param {Object} api - Zalo API instance
   */
  handleReaction(reaction, api) {
    // TODO: Implement reaction handling logic
    // console.log("Handling reaction:", reaction);
  }

  /**
   * Lấy Zalo instance theo user ID
   * @param {string} userId - User ID
   * @returns {Object|null} Zalo instance hoặc null
   */
  getInstanceByUserId(userId) {
    return this.zaloInstances.find(instance => instance.userId === userId) || null;
  }

  /**
   * Xóa Zalo instance theo odoo_id
   * @param {string} odoo_id - Odoo ID
   * @returns {boolean} True nếu xóa thành công
   */
  removeInstanceByOdooId(odoo_id) {
    const index = this.zaloInstances.findIndex(instance => instance.odoo_id === odoo_id);
    if (index !== -1) {
      this.zaloInstances.splice(index, 1);
      return true;
    }
    return false;
  }

  /**
   * Xóa Zalo instance theo user ID
   * @param {string} userId - User ID
   * @returns {boolean} True nếu xóa thành công
   */
  removeInstance(userId) {
    const index = this.zaloInstances.findIndex(instance => instance.userId === userId);
    if (index !== -1) {
      this.zaloInstances.splice(index, 1);
      return true;
    }
    return false;
  }

  /**
   * Kiểm tra trạng thái login của QR code action
   * @param {number} qr_code_action_id - QR code action ID
   * @returns {Promise<Object|null>} QR code action với login status hoặc null
   */
  async checkLoginStatus(qr_code_action_id) {
    try {
      const qrCodeAction = await ZaloQrCodeActionsDAL.getById(qr_code_action_id);
      if (!qrCodeAction) {
        return null;
      }

      // Lấy user info từ zalo_user_info_actions dựa trên zalo_qr_code_action_id
      let userInfo = null;
      try {
        const loginSuccessAction = await ZaloLoginSuccessActionsDAL.getByZaloQrCodeActionId(qr_code_action_id);
        const userInfoAction = await ZaloUserInfoActionsDAL.getByZaloQrCodeActionId(qr_code_action_id);
        if (userInfoAction) {
          userInfo = {
            avatar: userInfoAction.avatar || null,
            display_name: userInfoAction.display_name || null,
            user_id: loginSuccessAction?.user_id || null
          };
        }
      } catch (error) {
        console.warn(`Error getting user info for qr_code_action_id ${qr_code_action_id}:`, error);
        // Không throw error, chỉ log warning vì user info là optional
      }

      return {
        id: qrCodeAction.id,
        is_logged_in: qrCodeAction.is_logged_in || false,
        login_success_at: qrCodeAction.login_success_at || null,
        odoo_request_id: qrCodeAction.odoo_request_id,
        created_at: qrCodeAction.created_at,
        user_info: userInfo
      };
    } catch (error) {
      console.error("Error checking login status:", error);
      await this.logError(error, {
        functionName: 'checkLoginStatus',
        qr_code_action_id: qr_code_action_id
      });
      throw error;
    }
  }

  /**
   * Lấy danh sách Zalo users theo odoo_id
   * @param {string} odoo_id - Odoo ID
   * @returns {Promise<Array>} Danh sách Zalo users
   */
  async getZaloUsersByOdooId(odoo_id) {
    try {
      // Lấy tất cả odoo_requests theo odoo_id (có thể có nhiều requests)
      const odooRequest = await OdooRequestsDAL.getByOdooId(odoo_id);
      
      if (!odooRequest) {
        return [];
      }

      // Lấy tất cả login success actions của tất cả odoo_requests, chưa bị revoked
      // getByOdooRequestId đã filter deleted_at IS NULL
      let allLoginActions = [];
      try {
        allLoginActions = await ZaloLoginSuccessActionsDAL.getByOdooRequestId(odooRequest.id);
      } catch (error) {
        console.warn(`Error getting login actions for odoo_request_id ${odooRequest.id}:`, error);
        await this.logError(error, {
          functionName: 'getZaloUsersByOdooId',
          odoo_id: odoo_id,
          odoo_request_id: odooRequest.id,
          action: 'get_login_actions'
        });
      }

      // Lấy thông tin user info actions để có avatar và display_name
      const users = allLoginActions;

      // Lấy last message và unread count cho mỗi user
      for (const user of users) {
        try {
          const lastMessage = await ZaloMessagesDAL.getLastMessageByUserId(
            odooRequest.id,
            user.user_id
          );
          user.last_message = lastMessage;
        } catch (error) {
          console.warn(`Error getting last message for user ${user.user_id}:`, error);
          user.last_message = null;
        }

        // Lấy số tin nhắn chưa đọc
        try {
          const unreadCount = await ZaloMessagesDAL.getUnreadCountByUserId(
            odooRequest.id,
            user.user_id
          );
          user.unread_count = unreadCount;
        } catch (error) {
          console.warn(`Error getting unread count for user ${user.user_id}:`, error);
          user.unread_count = 0;
        }
      }

      // Sắp xếp theo thời gian last_message mới nhất (users không có last_message sẽ ở cuối)
      users.sort((a, b) => {
        // Nếu cả hai đều có last_message, sort theo created_at của last_message
        if (a.last_message && b.last_message) {
          return new Date(b.last_message.created_at) - new Date(a.last_message.created_at);
        }
        // Nếu chỉ a có last_message, a đứng trước
        if (a.last_message && !b.last_message) {
          return -1;
        }
        // Nếu chỉ b có last_message, b đứng trước
        if (!a.last_message && b.last_message) {
          return 1;
        }
        // Nếu cả hai đều không có last_message, sort theo created_at của user (login time)
        return new Date(b.created_at) - new Date(a.created_at);
      });

      return users;
    } catch (error) {
      console.error("Error getting Zalo users by odoo_id:", error);
      throw error;
    }
  }

  /**
   * Soft delete tất cả login success actions theo user_id
   * @param {string} odoo_id - Odoo ID (để verify quyền)
   * @param {string} user_id - Zalo user ID cần xóa
   * @returns {Promise<number>} Số lượng records đã được soft delete
   */
  async softDeleteUserByUserId(odoo_id, user_id) {
    try {
      if (!user_id) {
        throw new Error('user_id is required');
      }

      // Verify user_id thuộc về odoo_id này
      const odooRequest = await OdooRequestsDAL.getByOdooId(odoo_id);
      if (!odooRequest) {
        throw new Error('odoo_request not found for this odoo_id');
      }

      // Kiểm tra user_id có tồn tại và thuộc về odoo_request này không
      const userActions = await ZaloLoginSuccessActionsDAL.getByUserId(user_id);
      if (!userActions || userActions.actions.length === 0) {
        throw new Error('User not found or already deleted');
      }

      // Kiểm tra ít nhất một action thuộc về odoo_request này
      const belongsToOdooRequest = userActions.actions.some(
        action => action.odoo_request_id === odooRequest.id
      );
      if (!belongsToOdooRequest) {
        throw new Error('User does not belong to this odoo_id');
      }

      // Soft delete tất cả records của user_id
      const deletedCount = await ZaloLoginSuccessActionsDAL.softDeleteByUserId(user_id);

      return deletedCount;
    } catch (error) {
      console.error("Error soft deleting user by user_id:", error);
      throw error;
    }
  }

  /**
   * Lấy danh sách threads của một user Zalo
   * @param {string} odoo_id - Odoo ID
   * @param {string} user_id - Zalo user ID
   * @param {Object} options - Options (limit, offset)
   * @returns {Promise<Object>} Danh sách threads với pagination
   */
  async getThreadsByUserId(odoo_id, user_id, options = {}) {
    try {
      // Lấy odoo_request theo odoo_id
      const odooRequest = await OdooRequestsDAL.getLatestByOdooId(odoo_id);
      
      if (!odooRequest) {
        throw new Error("Odoo_id not found");
      }

      // Lấy danh sách threads của user này
      const data = await ZaloMessagesDAL.getThreadsByUserId(odooRequest.id, user_id, options);

      // Tìm instance để lấy API và cache (nếu có)
      const instance = this.zaloInstances.find(inst => 
        inst.odoo_request_id === odooRequest.id && 
        inst.userId === user_id &&
        inst.isActive === true
      );

      // Khởi tạo cache nếu chưa có
      if (instance) {
        if (!instance.userProfilesCache) {
          instance.userProfilesCache = {};
        }
        if (!instance.groupProfilesCache) {
          instance.groupProfilesCache = {};
        }
      }

      // Xử lý thông tin cho mỗi thread_id dựa vào message_class
      if (data.threads && Array.isArray(data.threads)) {
        for (const thread of data.threads) {
          if (!thread.thread_id) continue;

          const threadId = thread.thread_id;
          const messageClass = thread.message_class; // 'UserMessage' hoặc 'GroupMessage'
          let threadInfo = null;

          try {
            // Xác định loại thread dựa vào message_class
            const isUserMessage = messageClass === 'UserMessage';
            const isGroupMessage = messageClass === 'GroupMessage';

            if (isUserMessage) {
              // Xử lý như user: cache → DB → API
              // 1. Check user cache
              if (instance && instance.userProfilesCache && instance.userProfilesCache[threadId]) {
                const userProfile = instance.userProfilesCache[threadId];
                threadInfo = {
                  type: 'user',
                  user_id: userProfile.user_id,
                  display_name: userProfile.display_name,
                  avatar: userProfile.avatar,
                  username: userProfile.username,
                  zalo_name: userProfile.zalo_name
                };
                // console.log(`\n💾 Thread ${threadId} - User profile từ cache`);
              }
              // 2. Check user DB
              else if (!threadInfo) {
                const userProfile = await ZaloUserProfilesDAL.getByUserId(threadId);
                if (userProfile) {
                  threadInfo = {
                    type: 'user',
                    user_id: userProfile.user_id,
                    display_name: userProfile.display_name,
                    avatar: userProfile.avatar,
                    username: userProfile.username,
                    zalo_name: userProfile.zalo_name
                  };
                  // Cache lại
                  if (instance) {
                    instance.userProfilesCache[threadId] = userProfile;
                  }
                  // console.log(`\n💾 Thread ${threadId} - User profile từ DB`);
                }
              }
              // 3. Gọi user API
              if (!threadInfo && instance && instance.api) {
                try {
                  // console.log(`\n🔄 Thread ${threadId} - Đang gọi getUserInfo...`);
                  await this.getAndLogUserInfo(instance.api, threadId, null, instance.zalo_login_success_action?.id);
                  // Lấy lại từ cache sau khi đã lưu
                  if (instance.userProfilesCache[threadId]) {
                    const userProfile = instance.userProfilesCache[threadId];
                    threadInfo = {
                      type: 'user',
                      user_id: userProfile.user_id,
                      display_name: userProfile.display_name,
                      avatar: userProfile.avatar,
                      username: userProfile.username,
                      zalo_name: userProfile.zalo_name
                    };
                    // console.log(`\n✅ Thread ${threadId} - User profile từ API`);
                  }
                } catch (userApiError) {
                  console.log(`\n⚠️ Thread ${threadId} - getUserInfo không thành công: ${userApiError.message}`);
                }
              }
            } else if (isGroupMessage) {
              // Xử lý như group: cache → DB → API
              // 1. Check group cache
              if (instance && instance.groupProfilesCache && instance.groupProfilesCache[threadId]) {
                const groupProfile = instance.groupProfilesCache[threadId];
                threadInfo = {
                  type: 'group',
                  group_id: groupProfile.group_id,
                  name: groupProfile.name,
                  avatar: groupProfile.avt,
                  total_member: groupProfile.total_member,
                  creator_id: groupProfile.creator_id
                };
                // console.log(`\n💾 Thread ${threadId} - Group profile từ cache`);
              }
              // 2. Check group DB
              else if (!threadInfo) {
                const groupProfile = await ZaloGroupProfilesDAL.getByGroupId(threadId);
                if (groupProfile) {
                  threadInfo = {
                    type: 'group',
                    group_id: groupProfile.group_id,
                    name: groupProfile.name,
                    avatar: groupProfile.avt,
                    total_member: groupProfile.total_member,
                    creator_id: groupProfile.creator_id
                  };
                  // Cache lại
                  if (instance) {
                    instance.groupProfilesCache[threadId] = groupProfile;
                  }
                  // console.log(`\n💾 Thread ${threadId} - Group profile từ DB`);
                }
              }
              // 3. Gọi group API
              if (!threadInfo && instance && instance.api) {
                try {
                  // console.log(`\n🔄 Thread ${threadId} - Đang gọi getGroupInfo...`);
                  await this.getAndLogGroupInfo(instance.api, threadId, instance.zalo_login_success_action?.id);
                  // Lấy lại từ cache sau khi đã lưu
                  if (instance.groupProfilesCache[threadId]) {
                    const groupProfile = instance.groupProfilesCache[threadId];
                    threadInfo = {
                      type: 'group',
                      group_id: groupProfile.group_id,
                      name: groupProfile.name,
                      avatar: groupProfile.avt,
                      total_member: groupProfile.total_member,
                      creator_id: groupProfile.creator_id
                    };
                    // console.log(`\n✅ Thread ${threadId} - Group profile từ API`);
                  }
                } catch (groupApiError) {
                  console.log(`\n⚠️ Thread ${threadId} - getGroupInfo không thành công: ${groupApiError.message}`);
                }
              }
            }

            // Thêm thông tin vào thread
            if (threadInfo) {
              thread.thread_info = threadInfo;
            }

          } catch (error) {
            console.error(`\n❌ Lỗi khi xử lý thread ${threadId}:`, error.message);
          }
        }
      }

      // Lấy unique uid_from từ threads để xử lý last_message_sender_info
      const uidFromSet = new Set();
      if (data.threads && Array.isArray(data.threads)) {
        data.threads.forEach(thread => {
          // uid_from đã được query trực tiếp trong DAL
          if (thread.uid_from && thread.uid_from !== user_id) {
            uidFromSet.add(thread.uid_from);
          }
        });
      }

      // Lấy user info cho mỗi uid_from (để hiển thị người gửi tin nhắn cuối)
      const userInfoMap = {};
      if (uidFromSet.size > 0 && instance && instance.api) {
        // Có instance và API, có thể gọi API nếu cần
        for (const uidFrom of uidFromSet) {
          try {
            const userInfo = await this.getUserInfoWithCache(
              instance,
              uidFrom,
              instance.zalo_login_success_action?.id
            );
            if (userInfo) {
              userInfoMap[uidFrom] = {
                user_id: userInfo.user_id,
                display_name: userInfo.display_name,
                avatar: userInfo.avatar,
                username: userInfo.username,
                zalo_name: userInfo.zalo_name
              };
            }
          } catch (error) {
            console.error(`Error getting user info for ${uidFrom}:`, error.message);
          }
        }
      } else if (uidFromSet.size > 0) {
        // Không có instance, chỉ lấy từ DB
        for (const uidFrom of uidFromSet) {
          try {
            const userProfile = await ZaloUserProfilesDAL.getByUserId(uidFrom);
            if (userProfile) {
              userInfoMap[uidFrom] = {
                user_id: userProfile.user_id,
                display_name: userProfile.display_name,
                avatar: userProfile.avatar,
                username: userProfile.username,
                zalo_name: userProfile.zalo_name
              };
            }
          } catch (error) {
            console.error(`Error getting user profile from DB for ${uidFrom}:`, error.message);
          }
        }
      }

      // Thêm user info vào mỗi thread (last_message_sender_info)
      if (data.threads && Array.isArray(data.threads)) {
        data.threads.forEach(thread => {
          // uid_from đã có sẵn trong thread từ query
          if (thread.uid_from && userInfoMap[thread.uid_from]) {
            thread.last_message_sender_info = userInfoMap[thread.uid_from];
          }
        });
      }

      return data;
    } catch (error) {
      console.error("Error getting threads by user_id:", error);
      await this.logError(error, {
        functionName: 'getThreadsByUserId',
        odoo_id: odoo_id,
        user_id: user_id
      });
      throw error;
    }
  }

  /**
   * Lấy user info với cache (check cache -> DB -> API nếu cần)
   * @param {Object} instance - Zalo instance
   * @param {string} userId - User ID
   * @param {number} zalo_login_success_actions_id - Login success action ID
   * @returns {Promise<Object|null>} User profile hoặc null
   */
  async getUserInfoWithCache(instance, userId, zalo_login_success_actions_id = null) {
    try {
      // Khởi tạo cache nếu chưa có
      if (!instance.userProfilesCache) {
        instance.userProfilesCache = {};
      }

      // Check cache trước
      let existingProfile = instance.userProfilesCache[userId];
      
      // Nếu không có trong cache thì query DB
      if (!existingProfile) {
        existingProfile = await ZaloUserProfilesDAL.getByUserId(userId);
        // Cache lại kết quả (có thể là null)
        instance.userProfilesCache[userId] = existingProfile;
      }

      // Kiểm tra nếu cần gọi API (chưa có hoặc đã quá 1 giờ)
      const shouldFetchFromAPI = !existingProfile || this.shouldUpdateProfile(existingProfile.updated_at);

      if (shouldFetchFromAPI && instance.api) {
        // Gọi API để lấy thông tin mới
        try {
          const userInfoResponse = await instance.api.getUserInfo(userId);
          
          // Parse và lưu vào DB
          if (userInfoResponse) {
            let userProfileData = null;
            
            if (userInfoResponse.changed_profiles && userInfoResponse.changed_profiles[userId]) {
              userProfileData = userInfoResponse.changed_profiles[userId];
            } else if (userInfoResponse.userId) {
              userProfileData = userInfoResponse;
            }

            if (userProfileData) {
              const profileData = {
                user_id: userProfileData.userId || userId,
                username: userProfileData.username || null,
                display_name: userProfileData.displayName || null,
                zalo_name: userProfileData.zaloName || null,
                avatar: userProfileData.avatar || null,
                bgavatar: userProfileData.bgavatar || null,
                cover: userProfileData.cover || null,
                gender: userProfileData.gender !== undefined ? userProfileData.gender : null,
                dob: userProfileData.dob !== undefined ? userProfileData.dob : null,
                sdob: userProfileData.sdob || null,
                status: userProfileData.status || null,
                phone_number: userProfileData.phoneNumber || null,
                is_fr: userProfileData.isFr !== undefined ? Boolean(userProfileData.isFr) : null,
                is_blocked: userProfileData.isBlocked !== undefined ? Boolean(userProfileData.isBlocked) : null,
                last_action_time: userProfileData.lastActionTime !== undefined ? userProfileData.lastActionTime : null,
                last_update_time: userProfileData.lastUpdateTime !== undefined ? userProfileData.lastUpdateTime : null,
                is_active: userProfileData.isActive !== undefined ? Boolean(userProfileData.isActive) : null,
                key: userProfileData.key !== undefined ? userProfileData.key : null,
                type: userProfileData.type !== undefined ? userProfileData.type : null,
                is_active_pc: userProfileData.isActivePC !== undefined ? Boolean(userProfileData.isActivePC) : null,
                is_active_web: userProfileData.isActiveWeb !== undefined ? Boolean(userProfileData.isActiveWeb) : null,
                is_valid: userProfileData.isValid !== undefined ? Boolean(userProfileData.isValid) : null,
                user_key: userProfileData.userKey || null,
                account_status: userProfileData.accountStatus !== undefined ? userProfileData.accountStatus : null,
                oa_info: userProfileData.oaInfo || null,
                user_mode: userProfileData.user_mode !== undefined ? userProfileData.user_mode : null,
                global_id: userProfileData.globalId || null,
                biz_pkg: userProfileData.bizPkg || null,
                created_ts: userProfileData.createdTs !== undefined ? userProfileData.createdTs : null,
                oa_status: userProfileData.oa_status || null,
                zalo_login_success_actions_id: zalo_login_success_actions_id,
                phonebook_version: userInfoResponse.phonebook_version || null,
                raw_data: userInfoResponse
              };

              const savedProfile = await ZaloUserProfilesDAL.createOrUpdate(profileData);
              // Cập nhật cache
              instance.userProfilesCache[userId] = savedProfile;
              return savedProfile;
            }
          }
        } catch (apiError) {
          console.error(`Error calling API for user ${userId}:`, apiError.message);
          // Nếu có lỗi API nhưng có data trong DB, vẫn trả về data cũ
          return existingProfile;
        }
      }

      return existingProfile;
    } catch (error) {
      console.error(`Error in getUserInfoWithCache for ${userId}:`, error);
      return null;
    }
  }

  /**
   * Lấy messages theo thread_id
   * @param {string} odoo_id - Odoo ID
   * @param {string} user_id - Zalo user ID
   * @param {string} thread_id - Thread ID
   * @param {Object} options - Options (limit, offset)
   * @returns {Promise<Object>} Danh sách messages với pagination
   */
  async getMessagesByThreadId(odoo_id, user_id, thread_id, options = {}) {
    try {
      // Lấy odoo_request theo odoo_id
      const odooRequest = await OdooRequestsDAL.getLatestByOdooId(odoo_id);
      
      if (!odooRequest) {
        throw new Error("Odoo_id not found");
      }

      // Lấy messages theo thread_id
      const data = await ZaloMessagesDAL.getMessagesByThreadId(odooRequest.id, user_id, thread_id, options);

      // Lấy unique uid_from từ messages để query user profiles
      const uidFromSet = new Set();
      if (data.messages && Array.isArray(data.messages)) {
        data.messages.forEach(message => {
          if (message.uid_from) {
            uidFromSet.add(message.uid_from);
          }
        });
      }

      // Lấy user profiles cho tất cả uid_from
      const userInfoMap = {};
      if (uidFromSet.size > 0) {
        // Query batch để lấy tất cả user profiles một lần
        const uidFromArray = Array.from(uidFromSet);
        for (const uidFrom of uidFromArray) {
          try {
            const userProfile = await ZaloUserProfilesDAL.getByUserId(uidFrom);
            if (userProfile) {
              userInfoMap[uidFrom] = {
                user_id: userProfile.user_id,
                display_name: userProfile.display_name,
                avatar: userProfile.avatar,
                username: userProfile.username,
                zalo_name: userProfile.zalo_name
              };
            }
          } catch (error) {
            console.error(`Error getting user profile for ${uidFrom}:`, error.message);
          }
        }
      }

      // Thêm sender_info vào mỗi message
      if (data.messages && Array.isArray(data.messages)) {
        data.messages.forEach(message => {
          if (message.uid_from && userInfoMap[message.uid_from]) {
            message.sender_info = userInfoMap[message.uid_from];
          }
        });
      }

      return data;
    } catch (error) {
      console.error("Error getting messages by thread_id:", error);
      await this.logError(error, {
        functionName: 'getMessagesByThreadId',
        odoo_id: odoo_id,
        user_id: user_id,
        thread_id: thread_id
      });
      throw error;
    }
  }

  /**
   * Tìm user Zalo theo số điện thoại
   * @param {string} odoo_id - Odoo ID
   * @param {string} user_id - Zalo user ID (required, để tìm đúng instance)
   * @param {string} phoneNumber - Số điện thoại cần tìm
   * @returns {Promise<Object>} Thông tin user tìm được
   */
  async findUser(odoo_id, user_id, phoneNumber) {
    try {
      if (!phoneNumber) {
        throw new Error('phoneNumber is required');
      }

      if (!user_id) {
        throw new Error('user_id is required');
      }

      // Lấy odoo_request theo odoo_id
      const odooRequest = await OdooRequestsDAL.getLatestByOdooId(odoo_id);
      
      if (!odooRequest) {
        throw new Error("Odoo_id not found");
      }

      // Tìm instance đang active theo user_id (required)
      const instance = this.zaloInstances.find(inst => 
        inst.odoo_request_id === odooRequest.id && 
        inst.userId === user_id &&
        inst.isActive === true
      );

      if (!instance || !instance.api) {
        throw new Error(`No active Zalo instance found for user_id: ${user_id}`);
      }

      const api = instance.api;

      // Gọi API findUser
      console.log(`🔍 Finding user by phone number: ${phoneNumber}`);
      const result = await api.findUser(phoneNumber);

      console.log(`✅ User found successfully`);

      // Lưu user profile vào database
      if (result && result.uid) {
        try {
          // Map data từ API response vào schema của bảng zalo_user_profiles
          const profileData = {
            user_id: result.uid,
            avatar: result.avatar || null,
            cover: result.cover || null,
            status: result.status || null,
            gender: result.gender ? parseInt(result.gender) : null,
            dob: result.dob || null,
            sdob: result.sdob || null,
            global_id: result.globalId || null,
            biz_pkg: result.bizPkg || null,
            zalo_name: result.zalo_name || null,
            display_name: result.display_name || null,
            phone_number: phoneNumber,
            raw_data: result // Lưu toàn bộ raw data
          };

          // Lưu hoặc cập nhật profile
          await ZaloUserProfilesDAL.createOrUpdate(profileData);
          console.log(`✅ User profile saved/updated for user_id: ${result.uid}`);
        } catch (error) {
          console.warn(`⚠️ Error saving user profile for user_id ${result.uid}:`, error);
          // Không throw error, chỉ log warning vì việc lưu profile là optional
        }
      }
      
      return {
        success: true,
        phone_number: phoneNumber,
        data: result
      };
    } catch (error) {
      console.error("Error finding user:", error);
      await this.logError(error, {
        functionName: 'findUser',
        odoo_id: odoo_id,
        user_id: user_id,
        phoneNumber: phoneNumber
      });
      throw error;
    }
  }

  /**
   * Lấy danh sách bạn bè của tài khoản đã đăng nhập
   * @param {string} odoo_id - Odoo ID
   * @param {string} user_id - Zalo user ID (optional, để tìm đúng instance)
   * @param {Object} options - Options (count, page)
   * @returns {Promise<Object>} Danh sách bạn bè
   */
  async getAllFriends(odoo_id, user_id = null, options = {}) {
    try {
      // Lấy odoo_request theo odoo_id
      const odooRequest = await OdooRequestsDAL.getLatestByOdooId(odoo_id);
      
      if (!odooRequest) {
        throw new Error("Odoo_id not found");
      }

      // Tìm instance đang active
      let instance = null;
      if (user_id) {
        // Tìm instance theo user_id nếu có
        instance = this.zaloInstances.find(inst => 
          inst.odoo_request_id === odooRequest.id && 
          inst.userId === user_id &&
          inst.isActive === true
        );
      }

      // Nếu không tìm thấy instance theo user_id, tìm instance đầu tiên active của odoo_id
      if (!instance) {
        instance = this.zaloInstances.find(inst => 
          inst.odoo_request_id === odooRequest.id &&
          inst.isActive === true
        );
      }

      if (!instance || !instance.api) {
        throw new Error("No active Zalo instance found for this odoo_id");
      }

      const api = instance.api;
      const finalUserId = instance.userId;

      // Chuẩn bị options cho getAllFriends
      const { count = 20000, page = 1 } = options;

      // Check cache: Lấy updated_at mới nhất trong DB
      try {
        const latestUpdatedAt = await ZaloFriendsDAL.getLatestUpdatedAt();
        
        if (latestUpdatedAt) {
          const now = new Date();
          const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000); // 1 giờ trước
          const latestUpdate = new Date(latestUpdatedAt);

          // Nếu updated_at mới nhất >= (now - 1 giờ), lấy từ DB
          if (latestUpdate >= oneHourAgo) {
            console.log(`💾 Lấy danh sách bạn bè từ DB (cache còn mới, updated_at: ${latestUpdate.toISOString()})`);
            
            // Lấy bạn bè từ DB với filter theo zalo_cn_user_id
            const friendsFromDB = await ZaloFriendsDAL.getAllFromDB({ 
              limit: count,
              where: { zalo_cn_user_id: finalUserId }
            });
            
            // Map data từ DB sang format giống API response
            const mappedData = friendsFromDB.map(friend => {
              const friendData = friend.toJSON ? friend.toJSON() : friend;
              return {
                user_id: friendData.user_id,
                username: friendData.username,
                display_name: friendData.display_name,
                zalo_name: friendData.zalo_name,
                avatar: friendData.avatar,
                bgavatar: friendData.bgavatar,
                cover: friendData.cover,
                gender: friendData.gender,
                dob: friendData.dob,
                sdob: friendData.sdob,
                status: friendData.status,
                phone_number: friendData.phone_number,
                is_fr: friendData.is_fr,
                is_blocked: friendData.is_blocked,
                last_action_time: friendData.last_action_time,
                last_update_time: friendData.last_update_time,
                is_active: friendData.is_active,
                key: friendData.key,
                type: friendData.type,
                is_active_pc: friendData.is_active_pc,
                is_active_web: friendData.is_active_web,
                is_valid: friendData.is_valid,
                user_key: friendData.user_key,
                account_status: friendData.account_status,
                oa_info: friendData.oa_info,
                user_mode: friendData.user_mode,
                global_id: friendData.global_id,
                biz_pkg: friendData.biz_pkg,
                created_ts: friendData.created_ts,
                oa_status: friendData.oa_status
              };
            });

            return {
              success: true,
              data: mappedData,
              total: mappedData.length,
              count: count,
              page: page,
              user_id: finalUserId,
              odoo_id: odoo_id,
              from_cache: true
            };
          }
        }
      } catch (cacheError) {
        console.warn("⚠️ Lỗi khi check cache, sẽ gọi API:", cacheError.message);
        // Tiếp tục gọi API nếu có lỗi khi check cache
      }

      // Nếu cache đã hết hạn hoặc không có, gọi API
      console.log(`📋 Getting all friends from API for user_id: ${finalUserId}, count: ${count}, page: ${page}`);
      let result = await api.getAllFriends(count, page);

      console.log(`✅ Got ${result.length} friends from API`);

      // Map data từ API response sang format DB và lưu vào database
      if (result && Array.isArray(result) && result.length > 0) {
        try {
          const friendsData = result.map(friend => {
            return {
              user_id: friend.userId || friend.user_id || null,
              username: friend.username || null,
              display_name: friend.displayName || friend.display_name || null,
              zalo_name: friend.zaloName || friend.zalo_name || null,
              avatar: friend.avatar || null,
              bgavatar: friend.bgavatar || null,
              cover: friend.cover || null,
              gender: friend.gender !== undefined ? friend.gender : null,
              dob: friend.dob !== undefined ? friend.dob : null,
              sdob: friend.sdob || null,
              status: friend.status || null,
              phone_number: friend.phoneNumber || friend.phone_number || null,
              is_fr: friend.isFr !== undefined ? friend.isFr : null,
              is_blocked: friend.isBlocked !== undefined ? friend.isBlocked : null,
              last_action_time: friend.lastActionTime !== undefined ? friend.lastActionTime : null,
              last_update_time: friend.lastUpdateTime !== undefined ? friend.lastUpdateTime : null,
              is_active: friend.isActive !== undefined ? friend.isActive : null,
              key: friend.key !== undefined ? friend.key : null,
              type: friend.type !== undefined ? friend.type : null,
              is_active_pc: friend.isActivePC !== undefined ? friend.isActivePC : null,
              is_active_web: friend.isActiveWeb !== undefined ? friend.isActiveWeb : null,
              is_valid: friend.isValid !== undefined ? friend.isValid : null,
              user_key: friend.userKey || friend.user_key || null,
              account_status: friend.accountStatus !== undefined ? friend.accountStatus : null,
              oa_info: friend.oaInfo || friend.oa_info || null,
              user_mode: friend.user_mode !== undefined ? friend.user_mode : null,
              global_id: friend.globalId || friend.global_id || null,
              biz_pkg: friend.bizPkg || friend.biz_pkg || null,
              created_ts: friend.createdTs !== undefined ? friend.createdTs : null,
              oa_status: friend.oa_status || null,
              zalo_cn_user_id: finalUserId, // Lưu Zalo CN User ID
              raw_data: friend // Lưu toàn bộ raw data
            };
          });

          // Lưu vào database (createOrUpdateMany sẽ check và update nếu đã tồn tại)
          console.log(`💾 Đang lưu ${friendsData.length} bạn bè vào database...`);
          const savedFriends = await ZaloFriendsDAL.createOrUpdateMany(friendsData);

          // Map data từ DB sang format giống API response
          result = savedFriends.map(friend => {
            const friendData = friend.toJSON ? friend.toJSON() : friend;
            return {
              user_id: friendData.user_id,
              username: friendData.username,
              display_name: friendData.display_name,
              zalo_name: friendData.zalo_name,
              avatar: friendData.avatar,
              bgavatar: friendData.bgavatar,
              cover: friendData.cover,
              gender: friendData.gender,
              dob: friendData.dob,
              sdob: friendData.sdob,
              status: friendData.status,
              phone_number: friendData.phone_number,
              is_fr: friendData.is_fr,
              is_blocked: friendData.is_blocked,
              last_action_time: friendData.last_action_time,
              last_update_time: friendData.last_update_time,
              is_active: friendData.is_active,
              key: friendData.key,
              type: friendData.type,
              is_active_pc: friendData.is_active_pc,
              is_active_web: friendData.is_active_web,
              is_valid: friendData.is_valid,
              user_key: friendData.user_key,
              account_status: friendData.account_status,
              oa_info: friendData.oa_info,
              user_mode: friendData.user_mode,
              global_id: friendData.global_id,
              biz_pkg: friendData.biz_pkg,
              created_ts: friendData.created_ts,
              oa_status: friendData.oa_status
            };
          });

          console.log(`✅ Đã lưu/cập nhật ${savedFriends.length} bạn bè vào database`);
        } catch (saveError) {
          console.error("❌ Lỗi khi lưu bạn bè vào database:", saveError);
          // Không throw error, chỉ log warning để không ảnh hưởng đến response
          await this.logError(saveError, {
            functionName: 'getAllFriends',
            action: 'save_friends_to_db',
            odoo_id: odoo_id,
            user_id: finalUserId,
            friends_count: result.length
          });
        }
      }

      return {
        success: true,
        data: result,
        total: result.length,
        count: count,
        page: page,
        user_id: finalUserId,
        odoo_id: odoo_id,
        from_cache: false
      };
    } catch (error) {
      console.error("Error getting all friends:", error);
      await this.logError(error, {
        functionName: 'getAllFriends',
        odoo_id: odoo_id,
        user_id: user_id,
        options: options
      });
      throw error;
    }
  }

  /**
   * Lấy danh sách nhóm đã tham gia
   * @param {string} odoo_id - Odoo ID
   * @param {string} user_id - Zalo user ID (optional, để tìm đúng instance)
   * @returns {Promise<Object>} Danh sách groups (mảng)
   */
  async getAllGroups(odoo_id, user_id = null) {
    try {
      // Lấy odoo_request theo odoo_id
      const odooRequest = await OdooRequestsDAL.getLatestByOdooId(odoo_id);
      
      if (!odooRequest) {
        throw new Error("Odoo_id not found");
      }

      // Tìm instance đang active
      let instance = null;
      if (user_id) {
        // Tìm instance theo user_id nếu có
        instance = this.zaloInstances.find(inst => 
          inst.odoo_request_id === odooRequest.id && 
          inst.userId === user_id &&
          inst.isActive === true
        );
      }

      // Nếu không tìm thấy instance theo user_id, tìm instance đầu tiên active của odoo_id
      if (!instance) {
        instance = this.zaloInstances.find(inst => 
          inst.odoo_request_id === odooRequest.id &&
          inst.isActive === true
        );
      }

      if (!instance || !instance.api) {
        throw new Error("No active Zalo instance found for this odoo_id");
      }

      const api = instance.api;
      const finalUserId = instance.userId;

      // Check cache: Lấy updated_at mới nhất trong DB cho user_id này
      try {
        const latestUpdatedAt = await ZaloGroupsDAL.getLatestUpdatedAt(finalUserId);
        
        if (latestUpdatedAt) {
          const now = new Date();
          const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000); // 1 giờ trước
          const latestUpdate = new Date(latestUpdatedAt);

          // Nếu updated_at mới nhất >= (now - 1 giờ), lấy từ DB
          if (latestUpdate >= oneHourAgo) {
            console.log(`💾 Lấy danh sách groups từ DB (cache còn mới, updated_at: ${latestUpdate.toISOString()})`);
            
            // Lấy groups từ DB với filter theo zalo_cn_user_id
            const groupsFromDB = await ZaloGroupsDAL.getAllFromDB({ 
              where: { zalo_cn_user_id: finalUserId }
            });
            
            // Map data từ DB sang format response (chỉ trả về mảng groups)
            const mappedData = groupsFromDB.map(group => {
              const groupData = group.toJSON ? group.toJSON() : group;
              return {
                group_id: groupData.group_id,
                name: groupData.name,
                desc: groupData.desc,
                type: groupData.type,
                creator_id: groupData.creator_id,
                version: groupData.version,
                avt: groupData.avt,
                full_avt: groupData.full_avt,
                member_ids: groupData.member_ids,
                admin_ids: groupData.admin_ids,
                current_mems: groupData.current_mems,
                update_mems: groupData.update_mems,
                mem_ver_list: groupData.mem_ver_list,
                admins: groupData.admins,
                has_more_member: groupData.has_more_member,
                sub_type: groupData.sub_type,
                total_member: groupData.total_member,
                max_member: groupData.max_member,
                setting: groupData.setting,
                created_time: groupData.created_time,
                visibility: groupData.visibility,
                global_id: groupData.global_id,
                e2ee: groupData.e2ee,
                pending_approve: groupData.pending_approve,
                extra_info: groupData.extra_info // Đảm bảo dùng extra_info thay vì extraInfo
              };
            });

            return {
              success: true,
              data: mappedData,
              total: mappedData.length,
              user_id: finalUserId,
              odoo_id: odoo_id,
              from_cache: true
            };
          }
        }
      } catch (cacheError) {
        console.warn("⚠️ Lỗi khi check cache, sẽ gọi API:", cacheError.message);
        // Tiếp tục gọi API nếu có lỗi khi check cache
      }

      // Nếu cache đã hết hạn hoặc không có, gọi API
      console.log(`📋 Getting all groups from API for user_id: ${finalUserId}`);
      const groupsResult = await api.getAllGroups();

      // Log ra data từ getAllGroups
      console.log(`✅ Got groups data from API:`, JSON.stringify(groupsResult, null, 2));
      console.log(`   Version: ${groupsResult.version}`);
      console.log(`   GridVerMap keys count: ${groupsResult.gridVerMap ? Object.keys(groupsResult.gridVerMap).length : 0}`);
      
      // Lấy tất cả group IDs từ gridVerMap
      let groupsArray = [];
      if (groupsResult.gridVerMap && Object.keys(groupsResult.gridVerMap).length > 0) {
        const groupIds = Object.keys(groupsResult.gridVerMap);
        console.log(`📋 Getting group info for ${groupIds.length} groups...`);
        
        try {
          // Gọi getGroupInfo với tất cả group IDs (có thể truyền array)
          const groupInfoResult = await api.getGroupInfo(groupIds);
          
          // Log ra thông tin chi tiết của groups
          console.log(`✅ Got group info from API:`);
          console.log(`   Removed groups: ${groupInfoResult.removedsGroup ? groupInfoResult.removedsGroup.length : 0}`);
          console.log(`   Unchanged groups: ${groupInfoResult.unchangedsGroup ? groupInfoResult.unchangedsGroup.length : 0}`);
          console.log(`   GridInfoMap keys count: ${groupInfoResult.gridInfoMap ? Object.keys(groupInfoResult.gridInfoMap).length : 0}`);
          
          // Lưu groups vào database và chuẩn bị response
          if (groupInfoResult.gridInfoMap && Object.keys(groupInfoResult.gridInfoMap).length > 0) {
            try {
              const groupsData = Object.values(groupInfoResult.gridInfoMap).map(group => {
                return {
                  group_id: group.groupId || group.group_id || null,
                  zalo_cn_user_id: finalUserId,
                  name: group.name || null,
                  desc: group.desc || null,
                  type: group.type !== undefined ? group.type : null,
                  creator_id: group.creatorId || group.creator_id || null,
                  version: group.version || null,
                  avt: group.avt || null,
                  full_avt: group.fullAvt || group.full_avt || null,
                  member_ids: group.memberIds || group.member_ids || null,
                  admin_ids: group.adminIds || group.admin_ids || null,
                  current_mems: group.currentMems || group.current_mems || null,
                  update_mems: group.updateMems || group.update_mems || null,
                  mem_ver_list: group.memVerList || group.mem_ver_list || null,
                  admins: group.admins || null,
                  has_more_member: group.hasMoreMember !== undefined ? group.hasMoreMember : null,
                  sub_type: group.subType !== undefined ? group.subType : null,
                  total_member: group.totalMember !== undefined ? group.totalMember : null,
                  max_member: group.maxMember !== undefined ? group.maxMember : null,
                  setting: group.setting || null,
                  created_time: group.createdTime !== undefined ? group.createdTime : null,
                  visibility: group.visibility !== undefined ? group.visibility : null,
                  global_id: group.globalId || group.global_id || null,
                  e2ee: group.e2ee !== undefined ? group.e2ee : null,
                  pending_approve: group.pendingApprove || group.pending_approve || null,
                  extra_info: group.extraInfo || group.extra_info || null, // Đảm bảo dùng extra_info
                  raw_data: group // Lưu toàn bộ raw data
                };
              });

              // Lưu vào database (createOrUpdateMany sẽ check và update nếu đã tồn tại)
              console.log(`💾 Đang lưu ${groupsData.length} groups vào database...`);
              const savedGroups = await ZaloGroupsDAL.createOrUpdateMany(groupsData);
              console.log(`✅ Đã lưu/cập nhật ${savedGroups.length} groups vào database`);

              // Map data từ DB sang format response (chỉ trả về mảng groups, không cần removedsGroup, unchangedsGroup, version, gridVerMap)
              groupsArray = savedGroups.map(group => {
                const groupData = group.toJSON ? group.toJSON() : group;
                return {
                  group_id: groupData.group_id,
                  name: groupData.name,
                  desc: groupData.desc,
                  type: groupData.type,
                  creator_id: groupData.creator_id,
                  version: groupData.version,
                  avt: groupData.avt,
                  full_avt: groupData.full_avt,
                  member_ids: groupData.member_ids,
                  admin_ids: groupData.admin_ids,
                  current_mems: groupData.current_mems,
                  update_mems: groupData.update_mems,
                  mem_ver_list: groupData.mem_ver_list,
                  admins: groupData.admins,
                  has_more_member: groupData.has_more_member,
                  sub_type: groupData.sub_type,
                  total_member: groupData.total_member,
                  max_member: groupData.max_member,
                  setting: groupData.setting,
                  created_time: groupData.created_time,
                  visibility: groupData.visibility,
                  global_id: groupData.global_id,
                  e2ee: groupData.e2ee,
                  pending_approve: groupData.pending_approve,
                  extra_info: groupData.extra_info // Đảm bảo dùng extra_info thay vì extraInfo
                };
              });
            } catch (saveError) {
              console.error("❌ Lỗi khi lưu groups vào database:", saveError);
              // Không throw error, chỉ log warning để không ảnh hưởng đến response
              await this.logError(saveError, {
                functionName: 'getAllGroups',
                action: 'save_groups_to_db',
                odoo_id: odoo_id,
                user_id: finalUserId,
                groups_count: groupInfoResult && groupInfoResult.gridInfoMap ? Object.keys(groupInfoResult.gridInfoMap).length : 0
              });
            }
          }
        } catch (groupInfoError) {
          console.error(`❌ Error getting group info:`, groupInfoError);
          // Không throw error, chỉ log để không ảnh hưởng đến response
        }
      } else {
        console.log(`⚠️ No groups found in gridVerMap`);
      }

      return {
        success: true,
        data: groupsArray, // Chỉ trả về mảng groups, không cần removedsGroup, unchangedsGroup, version, gridVerMap
        total: groupsArray.length,
        user_id: finalUserId,
        odoo_id: odoo_id,
        from_cache: false
      };
    } catch (error) {
      console.error("Error getting all groups:", error);
      await this.logError(error, {
        functionName: 'getAllGroups',
        odoo_id: odoo_id,
        user_id: user_id
      });
      throw error;
    }
  }

  /**
   * Gửi tin nhắn qua Zalo (có thể kèm file)
   * @param {string} odoo_id - Odoo ID
   * @param {string} user_id - Zalo user ID (optional, để tìm đúng instance)
   * @param {string|Object} message - Nội dung tin nhắn hoặc object { msg, attachments }
   * @param {string} thread_id - Thread ID (user ID hoặc group ID)
   * @param {ThreadType} thread_type - Loại thread (User hoặc Group), optional
   * @returns {Promise<Object>} Kết quả gửi tin nhắn
   */
  async sendMessage(odoo_id, user_id, message, thread_id, thread_type = null) {
    try {
      // Lấy odoo_request theo odoo_id
      const odooRequest = await OdooRequestsDAL.getLatestByOdooId(odoo_id);
      
      if (!odooRequest) {
        throw new Error("Odoo_id not found");
      }

      // Tìm instance đang active
      let instance = null;
      if (user_id) {
        // Tìm instance theo user_id nếu có
        instance = this.zaloInstances.find(inst => 
          inst.odoo_request_id === odooRequest.id && 
          inst.userId === user_id &&
          inst.isActive === true
        );
      }

      // Nếu không tìm thấy instance theo user_id, tìm instance đầu tiên active của odoo_id
      if (!instance) {
        instance = this.zaloInstances.find(inst => 
          inst.odoo_request_id === odooRequest.id &&
          inst.isActive === true
        );
      }

      if (!instance || !instance.api) {
        throw new Error("No active Zalo instance found for this odoo_id");
      }

      const api = instance.api;


      // Xác định thread_type nếu không được cung cấp
      let finalThreadType = thread_type;
      if (!finalThreadType) {
        // Mặc định là User
        finalThreadType = ThreadType.User;
      }

      // Chuẩn bị message object nếu message là string
      let messageObj = message;
      if (typeof message === 'string') {
        messageObj = { msg: message };
      }

      // Gửi tin nhắn
      console.log(`📤 Sending message to thread_id: ${thread_id}, type: ${finalThreadType === ThreadType.User ? 'User' : 'Group'}`);
      const result = await api.sendMessage(messageObj, thread_id, finalThreadType);

      console.log(`✅ Message sent successfully`, result);

      // Lấy msgId từ result để insert tạm vào DB
      let msgId = null;
      if (result) {
        // Thử lấy từ attachment trước
        if (result.attachment && Array.isArray(result.attachment) && result.attachment.length > 0) {
          msgId = result.attachment[0].msgId?.toString() || null;
        }
        // Nếu không có, thử lấy từ message
        if (!msgId && result.message) {
          msgId = result.message.msgId?.toString() || null;
        }
      }

      // Insert tạm message vào DB nếu có msgId
      if (msgId) {
        try {
          const zalo_login_success_actions_id = instance.zalo_login_success_action?.id || null;
          const messageClass = finalThreadType === ThreadType.User ? 'UserMessage' : 'GroupMessage';
          
          // Lấy client_data từ message object nếu có
          const clientData = typeof message === 'object' && message.client_data ? message.client_data : null;

          const temporaryMessageData = {
            odoo_request_id: odooRequest.id,
            zalo_login_success_actions_id: zalo_login_success_actions_id,
            type: 0,
            message_class: messageClass,
            msg_id: msgId,
            thread_id: thread_id,
            uid_from: instance.userId || null,
            id_to: finalThreadType === ThreadType.User ? thread_id : null,
            is_self: true, // Tin nhắn từ chính mình
            client_data: clientData,
            read_at: new Date() // Tin nhắn từ chính mình nên mặc định đã đọc
          };

          await ZaloMessagesDAL.createTemporaryMessage(temporaryMessageData);
          console.log(`💾 Đã insert tạm message với msgId: ${msgId}`);
        } catch (insertError) {
          console.warn(`⚠️ Lỗi khi insert tạm message:`, insertError.message);
          // Không throw error, chỉ log warning
        }
      }
      
      return {
        success: true,
        thread_id: thread_id,
        thread_type: finalThreadType === ThreadType.User ? 'User' : 'Group',
        message: message,
        result: result,
        msg_id: msgId
      };
    } catch (error) {
      console.error("Error sending message:", error);
      await this.logError(error, {
        functionName: 'sendMessage',
        odoo_id: odoo_id,
        user_id: user_id,
        thread_id: thread_id,
        thread_type: thread_type
      });
      throw error;
    }
  }

  /**
   * Khởi tạo các phiên đăng nhập từ cookies đã lưu trong database
   * Gọi method này khi server khởi động để restore các phiên đã login
   * @returns {Promise<void>}
   */
  async initializeSessionsFromCookies() {
    try {
      console.log("🔄 Đang khởi tạo các phiên đăng nhập từ cookies...");
      
      // Lấy tất cả login success actions có đầy đủ thông tin
      const validSessions = await ZaloLoginSuccessActionsDAL.getAllValidSessions();
      
      if (!validSessions || validSessions.length === 0) {
        console.log("ℹ️ Không có phiên nào để khởi tạo");
        return;
      }

      console.log(`📦 Tìm thấy ${validSessions.length} phiên để khởi tạo`);

      // Khởi tạo từng phiên
      for (const loginAction of validSessions) {
        try {
          // Lấy odoo_request để có thông tin đầy đủ
          const odooRequest = await OdooRequestsDAL.getById(loginAction.odoo_request_id);
          if (!odooRequest) {
            console.warn(`⚠️ Không tìm thấy odoo_request với id: ${loginAction.odoo_request_id}`);
            continue;
          }

          // Kiểm tra xem cookie có phải là object/array không
          let cookie = loginAction.cookie;
          if (typeof cookie === 'string') {
            try {
              cookie = JSON.parse(cookie);
            } catch (e) {
              console.warn(`⚠️ Cookie không hợp lệ cho login_action id: ${loginAction.id}`);
              // Đánh dấu revoked nếu cookie không hợp lệ
              try {
                await ZaloLoginSuccessActionsDAL.revokeSession(loginAction.id);
                console.log(`✅ Đã revoke login_action id: ${loginAction.id} (cookie không hợp lệ)`);
              } catch (revokeError) {
                console.error(`❌ Lỗi khi revoke login_action id: ${loginAction.id}:`, revokeError);
              }
              continue;
            }
          }

          // Kiểm tra các trường bắt buộc
          if (!cookie || !loginAction.imei || !loginAction.user_agent) {
            console.warn(`⚠️ Thiếu thông tin cho login_action id: ${loginAction.id}`);
            // Đánh dấu revoked nếu thiếu thông tin
            try {
              await ZaloLoginSuccessActionsDAL.revokeSession(loginAction.id);
              console.log(`✅ Đã revoke login_action id: ${loginAction.id} (thiếu thông tin)`);
            } catch (revokeError) {
              console.error(`❌ Lỗi khi revoke login_action id: ${loginAction.id}:`, revokeError);
            }
            continue;
          }

          console.log(`🔐 Đang khởi tạo phiên cho user_id: ${loginAction.user_id || odooRequest.odoo_id}...`);

          // Tạo Zalo instance mới với proxy
          const zalo = this.createZaloInstance();
          
          // Khởi tạo Zalo API với cookie
          let api;
          try {
            api = await zalo.login({
              cookie: cookie,
              imei: loginAction.imei,
              userAgent: loginAction.user_agent
            });
          } catch (loginError) {
            // Kiểm tra xem có phải lỗi cookies hết hạn không
            const errorMessage = loginError?.message || loginError?.toString() || '';
            const isLoginFailed = 
              errorMessage.includes('Đăng nhập thất bại') ||
              errorMessage.includes('ZaloApiError') ||
              errorMessage.includes('ZcaApiError') ||
              loginError?.name === 'ZaloApiError' ||
              loginError?.name === 'ZcaApiError';

            if (isLoginFailed) {
              console.error(`❌ Cookies đã hết hạn cho login_action id: ${loginAction.id}, user_id: ${loginAction.user_id || odooRequest.odoo_id}`);
            } else {
              // Lỗi khác, log và throw lại
              console.error(`❌ Lỗi khi khởi tạo phiên cho login_action id: ${loginAction.id}:`, loginError);
            }

            // Đánh dấu revoked khi cookies hết hạn
            try {
              await ZaloLoginSuccessActionsDAL.revokeSession(loginAction.id);
              console.log(`✅ Đã revoke login_action id: ${loginAction.id} (cookies hết hạn)`);
            } catch (revokeError) {
              console.error(`❌ Lỗi khi revoke login_action id: ${loginAction.id}:`, revokeError);
            }
            // Tiếp tục với phiên tiếp theo
            continue;
          }

          // Lấy user ID từ API
          let userId = loginAction.user_id;
          try {
            userId = api.getOwnId() || userId;
          } catch (error) {
            console.warn(`⚠️ Không thể lấy user ID từ API, sử dụng user_id từ DB: ${userId}`);
          }

          // Lấy QR code action và user info action liên quan nếu có
          let zaloQrCodeAction = null;
          let zaloUserInfoAction = null;

          if (loginAction.zalo_qr_code_action_id) {
            zaloQrCodeAction = await ZaloQrCodeActionsDAL.getById(loginAction.zalo_qr_code_action_id);
            
            if (zaloQrCodeAction) {
              // Lấy user info action liên quan (latest)
              zaloUserInfoAction = await ZaloUserInfoActionsDAL.getLatestByOdooRequestId(odooRequest.id);
            }
          }

          // Thêm vào mảng quản lý instances
          this.zaloInstances.push({
            api: api,
            odoo_request_id: odooRequest.id,
            odoo_request: odooRequest,
            zalo_qr_code_action: zaloQrCodeAction,
            zalo_user_info_action: zaloUserInfoAction,
            zalo_login_success_action: loginAction,
            userId: userId,
            isActive: true, // Đánh dấu là active vì đã login thành công
            createdAt: loginAction.created_at || new Date(),
            userProfilesCache: {} // Cache cho user profiles để tránh query DB nhiều lần
          });

          // Event listeners
          api.listener.on("message", (message) => {
            this.handleMessage(message, api);
          });

          api.listener.on("reaction", (reaction) => {
            // console.log("Zalo reaction received:", JSON.stringify(reaction, null, 2));
            this.handleReaction(reaction, api);
          });

          api.listener.on("undo", (undo) => {
            console.log("Zalo undo received:", undo);
          });

          api.listener.on("group_event", (data) => {
            if (data.type == GroupEventType.JOIN_REQUEST) {
              console.log("Zalo group join request received:", data);
            } else {
              console.log("Zalo group event received:", data);
            }
          });

          // Bắt đầu lắng nghe sự kiện
          api.listener.start();

          console.log(`✅ Đã khởi tạo phiên thành công cho user_id: ${userId}`);

        } catch (error) {
          // Kiểm tra xem có phải lỗi cookies hết hạn không
          const errorMessage = error?.message || error?.toString() || '';
          const isLoginFailed = 
            errorMessage.includes('Đăng nhập thất bại') ||
            errorMessage.includes('ZaloApiError') ||
            errorMessage.includes('ZcaApiError') ||
            error?.name === 'ZaloApiError' ||
            error?.name === 'ZcaApiError';

          if (isLoginFailed) {
            console.error(`❌ Cookies đã hết hạn cho login_action id: ${loginAction.id}, user_id: ${loginAction.user_id || 'N/A'}`);
          } else {
            console.error(`❌ Lỗi khi khởi tạo phiên cho login_action id: ${loginAction.id}:`, error);
          }

          // Đánh dấu revoked khi cookies hết hạn
          try {
            await ZaloLoginSuccessActionsDAL.revokeSession(loginAction.id);
            console.log(`✅ Đã revoke login_action id: ${loginAction.id} (cookies hết hạn)`);
          } catch (revokeError) {
            console.error(`❌ Lỗi khi revoke login_action id: ${loginAction.id}:`, revokeError);
          }
          // Tiếp tục với phiên tiếp theo thay vì dừng lại
        }
      }

      console.log(`✅ Đã khởi tạo ${this.zaloInstances.filter(inst => inst.isActive).length} phiên thành công`);

    } catch (error) {
      console.error("❌ Lỗi khi khởi tạo các phiên từ cookies:", error);
      await this.logError(error, {
        functionName: 'initializeSessionsFromCookies',
        odoo_id: odoo_id
      });
      throw error;
    }
  }

  /**
   * Re-login lại tất cả các session Zalo hiện có với cookies đã lưu
   * Hàm này sẽ dừng listener cũ, re-login với cookies, và setup lại listener mới
   * @returns {Promise<void>}
   */
  async reLoginAllSessions() {
    try {
      console.log("🔄 Đang re-login lại các phiên Zalo hiện có...");
      
      const activeInstances = this.zaloInstances.filter(inst => inst.isActive === true);
      
      if (!activeInstances || activeInstances.length === 0) {
        console.log("ℹ️ Không có phiên nào để re-login");
        return;
      }

      console.log(`📦 Tìm thấy ${activeInstances.length} phiên để re-login`);

      // Re-login từng phiên
      for (const instance of activeInstances) {
        try {
          const loginAction = instance.zalo_login_success_action;
          if (!loginAction) {
            console.warn(`⚠️ Instance không có loginAction, bỏ qua: userId=${instance.userId}`);
            continue;
          }

          // Lấy cookie từ loginAction
          let cookie = loginAction.cookie;
          if (typeof cookie === 'string') {
            try {
              cookie = JSON.parse(cookie);
            } catch (e) {
              console.warn(`⚠️ Cookie không hợp lệ cho instance userId: ${instance.userId}`);
              continue;
            }
          }

          // Kiểm tra các trường bắt buộc
          if (!cookie || !loginAction.imei || !loginAction.user_agent) {
            console.warn(`⚠️ Thiếu thông tin cho instance userId: ${instance.userId}`);
            continue;
          }

          console.log(`🔐 Đang re-login phiên cho user_id: ${instance.userId}...`);

          // Dừng listener cũ nếu có
          try {
            if (instance.api && instance.api.listener) {
              // Thử dừng listener nếu có method stop
              if (typeof instance.api.listener.stop === 'function') {
                instance.api.listener.stop();
              }
              // Remove all listeners
              if (typeof instance.api.listener.removeAllListeners === 'function') {
                instance.api.listener.removeAllListeners();
              }
            }
          } catch (stopError) {
            console.warn(`⚠️ Lỗi khi dừng listener cũ cho userId: ${instance.userId}:`, stopError.message);
          }

          // Tạo Zalo instance mới với proxy
          const zalo = this.createZaloInstance();
          
          // Re-login với cookie
          let newApi;
          try {
            newApi = await zalo.login({
              cookie: cookie,
              imei: loginAction.imei,
              userAgent: loginAction.user_agent
            });
          } catch (loginError) {
            // Kiểm tra xem có phải lỗi cookies hết hạn không
            const errorMessage = loginError?.message || loginError?.toString() || '';
            const isLoginFailed = 
              errorMessage.includes('Đăng nhập thất bại') ||
              errorMessage.includes('ZaloApiError') ||
              errorMessage.includes('ZcaApiError') ||
              loginError?.name === 'ZaloApiError' ||
              loginError?.name === 'ZcaApiError';

            if (isLoginFailed) {
              console.error(`❌ Cookies đã hết hạn cho instance userId: ${instance.userId}`);
              
              // Đánh dấu revoked khi cookies hết hạn
              try {
                await ZaloLoginSuccessActionsDAL.revokeSession(loginAction.id);
                console.log(`✅ Đã revoke login_action id: ${loginAction.id} (cookies hết hạn)`);
                // Remove instance khỏi mảng
                const index = this.zaloInstances.findIndex(inst => inst === instance);
                if (index !== -1) {
                  this.zaloInstances.splice(index, 1);
                }
              } catch (revokeError) {
                console.error(`❌ Lỗi khi revoke login_action id: ${loginAction.id}:`, revokeError);
              }
            } else {
              console.error(`❌ Lỗi khi re-login cho instance userId: ${instance.userId}:`, loginError);
            }
            // Tiếp tục với phiên tiếp theo
            continue;
          }

          // Lấy user ID từ API mới
          let userId = instance.userId;
          try {
            userId = newApi.getOwnId() || userId;
          } catch (error) {
            console.warn(`⚠️ Không thể lấy user ID từ API mới, sử dụng user_id cũ: ${userId}`);
          }

          // Cập nhật instance với API mới
          instance.api = newApi;
          instance.userId = userId;
          instance.isActive = true;

          // Setup lại event listeners
          newApi.listener.on("message", (message) => {
            this.handleMessage(message, newApi);
          });

          newApi.listener.on("reaction", (reaction) => {
            this.handleReaction(reaction, newApi);
          });

          newApi.listener.on("undo", (undo) => {
            console.log("Zalo undo received:", undo);
          });

          newApi.listener.on("group_event", (data) => {
            if (data.type == GroupEventType.JOIN_REQUEST) {
              console.log("Zalo group join request received:", data);
            } else {
              console.log("Zalo group event received:", data);
            }
          });

          // Bắt đầu lắng nghe sự kiện
          newApi.listener.start();

          console.log(`✅ Đã re-login thành công cho user_id: ${userId}`);

        } catch (error) {
          console.error(`❌ Lỗi khi re-login cho instance userId: ${instance.userId}:`, error);
          // Tiếp tục với phiên tiếp theo thay vì dừng lại
        }
      }

      const successCount = this.zaloInstances.filter(inst => inst.isActive).length;
      console.log(`✅ Đã re-login ${successCount} phiên thành công`);

    } catch (error) {
      console.error("❌ Lỗi khi re-login các phiên:", error);
      await this.logError(error, {
        functionName: 'reLoginAllSessions'
      });
      throw error;
    }
  }

  /**
   * Khởi động interval để kiểm tra các session đang active mỗi 1 phút
   */
  startSessionCheckInterval() {
    // Clear interval cũ nếu có
    if (this.sessionCheckInterval) {
      clearInterval(this.sessionCheckInterval);
    }

    // Chạy check ngay lập tức
    this.checkActiveSessions();

    // Sau đó chạy mỗi 1 phút (60000ms)
    this.sessionCheckInterval = setInterval(() => {
      this.checkActiveSessions();
    }, 60000); // 1 phút

    console.log('✅ Đã khởi động session check interval (mỗi 1 phút)');
  }

  /**
   * Dừng session check interval
   */
  stopSessionCheckInterval() {
    if (this.sessionCheckInterval) {
      clearInterval(this.sessionCheckInterval);
      this.sessionCheckInterval = null;
      console.log('⏹️ Đã dừng session check interval');
    }
  }

  /**
   * Kiểm tra các session đang active
   * Duyệt qua các instance và gọi api.getUserInfo() để check
   * Nếu bị lỗi thì revoke session và loại bỏ instance
   */
  async checkActiveSessions() {
    // Kiểm tra nếu đang check thì return
    if (this.isCheckingSessions) {
      console.log('⏭️ Đang check sessions, bỏ qua chu kỳ mới');
      return;
    }

    // Set cờ đang check
    this.isCheckingSessions = true;

    try {
      const activeInstances = this.zaloInstances.filter(inst => inst.isActive === true);
      
      if (activeInstances.length === 0) {
        return; // finally block sẽ reset cờ
      }

      console.log(`🔍 Đang kiểm tra ${activeInstances.length} session(s) đang active...`);

      for (let i = 0; i < activeInstances.length; i++) {
        const instance = activeInstances[i];
        
        try {
          // Kiểm tra instance có api không
          if (!instance.api) {
            console.warn(`⚠️ Instance không có API, đang revoke và remove: userId=${instance.userId}`);
            await this.revokeAndRemoveInstance(instance);
            continue;
          }

          // Kiểm tra instance có userId không
          if (!instance.userId) {
            console.warn(`⚠️ Instance không có userId, bỏ qua check: odoo_request_id=${instance.odoo_request_id}`);
            continue;
          }

          // Gọi api.getUserInfo(userId) để check session còn valid không
          await instance.api.getUserInfo(instance.userId);
          
          // Nếu không có lỗi, session vẫn còn valid
          console.log(`✅ Session còn valid: userId=${instance.userId}`);
        } catch (error) {
          // Nếu có lỗi, session đã hết hạn hoặc bị revoke
          const errorMessage = error?.message || error?.toString() || '';
          const isSessionExpired = 
            errorMessage.includes('Đăng nhập thất bại') ||
            errorMessage.includes('ZaloApiError') ||
            errorMessage.includes('ZcaApiError') ||
            errorMessage.includes('Invalid') ||
            errorMessage.includes('expired') ||
            error?.name === 'ZaloApiError' ||
            error?.name === 'ZcaApiError';

          if (isSessionExpired) {
            console.error(`❌ Session đã hết hạn cho userId=${instance.userId}:`, errorMessage);
            
            // Log error vào system_logs
            await this.logError(error, {
              functionName: 'checkActiveSessions',
              action: 'session_expired',
              userId: instance.userId,
              odoo_request_id: instance.odoo_request_id,
              login_success_action_id: instance.zalo_login_success_action?.id
            });

            // Revoke session và remove instance
            await this.revokeAndRemoveInstance(instance);
          } else {
            // Lỗi khác, chỉ log warning
            console.warn(`⚠️ Lỗi khi check session cho userId=${instance.userId}:`, errorMessage);
            await SystemLogsDAL.createErrorLog(error, {
              module: 'zalo.service',
              level: 'WARN',
              context: {
                functionName: 'checkActiveSessions',
                action: 'check_session_error',
                userId: instance.userId,
                odoo_request_id: instance.odoo_request_id
              },
              defaultFilePath: __filename
            });
          }
        }

        // Delay 2 giây giữa các instance (trừ instance cuối cùng)
        if (i < activeInstances.length - 1) {
          const random = Math.floor(Math.random() * (5 - 2 + 1)) + 2;
          await new Promise(resolve => setTimeout(resolve, random * 1000));
        }
      }

      const remainingActive = this.zaloInstances.filter(inst => inst.isActive === true).length;
      console.log(`✅ Hoàn thành kiểm tra. Còn ${remainingActive} session(s) active`);
    } catch (error) {
      console.error('❌ Lỗi khi check active sessions:', error);
      await this.logError(error, {
        functionName: 'checkActiveSessions',
        action: 'check_sessions_failed'
      });
    } finally {
      // Reset cờ khi xong
      this.isCheckingSessions = false;
    }
  }

  /**
   * Revoke session trong DB và remove instance khỏi zaloInstances
   * @param {Object} instance - Zalo instance object
   */
  async revokeAndRemoveInstance(instance) {
    try {
      const userId = instance.userId;
      let odoo_user_id = null;

      // Lấy odoo_user_id từ odoo_request để emit về socket
      if (instance.odoo_request && instance.odoo_request.odoo_id) {
        odoo_user_id = instance.odoo_request.odoo_id;
      } else if (instance.odoo_request_id) {
        // Nếu không có odoo_request object, lấy từ odoo_request_id
        try {
          const odooRequest = await OdooRequestsDAL.getById(instance.odoo_request_id);
          if (odooRequest) {
            odoo_user_id = odooRequest.odoo_id;
          }
        } catch (error) {
          console.warn(`⚠️ Không thể lấy odoo_user_id từ odoo_request_id ${instance.odoo_request_id}:`, error.message);
        }
      }

      // Revoke session trong database
      if (instance.zalo_login_success_action && instance.zalo_login_success_action.id) {
        try {
          await ZaloLoginSuccessActionsDAL.revokeSession(instance.zalo_login_success_action.id);
          console.log(`✅ Đã revoke login_success_action id: ${instance.zalo_login_success_action.id} cho userId: ${userId}`);
        } catch (revokeError) {
          console.error(`❌ Lỗi khi revoke login_success_action id: ${instance.zalo_login_success_action.id}:`, revokeError);
          await this.logError(revokeError, {
            functionName: 'revokeAndRemoveInstance',
            action: 'revoke_session_failed',
            login_success_action_id: instance.zalo_login_success_action.id,
            userId: userId
          });
        }
      }

      // Emit về socket để thông báo cho client biết user_id bị revoked
      if (userId && odoo_user_id) {
        try {
          SocketService.emitRevokedEvent(odoo_user_id, 'zalo:user-revoked', {
            user_id: userId,
            revoked_at: new Date().toISOString(),
            message: `User ${userId} đã bị revoked do session hết hạn`
          }, userId); // Truyền user_id để filter theo user_thread nếu có
          console.log(`📤 Đã emit zalo:user-revoked cho odoo_user_id: ${odoo_user_id}, user_id: ${userId}`);
        } catch (emitError) {
          console.warn(`⚠️ Lỗi khi emit zalo:user-revoked:`, emitError.message);
          // Không throw error, chỉ log warning
        }
      } else {
        console.warn(`⚠️ Không thể emit zalo:user-revoked: userId=${userId}, odoo_user_id=${odoo_user_id}`);
      }

      // Remove instance khỏi zaloInstances
      const index = this.zaloInstances.findIndex(inst => inst === instance);
      if (index !== -1) {
        this.zaloInstances.splice(index, 1);
        console.log(`✅ Đã remove instance khỏi zaloInstances: userId=${userId}`);
      } else {
        console.warn(`⚠️ Không tìm thấy instance để remove: userId=${userId}`);
      }
    } catch (error) {
      console.error('❌ Lỗi khi revoke và remove instance:', error);
      await this.logError(error, {
        functionName: 'revokeAndRemoveInstance',
        userId: instance.userId
      });
    }
  }

}

module.exports = new ZaloService();

