const axios = require('axios');
const cheerio = require('cheerio');

const fetchLeetCodeData = async (username) => {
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
    const response = await axios.post('https://leetcode.com/graphql', { query }, {
      headers: { 'Content-Type': 'application/json' }
    });
    if (response.data.data.userProfile) {
      const profile = response.data.data.userProfile;
      const submissions = profile.submitStats.acSubmissionNum;
      const solvedProblems = submissions.reduce((sum, s) => sum + s.count, 0);
      return {
        username: profile.username,
        solvedProblems,
        difficultyBreakdown: submissions.reduce((acc, s) => {
          acc[s.difficulty.toLowerCase()] = s.count;
          return acc;
        }, {}),
        heatmapData: [], // Placeholder
        topicDistribution: {}, // Placeholder
        performanceTrends: [] // Placeholder
      };
    }
  } catch (error) {
    console.log('LeetCode GraphQL failed, trying scraping');
  }
  try {
    const response = await axios.get(`https://leetcode.com/${username}`);
    const $ = cheerio.load(response.data);
    // Parse HTML for basic data
    return {
      username,
      solvedProblems: 0, // Parse from HTML
      difficultyBreakdown: { easy: 0, medium: 0, hard: 0 },
      heatmapData: [],
      topicDistribution: {},
      performanceTrends: []
    };
  } catch (error) {
    throw new Error('Unable to fetch LeetCode data');
  }
};

const fetchCodeforcesData = async (username) => {
  try {
    const response = await axios.get(`https://codeforces.com/api/user.info?handles=${username}`);
    if (response.data.status === 'OK') {
      const user = response.data.result[0];
      return {
        username: user.handle,
        solvedProblems: 0, // Not directly available, placeholder
        difficultyBreakdown: {}, // Placeholder
        heatmapData: [],
        topicDistribution: {},
        performanceTrends: [{ rating: user.rating || 0 }]
      };
    }
  } catch (error) {
    throw new Error('Unable to fetch Codeforces data');
  }
};

const fetchPlatformData = async (platform, username) => {
  if (platform === 'leetcode') {
    return await fetchLeetCodeData(username);
  } else if (platform === 'codeforces') {
    return await fetchCodeforcesData(username);
  } else {
    throw new Error('Unsupported platform');
  }
};

module.exports = { fetchPlatformData };