const { db } = require('../config/db');

const SkillModel = {
  async findAll({ search = '', category = '' }) {
    let sql = `
      SELECT 
        s.id, s.user_id, s.title, s.category, s.description,
        s.hourly_rate_credits, s.skill_level, s.mode, s.available_at, s.is_active, s.created_at,
        u.full_name AS mentor_name, u.bio AS mentor_bio,
        u.avg_rating AS mentor_rating, u.total_reviews AS mentor_reviews
      FROM skills s
      INNER JOIN users u ON s.user_id = u.id
      WHERE s.is_active = 1
    `;
    const params = [];

    if (category && category !== 'All') {
      sql += ' AND s.category = ?';
      params.push(category);
    }

    if (search.trim()) {
      sql += ' AND (s.title LIKE ? OR s.description LIKE ? OR u.full_name LIKE ?)';
      const term = `%${search.trim()}%`;
      params.push(term, term, term);
    }

    sql += ' ORDER BY s.created_at DESC';
    return db.prepare(sql).all(...params);
  },

  async findById(id) {
    return (
      db
        .prepare(
          `SELECT s.*, u.full_name AS mentor_name, u.avg_rating AS mentor_rating
           FROM skills s
           INNER JOIN users u ON s.user_id = u.id
           WHERE s.id = ? LIMIT 1`
        )
        .get(id) || null
    );
  },

  async findByUserId(userId) {
    return db
      .prepare('SELECT * FROM skills WHERE user_id = ? AND is_active = 1 ORDER BY created_at DESC')
      .all(userId);
  },

  async create({ userId, title, category, description, hourlyRateCredits, skillLevel, mode, availableAt }) {
    const result = db
      .prepare(
        `INSERT INTO skills (user_id, title, category, description, hourly_rate_credits, skill_level, mode, available_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(userId, title, category, description, hourlyRateCredits, skillLevel, mode, availableAt || null);

    return this.findById(Number(result.lastInsertRowid));
  },

  async softDelete(skillId, userId) {
    const result = db
      .prepare('UPDATE skills SET is_active = 0 WHERE id = ? AND user_id = ?')
      .run(skillId, userId);
    return result.changes > 0;
  }
};

module.exports = SkillModel;
