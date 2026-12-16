const { db } = require('../config/db');

const LedgerModel = {
  async findByUserId(userId) {
    return db
      .prepare(
        `SELECT id, booking_id, amount, transaction_type, description, created_at
         FROM credit_ledger
         WHERE user_id = ?
         ORDER BY created_at DESC`
      )
      .all(userId);
  }
};

module.exports = LedgerModel;
