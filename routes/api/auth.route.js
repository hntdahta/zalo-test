const AuthController = require('../../controllers/auth.controller');

async function authRoutes(fastify, options) {
  // POST /auth/token - Authenticate và nhận tokens
  fastify.post(
    '/token',
    {
      schema: {
        tags: ['Authentication'],
        summary: 'Get access token and refresh token',
        description: 'Xác thực client credentials và nhận access token, refresh token [Lưu ý: chỉ gọi api này ở phía server, không gọi từ client]',
        body: {
          type: 'object',
          required: ['client_id', 'client_secret'],
          properties: {
            client_id: {
              type: 'string',
              format: 'uuid',
              description: 'Client ID (UUID). Giá trị này cũng sẽ được dùng làm odoo_user_id'
            },
            client_secret: {
              type: 'string',
              format: 'uuid',
              description: 'Client Secret (UUID)'
            }
          }
        },
        response: {
          200: {
            description: 'Tokens generated successfully',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              data: {
                type: 'object',
                properties: {
                  access_token: { type: 'string' },
                  refresh_token: { type: 'string' },
                  token_type: { type: 'string', example: 'Bearer' },
                  expires_in: { type: 'integer', description: 'Access token expiration in seconds (24 hours)' },
                  refresh_expires_in: { type: 'integer', description: 'Refresh token expiration in seconds (90 days)' }
                }
              }
            }
          },
          400: {
            description: 'Bad request',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              message: { type: 'string' }
            }
          },
          401: {
            description: 'Unauthorized',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              message: { type: 'string' }
            }
          }
        }
      }
    },
    AuthController.authenticate
  );

  // POST /auth/refresh - Refresh access token
  fastify.post(
    '/refresh',
    {
      schema: {
        tags: ['Authentication'],
        summary: 'Refresh access token',
        description: 'Làm mới access token và refresh token bằng refresh token cũ. Yêu cầu client_id và client_secret để tăng cường bảo mật [Lưu ý: chỉ gọi api này ở phía server, không gọi từ client]',
        body: {
          type: 'object',
          required: ['refresh_token', 'client_id', 'client_secret'],
          properties: {
            refresh_token: {
              type: 'string',
              description: 'Refresh token'
            },
            client_id: {
              type: 'string',
              format: 'uuid',
              description: 'Client ID (UUID)'
            },
            client_secret: {
              type: 'string',
              format: 'uuid',
              description: 'Client Secret (UUID)'
            }
          }
        },
        response: {
          200: {
            description: 'Access token and refresh token refreshed successfully',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              data: {
                type: 'object',
                properties: {
                  access_token: { type: 'string' },
                  refresh_token: { type: 'string' },
                  token_type: { type: 'string', example: 'Bearer' },
                  expires_in: { type: 'integer', description: 'Access token expiration in seconds (24 hours)' },
                  refresh_expires_in: { type: 'integer', description: 'Refresh token expiration in seconds (90 days)' }
                }
              }
            }
          },
          400: {
            description: 'Bad request',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              message: { type: 'string' }
            }
          },
          401: {
            description: 'Unauthorized',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              message: { type: 'string' }
            }
          }
        }
      }
    },
    AuthController.refreshToken
  );
}

module.exports = authRoutes;

