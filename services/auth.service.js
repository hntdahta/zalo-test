const jwt = require('jsonwebtoken');
const ClientCredentialsDAL = require('../DAL/client-credentials.dal');
const AccessTokensDAL = require('../DAL/access-tokens.dal');
const RefreshTokensDAL = require('../DAL/refresh-tokens.dal');
const SystemLogsDAL = require('../DAL/system-logs.dal');

class AuthService {
  constructor() {
    // JWT secret key từ environment variable
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET environment variable is required');
    }
    this.jwtSecret = process.env.JWT_SECRET;
    this.accessTokenExpiresIn = '24h'; // 24 giờ
    this.refreshTokenExpiresIn = '90d'; // 90 ngày (3 tháng)
  }

  /**
   * Authenticate client credentials và tạo access token, refresh token
   * @param {string} client_id - Client ID
   * @param {string} client_secret - Client Secret
   * @param {string} odoo_user_id - Odoo User ID (optional)
   * @returns {Promise<Object>} Access token và refresh token
   */
  async authenticate(client_id, client_secret, odoo_user_id = null) {
    try {
      // Validate client credentials
      const client = await ClientCredentialsDAL.getByClientIdAndSecret(client_id, client_secret);
      
      if (!client) {
        throw new Error('Invalid client credentials');
      }

      if (!client.is_active) {
        throw new Error('Client is not active');
      }

      // Revoke tất cả access tokens và refresh tokens cũ của client_id này
      try {
        const revokedAccessCount = await AccessTokensDAL.revokeAllByClientId(client_id);
        const revokedRefreshCount = await RefreshTokensDAL.revokeAllByClientId(client_id);
        console.log(`✅ Đã revoke ${revokedAccessCount} access tokens và ${revokedRefreshCount} refresh tokens cũ của client_id: ${client_id}`);
      } catch (revokeError) {
        console.error('⚠️ Lỗi khi revoke tokens cũ, tiếp tục tạo token mới:', revokeError);
        await SystemLogsDAL.createErrorLog(revokeError, {
          module: 'auth.service',
          level: 'WARN',
          context: {
            functionName: 'authenticate',
            action: 'revoke_old_tokens',
            client_id: client_id
          },
          defaultFilePath: __filename
        });
        // Tiếp tục tạo token mới dù có lỗi khi revoke
      }

      // Tính toán thời gian hết hạn
      const now = new Date();
      const accessTokenExpiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24 giờ
      const refreshTokenExpiresAt = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000); // 90 ngày

      // Generate access token
      const accessTokenPayload = {
        type: 'access_token',
        iat: Math.floor(now.getTime() / 1000)
      };
      const accessToken = jwt.sign(accessTokenPayload, this.jwtSecret, {
        expiresIn: this.accessTokenExpiresIn
      });

      // Generate refresh token
      const refreshTokenPayload = {
        type: 'refresh_token',
        iat: Math.floor(now.getTime() / 1000)
      };
      const refreshToken = jwt.sign(refreshTokenPayload, this.jwtSecret, {
        expiresIn: this.refreshTokenExpiresIn
      });

      // Lưu access token vào database
      const accessTokenRecord = await AccessTokensDAL.create({
        token: accessToken,
        client_id: client.client_id,
        odoo_user_id: odoo_user_id,
        expires_at: accessTokenExpiresAt
      });

      // Lưu refresh token vào database
      const refreshTokenRecord = await RefreshTokensDAL.create({
        token: refreshToken,
        client_id: client.client_id,
        access_token_id: accessTokenRecord.id,
        expires_at: refreshTokenExpiresAt
      });

      return {
        access_token: accessToken,
        refresh_token: refreshToken,
        token_type: 'Bearer',
        expires_in: 24 * 60 * 60, // 24 giờ (seconds)
        refresh_expires_in: 90 * 24 * 60 * 60 // 90 ngày (seconds)
      };
    } catch (error) {
      console.error('AuthService.authenticate error:', error);
      await SystemLogsDAL.createErrorLog(error, {
        module: 'auth.service',
        level: 'ERROR',
        context: {
          functionName: 'authenticate',
          client_id: client_id,
          odoo_user_id: odoo_user_id
        },
        defaultFilePath: __filename
      });
      throw error;
    }
  }

  /**
   * Refresh access token bằng refresh token
   * @param {string} refresh_token - Refresh token
   * @param {string} client_id - Client ID
   * @param {string} client_secret - Client Secret
   * @returns {Promise<Object>} Access token mới
   */
  async refreshAccessToken(refresh_token, client_id, client_secret) {
    try {
      // Validate client credentials trước
      const client = await ClientCredentialsDAL.getByClientIdAndSecret(client_id, client_secret);
      
      if (!client) {
        throw new Error('Invalid client credentials');
      }

      if (!client.is_active) {
        throw new Error('Client is not active');
      }

      // Verify refresh token
      let decoded;
      try {
        decoded = jwt.verify(refresh_token, this.jwtSecret);
      } catch (jwtError) {
        await SystemLogsDAL.createErrorLog(jwtError, {
          module: 'auth.service',
          level: 'ERROR',
          context: {
            functionName: 'refreshAccessToken',
            action: 'verify_refresh_token',
            client_id: client_id
          },
          defaultFilePath: __filename
        });
        throw new Error('Invalid or expired refresh token');
      }

      if (decoded.type !== 'refresh_token') {
        throw new Error('Invalid token type');
      }

      // Check refresh token trong database
      const refreshTokenRecord = await RefreshTokensDAL.getByToken(refresh_token);
      if (!refreshTokenRecord) {
        throw new Error('Refresh token not found or revoked');
      }

      // Verify client_id trong refresh token matches với client_id được cung cấp
      if (refreshTokenRecord.client_id !== client_id) {
        throw new Error('Refresh token does not belong to this client');
      }

      // Lấy odoo_user_id từ old access token trước khi revoke
      let oldAccessToken = null;
      if (refreshTokenRecord.access_token_id) {
        oldAccessToken = await AccessTokensDAL.getById(refreshTokenRecord.access_token_id);
      }

      // Revoke tất cả access tokens và refresh tokens cũ của client_id này
      try {
        const revokedAccessCount = await AccessTokensDAL.revokeAllByClientId(client_id);
        const revokedRefreshCount = await RefreshTokensDAL.revokeAllByClientId(client_id);
        console.log(`✅ Đã revoke ${revokedAccessCount} access tokens và ${revokedRefreshCount} refresh tokens cũ của client_id: ${client_id}`);
      } catch (revokeError) {
        console.error('⚠️ Lỗi khi revoke tokens cũ, tiếp tục tạo token mới:', revokeError);
        await SystemLogsDAL.createErrorLog(revokeError, {
          module: 'auth.service',
          level: 'WARN',
          context: {
            functionName: 'refreshAccessToken',
            action: 'revoke_old_tokens',
            client_id: client_id
          },
          defaultFilePath: __filename
        });
        // Tiếp tục tạo token mới dù có lỗi khi revoke
      }

      // Generate new access token
      const now = new Date();
      const accessTokenExpiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24 giờ

      const accessTokenPayload = {
        type: 'access_token',
        iat: Math.floor(now.getTime() / 1000)
      };
      
      const accessToken = jwt.sign(accessTokenPayload, this.jwtSecret, {
        expiresIn: this.accessTokenExpiresIn
      });

      // Lưu new access token vào database
      const accessTokenRecord = await AccessTokensDAL.create({
        token: accessToken,
        client_id: refreshTokenRecord.client_id,
        odoo_user_id: oldAccessToken?.odoo_user_id || null,
        expires_at: accessTokenExpiresAt
      });

      // Generate new refresh token
      const refreshTokenExpiresAt = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000); // 90 ngày
      
      const refreshTokenPayload = {
        type: 'refresh_token',
        iat: Math.floor(now.getTime() / 1000)
      };
      const newRefreshToken = jwt.sign(refreshTokenPayload, this.jwtSecret, {
        expiresIn: this.refreshTokenExpiresIn
      });

      // Lưu new refresh token vào database
      const newRefreshTokenRecord = await RefreshTokensDAL.create({
        token: newRefreshToken,
        client_id: refreshTokenRecord.client_id,
        access_token_id: accessTokenRecord.id,
        expires_at: refreshTokenExpiresAt
      });

      return {
        access_token: accessToken,
        refresh_token: newRefreshToken,
        token_type: 'Bearer',
        expires_in: 24 * 60 * 60, // 24 giờ (seconds)
        refresh_expires_in: 90 * 24 * 60 * 60 // 90 ngày (seconds)
      };
    } catch (error) {
      console.error('AuthService.refreshAccessToken error:', error);
      await SystemLogsDAL.createErrorLog(error, {
        module: 'auth.service',
        level: 'ERROR',
        context: {
          functionName: 'refreshAccessToken',
          client_id: client_id
        },
        defaultFilePath: __filename
      });
      throw error;
    }
  }

  /**
   * Verify access token
   * @param {string} token - JWT access token
   * @returns {Promise<Object>} Decoded token payload
   */
  async verifyToken(token) {
    try {
      // Verify JWT signature
      let decoded;
      try {
        decoded = jwt.verify(token, this.jwtSecret);
      } catch (jwtError) {
        await SystemLogsDAL.createErrorLog(jwtError, {
          module: 'auth.service',
          level: 'ERROR',
          context: {
            functionName: 'verifyToken',
            action: 'verify_jwt_token'
          },
          defaultFilePath: __filename
        });
        throw new Error('Invalid or expired token');
      }

      if (decoded.type !== 'access_token') {
        throw new Error('Invalid token type');
      }

      // Check token trong database
      const tokenRecord = await AccessTokensDAL.getByToken(token);
      if (!tokenRecord) {
        throw new Error('Token not found or revoked');
      }

      return {
        decoded,
        tokenRecord
      };
    } catch (error) {
      console.error('AuthService.verifyToken error:', error);
      await SystemLogsDAL.createErrorLog(error, {
        module: 'auth.service',
        level: 'ERROR',
        context: {
          functionName: 'verifyToken'
        },
        defaultFilePath: __filename
      });
      throw error;
    }
  }

  /**
   * Revoke access token
   * @param {string} token - JWT access token
   * @returns {Promise<boolean>} True nếu revoke thành công
   */
  async revokeAccessToken(token) {
    try {
      return await AccessTokensDAL.revokeToken(token);
    } catch (error) {
      console.error('AuthService.revokeAccessToken error:', error);
      await SystemLogsDAL.createErrorLog(error, {
        module: 'auth.service',
        level: 'ERROR',
        context: {
          functionName: 'revokeAccessToken'
        },
        defaultFilePath: __filename
      });
      throw error;
    }
  }

  /**
   * Revoke refresh token
   * @param {string} token - JWT refresh token
   * @returns {Promise<boolean>} True nếu revoke thành công
   */
  async revokeRefreshToken(token) {
    try {
      return await RefreshTokensDAL.revokeToken(token);
    } catch (error) {
      console.error('AuthService.revokeRefreshToken error:', error);
      await SystemLogsDAL.createErrorLog(error, {
        module: 'auth.service',
        level: 'ERROR',
        context: {
          functionName: 'revokeRefreshToken'
        },
        defaultFilePath: __filename
      });
      throw error;
    }
  }
}

module.exports = new AuthService();

