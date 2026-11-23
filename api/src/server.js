const config = require('./config');
const db = require('./db');
const { createApp } = require('./app');
const { ensureSchema, seedIfEmpty } = require('./seed');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForDatabase(retries = 30) {
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      await db.query('SELECT 1');
      return;
    } catch (err) {
      console.log(`Waiting for database (${attempt}/${retries}): ${err.code || err.message}`);
      await sleep(2000);
    }
  }
  throw new Error('Database is not reachable');
}

async function main() {
  await waitForDatabase();
  await ensureSchema();
  const seeded = await seedIfEmpty(Number(process.env.SEED_TICKETS ?? 10000));
  if (seeded) {
    console.log('Seeded sample data');
  }
  createApp().listen(config.port, () => {
    console.log(`Helpdesk API listening on port ${config.port}`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
