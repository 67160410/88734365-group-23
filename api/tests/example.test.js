// ตัวอย่างโครงของ Unit test ด้วย Jest ให้นิสิตใช้เป็นจุดเริ่มต้น
const { computePriority } = require('../src/domain/priority');

describe('computePriority (ตัวอย่าง)', () => {
  test('ความเร่งด่วนสูงและกระทบทั้งคณะ ได้ความสำคัญ P1', () => {
    expect(computePriority({ urgency: 'high', impact: 'faculty', category: 'other' })).toBe('P1');
  });
});
