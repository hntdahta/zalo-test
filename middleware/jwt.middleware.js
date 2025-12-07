const AuthService = require('../services/auth.service');

/**
 * Middleware để xác thực JWT access token
 * @param {Object} request - Fastify request object
 * @param {Object} reply - Fastify reply object
 */
async function authenticateJWT(request, reply) {
  try {
    // Lấy token từ header Authorization
    const authHeader = request.headers.authorization;
    
    if (!authHeader) {
      return reply.status(401).send({
        success: false,
        message: 'Authorization header is required'
      });
    }

    // Kiểm tra format: "Bearer <token>"
    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return reply.status(401).send({
        success: false,
        message: 'Authorization header must be in format: Bearer <token>'
      });
    }

    const token = parts[1];

    if (!token) {
      return reply.status(401).send({
        success: false,
        message: 'Access token is required'
      });
    }

    // Verify token
    const {decoded, tokenRecord} = await AuthService.verifyToken(token);

    // Attach decoded token info to request object
    request.user = {
      odoo_user_id: tokenRecord.odoo_user_id
    };

    // Continue to next handler
    return;
  } catch (error) {
    console.error('JWT authentication error:', error);
    
    if (error.message.includes('Invalid') || error.message.includes('expired') || error.message.includes('not found')) {
      return reply.status(401).send({
        success: false,
        message: error.message || 'Invalid or expired token'
      });
    }

    return reply.status(500).send({
      success: false,
      message: 'Authentication error'
    });
  }
}

module.exports = {
  authenticateJWT
};

