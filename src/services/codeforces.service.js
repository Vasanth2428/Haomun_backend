const fetcher = require('../utils/fetcher');

const fetchCodeforcesStats = async (username) => {
  try {
    const data = await fetcher(`https://codeforces.com/api/user.info?handles=${username}`);
    if (data.status === 'OK' && data.result.length > 0) {
      const user = data.result[0];
      return {
        username: user.handle,
        rating: user.rating || 0,
        maxRating: user.maxRating || 0,
        rank: user.rank || 'unrated',
        maxRank: user.maxRank || 'unrated',
        contribution: user.contribution || 0
      };
    }
  } catch (error) {
    throw new Error('Unable to fetch Codeforces stats');
  }
};

module.exports = { fetchCodeforcesStats };