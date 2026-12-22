import { createHash, randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import bcrypt from 'bcrypt';
import { MailService } from '../mail/mail.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { toPublicUser, type PublicUser } from './public-user.js';

function newToken(): string {
  return randomBytes(32).toString('hex');
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function expiry(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

type SessionUser = { id: number; email: string; name: string };

type SessionResponse = {
  user: SessionUser;
  accessToken: string;
  expiresAt: string;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  private async openSession(
    user: SessionUser,
    days: number,
  ): Promise<SessionResponse> {
    const accessToken = newToken();
    const expiresAt = expiry(days);
    await this.prisma.session.create({
      data: {
        token: accessToken,
        expiresAt,
        userId: user.id,
      },
    });
    return {
      user: { id: user.id, email: user.email, name: user.name },
      accessToken,
      expiresAt: expiresAt.toISOString(),
    };
  }

  async register(dto: RegisterDto): Promise<SessionResponse> {
    const name = dto.name.trim();
    if (name.length === 0) {
      throw new BadRequestException('Name is required');
    }

    const email = dto.email.toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.prisma.user.create({
      data: { email, passwordHash, name },
    });

    return this.openSession(user, 7);
  }

  async login(dto: LoginDto): Promise<SessionResponse> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (!user) {
      throw new UnauthorizedException('Email or password is wrong');
    }

    const matches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!matches) {
      throw new UnauthorizedException('Email or password is wrong');
    }

    return this.openSession(user, dto.rememberMe ? 7 : 1);
  }

  async logout(token: string): Promise<void> {
    await this.prisma.session.deleteMany({ where: { token } });
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<{ message: string }> {
    this.mail.ensureConfigured();
    const message = 'If that email is registered, a reset link is on its way.';
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (!user) {
      return { message };
    }

    const token = newToken();
    const reset = await this.prisma.passwordReset.create({
      data: {
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
        userId: user.id,
      },
    });
    try {
      await this.mail.sendPasswordReset(user.email, token);
    } catch (error) {
      await this.prisma.passwordReset.delete({ where: { id: reset.id } });
      throw error;
    }
    return { message };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ ok: true }> {
    const reset = await this.prisma.passwordReset.findUnique({
      where: { tokenHash: hashToken(dto.token) },
    });
    const stillValid =
      reset !== null &&
      reset.usedAt === null &&
      reset.expiresAt.getTime() > Date.now();
    if (!reset || !stillValid) {
      throw new BadRequestException('Reset token is not valid');
    }

    await this.prisma.user.update({
      where: { id: reset.userId },
      data: { passwordHash: await bcrypt.hash(dto.password, 12) },
    });
    await this.prisma.passwordReset.update({
      where: { id: reset.id },
      data: { usedAt: new Date() },
    });
    await this.prisma.session.deleteMany({ where: { userId: reset.userId } });
    return { ok: true };
  }

  async userForToken(token: string): Promise<SessionUser | null> {
    const session = await this.prisma.session.findUnique({
      where: { token },
      include: { user: true },
    });
    if (!session || session.expiresAt.getTime() <= Date.now()) {
      return null;
    }
    const { id, email, name } = session.user;
    return { id, email, name };
  }

  async me(userId: number): Promise<PublicUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      throw new UnauthorizedException('Unauthorized');
    }
    return toPublicUser(user);
  }
}
