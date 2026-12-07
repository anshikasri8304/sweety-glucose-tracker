import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { HttpError } from '../errors.js';

export function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme === 'Bearer' && token) {
    try {
      req.userId = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] }).userId;
      return next();
    } catch {
      // Invalid or expired token: fall through to the 401 below.
    }
  }
  throw new HttpError(401, 'Please log in to continue.');
}
