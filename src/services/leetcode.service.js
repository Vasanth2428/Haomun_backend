const fetcher = require('../utils/fetcher');
const scraper = require('../utils/scraper');

const fetchLeetCodeStats = async (username) => {
  try {
    const query = `query {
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
      }
    }`;
    const data = await fetcher('https://leetcode.com/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      data: { query }
    });
    if (data.data && data.data.userProfile) {
      const profile = data.data.userProfile;
      const stats = profile.submitStats.acSubmissionNum.reduce((acc, item) => {
        acc[item.difficulty.toLowerCase()] = item.count;
        return acc;
      }, {});
      return {
        username: profile.username,
        realName: profile.profile.realName,
        starRating: profile.profile.starRating,
        ...stats
      };
    }
  } catch (error) {
    console.log('GraphQL failed, trying scraper');
  }
  try {
    const $ = await scraper.fetchHTML(`https://leetcode.com/${username}`);
    // Placeholder: parse HTML for stats
    // Assume selectors like .total-solved, etc.
    const solved = $('.total-solved').text() || 0;
    return {
      username,
      solvedProblems: parseInt(solved),
      easy: 0,
      medium: 0,
      hard: 0
    };
  } catch (error) {
    throw new Error('Unable to fetch LeetCode stats');
  }
};

module.exports = { fetchLeetCodeStats };