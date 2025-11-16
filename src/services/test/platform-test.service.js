const winston = require('winston');

// Configure logger for test operations
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.printf(({ timestamp, level, message, ...meta }) => {
      return `${timestamp} [PlatformTest] ${level}: ${message} ${JSON.stringify(meta)}`;
    })
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/test.log', level: 'info' })
  ],
});

const { getPlatformStats, getBatchPlatformStats } = require('../platform/platform.service');

/**
 * Test individual platform fetcher
 * @param {string} platform - Platform name
 * @param {string} username - Username to fetch
 * @returns {Promise<Object>} Test result with unified stats
 */
const testPlatformFetcher = async (platform, username) => {
  try {
    logger.info('Testing platform fetcher', { platform, username: username?.substring(0, 3) + '***' });

    const stats = await getPlatformStats(platform, username);
    
    const testResult = {
      success: true,
      data: {
        platform,
        username,
        fetched: true,
        stats,
        timestamp: new Date().toISOString()
      },
      error: null
    };

    logger.info('Platform fetcher test successful', { 
      platform, 
      username: username?.substring(0, 3) + '***',
      totalSolved: stats.totalSolved
    });

    return testResult;

  } catch (error) {
    logger.warn('Platform fetcher test failed', { 
      platform, 
      username: username?.substring(0, 3) + '***',
      error: error.message 
    });

    return {
      success: false,
      data: {
        platform,
        username,
        fetched: false,
        error: error.message,
        timestamp: new Date().toISOString()
      },
      error: error.message
    };
  }
};

/**
 * Test batch platform fetcher
 * @param {Array} users - Array of user objects with platform and username
 * @returns {Promise<Object>} Test result with batch stats
 */
const testBatchPlatformFetcher = async (users) => {
  try {
    logger.info('Testing batch platform fetcher', { userCount: users.length });

    const results = await getBatchPlatformStats(users);
    
    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    const testResult = {
      success: true,
      data: {
        tested: true,
        totalUsers: users.length,
        successful: successful,
        failed: failed,
        results: results,
        timestamp: new Date().toISOString()
      },
      error: null
    };

    logger.info('Batch platform fetcher test completed', { 
      totalUsers: users.length,
      successful: successful,
      failed: failed
    });

    return testResult;

  } catch (error) {
    logger.warn('Batch platform fetcher test failed', { 
      userCount: users.length,
      error: error.message 
    });

    return {
      success: false,
      data: {
        tested: false,
        error: error.message,
        timestamp: new Date().toISOString()
      },
      error: error.message
    };
  }
};

/**
 * Test all platform health
 * @returns {Promise<Object>} Health status of all platforms
 */
const testPlatformHealth = async () => {
  try {
    logger.info('Testing platform health');

    // Test each platform with a common test username
    const testResults = {};

    // Test LeetCode
    try {
      const leetResult = await getPlatformStats('leetcode', 'guestuser');
      testResults.leetcode = 'ok';
    } catch (error) {
      testResults.leetcode = 'fail';
      logger.warn('LeetCode health check failed', { error: error.message });
    }

    // Test Codeforces  
    try {
      const cfResult = await getPlatformStats('codeforces', 'tourist');
      testResults.codeforces = 'ok';
    } catch (error) {
      testResults.codeforces = 'fail';
      logger.warn('Codeforces health check failed', { error: error.message });
    }

    // Test CodeChef
    try {
      const ccResult = await getPlatformStats('codechef', 'testuser');
      testResults.codechef = 'ok';
    } catch (error) {
      testResults.codechef = 'fail';
      logger.warn('CodeChef health check failed', { error: error.message });
    }

    const healthResult = {
      success: true,
      data: {
        tested: true,
        platforms: testResults,
        timestamp: new Date().toISOString()
      },
      error: null
    };

    logger.info('Platform health check completed', { platforms: testResults });

    return healthResult;

  } catch (error) {
    logger.warn('Platform health check failed', { error: error.message });

    return {
      success: false,
      data: {
        tested: false,
        error: error.message,
        timestamp: new Date().toISOString()
      },
      error: error.message
    };
  }
};

/**
 * Test unified stats format
 * @param {Object} stats - Stats object to validate
 * @returns {Object} Format validation result
 */
const validateUnifiedStatsFormat = (stats) => {
  const requiredFields = ['username', 'platform', 'totalSolved', 'difficulty', 'recentActivity', 'languages', 'submissionHistory'];
  const missingFields = [];
  const warnings = [];

  requiredFields.forEach(field => {
    if (!(field in stats)) {
      missingFields.push(field);
    }
  });

  // Validate difficulty object structure
  if (stats.difficulty) {
    const difficultyFields = ['easy', 'medium', 'hard'];
    difficultyFields.forEach(field => {
      if (!(field in stats.difficulty)) {
        warnings.push(`difficulty.${field} missing`);
      }
    });
  }

  // Validate data types
  if (stats.totalSolved !== undefined && typeof stats.totalSolved !== 'number') {
    warnings.push('totalSolved should be a number');
  }

  if (stats.recentActivity !== undefined && typeof stats.recentActivity !== 'number') {
    warnings.push('recentActivity should be a number');
  }

  if (stats.languages !== undefined && !Array.isArray(stats.languages)) {
    warnings.push('languages should be an array');
  }

  return {
    success: missingFields.length === 0,
    valid: missingFields.length === 0 && warnings.length === 0,
    missingFields,
    warnings,
    stats
  };
};

module.exports = {
  testPlatformFetcher,
  testBatchPlatformFetcher,
  testPlatformHealth,
  validateUnifiedStatsFormat
};