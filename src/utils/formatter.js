const formatter = {
  formatNumber: (num) => num.toLocaleString(),
  formatStats: (stats) => {
    return Object.keys(stats).reduce((acc, key) => {
      acc[key] = typeof stats[key] === 'number' ? stats[key].toLocaleString() : stats[key];
      return acc;
    }, {});
  },
  formatArray: (arr) => arr.join(', ')
};

module.exports = formatter;