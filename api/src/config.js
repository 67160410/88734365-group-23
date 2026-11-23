function required(name, fallback) {
  const value = process.env[name] || fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

module.exports = {
  port: Number(process.env.PORT || 3000),
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'helpdesk',
    password: process.env.DB_PASSWORD || 'helpdesk',
    database: process.env.DB_NAME || 'helpdesk',
  },
  jwtSecret: required('JWT_SECRET', 'secret'),
  jwtExpiresIn: '8h',
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS || 10),
};
