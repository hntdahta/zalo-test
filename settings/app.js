module.exports = {
    jwtSecret: process.env.JWT_SECRET,
    jwtExpiresIn: 30 * 24 * 60 * 60, // 30 days
    jwtRefreshExpiresIn: 365 * 24 * 60 * 60 // 365 days
}; 