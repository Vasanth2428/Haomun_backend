const User = require('../models/user.model');

const createUser = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) throw new Error('Email is required');
    const user = new User({ email });
    await user.save();
    res.json({ success: true, data: user });
  } catch (error) {
    res.json({ success: false, error: error.message });
  }
};

const getUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);
    if (!user) throw new Error('User not found');
    res.json({ success: true, data: user });
  } catch (error) {
    res.json({ success: false, error: error.message });
  }
};

const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const user = await User.findByIdAndUpdate(id, updates, { new: true });
    if (!user) throw new Error('User not found');
    res.json({ success: true, data: user });
  } catch (error) {
    res.json({ success: false, error: error.message });
  }
};

module.exports = { createUser, getUser, updateUser };