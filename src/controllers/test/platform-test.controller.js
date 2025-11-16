const winston = require('winston');
const { 
  testPlatformFetcher, 
  testBatchPlatformFetcher, 
  testPlatformHealth, 
  validateUnifiedStatsFormat 
} = require('../../services/test/platform-test.service');

// Configure logger for test operations
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/test.log', level: 'info' })
  ],
});

/**
 * Test individual platform fetcher
 */
const testPlatform = async (req, res) => {
  try {
    const { platform } = req.params;
    const { username } = req.params;

    // Input validation
    if (!platform || !username) {
      return res.status(400).json({
        success: false,
        error: 'Platform and username are required',
        data: null
      });
    }

    // Validate platform
    const supportedPlatforms = ['leetcode', 'codeforces', 'codechef'];
    if (!supportedPlatforms.includes(platform.toLowerCase())) {
      return res.status(400).json({
        success: false,
        error: `Platform must be one of: ${supportedPlatforms.join(', ')}`,
        data: null
      });
    }

    logger.info('Platform test endpoint called', { 
      platform, 
      username: username.substring(0, 3) + '***' 
    });

    // Test the platform fetcher
    const testResult = await testPlatformFetcher(platform, username);

    // Validate the unified stats format
    if (testResult.success && testResult.data.stats) {
      const formatValidation = validateUnifiedStatsFormat(testResult.data.stats);
      testResult.data.formatValidation = formatValidation;
    }

    res.json(testResult);

  } catch (error) {
    logger.error('Platform test failed', { 
      error: error.message,
      platform: req.params.platform,
      username: req.params.username
    });

    res.status(500).json({
      success: false,
      data: null,
      error: process.env.NODE_ENV === 'production' 
        ? 'Platform test failed' 
        : error.message
    });
  }
};

/**
 * Test batch platform fetcher
 */
const testBatch = async (req, res) => {
  try {
    const { users, platform } = req.query;

    // Input validation
    if (!users) {
      return res.status(400).json({
        success: false,
        error: 'Users query parameter is required (format: username1,username2,username3)',
        data: null
      });
    }

    // Parse users from query string
    const usernameList = users.split(',').map(u => u.trim()).filter(u => u.length > 0);
    
    if (usernameList.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'At least one username is required',
        data: null
      });
    }

    // Limit number of users for testing
    if (usernameList.length > 10) {
      return res.status(400).json({
        success: false,
        error: 'Maximum 10 users allowed for batch testing',
        data: null
      });
    }

    // Validate platform if provided
    const targetPlatform = platform || 'leetcode';
    const supportedPlatforms = ['leetcode', 'codeforces', 'codechef'];
    if (!supportedPlatforms.includes(targetPlatform.toLowerCase())) {
      return res.status(400).json({
        success: false,
        error: `Platform must be one of: ${supportedPlatforms.join(', ')}`,
        data: null
      });
    }

    logger.info('Batch platform test endpoint called', { 
      userCount: usernameList.length,
      platform: targetPlatform 
    });

    // Create user objects for batch testing
    const userList = usernameList.map(username => ({
      username,
      platform: targetPlatform
    }));

    // Test the batch platform fetcher
    const testResult = await testBatchPlatformFetcher(userList);

    res.json(testResult);

  } catch (error) {
    logger.error('Batch platform test failed', { 
      error: error.message,
      query: req.query
    });

    res.status(500).json({
      success: false,
      data: null,
      error: process.env.NODE_ENV === 'production' 
        ? 'Batch platform test failed' 
        : error.message
    });
  }
};

/**
 * Test platform health
 */
const testHealth = async (req, res) => {
  try {
    logger.info('Platform health test endpoint called');

    // Test all platforms
    const healthResult = await testPlatformHealth();

    res.json(healthResult);

  } catch (error) {
    logger.error('Platform health test failed', { 
      error: error.message
    });

    res.status(500).json({
      success: false,
      data: null,
      error: process.env.NODE_ENV === 'production' 
        ? 'Platform health test failed' 
        : error.message
    });
  }
};

module.exports = {
  testPlatform,
  testBatch,
  testHealth
};