const { validateDraft, validateInstruction } = require('../utils/validateInput');
const { editScrollForge } = require('../services/ai.service');

const editDraft = async (req, res) => {
  try {
    const { draft, instruction } = req.method === 'GET' ? req.query : req.body;
    if (!validateDraft(draft) || !validateInstruction(instruction)) {
      return res.status(400).json({ success: false, error: 'Invalid draft or instruction' });
    }
    const edited = await editScrollForge(draft, instruction);
    res.json({ success: true, data: edited });
  } catch (error) {
    res.json({ success: false, error: error.message });
  }
};

module.exports = { editDraft };