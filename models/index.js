"use strict"

const fs = require("fs")
const path = require("path")
const Sequelize = require("sequelize")
const process = require("process")
const basename = path.basename(__filename)
const db = {}
const config = require("../config/config")

console.log(config)
let sequelize = new Sequelize(
  config.database,
  config.username,
  config.password,
  config
)

// Sử dụng init-models để load models với associations
const initModels = require("./init-models")
const models = initModels(sequelize)

// Gán models vào db object
Object.keys(models).forEach((modelName) => {
  db[modelName] = models[modelName]
})

db.sequelize = sequelize
db.Sequelize = Sequelize

module.exports = db
