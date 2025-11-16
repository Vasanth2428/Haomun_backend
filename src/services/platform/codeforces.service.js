const fetcher = require('../../utils/fetcher');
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

// Default fallback stats for Codeforces
const getDefaultStats = (username) => ({
  username,
  platform: 'codeforces',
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
 * Fetch user stats from Codeforces API
 * @param {string} username - Codeforces handle
 * @returns {Promise<Object>} Normalized stats object
 */
const fetchUserStats = async (username) => {
  try {
    logger.info('Fetching Codeforces stats', { username: username.substring(0, 3) + '***' });

    // Fetch basic user info
    const userInfoResponse = await fetcher(`https://codeforces.com/api/user.info?handles=${username}`);
    
    if (userInfoResponse.status !== 'OK' || !userInfoResponse.result || userInfoResponse.result.length === 0) {
      throw new Error('User not found or API error');
    }

    const userInfo = userInfoResponse.result[0];

    // Fetch user submission status to count solved problems
    const statusResponse = await fetcher(`https://codeforces.com/api/user.status?handle=${username}&from=1&count=1000`);
    
    if (statusResponse.status !== 'OK') {
      throw new Error('Unable to fetch submission status');
    }

    const submissions = statusResponse.result || [];
    
    // Count solved problems by difficulty
    const solvedProblems = new Set();
    const difficulty = { easy: 0, medium: 0, hard: 0 };
    const languages = new Set();
    let recentActivity = 0;
    
    // Process submissions to extract statistics
    const now = Date.now();
    const oneWeekAgo = now - (7 * 24 * 60 * 60 * 1000);
    const submissionHistory = [];

    submissions.forEach(submission => {
      // Track recent submissions (last 20 submissions)
      if (submissionHistory.length < 20) {
        submissionHistory.push({
          title: submission.problem?.name || 'Unknown',
          status: submission.verdict,
          timestamp: submission.creationTimeSeconds
        });
      }

      // Track recent activity (last week)
      if (submission.creationTimeSeconds * 1000 > oneWeekAgo) {
        recentActivity++;
      }

      // Track languages
      if (submission.programmingLanguage) {
        languages.add(submission.programmingLanguage);
      }

      // Count solved problems (accepted verdicts only)
      if (submission.verdict === 'OK' && submission.problem) {
        const problemKey = `${submission.problem.contestId}-${submission.problem.index}`;
        if (!solvedProblems.has(problemKey)) {
          solvedProblems.add(problemKey);
          
          // Try to determine difficulty from problem rating
          const rating = submission.problem.rating;
          if (rating) {
            if (rating <= 1200) difficulty.easy++;
            else if (rating <= 2000) difficulty.medium++;
            else difficulty.hard++;
          }
        }
      }
    });

    // If we couldn't get difficulty from ratings, use fallback distribution
    const totalSolved = solvedProblems.size;
    if (difficulty.easy === 0 && difficulty.medium === 0 && difficulty.hard === 0 && totalSolved > 0) {
      // Use a reasonable fallback distribution
      difficulty.easy = Math.floor(totalSolved * 0.4);
      difficulty.medium = Math.floor(totalSolved * 0.4);
      difficulty.hard = totalSolved - difficulty.easy - difficulty.medium;
    }

    const stats = {
      username: userInfo.handle,
      platform: 'codeforces',
      totalSolved,
      difficulty,
      recentActivity,
      languages: Array.from(languages),
      submissionHistory,
      // Additional Codeforces-specific data
      rating: userInfo.rating || 0,
      maxRating: userInfo.maxRating || 0,
      rank: userInfo.rank || 'unrated',
      contribution: userInfo.contribution || 0,
      friendOfCount: userInfo.friendOfCount || 0,
      organization: userInfo.organization || ''
    };

    logger.info('Codeforces stats fetched successfully', { 
      username: userInfo.handle, 
      totalSolved: totalSolved,
      recentActivity: recentActivity,
      languages: languages.size
    });

    return stats;

  } catch (error) {
    logger.warn('Codeforces API failed', { 
      username: username.substring(0, 3) + '***',
      error: error.message 
    });

    // Return safe fallback on failure
    logger.info('Returning default Codeforces stats', { 
      username: username.substring(0, 3) + '***'
    });
    return getDefaultStats(username);
  }
};

module.exports = { fetchUserStats };