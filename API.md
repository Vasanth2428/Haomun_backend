# HaoMun Backend API Documentation

## Overview
The HaoMun Backend provides endpoints for competitive programming analytics, user comparison, and report generation.

## Base URL
```
Development: http://localhost:5000
Production: https://your-domain.com
```

## Authentication
Currently no authentication required. Future versions will include JWT-based auth.

## Rate Limiting
- General endpoints: 100 requests per 15 minutes per IP
- AI endpoints (summary, compare, scrollforge): 20 requests per 15 minutes per IP

## Endpoints

### Health Check
**GET** `/health`

Check if the service is running.

**Response:**
```json
{
  "uptime": 123.456,
  "message": "OK",
  "timestamp": 1640995200000,
  "env": "production",
  "memory": {
    "rss": 12345678,
    "heapTotal": 8765432,
    "heapUsed": 6543210,
    "external": 123456
  },
  "version": "1.0.0"
}
```

### Generate Insights
**POST** `/api/summary/generate`

Generate competitive programming insights for a user.

**Request:**
```json
{
  "username": "string",
  "platform": "leetcode|codeforces|atcoder|github",
  "timeWindow": "30"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "username": "exampleuser",
    "platform": "leetcode",
    "timeWindow": 30,
    "totalProblems": 45,
    "difficultySpread": "Easy: 15 | Med: 25 | Hard: 5",
    "topTopic": "Dynamic Programming",
    "streak": "12 days",
    "summary": "Your LeetCode journey shows strong problem-solving skills..."
  }
}
```

**Error Response:**
```json
{
  "success": false,
  "error": "Platform must be one of: leetcode, codeforces, atcoder, github"
}
```

### Compare Allies
**POST** `/api/compare`

Compare multiple competitive programmers.

**Request:**
```json
{
  "users": [
    {
      "username": "user1",
      "platform": "leetcode"
    },
    {
      "username": "user2", 
      "platform": "codeforces"
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "comparisonText": "Comparative analysis between the users...",
    "users": [
      {
        "username": "user1",
        "platform": "leetcode",
        "solvedProblems": 50,
        "averageRating": 1450,
        "contests": 8,
        "streak": 15,
        "favoriteTopics": ["Dynamic Programming", "Graph Theory"],
        "difficultyBreakdown": {
          "easy": 30,
          "medium": 15,
          "hard": 5
        }
      }
    ],
    "summary": {
      "totalUsers": 2,
      "successfulUsers": 2,
      "failedUsers": 0,
      "totalSolved": 100,
      "averageSolved": 50,
      "platform": "leetcode"
    }
  }
}
```

### Edit Scroll
**POST** `/api/scrollforge/edit`

Edit draft text using AI assistance.

**Request:**
```json
{
  "draft": "Original text here...",
  "instruction": "Make this more concise and professional"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "newText": "Refined and improved text..."
  }
}
```

### Release Report
**POST** `/api/report/create`

Generate PDF report from text.

**Request:**
```json
{
  "text": "Your scroll content here..."
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "reportId": "haomun_1640995200000_abc123def",
    "fileName": "haomun_report_haomun_1640995200000_abc123def.pdf",
    "fileSize": 45678,
    "pdfBuffer": "base64_encoded_pdf_data",
    "message": "Report generated successfully"
  }
}
```

## Error Codes

| Code | Description |
|------|-------------|
| 400 | Bad Request - Invalid input parameters |
| 429 | Too Many Requests - Rate limit exceeded |
| 500 | Internal Server Error |
| 503 | Service Unavailable |

## Error Response Format
```json
{
  "error": "Descriptive error message",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## Retry Logic
- AI endpoints have automatic retry with exponential backoff
- Maximum 3 retries for transient failures
- No retry for validation errors (400) or rate limits (429)

## CORS Policy
Allowed origins:
- Development: `http://localhost:3000`
- Production: Configured via `FRONTEND_URL_PROD` environment variable

## Example Usage

### cURL Examples

**Generate Insights:**
```bash
curl -X POST https://your-domain.com/api/summary/generate \
  -H "Content-Type: application/json" \
  -d '{"username": "testuser", "platform": "leetcode", "timeWindow": "30"}'
```

**Compare Allies:**
```bash
curl -X POST https://your-domain.com/api/compare \
  -H "Content-Type: application/json" \
  -d '{"users": [{"username": "user1", "platform": "leetcode"}, {"username": "user2", "platform": "codeforces"}]}'
```

**Edit Scroll:**
```bash
curl -X POST https://your-domain.com/api/scrollforge/edit \
  -H "Content-Type: application/json" \
  -d '{"draft": "Original text", "instruction": "Improve clarity"}'
```

## SDK Examples

### JavaScript/TypeScript
```typescript
// Generate insights
const response = await fetch('/api/summary/generate', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    username: 'exampleuser',
    platform: 'leetcode',
    timeWindow: '30'
  })
});

const result = await response.json();
if (result.success) {
  console.log('Insights:', result.data);
} else {
  console.error('Error:', result.error);
}
```

## Monitoring
- All requests are logged with structured JSON
- Errors include stack traces and context
- Health endpoint available at `/health`
- Metrics include request counts, response times, and error rates

## Support
For API issues:
1. Check the `/health` endpoint
2. Review logs for error details
3. Verify request format matches documentation
4. Check rate limiting status
5. Ensure CORS configuration allows your domain