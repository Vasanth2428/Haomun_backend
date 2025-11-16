# HaoMun Backend - Production Deployment Guide

## 🚀 Quick Deploy Options

### Option 1: Vercel (Recommended for Serverless)
1. Create account at [vercel.com](https://vercel.com)
2. Import project from GitHub
3. Configure `vercel.json` is already set up
4. Set environment variables in dashboard

### Option 2: Render (Recommended for Traditional Hosting)
1. Create account at [render.com](https://render.com)
2. Connect your GitHub repository
3. Create new "Web Service"
4. Configure:
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Environment**: Node.js
   - **Environment Variables**: Add all required vars (see below)

### Option 3: Railway
1. Create account at [railway.app](https://railway.app)
2. Deploy from GitHub repository
3. Add environment variables in dashboard

### Option 4: Heroku
1. Install Heroku CLI
2. Run: `heroku create your-app-name`
3. Add environment variables
4. Deploy: `git push heroku main`

## 🔧 Environment Variables

Add these to your deployment platform:

```env
# Server Configuration
NODE_ENV=production
PORT=5000

# Database
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/haomun?retryWrites=true&w=majority

# AI Services
OPENAI_API_KEY=sk-your_openai_api_key
OPENAI_MODEL=gpt-4o

# Frontend URLs
FRONTEND_URL_DEV=http://localhost:3000
FRONTEND_URL_PROD=https://yourdomain.com
FRONTEND_URL_STAGING=https://staging.yourdomain.com

# API Configuration (Auto-detected, can override if needed)
API_BASE_URL=https://your-deployment-url.com

# Security
SESSION_SECRET=your_secure_session_secret_minimum_32_chars
JWT_SECRET=your_jwt_secret_minimum_32_chars

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Logging
LOG_LEVEL=info
```

## ✅ Recent Fixes Applied

### CORS & Deployment Issues Fixed:
- **Enhanced CORS Configuration**: Flexible origin handling for development and production
- **Auto-Detection**: API base URL auto-detection for different deployment platforms
- **Development Permissive Mode**: Allow all origins in development for testing
- **Vercel Support**: Added `vercel.json` configuration
- **Environment Variable Support**: Support for RENDER_EXTERNAL_URL, VERCEL_URL, etc.

### Configuration Files Updated:
- `src/utils/api.config.js`: New utility for dynamic API configuration
- `src/config/env.js`: Enhanced with production detection
- `src/app.js`: Improved CORS with platform-specific origins
- `.env` & `.env.example`: Updated with deployment platform variables
- `vercel.json`: Vercel deployment configuration

## 🗄️ Database Setup

### MongoDB Atlas (Recommended)
1. Create account at [mongodb.com/atlas](https://mongodb.com/atlas)
2. Create new cluster
3. Set up authentication (username/password)
4. Add IP whitelist (0.0.0.0/0 for testing, specific IPs for production)
5. Get connection string and add to `MONGODB_URI`

### Local MongoDB
```bash
# Install MongoDB locally or use Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

## 🔐 Security Checklist

- [ ] All secrets moved to environment variables
- [ ] CORS restricted to your domain
- [ ] Rate limiting enabled
- [ ] Input validation implemented
- [ ] Error messages sanitized for production
- [ ] HTTPS enforced (handled by deployment platform)

## 📊 Monitoring & Logging

### Log Aggregation (Optional)
Add these services for production monitoring:
- **Sentry**: Error tracking
- **Logflare**: Log management
- **DataDog**: Full monitoring suite
- **New Relic**: APM monitoring

### Health Checks
Your app includes `/health` endpoint for monitoring:
```bash
curl https://your-domain.com/health
```

## 🧪 Testing

### Local Testing
```bash
cd backend
npm install
npm run dev
```

### API Testing
Use the provided Postman collection or test with curl:
```bash
# Test summary generation
curl -X POST https://your-domain.com/api/summary/generate \
  -H "Content-Type: application/json" \
  -d '{"username": "testuser", "platform": "leetcode", "timeWindow": "30"}'
```

## 📈 Performance Optimizations

### Caching
Add Redis for caching (optional):
```bash
# For development
docker run -d -p 6379:6379 redis:alpine

# For production (Render/Railway add-on)
REDIS_URL=redis://localhost:6379
```

### CDN
- Use CDN for static assets
- Consider edge caching for API responses
- Implement proper cache headers

## 🚨 Troubleshooting

### Common Issues

1. **CORS Errors**
   - Check `FRONTEND_URL_PROD` environment variable
   - Verify domain matches exactly

2. **OpenAI API Errors**
   - Verify API key is valid
   - Check quota/rate limits
   - Verify model name is correct

3. **Database Connection**
   - Check MongoDB URI format
   - Verify IP whitelist
   - Check authentication

4. **Port Issues**
   - Use `process.env.PORT` in production
   - Default port is 5000 for development

### Logs Location
- Console logs: Displayed in deployment platform
- File logs: `logs/error.log` and `logs/combined.log`

## 🔄 CI/CD Pipeline

### GitHub Actions Example
```yaml
name: Deploy Backend
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      - name: Install dependencies
        run: cd backend && npm install
      - name: Run tests
        run: cd backend && npm test
      - name: Deploy to Render
        uses: johnbeynon/render-deploy-action@v1.0.7
        with:
          service-id: ${{ secrets.RENDER_SERVICE_ID }}
          api-key: ${{ secrets.RENDER_API_KEY }}
```

## 📝 Post-Deployment Checklist

- [ ] Test all API endpoints
- [ ] Verify CORS configuration
- [ ] Check rate limiting
- [ ] Test error handling
- [ ] Monitor logs for issues
- [ ] Set up alerts
- [ ] Verify SSL/HTTPS
- [ ] Test from production frontend
- [ ] Check database connections
- [ ] Verify OpenAI integration

## 🆘 Support

For deployment issues:
1. Check deployment platform logs
2. Verify environment variables
3. Test endpoints with curl/Postman
4. Review application logs
5. Check database connectivity