const { db, runTransaction } = require('../config/db');

const ReviewModel = {
  async create({ bookingId, reviewerId, rating, comment }) {
    return runTransaction(() => {
      const booking = db
        .prepare('SELECT id, learner_id, mentor_id, status FROM bookings WHERE id = ? LIMIT 1')
        .get(bookingId);

      if (!booking) {
        throw Object.assign(new Error('Booking not found.'), { statusCode: 404 });
      }
      if (booking.learner_id !== reviewerId) {
        throw Object.assign(new Error('Only the learner can review this session.'), { statusCode: 403 });
      }
      if (booking.status !== 'COMPLETED') {
        throw Object.assign(new Error('You can only review completed sessions.'), { statusCode: 400 });
      }

      const existing = db
        .prepare('SELECT id FROM reviews WHERE booking_id = ? LIMIT 1')
        .get(bookingId);
      if (existing) {
        throw Object.assign(new Error('You have already reviewed this session.'), { statusCode: 400 });
      }

      db.prepare(
        'INSERT INTO reviews (booking_id, reviewer_id, reviewee_id, rating, comment) VALUES (?, ?, ?, ?, ?)'
      ).run(bookingId, reviewerId, booking.mentor_id, rating, comment || '');

      const stats = db
        .prepare('SELECT AVG(rating) AS avg_rating, COUNT(*) AS total_reviews FROM reviews WHERE reviewee_id = ?')
        .get(booking.mentor_id);

      db.prepare('UPDATE users SET avg_rating = ?, total_reviews = ? WHERE id = ?').run(
        Number(stats.avg_rating).toFixed(2),
        stats.total_reviews,
        booking.mentor_id
      );

      return { bookingId, rating };
    });
  }
};

module.exports = ReviewModel;
