const express = require('express');
const router = express.Router();
const controller = require('../controllers/shorturlController');

router.post('/', controller.createShortUrl);

router.get('/:shortcode', controller.getShortUrlStats);

module.exports = router;
