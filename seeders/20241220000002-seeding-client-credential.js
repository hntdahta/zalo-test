"use strict"

const { v4: uuidv4 } = require("uuid")
const ClientCredentialsDAL = require("../DAL/client-credentials.dal")

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up() {
    // Generate new client_id and client_secret for each deployment
    // In production, these should be set via environment variables
    const client_id = process.env.DEFAULT_CLIENT_ID || uuidv4()
    const client_secret = process.env.DEFAULT_CLIENT_SECRET || uuidv4()

    const existingClient = await ClientCredentialsDAL.getByClientId(client_id)
    if (existingClient) {
      console.log("Client credential already exists")
      return
    }
    
    const result = await ClientCredentialsDAL.create({
      client_id: client_id,
      client_secret: client_secret,
      name: "Odoo",
      description: "Client credentials for Odoo integration",
      is_active: true,
    })
    
    console.log("Client credential created:")
    console.log("  - Client ID:", client_id)
    console.log("  - Client Secret:", client_secret)
    console.log("  - ID:", result.id)
  },

  async down() {
    // Remove all client credentials (optional)
    // const { ClientCredentials } = require("../models")
    // await ClientCredentials.destroy({ where: {} })
  },
}
