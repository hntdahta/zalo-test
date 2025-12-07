const ZaloService = require("../services/zalo.service");

class ZaloController {
  constructor() {
    this.zaloService = ZaloService;
    
    // Bind methods to maintain 'this' context
    this.generateQR = this.generateQR.bind(this);
    this.getInstanceByUserId = this.getInstanceByUserId.bind(this);
    this.removeInstance = this.removeInstance.bind(this);
    this.checkLoginStatus = this.checkLoginStatus.bind(this);
    this.getZaloUsersByOdooId = this.getZaloUsersByOdooId.bind(this);
    this.getThreadsByUserId = this.getThreadsByUserId.bind(this);
    this.getMessagesByThreadId = this.getMessagesByThreadId.bind(this);
    this.sendFileMessage = this.sendFileMessage.bind(this);
    this.deleteZaloUserByUserId = this.deleteZaloUserByUserId.bind(this);
    this.findUser = this.findUser.bind(this);
    this.getAllFriends = this.getAllFriends.bind(this);
    this.getAllGroups = this.getAllGroups.bind(this);
  }

  /**
   * Tạo QR code cho Zalo login
   * @param {Object} request - Fastify request object
   * @param {Object} reply - Fastify reply object
   */
  async generateQR(request, reply) {
    try {
      // Lấy odoo_user_id từ JWT middleware
      const odoo_id = request.user?.odoo_user_id;
      
      if (!odoo_id) {
        return reply.status(400).send({
          success: false,
          message: 'odoo_user_id is required in access token. Please provide odoo_user_id when requesting token.'
        });
      }

      console.log(`Generating QR code for odoo_id: ${odoo_id}...`);
      
      // Lấy thông tin request
      const requestInfo = {
        ip: request.ip || request.headers['x-forwarded-for'] || request.socket.remoteAddress,
        domain: request.headers.host || null
      };
      
      const result = await this.zaloService.generateQR(odoo_id, requestInfo);
      
      if (result && result.base64) {
        return reply.send({
          success: true,
          base64: result.base64,
          qr_code_action_id: result.qr_code_action_id,
          odoo_id: odoo_id,
          message: "QR code generated successfully"
        });
      } else {
        return reply.status(500).send({
          success: false,
          message: 'Failed to generate QR code'
        });
      }
    } catch (error) {
      console.error('Error generating QR:', error);
      return reply.status(500).send({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  /**
   * Lấy thông tin Zalo instance theo user ID
   * @param {Object} request - Fastify request object
   * @param {Object} reply - Fastify reply object
   */
  async getInstanceByUserId(request, reply) {
    try {
      const { userId } = request.params;
      
      if (!userId) {
        return reply.status(400).send({
          success: false,
          message: 'User ID is required'
        });
      }

      const instance = this.zaloService.getInstanceByUserId(userId);
      
      if (instance) {
        return reply.send({
          success: true,
          data: {
            odoo_id: instance.odoo_id,
            userId: instance.userId,
            isActive: instance.isActive,
            createdAt: instance.createdAt
          }
        });
      } else {
        return reply.status(404).send({
          success: false,
          message: 'Zalo instance not found'
        });
      }
    } catch (error) {
      console.error('Error getting instance:', error);
      return reply.status(500).send({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  /**
   * Xóa Zalo instance
   * @param {Object} request - Fastify request object
   * @param {Object} reply - Fastify reply object
   */
  async removeInstance(request, reply) {
    try {
      const { userId } = request.params;
      
      if (!userId) {
        return reply.status(400).send({
          success: false,
          message: 'User ID is required'
        });
      }

      const removed = this.zaloService.removeInstance(userId);
      
      if (removed) {
        return reply.send({
          success: true,
          message: 'Zalo instance removed successfully'
        });
      } else {
        return reply.status(404).send({
          success: false,
          message: 'Zalo instance not found'
        });
      }
    } catch (error) {
      console.error('Error removing instance:', error);
      return reply.status(500).send({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  /**
   * Kiểm tra trạng thái login của QR code
   * @param {Object} request - Fastify request object
   * @param {Object} reply - Fastify reply object
   */
  async checkLoginStatus(request, reply) {
    try {
      const { qr_code_action_id } = request.params;
      
      if (!qr_code_action_id) {
        return reply.status(400).send({
          success: false,
          message: 'qr_code_action_id is required'
        });
      }

      const status = await this.zaloService.checkLoginStatus(parseInt(qr_code_action_id));
      
      if (status) {
        return reply.send({
          success: true,
          data: status
        });
      } else {
        return reply.status(404).send({
          success: false,
          message: 'QR code action not found'
        });
      }
    } catch (error) {
      console.error('Error checking login status:', error);
      return reply.status(500).send({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  /**
   * Lấy danh sách Zalo users theo odoo_id
   * @param {Object} request - Fastify request object
   * @param {Object} reply - Fastify reply object
   */
  async getZaloUsersByOdooId(request, reply) {
    try {
      // Lấy odoo_user_id từ JWT middleware
      const odoo_id = request.user?.odoo_user_id;
      
      if (!odoo_id) {
        return reply.status(400).send({
          success: false,
          message: 'odoo_user_id is required in access token. Please provide odoo_user_id when requesting token.'
        });
      }

      const users = await this.zaloService.getZaloUsersByOdooId(odoo_id);
      
      return reply.send({
        success: true,
        data: users,
        total: users.length,
        odoo_id: odoo_id
      });
    } catch (error) {
      console.error('Error getting Zalo users by odoo_id:', error);
      return reply.status(500).send({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  /**
   * Soft delete Zalo user theo user_id
   * @param {Object} request - Fastify request object
   * @param {Object} reply - Fastify reply object
   */
  async deleteZaloUserByUserId(request, reply) {
    try {
      // Lấy odoo_user_id từ JWT middleware
      const odoo_id = request.user?.odoo_user_id;
      
      if (!odoo_id) {
        return reply.status(400).send({
          success: false,
          message: 'odoo_user_id is required in access token. Please provide odoo_user_id when requesting token.'
        });
      }

      // Lấy user_id từ request params
      const { user_id } = request.params;
      
      if (!user_id) {
        return reply.status(400).send({
          success: false,
          message: 'user_id is required in URL params'
        });
      }

      const deletedCount = await this.zaloService.softDeleteUserByUserId(odoo_id, user_id);
      
      return reply.send({
        success: true,
        message: `Đã xóa ${deletedCount} record(s) của user_id: ${user_id}`,
        deleted_count: deletedCount,
        user_id: user_id
      });
    } catch (error) {
      console.error('Error deleting Zalo user by user_id:', error);
      
      // Handle specific errors
      if (error.message === 'user_id is required' || error.message === 'User not found or already deleted' || error.message === 'User does not belong to this odoo_id') {
        return reply.status(400).send({
          success: false,
          message: error.message
        });
      }

      return reply.status(500).send({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  /**
   * Tìm user Zalo theo số điện thoại
   * @param {Object} request - Fastify request object
   * @param {Object} reply - Fastify reply object
   */
  async findUser(request, reply) {
    try {
      // Lấy odoo_user_id từ JWT middleware
      const odoo_id = request.user?.odoo_user_id;
      
      if (!odoo_id) {
        return reply.status(400).send({
          success: false,
          message: 'odoo_user_id is required in access token. Please provide odoo_user_id when requesting token.'
        });
      }

      // Lấy phone_number từ query string
      const { phone_number } = request.query;
      
      if (!phone_number) {
        return reply.status(400).send({
          success: false,
          message: 'phone_number is required in query string'
        });
      }

      // Lấy user_id từ query string (required)
      const { user_id } = request.query;
      
      if (!user_id) {
        return reply.status(400).send({
          success: false,
          message: 'user_id is required in query string'
        });
      }

      const result = await this.zaloService.findUser(odoo_id, user_id, phone_number);
      
      return reply.send(result);
    } catch (error) {
      console.error('Error finding user:', error);
      
      // Handle specific errors
      if (error.message === 'phoneNumber is required' || error.message === 'Odoo_id not found' || error.message === 'No active Zalo instance found for this odoo_id') {
        return reply.status(400).send({
          success: false,
          message: error.message
        });
      }

      return reply.status(500).send({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  /**
   * Lấy danh sách bạn bè của tài khoản đã đăng nhập
   * @param {Object} request - Fastify request object
   * @param {Object} reply - Fastify reply object
   */
  async getAllFriends(request, reply) {
    try {
      // Lấy odoo_user_id từ JWT middleware
      const odoo_id = request.user?.odoo_user_id;
      
      if (!odoo_id) {
        return reply.status(400).send({
          success: false,
          message: 'odoo_user_id is required in access token. Please provide odoo_user_id when requesting token.'
        });
      }

      // Lấy user_id từ query string (optional)
      const { user_id } = request.query;
      
      // Lấy options từ query string
      const { count, page } = request.query;
      const options = {};
      if (count) options.count = parseInt(count);
      if (page) options.page = parseInt(page);

      const result = await this.zaloService.getAllFriends(odoo_id, user_id || null, options);
      
      return reply.send(result);
    } catch (error) {
      console.error('Error getting all friends:', error);
      
      // Handle specific errors
      if (error.message === 'Odoo_id not found' || error.message === 'No active Zalo instance found for this odoo_id') {
        return reply.status(404).send({
          success: false,
          message: error.message
        });
      }

      return reply.status(500).send({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  /**
   * Lấy danh sách nhóm đã tham gia
   * @param {Object} request - Fastify request object
   * @param {Object} reply - Fastify reply object
   */
  async getAllGroups(request, reply) {
    try {
      // Lấy odoo_user_id từ JWT middleware
      const odoo_id = request.user?.odoo_user_id;
      
      if (!odoo_id) {
        return reply.status(400).send({
          success: false,
          message: 'odoo_user_id is required in access token. Please provide odoo_user_id when requesting token.'
        });
      }

      // Lấy user_id từ query string (optional)
      const { user_id } = request.query;

      const result = await this.zaloService.getAllGroups(odoo_id, user_id || null);
      
      return reply.send(result);
    } catch (error) {
      console.error('Error getting all groups:', error);
      
      // Handle specific errors
      if (error.message === 'Odoo_id not found' || error.message === 'No active Zalo instance found for this odoo_id') {
        return reply.status(404).send({
          success: false,
          message: error.message
        });
      }

      return reply.status(500).send({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  /**
   * Lấy danh sách threads của một user Zalo
   * @param {Object} request - Fastify request object
   * @param {Object} reply - Fastify reply object
   */
  async getThreadsByUserId(request, reply) {
    try {
      const { user_id } = request.params;
      const { limit, offset } = request.query;
      
      // Lấy odoo_user_id từ JWT middleware
      const odoo_id = request.user?.odoo_user_id;
      
      if (!odoo_id) {
        return reply.status(400).send({
          success: false,
          message: 'odoo_user_id is required in access token. Please provide odoo_user_id when requesting token.'
        });
      }

      if (!user_id) {
        return reply.status(400).send({
          success: false,
          message: 'user_id is required'
        });
      }

      const options = {};
      if (limit) options.limit = parseInt(limit);
      if (offset) options.offset = parseInt(offset);

      const result = await this.zaloService.getThreadsByUserId(odoo_id, user_id, options);
      
      return reply.send({
        success: true,
        data: result.threads,
        total: result.total,
        limit: result.limit,
        offset: result.offset,
        odoo_id: odoo_id,
        user_id: user_id
      });
    } catch (error) {
      console.error('Error getting threads by user_id:', error);
      
      if (error.message === "Odoo_id not found") {
        return reply.status(404).send({
          success: false,
          message: error.message
        });
      }
      
      return reply.status(500).send({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  /**
   * Lấy messages theo thread_id
   * @param {Object} request - Fastify request object
   * @param {Object} reply - Fastify reply object
   */
  async getMessagesByThreadId(request, reply) {
    try {
      const { thread_id } = request.params;
      const { user_id, limit, offset } = request.query;
      
      // Lấy odoo_user_id từ JWT middleware
      const odoo_id = request.user?.odoo_user_id;
      
      if (!odoo_id) {
        return reply.status(400).send({
          success: false,
          message: 'odoo_user_id is required in access token. Please provide odoo_user_id when requesting token.'
        });
      }

      if (!user_id || !thread_id) {
        return reply.status(400).send({
          success: false,
          message: 'user_id and thread_id are required'
        });
      }

      const options = {};
      if (limit) options.limit = parseInt(limit);
      if (offset) options.offset = parseInt(offset);

      const result = await this.zaloService.getMessagesByThreadId(odoo_id, user_id, thread_id, options);

      return reply.send({
        success: true,
        data: result.messages.map(item => ({
          id: item.id,
          msg_type: item.msg_type,
          d_name: item.d_name,
          is_self: item.is_self,
          created_at: item.created_at,
          updated_at: item.updated_at,
          content: item.content,
          thread_id: item.thread_id,
          sender_info: item.sender_info,
          msg_id: item.msg_id,
          client_data: item.client_data,
          read_at: item.read_at
        })),
        total: result.total,
        limit: result.limit,
        offset: result.offset,
        odoo_id: odoo_id,
        user_id: user_id,
        thread_id: thread_id
      });
    } catch (error) {
      console.error('Error getting messages by thread_id:', error);
      
      if (error.message === "Odoo_id not found") {
        return reply.status(404).send({
          success: false,
          message: error.message
        });
      }
      
      return reply.status(500).send({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  /**
   * Gửi file qua Zalo
   * @param {Object} request - Fastify request object
   * @param {Object} reply - Fastify reply object
   */
  async sendFileMessage(request, reply) {
    try {
      const fs = require('fs');
      const path = require('path');
      const os = require('os');

      // Ignore body validation errors for multipart/form-data
      if (request.validationError && request.headers['content-type']?.includes('multipart/form-data')) {
        // Body validation errors are expected for multipart/form-data, ignore them
        request.validationError = null;
      }

      // Lấy odoo_user_id từ JWT middleware
      const odoo_id = request.user?.odoo_user_id;
      
      if (!odoo_id) {
        return reply.status(400).send({
          success: false,
          message: 'odoo_user_id is required in access token. Please provide odoo_user_id when requesting token.'
        });
      }

      // Parse multipart form data
      const data = await request.file();
      
      if (!data) {
        return reply.status(400).send({
          success: false,
          message: 'File is required'
        });
      }

      // Lấy thông tin từ query string
      const thread_id = request.query?.thread_id;
      const user_id = request.query?.user_id;
      const thread_type = request.query?.thread_type;
      const message = request.query?.message;
      const client_data_str = request.query?.client_data;
      
      // Parse client_data nếu có
      let client_data = null;
      if (client_data_str) {
        try {
          client_data = JSON.parse(client_data_str);
        } catch (error) {
          console.warn('Invalid client_data JSON, ignoring:', error.message);
        }
      }

      if (!thread_id) {
        return reply.status(400).send({
          success: false,
          message: 'thread_id is required'
        });
      }

      // Validate thread_type
      let validatedThreadType = null;
      if (thread_type) {
        const { ThreadType } = require('zca-js');
        if (thread_type === 'user' || thread_type === 'User') {
          validatedThreadType = ThreadType.User;
        } else if (thread_type === 'group' || thread_type === 'Group') {
          validatedThreadType = ThreadType.Group;
        } else {
          return reply.status(400).send({
            success: false,
            message: 'Invalid thread_type. Must be "user" or "group"'
          });
        }
      }

      // Lưu file buffer
      const buffer = await data.toBuffer();
      const filename = data.filename || `file_${Date.now()}`;
      const mimetype = data.mimetype || 'application/octet-stream';
      
      // Kiểm tra xem có phải là hình ảnh không
      const isImage = mimetype.startsWith('image/');
      
      let attachment;
      let tempFilePath = null;
      
      if (isImage) {
        // Đối với hình ảnh, sử dụng format object với metadata
        const imageSize = require('image-size');
        const sizeOf = imageSize.default || imageSize.imageSize || imageSize;
        
        let dimensions = { width: 0, height: 0 };
        try {
          // Đọc metadata từ buffer
          dimensions = sizeOf(buffer);
        } catch (error) {
          console.warn('Could not read image dimensions, using defaults:', error.message);
        }
        
        // Đảm bảo filename có extension
        let finalFilename = filename;
        if (!path.extname(filename)) {
          const ext = mimetype.split('/')[1] || 'jpg';
          finalFilename = `${filename}.${ext}`;
        }
        
        attachment = {
          data: buffer,
          filename: finalFilename,
          metadata: {
            totalSize: buffer.length,
            width: dimensions.width || undefined,
            height: dimensions.height || undefined
          }
        };
      } else {
        // Đối với file không phải hình ảnh, lưu vào temp file và dùng đường dẫn
        const tempDir = os.tmpdir();
        tempFilePath = path.join(tempDir, `zalo_upload_${Date.now()}_${filename}`);
        fs.writeFileSync(tempFilePath, buffer);
        attachment = tempFilePath;
      }
      
      try {
        // Chuẩn bị message object với attachments
        const messageObj = {
          msg: message || '',
          attachments: [attachment]
        };
        
        // Thêm client_data vào message object nếu có
        if (client_data) {
          messageObj.client_data = client_data;
        }

        // Gửi tin nhắn với file
        const result = await this.zaloService.sendMessage(
          odoo_id,
          user_id || null,
          messageObj,
          thread_id,
          validatedThreadType
        );

        // Xóa file tạm sau khi gửi (nếu là file không phải hình ảnh)
        if (tempFilePath) {
          try {
            if (fs.existsSync(tempFilePath)) {
              fs.unlinkSync(tempFilePath);
            }
          } catch (unlinkError) {
            console.error('Error deleting temp file:', unlinkError);
          }
        }

        return reply.send({
          success: true,
          data: result
        });
      } catch (error) {
        // Xóa file tạm nếu có lỗi (nếu là file không phải hình ảnh)
        if (tempFilePath) {
          try {
            if (fs.existsSync(tempFilePath)) {
              fs.unlinkSync(tempFilePath);
            }
          } catch (unlinkError) {
            console.error('Error deleting temp file:', unlinkError);
          }
        }

        throw error;
      }
    } catch (error) {
      console.error('Error sending file message:', error);
      
      if (error.message === "Odoo_id not found" || error.message.includes("No active Zalo instance")) {
        return reply.status(404).send({
          success: false,
          message: error.message
        });
      }

      return reply.status(500).send({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }
}

module.exports = new ZaloController();
