const dotenv = require("dotenv")
dotenv.config()

const config = {
  host: process.env.DB_HOST || "127.0.0.1",
  port: parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME,
  username: process.env.DB_USERNAME || "postgres",
  password: process.env.DB_PASSWORD,
  dialect: "postgres",
  pool: {
    max: 20, // Tăng từ 5 lên 20
    min: 5, // Tăng từ 1 lên 5
    acquire: 60000, // Tăng từ 30s lên 60s
    idle: 30000, // Tăng từ 10s lên 30s
    evict: 10000, // Thêm evict timeout
  },
  retry: {
    max: 3, // Số lần retry tối đa
    timeout: 5000, // Timeout cho mỗi lần retry
  },
  logging: false,
  define: {
    underscored: true,
    underscoredAll: true,
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
    deletedAt: "deleted_at",
  },
  dialectOptions: {
    // Thêm các options để xử lý connection issues
    connectTimeout: 60000,
    acquireTimeout: 60000,
    timeout: 60000,
    // Tự động reconnect khi connection bị đứt
    keepAlive: true,
    keepAliveInitialDelay: 0,
  },
}

module.exports = config
