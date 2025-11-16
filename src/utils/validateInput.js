const validatePlatform = (platform) => {
  const validPlatforms = ['leetcode', 'codeforces'];
  return validPlatforms.includes(platform);
};

const validateUsername = (username) => {
  return typeof username === 'string' && username.length > 0 && username.length < 50;
};

const validateUsernames = (usernames) => {
  return Array.isArray(usernames) && usernames.every(validateUsername) && usernames.length > 0 && usernames.length <= 10;
};

const validateDraft = (draft) => {
  return typeof draft === 'string' && draft.length > 0 && draft.length < 10000;
};

const validateInstruction = (instruction) => {
  return typeof instruction === 'string' && instruction.length > 0 && instruction.length < 1000;
};

const validateInsights = (insights) => {
  return typeof insights === 'object' && insights !== null;
};

module.exports = {
  validatePlatform,
  validateUsername,
  validateUsernames,
  validateDraft,
  validateInstruction,
  validateInsights
};