const dotenv = require("dotenv")
dotenv.config()

const swaggerOptions = {
  openapi: {
    mode: "dynamic", // hoặc 'static' tùy nhu cầu
    openapi: {
      openapi: "3.0.3",
      info: {
        title: "ZCA-JS",
        description: "API documentation cho hệ thống ZCA-JS",
        version: "1.0.0",
        contact: {
          name: "AntKing Development Team",
          email: "developer@antking.asia",
          url: "https://antking.asia",
        },
        license: {
          name: "MIT",
          url: "https://opensource.org/licenses/MIT",
        },
      },
      servers: [
        // { url: `http://localhost:${5002}` },
        // {
        //   url: `${process.env.HOST}`,
        // },
      ],
      tags: [
      ],
      components: {
        securitySchemes: {
          BearerAuth: {
            type: "http",
            scheme: "bearer",
            bearerFormat: "JWT",
            description: "JWT access token (Bearer {token}). Get token from /api/v1/auth/token",
          },
        },
      },
      security: [{ BearerAuth: [] }],
    },
  },
  uiConfig: {
    docExpansion: "list",
    deepLinking: true,
    displayOperationId: false,
    defaultModelsExpandDepth: 1,
    defaultModelExpandDepth: 1,
    defaultModelRendering: "example",
    displayRequestDuration: true,
    filter: true,
    showExtensions: true,
    showCommonExtensions: true,
    tryItOutEnabled: true,
    persistAuthorization: true,
    displayLanguageSwitcher: true,
  },
  staticCSP: true,
  transformStaticCSP: (header) => header,
}

module.exports = swaggerOptions
