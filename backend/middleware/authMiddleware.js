const jwt = require('jsonwebtoken');
const { sendError } = require('../views/responseView');

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return sendError(res, 401, 'Authentication required. Please log in.');
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'skillbarter_super_secret_midterm_key_change_me'
    );
    req.user = decoded;
    return next();
  } catch (err) {
    return sendError(res, 401, 'Invalid or expired session token.');
  }
};

module.exports = {
  authenticateToken
};
