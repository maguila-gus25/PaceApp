import crypto from "node:crypto";
import { SignJWT, jwtVerify } from "jose";

function getSecret(): Uint8Array {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 16) {
    throw new Error("JWT_SECRET must be set and at least 16 characters");
  }
  return new TextEncoder().encode(s);
}

export async function signAccessToken(payload: { sub: string; email: string }): Promise<string> {
  const expSec = Number(process.env.ACCESS_TOKEN_EXPIRES_SEC ?? 900);
  return new SignJWT({ email: payload.email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${expSec}s`)
    .sign(getSecret());
}

export async function verifyAccessToken(token: string): Promise<{ sub: string; email: string }> {
  const { payload } = await jwtVerify(token, getSecret(), { algorithms: ["HS256"] });
  if (!payload.sub || typeof payload.email !== "string") {
    throw new Error("Invalid token payload");
  }
  return { sub: String(payload.sub), email: payload.email };
}

export function hashRefreshToken(plain: string): string {
  return crypto.createHash("sha256").update(plain).digest("hex");
}

export function generateRefreshTokenPlain(): string {
  return crypto.randomBytes(32).toString("base64url");
}
