const ZaloController = require("../../controllers/zalo.controller");
const { authenticateJWT } = require("../../middleware/jwt.middleware");

async function zaloRoutes(fastify, options) {
  // Apply JWT authentication to all routes in this plugin
  fastify.addHook("onRequest", authenticateJWT);
  // Generate QR code
  fastify.get(
    "/generate/qr",
    {
      schema: {
        tags: ["Zalo"],
        summary: "Generate QR code for Zalo login",
        description: "Tạo QR code để đăng nhập Zalo.",
        security: [{ BearerAuth: [] }],
        response: {
          200: {
            description: "QR code generated successfully",
            type: "object",
            properties: {
              success: { type: "boolean" },
              base64: { type: "string" },
              qr_code_action_id: { type: "integer" },
              message: { type: "string" }
            }
          },
          400: {
            description: "Bad request - odoo_user_id is required in token",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" }
            }
          },
          500: {
            description: "Error generating QR code",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" }
            }
          }
        }
      }
    },
    ZaloController.generateQR
  );

  // Check QR code login status
  fastify.get(
    "/qr/:qr_code_action_id/status",
    {
      schema: {
        tags: ["Zalo"],
        summary: "Check QR code login status",
        description: "Kiểm tra trạng thái login của QR code",
        security: [{ BearerAuth: [] }],
        params: {
          type: "object",
          properties: {
            qr_code_action_id: { type: "integer" }
          },
          required: ["qr_code_action_id"]
        },
        response: {
          200: {
            description: "Login status retrieved successfully",
            type: "object",
            properties: {
              success: { type: "boolean" },
              data: {
                type: "object",
                properties: {
                  id: { type: "integer" },
                  is_logged_in: { type: "boolean" },
                  login_success_at: { type: "string", format: "date-time", nullable: true },
                  created_at: { type: "string", format: "date-time" },
                  user_info: {
                    type: "object",
                    nullable: true,
                    properties: {
                      avatar: { type: "string", nullable: true },
                      display_name: { type: "string", nullable: true },
                      user_id: { type: "string", nullable: true }
                    },
                    additionalProperties: true
                  }
                }
              }
            }
          },
          404: {
            description: "QR code action not found",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" }
            }
          },
          400: {
            description: "Bad request",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" }
            }
          }
        }
      }
    },
    ZaloController.checkLoginStatus
  );

  // Get Zalo users
  fastify.get(
    "/users",
    {
      schema: {
        tags: ["Zalo"],
        summary: "Get Zalo users",
        description: "Lấy danh sách các Zalo users đã đăng nhập (chỉ lấy các users chưa bị xóa - deleted_at IS NULL)",
        security: [{ BearerAuth: [] }],
        response: {
          200: {
            description: "Users retrieved successfully",
            type: "object",
            properties: {
              success: { type: "boolean" },
              data: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "integer" },
                    type: { type: "integer" },
                    user_id: { type: "string" },
                    avatar: { type: "string", nullable: true },
                    display_name: { type: "string", nullable: true },
                    is_revoked: { type: "boolean" },
                    is_active: { type: "boolean" },
                    created_at: { type: "string", format: "date-time" },
                    updated_at: { type: "string", format: "date-time" },
                    unread_count: { 
                      type: "integer", 
                      description: "Tổng số tin nhắn chưa đọc của user này",
                      default: 0
                    },
                    last_message: {
                      type: "object",
                      nullable: true,
                      properties: {
                        id: { type: "integer" },
                        msg_id: { type: "string", nullable: true },
                        msg_type: { type: "string", nullable: true },
                        content: { type: ["string", "object", "array"], nullable: true },
                        d_name: { type: "string", nullable: true },
                        uid_from: { type: "string", nullable: true },
                        is_self: { type: "boolean" },
                        thread_id: { type: "string", nullable: true },
                        created_at: { type: "string", format: "date-time" },
                        updated_at: { type: "string", format: "date-time" }
                      }
                    }
                  }
                }
              },
              total: { type: "number" },
              odoo_id: { type: "string" }
            }
          },
          400: {
            description: "Bad request - odoo_user_id is required in token",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" }
            }
          },
          500: {
            description: "Internal server error",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" }
            }
          }
        }
      }
    },
    ZaloController.getZaloUsersByOdooId
  );

  // Delete Zalo user by user_id (soft delete)
  fastify.delete(
    "/users/:user_id",
    {
      schema: {
        tags: ["Zalo"],
        summary: "Delete Zalo user",
        description: "Xóa (soft delete) tất cả records của một Zalo user theo user_id. Sẽ update deleted_at = CURRENT_TIMESTAMP cho tất cả records có user_id đó.",
        security: [{ BearerAuth: [] }],
        params: {
          type: "object",
          required: ["user_id"],
          properties: {
            user_id: {
              type: "string",
              description: "Zalo user ID cần xóa"
            }
          }
        },
        response: {
          200: {
            description: "User deleted successfully",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" },
              deleted_count: { type: "integer" },
              user_id: { type: "string" }
            }
          },
          400: {
            description: "Bad request",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" }
            }
          },
          500: {
            description: "Internal server error",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" }
            }
          }
        }
      }
    },
    ZaloController.deleteZaloUserByUserId
  );

  // Find user by phone number
  fastify.get(
    "/users/find",
    {
      schema: {
        tags: ["Zalo"],
        summary: "Find Zalo user by phone number",
        description: "Tìm user Zalo theo số điện thoại",
        security: [{ BearerAuth: [] }],
        querystring: {
          type: "object",
          required: ["phone_number", "user_id"],
          properties: {
            phone_number: {
              type: "string",
              description: "Số điện thoại cần tìm (ví dụ: 0909090909)"
            },
            user_id: {
              type: "string",
              description: "Zalo user ID (required, để tìm đúng instance)"
            }
          }
        },
        response: {
          200: {
            description: "User found successfully",
            type: "object",
            properties: {
              success: { type: "boolean" },
              phone_number: { type: "string" },
              data: {
                type: "object",
                properties: {
                  avatar: { type: "string", nullable: true },
                  cover: { type: "string", nullable: true },
                  status: { type: "string", nullable: true },
                  dob: { type: "number", nullable: true },
                  sdob: { type: "string", nullable: true },
                  globalId: { type: "string", nullable: true },
                  bizPkg: { type: "object", nullable: true },
                  uid: { type: "string", nullable: true },
                  zalo_name: { type: "string", nullable: true },
                  display_name: { type: "string", nullable: true }
                },
                additionalProperties: true
              }
            }
          },
          400: {
            description: "Bad request",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" }
            }
          },
          500: {
            description: "Internal server error",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" }
            }
          }
        }
      }
    },
    ZaloController.findUser
  );

  // Get all friends
  fastify.get(
    "/friends",
    {
      schema: {
        tags: ["Zalo"],
        summary: "Get all friends",
        description: "Lấy danh sách bạn bè của tài khoản đã đăng nhập",
        security: [{ BearerAuth: [] }],
        querystring: {
          type: "object",
          properties: {
            user_id: {
              type: "string",
              description: "Zalo user ID (optional, để tìm đúng instance)"
            },
            count: {
              type: "integer",
              minimum: 1,
              default: 20000,
              description: "Số lượng bạn bè cần lấy (mặc định: 20000)"
            },
            page: {
              type: "integer",
              minimum: 1,
              default: 1,
              description: "Số trang (mặc định: 1)"
            }
          }
        },
        response: {
          200: {
            description: "Friends retrieved successfully",
            type: "object",
            properties: {
              success: { type: "boolean" },
              data: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: true
                }
              },
              total: { type: "integer" },
              count: { type: "integer" },
              page: { type: "integer" },
              user_id: { type: "string" },
              odoo_id: { type: "string" }
            }
          },
          400: {
            description: "Bad request - odoo_user_id is required in token",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" }
            }
          },
          404: {
            description: "Odoo_id not found or no active instance",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" }
            }
          },
          500: {
            description: "Internal server error",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" }
            }
          }
        }
      }
    },
    ZaloController.getAllFriends
  );

  // Get all groups
  fastify.get(
    "/groups",
    {
      schema: {
        tags: ["Zalo"],
        summary: "Get all groups",
        description: "Lấy danh sách nhóm đã tham gia của tài khoản đã đăng nhập",
        security: [{ BearerAuth: [] }],
        querystring: {
          type: "object",
          properties: {
            user_id: {
              type: "string",
              description: "Zalo user ID (optional, để tìm đúng instance)"
            }
          }
        },
        response: {
          200: {
            description: "Groups retrieved successfully",
            type: "object",
            properties: {
              success: { type: "boolean" },
              data: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    group_id: { type: "string" },
                    name: { type: "string" },
                    desc: { type: "string" },
                    type: { type: "integer" },
                  },
                  additionalProperties: true
                },
              },
              user_id: { type: "string" },
              odoo_id: { type: "string" }
            }
          },
          400: {
            description: "Bad request - odoo_user_id is required in token",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" }
            }
          },
          404: {
            description: "Odoo_id not found or no active instance",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" }
            }
          },
          500: {
            description: "Internal server error",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" }
            }
          }
        }
      }
    },
    ZaloController.getAllGroups
  );

  // Get threads by user_id
  fastify.get(
    "/threads/user/:user_id",
    {
      schema: {
        tags: ["Zalo"],
        summary: "Get threads by user_id",
        description: "Lấy danh sách các threads (cuộc hội thoại) của một user Zalo. odoo_id sẽ được lấy từ JWT token",
        security: [{ BearerAuth: [] }],
        params: {
          type: "object",
          properties: {
            user_id: { type: "string" }
          },
          required: ["user_id"]
        },
        querystring: {
          type: "object",
          properties: {
            limit: { type: "integer", minimum: 1, default: 50 },
            offset: { type: "integer", minimum: 0, default: 0 }
          }
        },
        response: {
          200: {
            description: "Threads retrieved successfully",
            type: "object",
            properties: {
              success: { type: "boolean" },
              data: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    thread_id: { type: "string" },
                    message_count: { type: "integer" },
                    last_message_at: { type: "string", format: "date-time" },
                    first_message_at: { type: "string", format: "date-time" },
                    last_message_sender_name: { type: "string", nullable: true },
                    unread_count: { 
                      type: "integer", 
                      description: "Số tin nhắn chưa đọc trong thread này",
                      default: 0
                    },
                  },
                  additionalProperties: true
                }
              },
              total: { type: "number" },
              limit: { type: "number" },
              offset: { type: "number" },
              odoo_id: { type: "string" },
              user_id: { type: "string" }
            }
          },
          400: {
            description: "Bad request - odoo_user_id is required in token or user_id is required",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" }
            }
          },
          404: {
            description: "Odoo_id not found",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" }
            }
          },
          500: {
            description: "Internal server error",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" }
            }
          }
        }
      }
    },
    ZaloController.getThreadsByUserId
  );

  // Get messages by thread_id
  fastify.get(
    "/messages/thread/:thread_id",
    {
      schema: {
        tags: ["Zalo"],
        summary: "Get messages by thread_id",
        description: "Lấy tất cả tin nhắn của một thread (cuộc hội thoại) cụ thể. odoo_id sẽ được lấy từ JWT token",
        security: [{ BearerAuth: [] }],
        params: {
          type: "object",
          properties: {
            thread_id: { type: "string" }
          },
          required: ["thread_id"]
        },
        querystring: {
          type: "object",
          properties: {
            user_id: { type: "string" },
            limit: { type: "integer", minimum: 1, default: 100 },
            offset: { type: "integer", minimum: 0, default: 0 }
          },
          required: ["user_id"]
        },
        response: {
          200: {
            description: "Messages retrieved successfully",
            type: "object",
            properties: {
              success: { type: "boolean" },
              data: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "integer" },
                    msg_type: { type: "string", nullable: true },
                    d_name: { type: "string", nullable: true },
                    is_self: { type: "boolean" },
                    created_at: { type: "string", format: "date-time" },
                    updated_at: { type: "string", format: "date-time" },
                    thread_id: { type: "string", nullable: true },
                    read_at: { type: "string", format: "date-time", nullable: true },
                  },
                  additionalProperties: true
                }
              },
              total: { type: "number" },
              limit: { type: "number" },
              offset: { type: "number" },
              odoo_id: { type: "string" },
              user_id: { type: "string" },
              thread_id: { type: "string" }
            }
          },
          400: {
            description: "Bad request - odoo_user_id is required in token or user_id/thread_id is required",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" }
            }
          },
          404: {
            description: "Odoo_id not found",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" }
            }
          },
          500: {
            description: "Internal server error",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" }
            }
          }
        }
      }
    },
    ZaloController.getMessagesByThreadId
  );

  // Send file message to Zalo
  fastify.post(
    "/messages/file",
    {
      schema: {
        tags: ["Zalo"],
        summary: "Send file message to Zalo",
        description: "Gửi file qua Zalo. File sẽ được upload và gửi đến thread_id chỉ định. Các thông tin thread_id, user_id, thread_type, message được truyền qua query string",
        security: [{ BearerAuth: [] }],
        consumes: ["multipart/form-data"],
        querystring: {
          type: "object",
          required: ["thread_id"],
          properties: {
            thread_id: {
              type: "string",
              description: "Thread ID (user ID hoặc group ID)"
            },
            user_id: {
              type: "string",
              description: "Zalo user ID (optional, để tìm đúng instance)"
            },
            thread_type: {
              type: "string",
              enum: ["user", "group"],
              description: "Loại thread: 'user' hoặc 'group' (optional, mặc định là 'user')"
            },
            message: {
              type: "string",
              description: "Tin nhắn kèm theo file (optional)"
            },
            client_data: {
              type: "string",
              description: "Client data JSON string (optional, để lưu thông tin bổ sung)"
            }
          }
        },
        // Body schema for Swagger UI documentation only
        // Note: Fastify does not validate multipart/form-data body as JSON object
        body: {
          type: "object",
          properties: {
            file: {
              type: "string",
              format: "binary",
              description: "File cần gửi (hỗ trợ mọi loại file)"
            }
          }
        },
        response: {
          200: {
            description: "File sent successfully",
            type: "object",
            properties: {
              success: { type: "boolean" },
              data: {
                type: "object",
                properties: {
                  success: { type: "boolean" },
                  thread_id: { type: "string" },
                  thread_type: { type: "string" },
                  message: { type: "object" },
                  result: { type: "object" }
                }
              }
            }
          },
          400: {
            description: "Bad request - missing required fields",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" }
            }
          },
          404: {
            description: "Odoo_id not found or no active instance",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" }
            }
          },
          500: {
            description: "Internal server error",
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" }
            }
          }
        }
      },
      // Attach validation errors instead of throwing for multipart/form-data
      attachValidation: true
    },
    ZaloController.sendFileMessage
  );
}

module.exports = zaloRoutes;
