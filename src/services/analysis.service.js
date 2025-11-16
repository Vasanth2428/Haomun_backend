const analyzeStats = (data) => {
  // Normalize and structure the data
  const insights = {
    solvedProblems: data.solvedProblems || 0,
    heatmapData: data.heatmapData || [],
    topicDistribution: data.topicDistribution || {},
    performanceTrends: data.performanceTrends || [],
    difficultyBreakdown: data.difficultyBreakdown || { easy: 0, medium: 0, hard: 0 }
  };

  // Add simple calculations
  insights.totalDifficulty = Object.values(insights.difficultyBreakdown).reduce((sum, count) => sum + count, 0);
  insights.averageDifficulty = insights.totalDifficulty > 0 ?
    (insights.difficultyBreakdown.easy * 1 + insights.difficultyBreakdown.medium * 2 + insights.difficultyBreakdown.hard * 3) / insights.totalDifficulty : 0;

  return insights;
};

const processInsights = (data) => {
  return analyzeStats(data); // Alias for backward compatibility
};

module.exports = { analyzeStats, processInsights };