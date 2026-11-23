const { ValidationError } = require('./errors');

const URGENCY_LEVELS = ['low', 'medium', 'high'];
const IMPACT_LEVELS = ['individual', 'department', 'faculty'];

// ระดับความสำคัญ (ตัวเลขน้อย = สำคัญมาก) จากตารางความเร่งด่วน x ผลกระทบ
const PRIORITY_MATRIX = {
  individual: { low: 4, medium: 4, high: 3 },
  department: { low: 4, medium: 3, high: 2 },
  faculty: { low: 3, medium: 3, high: 1 },
};

function computePriority({ urgency, impact, category }) {
  if (!URGENCY_LEVELS.includes(urgency) || !IMPACT_LEVELS.includes(impact)) {
    throw new ValidationError('invalid urgency or impact');
  }
  let level = PRIORITY_MATRIX[impact][urgency];
  if ((category === 'security' || category === 'network') && level > 1) {
    level -= 1;
  }
  return `P${level}`;
}

module.exports = { URGENCY_LEVELS, IMPACT_LEVELS, PRIORITY_MATRIX, computePriority };
