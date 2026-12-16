const ReviewModel = require('../models/reviewModel');
const { sendSuccess, sendError } = require('../views/responseView');

const ReviewController = {
  async createReview(req, res) {
    try {
      const { booking_id, rating, comment } = req.body;
      const numericRating = Number(rating);

      if (!booking_id || Number.isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
        return sendError(res, 400, 'Valid booking ID and rating (1-5) are required.');
      }

      const review = await ReviewModel.create({
        bookingId: Number(booking_id),
        reviewerId: req.user.id,
        rating: numericRating,
        comment: comment ? comment.trim() : ''
      });

      return sendSuccess(res, 201, 'Thank you! Your review has been submitted.', { review });
    } catch (err) {
      const status = err.statusCode || 500;
      return sendError(res, status, err.message || 'Failed to submit review.');
    }
  }
};

module.exports = ReviewController;
