import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AppError } from '../../common/errors/app-error';
import { env } from '../../config/env';
import { AuthRepository } from './auth.repository';
import type { Credentials } from './auth.schemas';

const authRepository = new AuthRepository();

export class AuthService {
  async register(input: Credentials) {
    const existingUser = await authRepository.findByEmail(input.email);

    if (existingUser) {
      throw new AppError(409, 'EMAIL_IN_USE', 'An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await authRepository.createUser(input.email, passwordHash);

    return this.createSession(user);
  }

  async login(input: Credentials) {
    const user = await authRepository.findByEmail(input.email);

    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
    }

    return this.createSession({
      id: user.id,
      email: user.email,
      createdAt: user.createdAt,
    });
  }

  private createSession(user: { id: string; email: string; createdAt: Date }) {
    const accessToken = jwt.sign({ sub: user.id }, env.JWT_SECRET, {
      expiresIn: '1h',
      algorithm: 'HS256',

    });

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: 3600,
      user,
    };
  }
}

export const authService = new AuthService();