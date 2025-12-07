const AuthService = require('../services/auth.service');

class AuthController {
  constructor() {
    this.authService = AuthService;
    // Bind all methods
    this.authenticate = this.authenticate.bind(this);
    this.refreshToken = this.refreshToken.bind(this);
  }

  /**
   * Authenticate client và tạo tokens
   * @param {Object} request - Fastify request object
   * @param {Object} reply - Fastify reply object
   */
  async authenticate(request, reply) {
    try {
      const { client_id, client_secret } = request.body;

      if (!client_id || !client_secret) {
        return reply.status(400).send({
          success: false,
          message: 'client_id and client_secret are required'
        });
      }

      // Lấy odoo_user_id từ client_id (odoo_user_id = client_id)
      const odoo_user_id = client_id;

      const tokens = await this.authService.authenticate(client_id, client_secret, odoo_user_id);

      return reply.send({
        success: true,
        data: tokens
      });
    } catch (error) {
      console.error('Error in AuthController.authenticate:', error);
      
      if (error.message === 'Invalid client credentials' || error.message === 'Client is not active') {
        return reply.status(401).send({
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
   * Refresh access token
   * @param {Object} request - Fastify request object
   * @param {Object} reply - Fastify reply object
   */
  async refreshToken(request, reply) {
    try {
      const { refresh_token, client_id, client_secret } = request.body;

      if (!refresh_token) {
        return reply.status(400).send({
          success: false,
          message: 'refresh_token is required'
        });
      }

      if (!client_id || !client_secret) {
        return reply.status(400).send({
          success: false,
          message: 'client_id and client_secret are required'
        });
      }

      const tokens = await this.authService.refreshAccessToken(refresh_token, client_id, client_secret);

      return reply.send({
        success: true,
        data: tokens
      });
    } catch (error) {
      console.error('Error in AuthController.refreshToken:', error);
      
      if (error.message === 'Invalid client credentials' || error.message === 'Client is not active') {
        return reply.status(401).send({
          success: false,
          message: error.message
        });
      }
      
      if (error.message.includes('Invalid') || error.message.includes('expired') || error.message.includes('not found') || error.message.includes('does not belong')) {
        return reply.status(401).send({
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

module.exports = new AuthController();

