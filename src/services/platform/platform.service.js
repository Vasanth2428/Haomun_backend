const winston = require('winston');
const { fetchUserStats: fetchLeetCodeStats } = require('./leetcode.service');
const { fetchUserStats: fetchCodeforcesStats } = require('./codeforces.service');
const { fetchUserStats: fetchCodeChefStats } = require('./codechef.service');

// Configure logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ],
});

/**
 * Get platform stats for a given platform and username
 * @param {string} platform - Platform name (leetcode, codeforces, codechef)
 * @param {string} username - Platform username/handle
 * @returns {Promise<Object>} Normalized stats object
 */
const getPlatformStats = async (platform, username) => {
  try {
    if (!platform || !username) {
      throw new Error('Platform and username are required');
    }

    const normalizedPlatform = platform.toLowerCase().trim();
    logger.info('Fetching platform stats', { 
      platform: normalizedPlatform, 
      username: username.substring(0, 3) + '***' 
    });

    let stats;
    
    switch (normalizedPlatform) {
      case 'leetcode':
        stats = await fetchLeetCodeStats(username);
        break;
        
      case 'codeforces':
        stats = await fetchCodeforcesStats(username);
        break;
        
      case 'codechef':
        stats = await fetchCodeChefStats(username);
        break;
        
      default:
        throw new Error(`Unsupported platform: ${normalizedPlatform}. Supported platforms: leetcode, codeforces, codechef`);
    }

    // Ensure all required fields are present with safe defaults
    const normalizedStats = {
      username: stats.username || username,
      platform: normalizedPlatform,
      totalSolved: stats.totalSolved || 0,
      difficulty: {
        easy: stats.difficulty?.easy || 0,
        medium: stats.difficulty?.medium || 0,
        hard: stats.difficulty?.hard || 0
      },
      recentActivity: stats.recentActivity || 0,
      languages: Array.isArray(stats.languages) ? stats.languages : [],
      submissionHistory: Array.isArray(stats.submissionHistory) ? stats.submissionHistory : [],
      // Include any additional platform-specific data
      ...stats
    };

    logger.info('Platform stats fetched successfully', { 
      platform: normalizedPlatform,
      username: normalizedStats.username,
      totalSolved: normalizedStats.totalSolved
    });

    return normalizedStats;

  } catch (error) {
    logger.error('Failed to fetch platform stats', { 
      platform: platform,
      username: username.substring(0, 3) + '***',
      error: error.message 
    });

    // Return safe fallback stats on any error
    const normalizedPlatform = (platform || 'unknown').toLowerCase().trim();
    return {
      username: username || 'unknown',
      platform: normalizedPlatform,
      totalSolved: 0,
      difficulty: {
        easy: 0,
        medium: 0,
        hard: 0
      },
      recentActivity: 0,
      languages: [],
      submissionHistory: [],
      error: 'Failed to fetch platform data',
      fallback: true
    };
  }
};

/**
 * Batch fetch stats for multiple users
 * @param {Array} userList - Array of {platform, username} objects
 * @returns {Promise<Array>} Array of stats objects with success/error indicators
 */
const getBatchPlatformStats = async (userList) => {
  try {
    if (!Array.isArray(userList)) {
      throw new Error('User list must be an array');
    }

    logger.info('Starting batch platform stats fetch', { userCount: userList.length });

    const statsPromises = userList.map(async (user) => {
      try {
        const stats = await getPlatformStats(user.platform, user.username);
        return { success: true, data: stats, username: user.username };
      } catch (error) {
        logger.warn('Failed to fetch stats for user in batch', { 
          username: user.username,
          platform: user.platform,
          error: error.message 
        });
        
        return { 
          success: false, 
          error: error.message,
          username: user.username,
          platform: user.platform,
          data: {
            username: user.username,
            platform: user.platform,
            totalSolved: 0,
            difficulty: { easy: 0, medium: 0, hard: 0 },
            recentActivity: 0,
            languages: [],
            submissionHistory: [],
            error: error.message,
            fallback: true
          }
        };
      }
    });

    const results = await Promise.all(statsPromises);
    
    const successfulFetches = results.filter(result => result.success);
    const failedFetches = results.filter(result => !result.success);

    logger.info('Batch platform stats fetch completed', { 
      total: userList.length,
      successful: successfulFetches.length,
      failed: failedFetches.length
    });

    return results;

  } catch (error) {
    logger.error('Batch platform stats fetch failed', { 
      error: error.message,
      userListLength: userList?.length 
    });
    
    // Return fallback results for all users
    return userList.map(user => ({
      success: false,
      error: 'Batch fetch failed',
      username: user.username,
      platform: user.platform,
      data: {
        username: user.username,
        platform: user.platform,
        totalSolved: 0,
        difficulty: { easy: 0, medium: 0, hard: 0 },
        recentActivity: 0,
        languages: [],
        submissionHistory: [],
        error: 'Batch fetch failed',
        fallback: true
      }
    }));
  }
};

/**
 * Validate platform name
 * @param {string} platform - Platform name to validate
 * @returns {boolean} True if platform is supported
 */
const isValidPlatform = (platform) => {
  const supportedPlatforms = ['leetcode', 'codeforces', 'codechef'];
  return supportedPlatforms.includes((platform || '').toLowerCase().trim());
};

/**
 * Get list of supported platforms
 * @returns {Array} Array of supported platform names
 */
const getSupportedPlatforms = () => {
  return ['leetcode', 'codeforces', 'codechef'];
};

module.exports = {
  getPlatformStats,
  getBatchPlatformStats,
  isValidPlatform,
  getSupportedPlatforms
};