import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '../models/prisma';
import * as UserModel from '../models/user.model';
import { env } from '../config/env';
import { AuthRequest } from '../middleware/auth.middleware';
import { asyncHandler } from '../middleware/asyncHandler';
import { AppError } from '../errors/AppError';
import { RegisterInput, LoginInput } from '../validators/auth.validator';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { username, email, password } = req.body as RegisterInput;

  const existing = await UserModel.findByEmail(email);
  if (existing) throw new AppError(409, 'Email already registered');

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.$transaction(async (tx) => {
    const newUser = await tx.user.create({ data: { username, email, passwordHash } });
    await tx.wallet.create({
      data: { userId: newUser.id, currencyCode: 'THB', balance: 0, frozenBalance: 0 },
    });
    return newUser;
  });

  const token = jwt.sign({ userId: user.id }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });

  res.status(201).json({
    message: 'Registration successful',
    token,
    user: { id: user.id, username: user.username, email: user.email },
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body as LoginInput;

  const user = await UserModel.findByEmail(email);
  if (!user) throw new AppError(401, 'Invalid email or password');

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw new AppError(401, 'Invalid email or password');

  const token = jwt.sign({ userId: user.id }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });

  res.json({
    token,
    user: { id: user.id, username: user.username, email: user.email },
  });
});

export const me = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = await UserModel.findWithWallets(req.userId!);
  if (!user) throw new AppError(404, 'User not found');

  const { passwordHash: _, ...safeUser } = user;
  res.json(safeUser);
});
