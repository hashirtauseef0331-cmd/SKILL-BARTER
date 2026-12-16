const express = require('express');
const SkillController = require('../controllers/skillController');
const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', SkillController.listSkills);
router.get('/mine', authenticateToken, SkillController.listMySkills);
router.post('/', authenticateToken, SkillController.createSkill);
router.delete('/:id', authenticateToken, SkillController.deleteSkill);

module.exports = router;
