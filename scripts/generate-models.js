const { execSync } = require('child_process');
const config = require('../config/config');

// Lấy thông tin database từ config
const dbConfig = {
  host: config.host,
  port: config.port,
  database: config.database,
  username: config.username,
  password: config.password,
  dialect: config.dialect
};

// Tạo lệnh sequelize-auto với thông tin từ config
const command = `npx sequelize-auto -h ${dbConfig.host} -d ${dbConfig.database} -u ${dbConfig.username} -x ${dbConfig.password} -p ${dbConfig.port} -e ${dbConfig.dialect} -o ./models --case-model p --case-file c`;

console.log('Generating models with configuration:');
console.log(`Host: ${dbConfig.host}`);
console.log(`Database: ${dbConfig.database}`);
console.log(`Username: ${dbConfig.username}`);
console.log(`Port: ${dbConfig.port}`);
console.log(`Dialect: ${dbConfig.dialect}`);
console.log('\nExecuting command...\n');

try {
  execSync(command, { stdio: 'inherit' });
  console.log('\n✅ Models generated successfully!');
} catch (error) {
  console.error('\n❌ Error generating models:', error.message);
  process.exit(1);
} 