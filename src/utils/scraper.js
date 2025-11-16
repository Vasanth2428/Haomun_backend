const axios = require('axios');
const cheerio = require('cheerio');

const scraper = {
  fetchHTML: async (url) => {
    try {
      const response = await axios.get(url);
      return cheerio.load(response.data);
    } catch (error) {
      throw new Error(`Scraping error: ${error.message}`);
    }
  }
};

module.exports = scraper;