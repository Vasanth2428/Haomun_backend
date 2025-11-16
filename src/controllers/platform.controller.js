const { fetchLeetCodeStats } = require('../services/leetcode.service');
const { fetchCodeforcesStats } = require('../services/codeforces.service');

const getLeetCodeStats = async (req, res) => {
  try {
    const { username } = req.params;
    const stats = await fetchLeetCodeStats(username);
    res.json({ success: true, data: stats });
  } catch (error) {
    res.json({ success: false, error: error.message });
  }
};

const getCodeforcesStats = async (req, res) => {
  try {
    const { username } = req.params;
    const stats = await fetchCodeforcesStats(username);
    res.json({ success: true, data: stats });
  } catch (error) {
    res.json({ success: false, error: error.message });
  }
};

module.exports = { getLeetCodeStats, getCodeforcesStats };