const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const UserModel = require('../models/userModel');
const { sendSuccess, sendError } = require('../views/responseView');

const signToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, full_name: user.full_name },
    process.env.JWT_SECRET || 'skillbarter_super_secret_midterm_key_change_me',
    { expiresIn: '7d' }
  );
};

const AuthController = {
  async register(req, res) {
    try {
      const { full_name, email, password, bio } = req.body;

      if (!full_name || !email || !password) {
        return sendError(res, 400, 'Full name, email, and password are required.');
      }
      if (password.length < 6) {
        return sendError(res, 400, 'Password must be at least 6 characters.');
      }

      const normalizedEmail = email.trim().toLowerCase();
      const existing = await UserModel.findByEmail(normalizedEmail);
      if (existing) {
        return sendError(res, 409, 'An account with this email already exists.');
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await UserModel.createWithBonus({
        fullName: full_name.trim(),
        email: normalizedEmail,
        passwordHash,
        bio: bio ? bio.trim() : ''
      });

      const token = signToken(user);
      return sendSuccess(res, 201, 'Welcome! Account created with 3.00 free Time Credits.', {
        token,
        user
      });
    } catch (err) {
      console.error('Register error:', err);
      return sendError(res, 500, 'Failed to register user.');
    }
  },

  async login(req, res) {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return sendError(res, 400, 'Email and password are required.');
      }

      const userRecord = await UserModel.findByEmail(email.trim().toLowerCase());
      if (!userRecord) {
        return sendError(res, 401, 'Invalid email or password.');
      }

      const isMatch = await bcrypt.compare(password, userRecord.password_hash);
      if (!isMatch) {
        return sendError(res, 401, 'Invalid email or password.');
      }

      const user = await UserModel.findById(userRecord.id);
      const token = signToken(user);
      return sendSuccess(res, 200, 'Login successful.', { token, user });
    } catch (err) {
      console.error('Login error:', err);
      return sendError(res, 500, 'Failed to log in.');
    }
  },

  async getMe(req, res) {
    try {
      const user = await UserModel.findById(req.user.id);
      if (!user) {
        return sendError(res, 404, 'User not found.');
      }
      return sendSuccess(res, 200, 'Profile fetched.', { user });
    } catch (err) {
      console.error('GetMe error:', err);
      return sendError(res, 500, 'Failed to fetch profile.');
    }
  }
};

module.exports = AuthController;
