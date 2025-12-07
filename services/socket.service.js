const { Server } = require('socket.io');
const AuthService = require('./auth.service');

class SocketService {
  constructor() {
    this.io = null;
    this.sockets = new Map(); // Map<odoo_user_id, Set<socketId>>
  }

  /**
   * Khởi tạo Socket.IO server
   * @param {Object} fastifyServer - Fastify server instance
   */
  initialize(fastifyServer) {
    this.io = new Server(fastifyServer.server, {
      cors: {
        origin: true,
        methods: ["GET", "POST"],
        credentials: true
      },
      transports: ['websocket', 'polling']
    });

    // Middleware để authenticate bằng JWT
    this.io.use(async (socket, next) => {
      try {
        const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.replace('Bearer ', '');

        if (!token) {
          return next(new Error('Authentication token is required'));
        }

        // Verify token
        const { decoded, tokenRecord } = await AuthService.verifyToken(token);

        if (!tokenRecord || !tokenRecord.odoo_user_id) {
          return next(new Error('Invalid token or missing odoo_user_id'));
        }

        // Gắn odoo_user_id vào socket
        socket.odoo_user_id = tokenRecord.odoo_user_id;
        socket.client_id = decoded.client_id;

        next();
      } catch (error) {
        console.error('Socket authentication error:', error);
        next(new Error('Authentication failed'));
      }
    });

    // Handle connection
    this.io.on('connection', (socket) => {
      const odoo_user_id = socket.odoo_user_id;

      console.log(`✅ Socket connected - odoo_user_id: ${odoo_user_id}, socketId: ${socket.id}`);

      // Lưu socket vào map theo odoo_user_id
      if (!this.sockets.has(odoo_user_id)) {
        this.sockets.set(odoo_user_id, new Set());
      }
      this.sockets.get(odoo_user_id).add(socket.id);

      // Handle disconnect
      socket.on('disconnect', () => {
        console.log(`❌ Socket disconnected - odoo_user_id: ${odoo_user_id}, socketId: ${socket.id}`);
        
        const socketsSet = this.sockets.get(odoo_user_id);
        if (socketsSet) {
          socketsSet.delete(socket.id);
          if (socketsSet.size === 0) {
            this.sockets.delete(odoo_user_id);
          }
        }
      });

      // Handle ping/pong để giữ kết nối
      socket.on('ping', () => {
        socket.emit('pong');
      });

      // Handle nhận user_thread từ client (optional - để cập nhật user_thread sau khi connect mà không cần reconnect)
      // Note: user_thread có thể được gửi qua handshake.auth.user_thread khi connect
      socket.on('zalo:set-user-threads', (data) => {
        try {
          const { user_thread } = data;
          
          // Validate user_thread format
          if (!Array.isArray(user_thread)) {
            console.error('Invalid user_thread format: must be an array');
            socket.emit('zalo:set-user-threads:error', {
              success: false,
              message: 'user_thread must be an array'
            });
            return;
          }

          // Validate each item in user_thread
          const isValid = user_thread.every(item => {
            return item && 
                   typeof item === 'object' &&
                   typeof item.user_id === 'string' &&
                   Array.isArray(item.threads) &&
                   item.threads.every(thread => typeof thread === 'string');
          });

          if (!isValid) {
            console.error('Invalid user_thread format: each item must have user_id (string) and threads (array of strings)');
            socket.emit('zalo:set-user-threads:error', {
              success: false,
              message: 'Each item in user_thread must have user_id (string) and threads (array of strings)'
            });
            return;
          }

          // Lưu user_thread vào socket instance (có thể ghi đè user_thread từ handshake)
          socket.user_thread = user_thread;
          
          console.log(`✅ Updated user_thread for socket ${socket.id} - odoo_user_id: ${odoo_user_id}`, user_thread);
          
          socket.emit('zalo:set-user-threads:success', {
            success: true,
            message: 'User threads updated successfully'
          });
        } catch (error) {
          console.error('Error setting user_thread:', error);
          socket.emit('zalo:set-user-threads:error', {
            success: false,
            message: error.message || 'Failed to set user threads'
          });
        }
      });

      // Handle gửi tin nhắn từ client
      socket.on('zalo:send-message', async (data, callback) => {
        try {
          // Lazy load để tránh circular dependency
          const ZaloService = require('./zalo.service');
          
          const { message, thread_id, user_id, thread_type, client_data } = data;
          
          if (!message || !thread_id) {
            return callback({
              success: false,
              message: 'message and thread_id are required'
            });
          }

          // Validate thread_type nếu có
          let validatedThreadType = null;
          if (thread_type) {
            const { ThreadType } = require('zca-js');
            if (thread_type === 'user' || thread_type === 'User') {
              validatedThreadType = ThreadType.User;
            } else if (thread_type === 'group' || thread_type === 'Group') {
              validatedThreadType = ThreadType.Group;
            } else {
              return callback({
                success: false,
                message: 'Invalid thread_type. Must be "user" or "group"'
              });
            }
          }

          // Kiểm tra xem sendMessage có tồn tại không
          if (typeof ZaloService.sendMessage !== 'function') {
            throw new Error('sendMessage method is not available on ZaloService');
          }

          // Chuẩn bị message object với client_data nếu có
          let messageObj = message;
          if (client_data) {
            // Nếu message là string, chuyển thành object
            if (typeof message === 'string') {
              messageObj = { msg: message, client_data: client_data };
            } else if (typeof message === 'object') {
              // Nếu message đã là object, thêm client_data vào
              messageObj = { ...message, client_data: client_data };
            }
          }

          const result = await ZaloService.sendMessage(
            odoo_user_id,
            user_id,
            messageObj,
            thread_id,
            validatedThreadType
          );

          // callback({
          //   success: true,
          //   data: result
          // });
        } catch (error) {
          console.error('Error sending message via socket:', error);
          callback({
            success: false,
            message: error.message || 'Failed to send message'
          });
        }
      });

      // Handle đánh dấu messages đã đọc từ client
      socket.on('zalo:mark-messages-read', async (data, callback) => {
        try {
          const { ids, mark_all, thread_id, user_id } = data;
          
          // Lazy load để tránh circular dependency
          const ZaloMessagesDAL = require('../DAL/zalo-messages.dal');
          const OdooRequestsDAL = require('../DAL/odoo-requests.dal');
          
          let updatedCount = 0;
          let resultData = {};

          // Trường hợp mark all: mark toàn bộ tin nhắn
          if (mark_all === true) {
            // Lấy odoo_request_id từ odoo_user_id
            const odooRequest = await OdooRequestsDAL.getLatestByOdooId(odoo_user_id);
            
            if (!odooRequest) {
              return callback({
                success: false,
                message: 'Odoo_id not found'
              });
            }

            if (thread_id && user_id) {
              // Mark toàn bộ trong một thread cụ thể
              updatedCount = await ZaloMessagesDAL.updateReadAtByThread(
                odooRequest.id,
                user_id,
                thread_id
              );
              resultData = {
                type: 'thread',
                thread_id: thread_id,
                user_id: user_id
              };
              console.log(`✅ Marked all ${updatedCount} messages as read in thread ${thread_id} - odoo_user_id: ${odoo_user_id}, user_id: ${user_id}`);
            } else {
              return callback({
                success: false,
                message: 'thread_id && user_id is required when mark_all is true'
              });
            }
          } else if (ids && Array.isArray(ids) && ids.length > 0) {
            // Trường hợp mark theo IDs cụ thể
            // Validate mỗi message_id phải là number
            const isValid = ids.every(id => typeof id === 'number' && id > 0);
            if (!isValid) {
              return callback({
                success: false,
                message: 'All ids must be positive numbers'
              });
            }

            // Cập nhật read_at cho các messages
            updatedCount = await ZaloMessagesDAL.updateReadAt(ids);
            resultData = {
              type: 'ids',
              ids: ids
            };
            console.log(`✅ Marked ${updatedCount} messages as read - odoo_user_id: ${odoo_user_id}, ids: ${ids.length}`);
          } else {
            return callback({
              success: false,
              message: 'Either ids array or mark_all=true with user_id is required'
            });
          }

          callback({
            success: true,
            updated_count: updatedCount,
            ...resultData
          });
        } catch (error) {
          console.error('Error marking messages as read via socket:', error);
          callback({
            success: false,
            message: error.message || 'Failed to mark messages as read'
          });
        }
      });
    });

    console.log('✅ Socket.IO server initialized');
  }

  /**
   * Emit tin nhắn đến client dựa trên odoo_user_id
   * @param {string} odoo_user_id - Odoo User ID
   * @param {string} event - Event name
   * @param {Object} data - Data to emit
   * @param {string} user_id - Zalo user ID (optional, để filter theo user_thread)
   * @param {string} thread_id - Thread ID (optional, để filter theo user_thread)
   */
  emitToUser(odoo_user_id, event, data, user_id = null, thread_id = null) {
    const socketsSet = this.sockets.get(odoo_user_id);
    
    if (!socketsSet || socketsSet.size === 0) {
      console.log(`⚠️ No active sockets found for odoo_user_id: ${odoo_user_id}`);
      return false;
    }

    let emittedCount = 0;

    // Emit đến tất cả sockets của user đó, filter theo user_thread nếu có
    socketsSet.forEach(socketId => {
      const socket = this.io.sockets.sockets.get(socketId);
      if (socket) {
        // Nếu có user_id và thread_id, kiểm tra user_thread filter
        if (user_id && thread_id && socket.user_thread) {
          // Kiểm tra xem message có khớp với user_thread không
          const shouldEmit = this.shouldEmitMessage(socket.user_thread, user_id, thread_id);
          
          if (!shouldEmit) {
            console.log(`⏭️ Skipping emit to socket ${socketId} - message from user_id: ${user_id}, thread_id: ${thread_id} not in user_thread filter`);
            return;
          }
        } else {
          return;
        }

        socket.emit(event, data);
        emittedCount++;
      }
    });

    console.log(`📤 Emitted ${event} to ${emittedCount}/${socketsSet.size} socket(s) for odoo_user_id: ${odoo_user_id}${user_id && thread_id ? ` (filtered by user_id: ${user_id}, thread_id: ${thread_id})` : ''}`);
    return emittedCount > 0;
  }

  /**
   * Emit event revoked cho user cụ thể
   * Hàm này dùng để emit sự kiện revoked (như zalo:user-revoked) cho user_id cụ thể
   * Không cần thread_id vì revoked event áp dụng cho toàn bộ user
   * @param {string} odoo_user_id - Odoo User ID
   * @param {string} event - Event name (ví dụ: 'zalo:user-revoked')
   * @param {Object} data - Data to emit
   * @param {string} user_id - User ID bị revoked (optional, để filter theo user_thread nếu có)
   * @returns {boolean} true nếu emit thành công, false nếu không
   */
  emitRevokedEvent(odoo_user_id, event, data, user_id = null) {
    const socketsSet = this.sockets.get(odoo_user_id);
    
    if (!socketsSet || socketsSet.size === 0) {
      console.log(`⚠️ No active sockets found for odoo_user_id: ${odoo_user_id}`);
      return false;
    }

    let emittedCount = 0;

    // Emit đến tất cả sockets của user đó
    // Nếu có user_id và socket có user_thread filter, kiểm tra xem user_id có trong filter không
    socketsSet.forEach(socketId => {
      const socket = this.io.sockets.sockets.get(socketId);
      if (socket) {
        // Nếu có user_id và socket có user_thread filter, kiểm tra filter
        if (user_id && socket.user_thread) {
          // Kiểm tra xem user_id có trong user_thread filter không
          const hasUserInFilter = socket.user_thread.some(entry => entry.user_id === user_id);
          
          if (!hasUserInFilter) {
            console.log(`⏭️ Skipping emit revoked event to socket ${socketId} - user_id: ${user_id} not in user_thread filter`);
            return;
          }
        }
        // Nếu không có user_id hoặc không có filter, hoặc user_id khớp với filter, emit

        socket.emit(event, data);
        emittedCount++;
      }
    });

    console.log(`📤 Emitted ${event} to ${emittedCount}/${socketsSet.size} socket(s) for odoo_user_id: ${odoo_user_id}${user_id ? ` (filtered by user_id: ${user_id})` : ''}`);
    return emittedCount > 0;
  }

  /**
   * Kiểm tra xem message có nên được emit đến socket không dựa trên user_thread filter
   * @param {Array} user_thread - Array of {user_id: string, threads: string[]}
   * @param {string} message_user_id - User ID của message
   * @param {string} message_thread_id - Thread ID của message
   * @returns {boolean} true nếu nên emit, false nếu không
   */
  shouldEmitMessage(user_thread, message_user_id, message_thread_id) {
    if (!user_thread || !Array.isArray(user_thread) || user_thread.length === 0) {
      // Nếu không có user_thread filter, emit tất cả
      return true;
    }

    // Tìm user_thread entry khớp với message_user_id
    const userThreadEntry = user_thread.find(entry => entry.user_id === message_user_id);
    
    if (!userThreadEntry) {
      // Không tìm thấy user_id trong filter, không emit
      return false;
    }

    // Kiểm tra xem thread_id có trong threads array không
    if (!userThreadEntry.threads || !Array.isArray(userThreadEntry.threads)) {
      // Nếu threads không phải array, không emit
      return false;
    }

    if(userThreadEntry.threads.length === 0){
      return true;
    }

    // Kiểm tra xem message_thread_id có trong threads không
    return userThreadEntry.threads.includes(message_thread_id);
  }

  /**
   * Lấy số lượng sockets đang kết nối của một user
   * @param {string} odoo_user_id - Odoo User ID
   * @returns {number} Số lượng sockets
   */
  getSocketCount(odoo_user_id) {
    const socketsSet = this.sockets.get(odoo_user_id);
    return socketsSet ? socketsSet.size : 0;
  }

  /**
   * Lấy danh sách tất cả odoo_user_id đang có kết nối
   * @returns {Array<string>} Danh sách odoo_user_id
   */
  getConnectedUsers() {
    return Array.from(this.sockets.keys());
  }
}

module.exports = new SocketService();

