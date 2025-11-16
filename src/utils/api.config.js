/**
 * API Configuration Utility
 * Handles dynamic API base URL configuration for different environments
 */

const getApiBaseUrl = () => {
  // Priority: Environment variable > Auto-detection > Fallback
  if (process.env.API_BASE_URL) {
    return process.env.API_BASE_URL;
  }

  // Auto-detect based on environment
  const isProduction = process.env.NODE_ENV === 'production';
  
  if (isProduction) {
    // Try to get from common deployment platform environment variables
    if (process.env.RENDER_EXTERNAL_URL) {
      return process.env.RENDER_EXTERNAL_URL;
    }
    if (process.env.RAILWAY_PUBLIC_DOMAIN) {
      return `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`;
    }
    if (process.env.VERCEL_URL) {
      return `https://${process.env.VERCEL_URL}`;
    }
    if (process.env.HEROKU_APP_NAME) {
      return `https://${process.env.HEROKU_APP_NAME}.herokuapp.com`;
    }
    
    // Fallback - user should set API_BASE_URL manually
    return 'https://your-deployment-url.com';
  }
  
  // Development fallback
  const port = process.env.PORT || 5000;
  return `http://localhost:${port}`;
};

const getFrontendUrl = () => {
  if (process.env.NODE_ENV === 'production') {
    return process.env.FRONTEND_URL_PROD || 'https://yourdomain.com';
  }
  return process.env.FRONTEND_URL_DEV || 'http://localhost:3000';
};

const isLocalhost = (url) => {
  return url && (
    url.includes('localhost') || 
    url.includes('127.0.0.1') || 
    url.startsWith('http://') && !url.includes('.')
  );
};

const getCorsOrigin = () => {
  const frontendUrl = getFrontendUrl();
  const apiUrl = getApiBaseUrl();
  
  // In development, allow both localhost URLs
  if (!isProduction() && (isLocalhost(frontendUrl) || isLocalhost(apiUrl))) {
    return true; // Allow all origins in dev
  }
  
  return [frontendUrl];
};

const isProduction = () => {
  return process.env.NODE_ENV === 'production' || 
         process.env.RENDER ||
         process.env.RAILWAY_ENVIRONMENT === 'production' ||
         process.env.VERCEL_ENV === 'production';
};

module.exports = {
  getApiBaseUrl,
  getFrontendUrl,
  isLocalhost,
  getCorsOrigin,
  isProduction
};