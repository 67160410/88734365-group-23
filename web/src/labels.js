export const CATEGORY_LABELS = {
  hardware: 'ฮาร์ดแวร์',
  software: 'ซอฟต์แวร์',
  network: 'เครือข่าย',
  account: 'บัญชีผู้ใช้',
  security: 'ความปลอดภัย',
  other: 'อื่น ๆ',
};
export const URGENCY_LABELS = { low: 'ต่ำ', medium: 'ปานกลาง', high: 'สูง' };
export const IMPACT_LABELS = { individual: 'เฉพาะบุคคล', department: 'ทั้งหน่วยงาน', faculty: 'ทั้งคณะ' };
export const STATUS_LABELS = {
  new: 'ใหม่',
  assigned: 'มอบหมายแล้ว',
  in_progress: 'กำลังดำเนินการ',
  on_hold: 'พักไว้',
  resolved: 'แก้ไขแล้ว',
  closed: 'ปิดเรื่อง',
  cancelled: 'ยกเลิก',
};
export const SLA_LABELS = {
  ok: 'อยู่ในกำหนด',
  overdue: 'เกินกำหนด',
  met: 'ทันกำหนด',
  breached: 'แก้ไขเกินกำหนด',
  'n/a': '-',
};
export const FIELD_LABELS = {
  title: 'หัวข้อ',
  description: 'รายละเอียด',
  category: 'ประเภท',
  urgency: 'ความเร่งด่วน',
  impact: 'ผลกระทบ',
  body: 'ความคิดเห็น',
  score: 'คะแนน',
};
export const ERROR_MESSAGES = {
  invalid_credentials: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
  invalid_transition: 'ไม่สามารถเปลี่ยนสถานะนี้ได้',
  reopen_window_expired: 'เกินระยะเวลาที่เปิดเรื่องอีกครั้งได้',
  reopen_limit_reached: 'เปิดเรื่องอีกครั้งครบจำนวนที่กำหนดแล้ว',
  workload_exceeded: 'เจ้าหน้าที่คนนี้มีงานค้างครบจำนวนสูงสุดแล้ว',
  senior_required: 'เรื่องระดับ P1 ต้องมอบหมายให้เจ้าหน้าที่ระดับ Senior',
  agent_inactive: 'เจ้าหน้าที่คนนี้ไม่ได้ปฏิบัติงานแล้ว',
  not_an_agent: 'ผู้ใช้นี้ไม่ใช่เจ้าหน้าที่',
  ticket_not_assignable: 'เรื่องนี้ไม่อยู่ในสถานะที่มอบหมายได้',
  ticket_closed: 'เรื่องนี้ปิดแล้ว ไม่สามารถเพิ่มความคิดเห็นได้',
  already_rated: 'ให้คะแนนเรื่องนี้ไปแล้ว',
  rating_not_allowed: 'ให้คะแนนได้เมื่อปิดเรื่องแล้วเท่านั้น',
  forbidden: 'ไม่มีสิทธิ์ดำเนินการนี้',
  not_allowed: 'ไม่มีสิทธิ์ดำเนินการนี้',
};
export function messageFor(error) {
  return ERROR_MESSAGES[error.code] || `เกิดข้อผิดพลาด (${error.code})`;
}
