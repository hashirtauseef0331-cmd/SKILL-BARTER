const { db, runTransaction } = require('../config/db');

const DEMO_MENTOR_IDS = [1, 2, 3];

const BookingModel = {
  async findForUser(userId) {
    return db
      .prepare(
        `SELECT 
          b.*,
          s.title AS skill_title,
          s.category AS skill_category,
          s.mode AS skill_mode,
          learner.full_name AS learner_name,
          mentor.full_name AS mentor_name,
          r.id AS review_id,
          r.rating AS review_rating
        FROM bookings b
        INNER JOIN skills s ON b.skill_id = s.id
        INNER JOIN users learner ON b.learner_id = learner.id
        INNER JOIN users mentor ON b.mentor_id = mentor.id
        LEFT JOIN reviews r ON r.booking_id = b.id
        WHERE b.learner_id = ? OR b.mentor_id = ?
        ORDER BY b.created_at DESC`
      )
      .all(userId, userId);
  },

  async createWithEscrow({ skillId, learnerId, scheduledAt, durationHours, notes }) {
    return runTransaction(() => {
      const skill = db
        .prepare('SELECT id, user_id, title, hourly_rate_credits, is_active FROM skills WHERE id = ? LIMIT 1')
        .get(skillId);

      if (!skill || !skill.is_active) {
        throw Object.assign(new Error('Skill not found or inactive.'), { statusCode: 404 });
      }
      if (skill.user_id === learnerId) {
        throw Object.assign(new Error('You cannot book your own skill.'), { statusCode: 400 });
      }

      const totalCredits = Number((skill.hourly_rate_credits * durationHours).toFixed(2));
      const learner = db
        .prepare('SELECT id, time_credits FROM users WHERE id = ? LIMIT 1')
        .get(learnerId);

      if (!learner || Number(learner.time_credits) < totalCredits) {
        throw Object.assign(
          new Error(
            `Insufficient Time Credits. Required: ${totalCredits.toFixed(2)}, Available: ${Number(learner?.time_credits || 0).toFixed(2)}.`
          ),
          { statusCode: 400 }
        );
      }

      db.prepare(
        'UPDATE users SET time_credits = time_credits - ?, locked_credits = locked_credits + ? WHERE id = ?'
      ).run(totalCredits, totalCredits, learnerId);

      const bookingRes = db
        .prepare(
          `INSERT INTO bookings (skill_id, learner_id, mentor_id, scheduled_at, duration_hours, total_credits, status, notes)
           VALUES (?, ?, ?, ?, ?, ?, 'PENDING', ?)`
        )
        .run(skillId, learnerId, skill.user_id, scheduledAt, durationHours, totalCredits, notes || '');

      const bookingId = Number(bookingRes.lastInsertRowid);

      db.prepare(
        `INSERT INTO credit_ledger (user_id, booking_id, amount, transaction_type, description)
         VALUES (?, ?, ?, 'ESCROW_HOLD', ?)`
      ).run(learnerId, bookingId, -totalCredits, `Escrow hold for "${skill.title}" (${durationHours}h)`);

      return { id: bookingId, total_credits: totalCredits, status: 'PENDING' };
    });
  },

  async updateStatus({ bookingId, actorId, nextStatus }) {
    return runTransaction(() => {
      const booking = db
        .prepare(
          `SELECT b.*, s.title AS skill_title
           FROM bookings b
           INNER JOIN skills s ON b.skill_id = s.id
           WHERE b.id = ? LIMIT 1`
        )
        .get(bookingId);

      if (!booking) {
        throw Object.assign(new Error('Booking not found.'), { statusCode: 404 });
      }

      const isMentor = booking.mentor_id === actorId;
      const isLearner = booking.learner_id === actorId;
      const isDemoMentorBooking = isLearner && DEMO_MENTOR_IDS.includes(booking.mentor_id);
      const canActAsMentor = isMentor || isDemoMentorBooking;

      if (!isMentor && !isLearner) {
        throw Object.assign(new Error('Unauthorized to modify this booking.'), { statusCode: 403 });
      }

      if (nextStatus === 'ACCEPTED') {
        if (!canActAsMentor || booking.status !== 'PENDING') {
          throw Object.assign(new Error('Only a pending booking can be accepted.'), { statusCode: 400 });
        }
        db.prepare('UPDATE bookings SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run('ACCEPTED', bookingId);
      } else if (nextStatus === 'REJECTED') {
        if (!canActAsMentor || booking.status !== 'PENDING') {
          throw Object.assign(new Error('Only a pending booking can be rejected.'), { statusCode: 400 });
        }
        db.prepare('UPDATE bookings SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run('REJECTED', bookingId);
        this._refundEscrow(booking, 'Booking rejected');
      } else if (nextStatus === 'CANCELLED') {
        if (!isLearner || !['PENDING', 'ACCEPTED'].includes(booking.status)) {
          throw Object.assign(new Error('Only the learner can cancel a pending or accepted booking.'), { statusCode: 400 });
        }
        db.prepare('UPDATE bookings SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run('CANCELLED', bookingId);
        this._refundEscrow(booking, 'Booking cancelled by learner');
      } else if (nextStatus === 'COMPLETED') {
        if (!canActAsMentor || booking.status !== 'ACCEPTED') {
          throw Object.assign(new Error('Only an accepted session can be marked completed.'), { statusCode: 400 });
        }
        db.prepare('UPDATE bookings SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run('COMPLETED', bookingId);
        db.prepare('UPDATE users SET locked_credits = MAX(0, locked_credits - ?) WHERE id = ?').run(booking.total_credits, booking.learner_id);
        db.prepare('UPDATE users SET time_credits = time_credits + ? WHERE id = ?').run(booking.total_credits, booking.mentor_id);
        db.prepare(
          `INSERT INTO credit_ledger (user_id, booking_id, amount, transaction_type, description)
           VALUES (?, ?, ?, 'EARNED', ?)`
        ).run(booking.mentor_id, bookingId, booking.total_credits, `Earned from teaching "${booking.skill_title}"`);
      } else {
        throw Object.assign(new Error('Invalid booking status transition.'), { statusCode: 400 });
      }

      return { id: bookingId, status: nextStatus };
    });
  },

  _refundEscrow(booking, reason) {
    db.prepare(
      'UPDATE users SET locked_credits = MAX(0, locked_credits - ?), time_credits = time_credits + ? WHERE id = ?'
    ).run(booking.total_credits, booking.total_credits, booking.learner_id);

    db.prepare(
      `INSERT INTO credit_ledger (user_id, booking_id, amount, transaction_type, description)
       VALUES (?, ?, ?, 'ESCROW_REFUND', ?)`
    ).run(booking.learner_id, booking.id, booking.total_credits, `${reason}: "${booking.skill_title}"`);
  }
};

module.exports = BookingModel;
