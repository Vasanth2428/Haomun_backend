const express = require('express');
const { compareAllies } = require('../controllers/compare.controller');

const router = express.Router();

router.post('/', compareAllies);

module.exports = router;