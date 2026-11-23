const jwt = require('jsonwebtoken');
const config = require('./config');
const { AppError } = require('./domain/errors');

function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, level: user.level || null, name: user.name },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn },
  );
}

function authenticate(req, _res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new AppError(401, 'unauthorized');
  }
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    req.user = { id: payload.sub, role: payload.role, level: payload.level, name: payload.name };
  } catch {
    throw new AppError(401, 'unauthorized');
  }
  next();
}

function requireRole(...roles) {
  return (req, _res, next) => {
    if (!roles.includes(req.user.role)) {
      throw new AppError(403, 'forbidden');
    }
    next();
  };
}

module.exports = { signToken, authenticate, requireRole };
