const express = require('express');
const { releaseScroll } = require('../controllers/report.controller');

const router = express.Router();

router.post('/create', releaseScroll);

module.exports = router;