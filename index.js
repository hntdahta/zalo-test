const Fastify = require("fastify")
const swagger = require("@fastify/swagger")
const swaggerUi = require("@fastify/swagger-ui")
const cors = require("@fastify/cors")
const fastifyStatic = require("@fastify/static")
const fastifyCompress = require("@fastify/compress")
const multipart = require("@fastify/multipart")
const path = require("path")
const cron = require("node-cron")
const db = require("./models/index")
const swaggerOptions = require("./swagger")
const dotenv = require("dotenv")
dotenv.config()

const PORT = process.env.PORT || 5002

const app = Fastify({
  logger: false,
  trustProxy: true,
  // Tăng giới hạn URL length
  maxParamLength: 2000, // Tăng từ mặc định 100 lên 2000
  // Tăng giới hạn header size
  maxHeaderSize: 32 * 1024, // 32KB cho headers
  // Tăng giới hạn body size
  bodyLimit: 10 * 1024 * 1024, // 10MB cho body
})


// Register CORS
app.register(cors, {
  origin: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
  credentials: true,
  // Tăng giới hạn cho CORS preflight
  maxAge: 86400, // 24 giờ
  allowedHeaders: ["Content-Type", "Authorization", "x-api-key", "X-Api-Key"],
})

// Register compression
app.register(fastifyCompress, {
  threshold: 10 * 1024, // Nén cho response > 100KB
  level: 6, // Mức độ nén (1-9, 6 là cân bằng tốt)
  memLevel: 8, // Mức sử dụng memory cho compression
  windowBits: 15, // Window size cho gzip
  strategy: 0, // Default strategy
  chunkSize: 16 * 1024, // Chunk size cho compression
})

// Register multipart for file uploads
app.register(multipart, {
  limits: {
    fieldNameSize: 100, // Max field name size in bytes
    fieldSize: 100, // Max field value size in bytes
    fields: 10, // Max number of non-file fields
    fileSize: 10 * 1024 * 1024, // Max file size in bytes (10MB)
    files: 1, // Max number of file fields
    headerPairs: 2000, // Max number of header key=>value pairs
  },
})

// Register static files
app.register(fastifyStatic, {
  root: path.join(__dirname, "public"),
  prefix: "/", // Serve files from root path (e.g., /qr-generator.html)
  list: false, // Disable directory listing for security
})

// Register Swagger
app.register(swagger, swaggerOptions.openapi)

// Register Swagger UI
app.register(swaggerUi, swaggerOptions)

// Health check route
app.get(
  "/",
  {
    schema: {
      tags: ["Health"],
      summary: "Root endpoint",
      description: "Root endpoint của API",
      response: {
        200: {
          description: "API is running",
          type: "object",
          properties: {
            message: {
              type: "string",
              example: "ZCA-JS service is running",
            },
            version: { type: "string", example: "1.0.0" },
            timestamp: { type: "string", format: "date-time" },
          },
        },
      },
    },
  },
  async (request, reply) => {
    return {
      message: "ZCA-JS service is running",
      version: process.env.npm_package_version,
      timestamp: new Date().toISOString(),
    }
  }
)

// Health check route for Docker
app.get(
  "/api/v1/health",
  {
    schema: {
      tags: ["Health"],
      summary: "Health check endpoint",
      description: "Health check endpoint cho Docker container",
      response: {
        200: {
          description: "Service is healthy",
          type: "object",
          properties: {
            status: {
              type: "string",
              example: "ok",
            },
            message: {
              type: "string",
              example: "Service is running",
            },
            timestamp: { type: "string", format: "date-time" },
          },
        },
      },
    },
  },
  async (request, reply) => {
    return {
      status: "ok",
      message: "Service is running",
      timestamp: new Date().toISOString(),
    }
  }
)

// API routes
app.register(require("./routes/api/auth.route"), { prefix: "/api/v1/auth" })
app.register(require("./routes/api/zalo.route"), { prefix: "/api/v1/zalo" })

const start = async () => {
  try {
    await db.sequelize.authenticate()
    console.log("✅ Connected to PostgreSQL RDS")

    // Khởi tạo các phiên Zalo từ cookies đã lưu
    const zaloService = require("./services/zalo.service")
    try {
      await zaloService.initializeSessionsFromCookies()
    } catch (error) {
      console.error("⚠️ Lỗi khi khởi tạo phiên từ cookies:", error)
      // Không dừng server nếu lỗi này xảy ra, chỉ log warning
    }

    // Khởi tạo Socket.IO server
    const SocketService = require("./services/socket.service")
    SocketService.initialize(app)

    // Start Fastify server
    await app.listen({ port: PORT, host: "0.0.0.0" })
    console.log(`🚀 Server is running on http://localhost:${PORT}`)
    console.log(
      `📚 Swagger UI available at http://localhost:${PORT}/documentation`
    )

    // Schedule auto re-login every 30 minutes using cronjob
    cron.schedule("45 */30 * * * *", async () => {
      const reLoginTime = new Date().toISOString()
      console.log(`\n⏰ Auto re-login scheduled at ${reLoginTime}`)
      try {
        await zaloService.reLoginAllSessions()
      } catch (error) {
        console.error("⚠️ Lỗi khi re-login các phiên:", error)
        // Không dừng server nếu lỗi này xảy ra, chỉ log error
      }
    })

    console.log("⏰ Auto re-login enabled: sessions will re-login every 30 minutes (cron: 45 */30 * * * *)")
  } catch (err) {
    console.error("❌ Unable to start server:", err)
    process.exit(1)
  }
}

start()
