const { db, runTransaction } = require('../config/db');

const UserModel = {
  async findByEmail(email) {
    return db.prepare('SELECT * FROM users WHERE email = ? LIMIT 1').get(email) || null;
  },

  async findById(id) {
    return (
      db
        .prepare(
          'SELECT id, full_name, email, bio, time_credits, locked_credits, avg_rating, total_reviews, created_at FROM users WHERE id = ? LIMIT 1'
        )
        .get(id) || null
    );
  },

  async createWithBonus({ fullName, email, passwordHash, bio }) {
    const startingCredits = 3.00;

    const userId = runTransaction(() => {
      const result = db
        .prepare(
          'INSERT INTO users (full_name, email, password_hash, bio, time_credits) VALUES (?, ?, ?, ?, ?)'
        )
        .run(fullName, email, passwordHash, bio || '', startingCredits);

      const newUserId = Number(result.lastInsertRowid);

      db.prepare(
        'INSERT INTO credit_ledger (user_id, booking_id, amount, transaction_type, description) VALUES (?, NULL, ?, ?, ?)'
      ).run(
        newUserId,
        startingCredits,
        'SIGNUP_BONUS',
        'Welcome bonus: 3.00 free Time Credits to start learning'
      );

      return newUserId;
    });

    return this.findById(userId);
  }
};

module.exports = UserModel;
