const { validatePlatform, validateUsername } = require('../utils/validateInput');
const { fetchPlatformData } = require('../services/fetch.service');
const { processInsights } = require('../services/analysis.service');

const getInsights = async (req, res) => {
  try {
    const { platform, username, timeframe } = req.query;
    if (!validatePlatform(platform) || !validateUsername(username)) {
      return res.status(400).json({ success: false, error: 'Invalid platform or username' });
    }
    const data = await fetchPlatformData(platform, username);
    const insights = processInsights(data);
    res.json({ success: true, data: insights });
  } catch (error) {
    res.json({ success: false, error: error.message });
  }
};

module.exports = { getInsights };