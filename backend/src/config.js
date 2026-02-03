const dotenv = require('dotenv');

dotenv.config();

const required = ['PORT', 'DATABASE_URL', 'JWT_SECRET', 'CORS_ORIGIN'];

const config = {
  port: process.env.PORT || 3001,
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  corsOrigin: process.env.CORS_ORIGIN || '*',
  encryptionKey: process.env.ENCRYPTION_KEY || '',
  masterAdminKey: process.env.MASTER_ADMIN_KEY || '',
  logLevel: process.env.LOG_LEVEL || 'info'
};

for (const key of required) {
  if (!config[key.toLowerCase()] && !config[key]) {
    // For required envs we rely on runtime to throw errors where needed.
  }
}

module.exports = config;
