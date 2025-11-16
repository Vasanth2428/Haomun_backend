const express = require('express');
const { createUser, getUser, updateUser } = require('../controllers/user.controller');

const router = express.Router();

router.post('/create', createUser);
router.get('/:id', getUser);
router.post('/update', updateUser);

module.exports = router;