const { analyzeStats } = require('../services/analysis.service');
const { generateSummary, editScrollForge } = require('../services/ai.service');
const { getPlatformStats } = require('../services/platform/platform.service');
const winston = require('winston');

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

// Input validation helper
const validateInput = (data, requiredFields) => {
  const missing = requiredFields.filter(field => !data[field] || (typeof data[field] === 'string' && data[field].trim() === ''));
  if (missing.length > 0) {
    const error = new Error(`Missing required fields: ${missing.join(', ')}`);
    error.status = 400;
    throw error;
  }
};

// Retry logic with exponential backoff
const retryOperation = async (operation, maxRetries = 3, baseDelay = 1000) => {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      logger.warn(`Attempt ${attempt} failed:`, { error: error.message });
      
      if (attempt === maxRetries) {
        logger.error(`Operation failed after ${maxRetries} attempts:`, { error: error.message });
        throw error;
      }
      
      // Exponential backoff with jitter
      const delay = baseDelay * Math.pow(2, attempt - 1) + Math.random() * 1000;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
};

// Enhanced summary generation with validation and retry
const generateInsight = async (req, res) => {
  try {
    const { username, platform, timeWindow } = req.body;
    
    // Input validation
    if (!username || typeof username !== 'string' || username.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Username is required and must be a non-empty string'
      });
    }
    
    if (!platform || !['leetcode', 'codeforces', 'codechef'].includes(platform)) {
      return res.status(400).json({
        success: false,
        error: 'Platform must be one of: leetcode, codeforces, codechef'
      });
    }
    
    const timeWindowNum = parseInt(timeWindow);
    if (!timeWindowNum || timeWindowNum < 1 || timeWindowNum > 365) {
      return res.status(400).json({
        success: false,
        error: 'Time window must be a number between 1 and 365 days'
      });
    }
    
    logger.info('Generating insight', { 
      username: username.substring(0, 3) + '***', // Log partially masked username
      platform,
      timeWindow: timeWindowNum 
    });
    
    // Fetch real platform data
    const stats = await retryOperation(async () => {
      return await getPlatformStats(platform, username);
    });
    
    // Transform platform stats to match expected analysis format
    const transformedStats = {
      username: stats.username,
      platform: stats.platform,
      totalProblems: stats.totalSolved,
      timeWindow: timeWindowNum,
      difficultySpread: `Easy: ${stats.difficulty.easy} | Med: ${stats.difficulty.medium} | Hard: ${stats.difficulty.hard}`,
      recentActivity: stats.recentActivity,
      topTopic: 'Data Structures', // Could be enhanced with better analysis
      languages: stats.languages,
      streak: `${stats.recentActivity} days` // Recent activity as streak proxy
    };
    
    const result = await retryOperation(async () => {
      const insights = analyzeStats(transformedStats);
      const summary = await generateSummary(insights);
      return { insights, summary, stats: transformedStats };
    });
    
    logger.info('Insight generated successfully', { 
      username: username.substring(0, 3) + '***',
      summaryLength: result.summary.length 
    });
    
    res.json({
      success: true,
      data: {
        ...result.stats,
        platformStats: stats, // Include raw platform stats
        summary: result.summary
      }
    });
    
  } catch (error) {
    logger.error('Error generating insight:', { 
      error: error.message, 
      stack: error.stack,
      body: req.body 
    });
    
    res.status(error.status || 500).json({
      success: false,
      error: process.env.NODE_ENV === 'production' 
        ? 'Failed to generate insights. Please try again later.' 
        : error.message
    });
  }
};

const editDraft = async (req, res) => {
  try {
    const { draft, instruction } = req.body;
    
    // Input validation
    if (!draft || typeof draft !== 'string' || draft.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Draft text is required and must be a non-empty string'
      });
    }
    
    if (!instruction || typeof instruction !== 'string' || instruction.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Instruction is required and must be a non-empty string'
      });
    }
    
    // Content length limits
    if (draft.length > 10000) {
      return res.status(400).json({
        success: false,
        error: 'Draft text is too long (max 10,000 characters)'
      });
    }
    
    if (instruction.length > 1000) {
      return res.status(400).json({
        success: false,
        error: 'Instruction is too long (max 1,000 characters)'
      });
    }
    
    logger.info('Editing draft scroll', { 
      draftLength: draft.length,
      instructionLength: instruction.length 
    });
    
    const result = await retryOperation(async () => {
      return await editScrollForge(draft, instruction);
    });
    
    logger.info('Draft edited successfully', { 
      originalLength: draft.length,
      newTextLength: (result.newText || result.text || '').length 
    });
    
    res.json({
      success: true,
      data: result
    });
    
  } catch (error) {
    logger.error('Error editing draft:', { 
      error: error.message, 
      stack: error.stack,
      draftLength: req.body.draft?.length,
      instructionLength: req.body.instruction?.length 
    });
    
    res.status(error.status || 500).json({
      success: false,
      error: process.env.NODE_ENV === 'production' 
        ? 'Failed to edit scroll. Please try again later.' 
        : error.message
    });
  }
};

module.exports = { generateInsight, editDraft };