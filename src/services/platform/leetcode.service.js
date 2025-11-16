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

// Default fallback stats for LeetCode
const getDefaultStats = (username) => ({
  username,
  platform: 'leetcode',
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
 * Fetch user stats from LeetCode using GraphQL API
 * @param {string} username - LeetCode username
 * @returns {Promise<Object>} Normalized stats object
 */
const fetchUserStats = async (username) => {
  try {
    logger.info('Fetching LeetCode stats', { username: username.substring(0, 3) + '***' });

    const query = `
      query {
        userProfile(username: "${username}") {
          username
          profile {
            realName
            starRating
          }
          submitStats {
            acSubmissionNum {
              difficulty
              count
            }
          }
          recentSubmissionList(first: 20) {
            submissions {
              title
              titleSlug
              status
              timestamp
            }
          }
        }
      }
    `;

    const response = await fetcher('https://leetcode.com/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      data: { query }
    });

    if (response.data && response.data.userProfile) {
      const profile = response.data.userProfile;
      
      // Extract difficulty breakdown
      const difficulty = { easy: 0, medium: 0, hard: 0 };
      let totalSolved = 0;
      
      if (profile.submitStats && profile.submitStats.acSubmissionNum) {
        profile.submitStats.acSubmissionNum.forEach(item => {
          const difficultyKey = item.difficulty.toLowerCase();
          if (difficultyKey in difficulty) {
            difficulty[difficultyKey] = item.count;
            totalSolved += item.count;
          }
        });
      }

      // Extract recent activity
      const recentActivity = profile.recentSubmissionList?.submissions?.length || 0;

      // Extract submission history
      const submissionHistory = [];
      if (profile.recentSubmissionList?.submissions) {
        profile.recentSubmissionList.submissions.forEach(submission => {
          submissionHistory.push({
            title: submission.title,
            status: submission.status,
            timestamp: submission.timestamp
          });
        });
      }

      const stats = {
        username: profile.username,
        platform: 'leetcode',
        totalSolved,
        difficulty,
        recentActivity,
        languages: [], // LeetCode doesn't provide language breakdown in this query
        submissionHistory
      };

      logger.info('LeetCode stats fetched successfully', { 
        username: profile.username, 
        totalSolved: totalSolved,
        recentActivity: recentActivity
      });

      return stats;
    } else {
      throw new Error('User profile not found');
    }

  } catch (error) {
    logger.warn('LeetCode GraphQL failed, trying fallback', { 
      username: username.substring(0, 3) + '***',
      error: error.message 
    });

    try {
      // Fallback to user contest ranking info (more reliable)
      const contestQuery = `
        query {
          userContestRankingInfo(username: "${username}") {
            attendedContestsCount
            rating
            globalRanking
            totalParticipants
          }
        }
      `;

      const contestResponse = await fetcher('https://leetcode.com/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        data: { query: contestQuery }
      });

      if (contestResponse.data && contestResponse.data.userContestRankingInfo) {
        const contestInfo = contestResponse.data.userContestRankingInfo;
        const defaultStats = getDefaultStats(username);
        
        return {
          ...defaultStats,
          contestInfo: {
            attendedContests: contestInfo.attendedContestsCount || 0,
            rating: contestInfo.rating || 0,
            ranking: contestInfo.globalRanking || 0,
            totalParticipants: contestInfo.totalParticipants || 0
          }
        };
      }
    } catch (fallbackError) {
      logger.warn('LeetCode fallback also failed', { 
        username: username.substring(0, 3) + '***',
        error: fallbackError.message 
      });
    }

    // Return safe fallback on all failures
    logger.info('Returning default LeetCode stats', { 
      username: username.substring(0, 3) + '***'
    });
    return getDefaultStats(username);
  }
};

module.exports = { fetchUserStats };