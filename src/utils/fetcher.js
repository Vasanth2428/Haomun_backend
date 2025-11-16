const axios = require('axios');

const fetcher = async (url, options = {}) => {
  try {
    const response = await axios({ url, ...options });
    return response.data;
  } catch (error) {
    throw new Error(`Fetch error: ${error.message}`);
  }
};

module.exports = fetcher;