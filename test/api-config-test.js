const apiConfig = require('../src/utils/api.config');

console.log('🔧 API Configuration Test');
console.log('========================');

// Test API base URL detection
console.log('API Base URL:', apiConfig.getApiBaseUrl());
console.log('Frontend URL:', apiConfig.getFrontendUrl());
console.log('Is Production:', apiConfig.isProduction());
console.log('Is Localhost:', apiConfig.isLocalhost('http://localhost:3000'));
console.log('Is Localhost:', apiConfig.isLocalhost('https://example.com'));

// Test CORS origin
console.log('CORS Origin:', apiConfig.getCorsOrigin());

// Test with mock environment variables
process.env.NODE_ENV = 'production';
process.env.API_BASE_URL = 'https://test-app.onrender.com';
process.env.FRONTEND_URL_PROD = 'https://my-frontend.vercel.app';

console.log('\n🔧 Production Environment Test');
console.log('================================');
console.log('API Base URL (Production):', apiConfig.getApiBaseUrl());
console.log('Frontend URL (Production):', apiConfig.getFrontendUrl());
console.log('Is Production:', apiConfig.isProduction());

// Reset environment
delete process.env.API_BASE_URL;
delete process.env.FRONTEND_URL_PROD;
process.env.NODE_ENV = 'development';

console.log('\n🔧 Development Environment Test');
console.log('================================');
console.log('API Base URL (Development):', apiConfig.getApiBaseUrl());
console.log('Frontend URL (Development):', apiConfig.getFrontendUrl());
console.log('Is Production:', apiConfig.isProduction());