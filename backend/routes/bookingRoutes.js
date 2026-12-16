const express = require('express');
const BookingController = require('../controllers/bookingController');
const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken);

router.get('/', BookingController.listMyBookings);
router.get('/ledger', BookingController.getLedger);
router.post('/', BookingController.createBooking);
router.patch('/:id/status', BookingController.updateStatus);

module.exports = router;
