const fetcher = require('../../utils/fetcher');
const scraper = require('../../utils/scraper');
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

// Default fallback stats for CodeChef
const getDefaultStats = (username) => ({
  username,
  platform: 'codechef',
  totalSolved: 0,
  difficulty: {
    easy: 0,
    medium: 0,
    hard: 0
  },
  recentActivity: 0,
  languages: [],
  submissionHistory: []
});

/**
 * Extract text content safely
 * @param {Object} element - Cheerio element
 * @param {string} defaultValue - Default value if extraction fails
 * @returns {string} Extracted text
 */
const extractText = (element, defaultValue = '') => {
  if (!element) return defaultValue;
  try {
    return (element.text() || '').trim();
  } catch {
    return defaultValue;
  }
};

/**
 * Parse difficulty from CodeChef problem data
 * @param {string} problemName - Problem name or rating
 * @returns {string} difficulty level
 */
const parseDifficulty = (problemName) => {
  const name = problemName.toLowerCase();
  if (name.includes('easy') || name.includes('simple')) return 'easy';
  if (name.includes('medium') || name.includes('moderate')) return 'medium';
  if (name.includes('hard') || name.includes('difficult')) return 'hard';
  
  // Fallback to medium for unknown
  return 'medium';
};

/**
 * Fetch user stats from CodeChef using HTML scraping
 * @param {string} username - CodeChef username
 * @returns {Promise<Object>} Normalized stats object
 */
const fetchUserStats = async (username) => {
  try {
    logger.info('Fetching CodeChef stats', { username: username.substring(0, 3) + '***' });

    const $ = await scraper.fetchHTML(`https://www.codechef.com/users/${username}`);
    
    if (!$) {
      throw new Error('Unable to fetch page');
    }

    // Initialize stats
    const stats = {
      username,
      platform: 'codechef',
      totalSolved: 0,
      difficulty: { easy: 0, medium: 0, hard: 0 },
      recentActivity: 0,
      languages: [],
      submissionHistory: []
    };

    try {
      // Extract basic profile information
      const ratingElement = $('.rating-number');
      const rating = extractText(ratingElement, '0');
      if (rating) {
        stats.rating = parseInt(rating) || 0;
      }

      const rankElement = $('.rank');
      const rank = extractText(rankElement);
      if (rank) {
        stats.rank = rank.replace(/\s+/g, ' ').trim();
      }

      // Extract problem solving data
      const problemsContainer = $('.problems-solved');
      if (problemsContainer.length > 0) {
        // Look for solved problems list
        const solvedItems = problemsContainer.find('a');
        if (solvedItems.length > 0) {
          solvedItems.each((index, element) => {
            if (index >= 100) return false; // Limit to first 100 for performance
            
            const problemElement = $(element);
            const problemName = extractText(problemElement);
            const problemLink = problemElement.attr('href');
            
            if (problemName) {
              // Try to extract difficulty from problem name or attributes
              const difficulty = parseDifficulty(problemName);
              stats.difficulty[difficulty]++;
              stats.totalSolved++;
            }
          });
        }
      }

      // Fallback: Try to find total problems solved from other selectors
      if (stats.totalSolved === 0) {
        const totalSolvedElement = $('.total-problems-solved, .solved-problems');
        const totalSolved = extractText(totalSolvedElement);
        if (totalSolved) {
          const match = totalSolved.match(/(\d+)/);
          if (match) {
            stats.totalSolved = parseInt(match[1]);
            // Estimate difficulty distribution
            stats.difficulty.easy = Math.floor(stats.totalSolved * 0.4);
            stats.difficulty.medium = Math.floor(stats.totalSolved * 0.4);
            stats.difficulty.hard = stats.totalSolved - stats.difficulty.easy - stats.difficulty.medium;
          }
        }
      }

      // Extract recent activity/submissions if available
      const recentSubmissions = $('.recent-activity, .submission-list');
      if (recentSubmissions.length > 0) {
        const submissionItems = recentSubmissions.find('.submission-item, li');
        submissionItems.each((index, element) => {
          if (index >= 20) return false; // Limit to 20 recent submissions
          
          const submissionElement = $(element);
          const problemTitle = extractText(submissionElement.find('.problem-title, .title'));
          const verdict = extractText(submissionElement.find('.verdict, .status'));
          
          if (problemTitle) {
            stats.submissionHistory.push({
              title: problemTitle,
              status: verdict || 'unknown',
              timestamp: Date.now() // We can't get exact timestamp from scraping
            });
          }
        });
        
        stats.recentActivity = submissionItems.length;
      }

      // Extract contest participation info if available
      const contestsParticipated = $('.contests-participated, .contest-history');
      if (contestsParticipated.length > 0) {
        const contestItems = contestsParticipated.find('.contest-item, .contest');
        if (contestItems.length > 0) {
          stats.contestInfo = {
            participated: contestItems.length,
            rating: stats.rating || 0
          };
        }
      }

      logger.info('CodeChef stats scraped successfully', { 
        username, 
        totalSolved: stats.totalSolved,
        recentActivity: stats.recentActivity,
        rating: stats.rating || 0
      });

      return stats;

    } catch (parsingError) {
      logger.warn('CodeChef HTML parsing failed', { 
        username: username.substring(0, 3) + '***',
        error: parsingError.message 
      });
      throw parsingError;
    }

  } catch (error) {
    logger.warn('CodeChef scraping failed', { 
      username: username.substring(0, 3) + '***',
      error: error.message 
    });

    // Return safe fallback on failure
    logger.info('Returning default CodeChef stats', { 
      username: username.substring(0, 3) + '***'
    });
    return getDefaultStats(username);
  }
};

module.exports = { fetchUserStats };