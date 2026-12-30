import 'dotenv/config';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { RequestHandler } from 'express';
import type { User } from './generated/prisma/client.js';
import { db } from './db.js';
import { HttpError } from './errors.js';
import { isRecord, parseId } from './validation.js';

type PublicUser = Pick<User, 'id' | 'email' | 'role'>;
type AuthUser = Pick<PublicUser, 'id' | 'role'>;
type LoginInput = { email: string; password: string };
type LoginResponse = { accessToken: string; user: PublicUser };

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

function readSecret(): string {
  const value = process.env.JWT_SECRET;
  if (!value || Buffer.byteLength(value) < 32) {
    throw new Error('Укажите случайный JWT_SECRET длиной не менее 32 байт');
  }
  return value;
}

const secret = readSecret();
const issuer = 'tasks-api';
const audience = 'tasks-board';

function unauthorized(): HttpError {
  return new HttpError(401, 'Требуется вход');
}

export function parseLogin(value: unknown): LoginInput {
  if (!isRecord(value) || typeof value.email !== 'string' || typeof value.password !== 'string') {
    throw new HttpError(400, 'Укажите email и пароль');
  }
  const email = value.email.trim().toLowerCase();
  const bytes = Buffer.byteLength(value.password, 'utf8');
  if (!email || bytes < 12 || bytes > 72) {
    throw new HttpError(400, 'Нужны email и пароль длиной от 12 до 72 байт UTF-8');
  }
  return { email, password: value.password };
}

export function issueAccessToken(user: PublicUser): string {
  return jwt.sign({ role: user.role }, secret, {
    algorithm: 'HS256',
    subject: String(user.id),
    issuer,
    audience,
    expiresIn: '15m',
  });
}

export function readAccessToken(token: string): AuthUser {
  try {
    const claims: unknown = jwt.verify(token, secret, {
      algorithms: ['HS256'],
      issuer,
      audience,
    });
    if (!isRecord(claims) || claims.iss !== issuer || claims.aud !== audience ||
        typeof claims.exp !== 'number' || !Number.isSafeInteger(claims.exp) ||
        (claims.role !== 'user' && claims.role !== 'admin')) {
      throw unauthorized();
    }
    return { id: parseId(claims.sub), role: claims.role };
  } catch {
    throw unauthorized();
  }
}

export const authenticate: RequestHandler = (req, _res, next) => {
  const token = /^Bearer ([^\s]+)$/i.exec(req.get('authorization') ?? '')?.[1];
  if (!token) throw unauthorized();
  req.user = readAccessToken(token);
  next();
};

export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (!req.user) throw unauthorized();
  if (req.user.role !== 'admin') throw new HttpError(403, 'Недостаточно прав');
  next();
};

export const login: RequestHandler<{}, LoginResponse, unknown> = async (req, res) => {
  const { email, password } = parseLogin(req.body);
  const stored = await db.user.findUnique({ where: { email } });
  if (!stored || !(await bcrypt.compare(password, stored.passwordHash))) {
    throw new HttpError(401, 'Неверный email или пароль');
  }
  const user = { id: stored.id, email: stored.email, role: stored.role };
  res.json({ accessToken: issueAccessToken(user), user });
};

export const me: RequestHandler<{}, PublicUser, unknown> = async (req, res) => {
  if (!req.user) throw unauthorized();
  const stored = await db.user.findUnique({
    where: { id: req.user.id },
    select: { id: true, email: true },
  });
  if (!stored) throw unauthorized();
  res.json({ ...stored, role: req.user.role });
};
