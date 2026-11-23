const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const db = require('./db');
const config = require('./config');
const { computePriority } = require('./domain/priority');
const { computeDueAt, HOUR_MS } = require('./domain/sla');
const { CATEGORIES } = require('./domain/validation');

const SEED_PASSWORD = 'Test#1234';
const DAY_MS = 24 * HOUR_MS;

const USERS = [
  { email: 'admin@helpdesk.test', name: 'ผู้ดูแลระบบ', role: 'admin', level: null, active: 1 },
  { email: 'senior1@helpdesk.test', name: 'สมชาย (Senior)', role: 'agent', level: 'senior', active: 1 },
  { email: 'agent1@helpdesk.test', name: 'สมหญิง', role: 'agent', level: 'junior', active: 1 },
  { email: 'agent2@helpdesk.test', name: 'วิชัย', role: 'agent', level: 'junior', active: 1 },
  { email: 'agent3@helpdesk.test', name: 'มานี (ลาออกแล้ว)', role: 'agent', level: 'junior', active: 0 },
  ...Array.from({ length: 8 }, (_, i) => ({
    email: `user${i + 1}@helpdesk.test`,
    name: `ผู้ใช้ ${i + 1}`,
    role: 'requester',
    level: null,
    active: 1,
  })),
];

const TITLES = {
  hardware: ['เครื่องคอมพิวเตอร์เปิดไม่ติด', 'เครื่องพิมพ์กระดาษติด', 'จอภาพไม่แสดงผล'],
  software: ['โปรแกรมค้างเมื่อเปิดไฟล์', 'ติดตั้งโปรแกรมไม่สำเร็จ', 'ขอลงซอฟต์แวร์เพิ่ม'],
  network: ['อินเทอร์เน็ตช้ามาก', 'เชื่อมต่อ Wi-Fi ไม่ได้', 'เข้าเว็บภายในคณะไม่ได้'],
  account: ['ลืมรหัสผ่านอีเมล', 'บัญชีผู้ใช้ถูกล็อก', 'ขอสิทธิ์เข้าระบบเพิ่ม'],
  security: ['พบอีเมลหลอกลวง', 'สงสัยว่าเครื่องติดไวรัส', 'ขอตรวจสอบการเข้าถึงที่ผิดปกติ'],
  other: ['ขอยืมอุปกรณ์นำเสนอ', 'ขอย้ายจุดเชื่อมต่อเครือข่าย', 'สอบถามการใช้บริการ'],
};
const COMMENT_TEXTS = [
  'รับเรื่องแล้ว กำลังตรวจสอบ',
  'ขอข้อมูลเพิ่มเติมเกี่ยวกับอาการที่พบ',
  'ลองรีสตาร์ตเครื่องแล้ว อาการยังเหมือนเดิม',
  'ดำเนินการแก้ไขเรียบร้อย กรุณาตรวจสอบอีกครั้ง',
  'ติดต่อผู้ให้บริการภายนอกแล้ว รอการตอบกลับ',
];

function mulberry32(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function ensureSchema() {
  const sql = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
  for (const statement of sql.split(';').map((s) => s.trim()).filter(Boolean)) {
    await db.query(statement);
  }
}

async function seedUsers() {
  const hash = bcrypt.hashSync(SEED_PASSWORD, config.bcryptRounds);
  const rows = USERS.map((u) => [u.email, u.name, u.role, u.level, u.active, hash]);
  await db.query('INSERT INTO users (email, name, role, level, active, password_hash) VALUES ?', [rows]);
}

async function seedTickets(count, now = new Date()) {
  if (count <= 0) {
    return;
  }
  const rand = mulberry32(20260101);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const between = (min, max) => min + rand() * (max - min);

  const users = await db.query('SELECT id, role, level, active FROM users');
  const requesters = users.filter((u) => u.role === 'requester');
  const staff = users.filter((u) => u.role === 'agent' && u.active);
  const senior = staff.filter((u) => u.level === 'senior');
  const anyAgent = users.filter((u) => u.role === 'agent');

  const openCount = Math.min(12, count);
  const newCount = Math.min(300, count - openCount);
  const OPEN_STATUSES = ['assigned', 'in_progress', 'on_hold'];

  const tickets = [];
  for (let i = 0; i < count; i += 1) {
    const category = pick(CATEGORIES);
    const urgency = pick(['low', 'medium', 'high']);
    const impact = pick(['individual', 'individual', 'department', 'faculty']);
    const priority = computePriority({ urgency, impact, category });
    const requester = pick(requesters);

    let status;
    let assignee = null;
    let ageDays;
    if (i < openCount) {
      status = OPEN_STATUSES[i % OPEN_STATUSES.length];
      assignee = priority === 'P1' ? pick(senior) : staff[i % staff.length];
      ageDays = between(0.2, 6);
    } else if (i < openCount + newCount) {
      status = 'new';
      ageDays = between(0.1, 30);
    } else {
      const r = rand();
      status = r < 0.9 ? 'closed' : r < 0.94 ? 'resolved' : 'cancelled';
      assignee = status === 'cancelled' ? null : priority === 'P1' ? pick(senior) : pick(anyAgent);
      ageDays = between(5, 90);
    }

    const createdAt = new Date(now.getTime() - ageDays * DAY_MS);
    let resolvedAt = null;
    let rating = null;
    if (status === 'closed' || status === 'resolved') {
      resolvedAt = new Date(createdAt.getTime() + between(1, 120) * HOUR_MS);
      if (status === 'closed' && rand() < 0.7) {
        rating = 1 + Math.floor(rand() * 5);
      }
    }
    tickets.push({
      title: `${pick(TITLES[category])} (#${i + 1})`,
      description: `รายละเอียดปัญหา: ${pick(TITLES[category])} เกิดขึ้นที่ห้องทำงานหมายเลข ${100 + Math.floor(rand() * 50)}`,
      category,
      urgency,
      impact,
      priority,
      status,
      requesterId: requester.id,
      assigneeId: assignee ? assignee.id : null,
      createdAt,
      dueAt: computeDueAt(priority, createdAt),
      resolvedAt,
      reopenCount: resolvedAt && rand() < 0.05 ? 1 : 0,
      rating,
    });
  }

  const BATCH = 1000;
  for (let i = 0; i < tickets.length; i += BATCH) {
    const rows = tickets.slice(i, i + BATCH).map((t) => [
      t.title, t.description, t.category, t.urgency, t.impact, t.priority, t.status,
      t.requesterId, t.assigneeId, t.createdAt, t.dueAt, t.resolvedAt, t.reopenCount, t.rating,
    ]);
    await db.query(
      `INSERT INTO tickets (title, description, category, urgency, impact, priority, status,
         requester_id, assignee_id, created_at, due_at, resolved_at, reopen_count, rating) VALUES ?`,
      [rows],
    );
  }

  const ids = (await db.query('SELECT id FROM tickets ORDER BY id')).map((r) => r.id);
  const comments = [];
  tickets.forEach((t, index) => {
    const n = Math.floor(rand() * 5);
    for (let k = 0; k < n; k += 1) {
      const byStaff = t.assigneeId !== null && rand() < 0.6;
      const offsetHours = between(0.2, 24) * (k + 1);
      comments.push([
        ids[index],
        byStaff ? t.assigneeId : t.requesterId,
        pick(COMMENT_TEXTS),
        byStaff && rand() < 0.3 ? 1 : 0,
        new Date(Math.min(t.createdAt.getTime() + offsetHours * HOUR_MS, now.getTime())),
      ]);
    }
  });
  for (let i = 0; i < comments.length; i += BATCH) {
    await db.query('INSERT INTO comments (ticket_id, author_id, body, internal, created_at) VALUES ?', [
      comments.slice(i, i + BATCH),
    ]);
  }
}

async function seedIfEmpty(ticketCount) {
  const [{ n }] = await db.query('SELECT COUNT(*) AS n FROM users');
  if (Number(n) > 0) {
    return false;
  }
  await seedUsers();
  await seedTickets(ticketCount);
  return true;
}

module.exports = { SEED_PASSWORD, USERS, ensureSchema, seedUsers, seedTickets, seedIfEmpty };

if (require.main === module) {
  (async () => {
    await ensureSchema();
    const seeded = await seedIfEmpty(Number(process.env.SEED_TICKETS ?? 10000));
    console.log(seeded ? 'Seeded sample data' : 'Database already has data; nothing to do');
    await db.close();
  })().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
