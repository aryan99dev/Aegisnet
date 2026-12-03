import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { TOTP, Secret } from "otpauth";
import QRCode from "qrcode";
import fs from "node:fs";
import path from "node:path";
import { SESSION_SECRET } from "@/lib/secret";
import { validatePasswordStrength } from "@/lib/password";

const DATA_DIR = path.join(process.cwd(), ".data");
const USERS_FILE = path.join(DATA_DIR, "users.json");

export type Role = "admin" | "analyst" | "viewer";
export type User = {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: Role;
  totpSecret: string | null;
  totpEnabled: boolean;
  createdAt: string;
};

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readUsers(): User[] {
  ensureDir();
  if (!fs.existsSync(USERS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(USERS_FILE, "utf8")) as User[];
  } catch {
    return [];
  }
}

function writeUsers(users: User[]) {
  ensureDir();
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), "utf8");
}

export function findUserByEmail(email: string) {
  return readUsers().find((u) => u.email.toLowerCase() === email.toLowerCase()) ?? null;
}

export function findUserById(id: string) {
  return readUsers().find((u) => u.id === id) ?? null;
}

export { validatePasswordStrength };

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 12);
}

export async function verifyPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

export async function createUser({ email, password, name }: { email: string; password: string; name?: string }) {
  const users = readUsers();
  if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
    throw new Error("An account with that email already exists");
  }
  const v = validatePasswordStrength(password);
  if (!v.valid) throw new Error("Password does not meet requirements: " + v.errors.join(", "));
  const user: User = {
    id: crypto.randomUUID(),
    email: email.trim().toLowerCase(),
    name: (name || email.split("@")[0]).trim(),
    passwordHash: await hashPassword(password),
    role: users.length === 0 ? "admin" : "analyst",
    totpSecret: null,
    totpEnabled: false,
    createdAt: new Date().toISOString(),
  };
  users.push(user);
  writeUsers(users);
  return user;
}

export function generateTotp(email: string) {
  const secret = new Secret({ size: 20 });
  const totp = new TOTP({ issuer: "Aegisnet", label: email, algorithm: "SHA1", digits: 6, period: 30, secret });
  return { secret: secret.base32, uri: totp.toString() };
}

export async function totpQrDataUrl(uri: string) {
  return QRCode.toDataURL(uri);
}

export function verifyTotp(secretBase32: string, code: string) {
  const totp = new TOTP({ issuer: "Aegisnet", label: "user", algorithm: "SHA1", digits: 6, period: 30, secret: Secret.fromBase32(secretBase32) });
  const delta = totp.validate({ token: code.trim(), window: 1 });
  return delta !== null;
}

export type SessionPayload = { uid: string; email: string; role: Role; name: string; totpVerified: boolean };

export async function issueSession(user: User, totpVerified = true) {
  return new SignJWT({ uid: user.id, email: user.email, role: user.role, name: user.name, totpVerified } as Record<string, unknown>)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(SESSION_SECRET);
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, SESSION_SECRET);
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function issueChallenge(user: User) {
  return new SignJWT({ uid: user.id, purpose: "2fa" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(SESSION_SECRET);
}

export async function verifyChallenge(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, SESSION_SECRET);
    if (payload.purpose !== "2fa") return null;
    return String(payload.uid);
  } catch {
    return null;
  }
}

export function updateUser(id: string, patch: Partial<User>) {
  const users = readUsers();
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) return null;
  users[idx] = { ...users[idx], ...patch };
  writeUsers(users);
  return users[idx];
}

export function sanitizeUser(u: User) {
  return { id: u.id, email: u.email, name: u.name, role: u.role, totpEnabled: u.totpEnabled, createdAt: u.createdAt };
}
