async function runSeeds() {
  try {
    const accountsSeeder = require("./seeders/20241220000002-seeding-client-credential")
    await accountsSeeder.up()
    console.log("🎉 Tất cả seeding đã hoàn thành thành công!")
  } catch (error) {
    console.error("❌ Lỗi khi chạy seeding:", error)
  } finally {
    process.exit(0)
  }
}

if (require.main === module) {
  runSeeds()
}

module.exports = { runSeeds }
