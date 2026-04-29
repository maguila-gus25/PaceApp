import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";
import { hashPassword, verifyPassword } from "../../lib/password.js";
import {
  generateRefreshTokenPlain,
  hashRefreshToken,
  signAccessToken,
} from "../../lib/tokens.js";
import { AuthError } from "./auth.errors.js";
import type { LoginInput, RegisterInput } from "./auth.schema.js";

function refreshExpiresAt(): Date {
  const days = Number(process.env.REFRESH_TOKEN_EXPIRES_DAYS ?? 7);
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

function accessExpiresInSec(): number {
  return Number(process.env.ACCESS_TOKEN_EXPIRES_SEC ?? 900);
}

async function issueRefreshToken(userId: string): Promise<string> {
  const plain = generateRefreshTokenPlain();
  await prisma.refreshToken.create({
    data: {
      tokenHash: hashRefreshToken(plain),
      userId,
      expiresAt: refreshExpiresAt(),
    },
  });
  return plain;
}

export async function register(input: RegisterInput) {
  const email = input.email.toLowerCase();
  const passwordHash = await hashPassword(input.password);
  try {
    const user = await prisma.user.create({
      data: {
        email,
        name: input.name,
        passwordHash,
      },
    });
    const refreshToken = await issueRefreshToken(user.id);
    const accessToken = await signAccessToken({ sub: user.id, email: user.email });
    return {
      user: { id: user.id, email: user.email, name: user.name },
      accessToken,
      refreshToken,
      expiresIn: accessExpiresInSec(),
    };
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      throw new AuthError("Email already registered", 409);
    }
    throw e;
  }
}

export async function login(input: LoginInput) {
  const email = input.email.toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user?.passwordHash) {
    throw new AuthError("Invalid email or password", 401);
  }
  const ok = await verifyPassword(input.password, user.passwordHash);
  if (!ok) {
    throw new AuthError("Invalid email or password", 401);
  }
  const refreshToken = await issueRefreshToken(user.id);
  const accessToken = await signAccessToken({ sub: user.id, email: user.email });
  return {
    user: { id: user.id, email: user.email, name: user.name },
    accessToken,
    refreshToken,
    expiresIn: accessExpiresInSec(),
  };
}

export async function refreshSession(refreshTokenPlain: string) {
  const hash = hashRefreshToken(refreshTokenPlain);
  const row = await prisma.refreshToken.findUnique({
    where: { tokenHash: hash },
    include: { user: true },
  });
  if (!row || row.expiresAt < new Date()) {
    throw new AuthError("Invalid or expired refresh token", 401);
  }
  await prisma.refreshToken.delete({ where: { id: row.id } });
  const newPlain = generateRefreshTokenPlain();
  await prisma.refreshToken.create({
    data: {
      tokenHash: hashRefreshToken(newPlain),
      userId: row.userId,
      expiresAt: refreshExpiresAt(),
    },
  });
  const accessToken = await signAccessToken({
    sub: row.user.id,
    email: row.user.email,
  });
  return {
    accessToken,
    refreshToken: newPlain,
    expiresIn: accessExpiresInSec(),
  };
}

export async function logout(refreshTokenPlain: string) {
  const hash = hashRefreshToken(refreshTokenPlain);
  await prisma.refreshToken.deleteMany({ where: { tokenHash: hash } });
}
