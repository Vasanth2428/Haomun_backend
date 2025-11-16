require('dotenv').config();
const apiConfig = require('../utils/api.config');

module.exports = {
  PORT: process.env.PORT || 5000,
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  OPENAI_MODEL: process.env.OPENAI_MODEL || 'gpt-4o',
  MONGODB_URI: process.env.MONGODB_URI,
  API_BASE_URL: apiConfig.getApiBaseUrl(),
  FRONTEND_URL: apiConfig.getFrontendUrl(),
  NODE_ENV: process.env.NODE_ENV || 'development',
  IS_PRODUCTION: apiConfig.isProduction()
};