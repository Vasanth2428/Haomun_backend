const winston = require('winston');
const { generateSummary } = require('../services/ai.service');
const { getBatchPlatformStats } = require('../services/platform/platform.service');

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

// Input validation
const validateCompareInput = (users, platform) => {
  const errors = [];
  
  // Validate platform
  if (!platform || !['leetcode', 'codeforces', 'codechef'].includes(platform)) {
    errors.push('Platform must be one of: leetcode, codeforces, codechef');
  }
  
  // Validate users array
  if (!Array.isArray(users) || users.length === 0) {
    errors.push('Users array is required and cannot be empty');
    return { isValid: false, errors };
  }
  
  // Limit number of users
  if (users.length > 5) {
    errors.push('Maximum 5 users can be compared at once');
  }
  
  // Validate each user
  users.forEach((user, index) => {
    if (!user.username || typeof user.username !== 'string' || user.username.trim().length === 0) {
      errors.push(`User ${index + 1}: Username is required`);
    }
    
    if (user.username && user.username.length > 50) {
      errors.push(`User ${index + 1}: Username too long (max 50 characters)`);
    }
    
    if (user.platform && !['leetcode', 'codeforces', 'codechef'].includes(user.platform)) {
      errors.push(`User ${index + 1}: Invalid platform`);
    }
  });
  
  return { isValid: errors.length === 0, errors };
};

// Retry logic for platform data fetching
const retryOperation = async (operation, maxRetries = 2, baseDelay = 500) => {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      logger.warn(`Attempt ${attempt} failed:`, { error: error.message });
      
      if (attempt === maxRetries) {
        logger.error(`Operation failed after ${maxRetries} attempts:`, { error: error.message });
        throw error;
      }
      
      const delay = baseDelay * Math.pow(2, attempt - 1) + Math.random() * 500;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
};

const compareAllies = async (req, res) => {
  try {
    const { users } = req.body;
    
    // Input validation
    const platform = users[0]?.platform || 'leetcode'; // Default to first user's platform or leetcode
    
    const validation = validateCompareInput(users, platform);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        error: validation.errors.join(', ')
      });
    }
    
    logger.info('Starting ally comparison', { 
      userCount: users.length,
      platform,
      users: users.map(u => ({ username: u.username.substring(0, 3) + '***', platform: u.platform }))
    });
    
    // Fetch real platform data for all users
    const userDataResults = await retryOperation(async () => {
      return await getBatchPlatformStats(users);
    });
    
    const successfulUsers = userDataResults.filter(result => result.success);
    const failedUsers = userDataResults.filter(result => !result.success);
    
    if (successfulUsers.length === 0) {
      throw new Error('Failed to fetch data for all users');
    }
    
    // Process comparison
    const userStats = successfulUsers.map(result => result.data);
    
    // Calculate comparative metrics
    const totalSolved = userStats.reduce((sum, user) => sum + user.totalSolved, 0);
    const averageSolved = Math.round(totalSolved / userStats.length);
    const maxSolved = Math.max(...userStats.map(user => user.totalSolved));
    const minSolved = Math.min(...userStats.map(user => user.totalSolved));
    
    // Calculate difficulty distribution averages
    const avgDifficulty = userStats.reduce((acc, user) => {
      acc.easy += user.difficulty.easy;
      acc.medium += user.difficulty.medium;
      acc.hard += user.difficulty.hard;
      return acc;
    }, { easy: 0, medium: 0, hard: 0 });
    
    avgDifficulty.easy = Math.round(avgDifficulty.easy / userStats.length);
    avgDifficulty.medium = Math.round(avgDifficulty.medium / userStats.length);
    avgDifficulty.hard = Math.round(avgDifficulty.hard / userStats.length);
    
    // Generate comparison insights using AI
    let comparisonText;
    try {
      const insights = {
        users: userStats,
        platform,
        comparison: {
          totalSolved,
          averageSolved,
          maxSolved,
          minSolved,
          range: maxSolved - minSolved,
          avgDifficulty,
          totalRecentActivity: userStats.reduce((sum, user) => sum + user.recentActivity, 0),
          uniqueLanguages: [...new Set(userStats.flatMap(user => user.languages))]
        }
      };
      
      comparisonText = await generateSummary({
        ...insights,
        type: 'comparison',
        message: 'Generate a comparative analysis between these competitive programmers'
      });
    } catch (aiError) {
      logger.warn('AI comparison generation failed, using fallback:', { error: aiError.message });
      
      // Fallback comparison text
      comparisonText = `Comparative Analysis:\n\n` +
        userStats.map(user => 
          `${user.username}: ${user.totalSolved} problems solved (${user.difficulty.easy}E/${user.difficulty.medium}M/${user.difficulty.hard}H), ${user.recentActivity} recent activities`
        ).join('\n') +
        `\n\nGroup Average: ${averageSolved} problems solved\nDifficulty Distribution: ${avgDifficulty.easy}E/${avgDifficulty.medium}M/${avgDifficulty.hard}H\nRange: ${minSolved} - ${maxSolved} problems`;
    }
    
    const result = {
      comparisonText,
      users: userStats,
      summary: {
        totalUsers: users.length,
        successfulUsers: successfulUsers.length,
        failedUsers: failedUsers.length,
        totalSolved,
        averageSolved,
        platform,
        avgDifficulty,
        totalRecentActivity: userStats.reduce((sum, user) => sum + user.recentActivity, 0),
        uniqueLanguages: [...new Set(userStats.flatMap(user => user.languages))]
      },
      ...(failedUsers.length > 0 && { errors: failedUsers })
    };
    
    logger.info('Comparison completed successfully', {
      successfulUsers: successfulUsers.length,
      totalUsers: users.length,
      totalSolved,
      comparisonLength: comparisonText.length
    });
    
    res.json({
      success: true,
      data: result
    });
    
  } catch (error) {
    logger.error('Error comparing allies:', {
      error: error.message,
      stack: error.stack,
      users: req.body.users?.map(u => u.username)
    });
    
    res.status(error.status || 500).json({
      success: false,
      error: process.env.NODE_ENV === 'production' 
        ? 'Failed to compare users. Please try again later.' 
        : error.message
    });
  }
};

module.exports = { compareAllies };