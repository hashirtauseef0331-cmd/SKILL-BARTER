const BookingModel = require('../models/bookingModel');
const LedgerModel = require('../models/ledgerModel');
const { sendSuccess, sendError } = require('../views/responseView');

const BookingController = {
  async listMyBookings(req, res) {
    try {
      const bookings = await BookingModel.findForUser(req.user.id);
      return sendSuccess(res, 200, 'Bookings fetched.', { bookings });
    } catch (err) {
      console.error('List bookings error:', err);
      return sendError(res, 500, 'Failed to fetch bookings.');
    }
  },

  async createBooking(req, res) {
    try {
      const { skill_id, scheduled_at, duration_hours, notes } = req.body;

      if (!skill_id || !scheduled_at) {
        return sendError(res, 400, 'Skill ID and scheduled date/time are required.');
      }

      const duration = Number(duration_hours || 1);
      if (Number.isNaN(duration) || duration < 0.5 || duration > 4) {
        return sendError(res, 400, 'Duration must be between 0.5 and 4 hours.');
      }

      const parsedDate = new Date(scheduled_at);
      if (Number.isNaN(parsedDate.getTime())) {
        return sendError(res, 400, 'Invalid date and time.');
      }

      // Require date/time to be at least tomorrow (next day 00:00 or later)
      const now = new Date();
      const startOfTomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
      if (parsedDate < startOfTomorrow) {
        return sendError(
          res,
          400,
          'Invalid date & time! Please select tomorrow (next day) or a future date.'
        );
      }

      const booking = await BookingModel.createWithEscrow({
        skillId: Number(skill_id),
        learnerId: req.user.id,
        scheduledAt: parsedDate.toISOString(),
        durationHours: duration,
        notes: notes ? notes.trim() : ''
      });

      return sendSuccess(
        res,
        201,
        `Session booked! ${booking.total_credits.toFixed(2)} Time Credits locked in escrow.`,
        { booking }
      );
    } catch (err) {
      const status = err.statusCode || 500;
      return sendError(res, status, err.message || 'Failed to create booking.');
    }
  },

  async updateStatus(req, res) {
    try {
      const bookingId = Number(req.params.id);
      const { status } = req.body;

      if (!status) {
        return sendError(res, 400, 'Next status is required.');
      }

      const result = await BookingModel.updateStatus({
        bookingId,
        actorId: req.user.id,
        nextStatus: status.toUpperCase()
      });

      return sendSuccess(res, 200, `Booking marked as ${result.status}.`, { booking: result });
    } catch (err) {
      const status = err.statusCode || 500;
      return sendError(res, status, err.message || 'Failed to update booking.');
    }
  },

  async getLedger(req, res) {
    try {
      const ledger = await LedgerModel.findByUserId(req.user.id);
      return sendSuccess(res, 200, 'Credit ledger fetched.', { ledger });
    } catch (err) {
      console.error('Ledger error:', err);
      return sendError(res, 500, 'Failed to load credit ledger.');
    }
  }
};

module.exports = BookingController;
