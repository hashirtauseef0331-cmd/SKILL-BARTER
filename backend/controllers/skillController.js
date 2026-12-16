const SkillModel = require('../models/skillModel');
const { sendSuccess, sendError } = require('../views/responseView');

const VALID_CATEGORIES = ['Programming', 'Design', 'Languages', 'Music', 'Academics', 'Other'];
const VALID_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const VALID_MODES = ['Online', 'In-Person', 'Both'];

const SkillController = {
  async listSkills(req, res) {
    try {
      const { search = '', category = 'All' } = req.query;
      const skills = await SkillModel.findAll({ search, category });
      return sendSuccess(res, 200, 'Skills fetched.', { skills });
    } catch (err) {
      console.error('List skills error:', err);
      return sendError(res, 500, 'Failed to load skills.');
    }
  },

  async listMySkills(req, res) {
    try {
      const skills = await SkillModel.findByUserId(req.user.id);
      return sendSuccess(res, 200, 'Your skills fetched.', { skills });
    } catch (err) {
      console.error('List my skills error:', err);
      return sendError(res, 500, 'Failed to load your skills.');
    }
  },

  async createSkill(req, res) {
    try {
      const { title, category, description, hourly_rate_credits, skill_level, mode, available_at } = req.body;

      if (!title || !description) {
        return sendError(res, 400, 'Title and description are required.');
      }

      const rate = Number(hourly_rate_credits || 1);
      if (Number.isNaN(rate) || rate < 0.5 || rate > 5) {
        return sendError(res, 400, 'Hourly rate must be between 0.5 and 5.0 Time Credits.');
      }

      if (available_at) {
        const parsedAvail = new Date(available_at);
        const now = new Date();
        const startOfTomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
        if (Number.isNaN(parsedAvail.getTime()) || parsedAvail < startOfTomorrow) {
          return sendError(
            res,
            400,
            'Invalid date & time! Please choose tomorrow (next day) or a future date.'
          );
        }
      }

      const safeCategory = VALID_CATEGORIES.includes(category) ? category : 'Other';
      const safeLevel = VALID_LEVELS.includes(skill_level) ? skill_level : 'Intermediate';
      const safeMode = VALID_MODES.includes(mode) ? mode : 'Online';

      const skill = await SkillModel.create({
        userId: req.user.id,
        title: title.trim(),
        category: safeCategory,
        description: description.trim(),
        hourlyRateCredits: rate,
        skillLevel: safeLevel,
        mode: safeMode,
        availableAt: available_at ? String(available_at).trim() : null
      });

      return sendSuccess(res, 201, 'Skill published to marketplace!', { skill });
    } catch (err) {
      console.error('Create skill error:', err);
      return sendError(res, 500, 'Failed to create skill.');
    }
  },

  async deleteSkill(req, res) {
    try {
      const deleted = await SkillModel.softDelete(Number(req.params.id), req.user.id);
      if (!deleted) {
        return sendError(res, 404, 'Skill not found or you do not own it.');
      }
      return sendSuccess(res, 200, 'Skill removed from marketplace.');
    } catch (err) {
      console.error('Delete skill error:', err);
      return sendError(res, 500, 'Failed to delete skill.');
    }
  }
};

module.exports = SkillController;
