const express = require('express');
const ReviewController = require('../controllers/reviewController');
const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', authenticateToken, ReviewController.createReview);

module.exports = router;
