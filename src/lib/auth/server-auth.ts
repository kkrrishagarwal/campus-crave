import crypto from "crypto";
import fs from "fs";
import path from "path";
import type { AuthUser } from "@/types/college";

const DATA_DIR = path.join(process.cwd(), ".data");
const USERS_FILE = path.join(DATA_DIR, "demo-users.json");
const SESSIONS_FILE = path.join(DATA_DIR, "demo-sessions.json");

export const SESSION_COOKIE_NAME = "campus_crave_session";

interface StoredDemoUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  passwordSalt: string;
  passwordHash: string;
  isDemo: boolean;
  onboardingCompleted: boolean;
  createdAt: string;
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function verifyPassword(password: string, salt: string, hash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function ensureSeededDemoUser(users: Map<string, StoredDemoUser>): void {
  const demoEmail = "aarav.sharma@campus.edu.in";
  if (!Array.from(users.values()).some((u) => u.email === demoEmail)) {
    const salt = crypto.randomBytes(16).toString("hex");
    users.set("student-demo-1", {
      id: "student-demo-1",
      fullName: "Aarav Sharma",
      email: demoEmail,
      phone: "9876543210",
      passwordSalt: salt,
      passwordHash: hashPassword("demo1234", salt),
      isDemo: true,
      onboardingCompleted: true,
      createdAt: new Date().toISOString(),
    });
  }
}

const globalAuth = globalThis as unknown as {
  __ccUsers?: Map<string, StoredDemoUser>;
  __ccSessions?: Map<string, string>;
};

function getUsersMap(): Map<string, StoredDemoUser> {
  if (!globalAuth.__ccUsers) {
    const map = new Map<string, StoredDemoUser>();
    try {
      if (fs.existsSync(USERS_FILE)) {
        const list = JSON.parse(
          fs.readFileSync(USERS_FILE, "utf8")
        ) as StoredDemoUser[];
        for (const u of list) map.set(u.id, u);
      }
    } catch {
      // ignore corrupted file
    }
    ensureSeededDemoUser(map);
    globalAuth.__ccUsers = map;
    persistUsers();
  }
  return globalAuth.__ccUsers;
}

function getSessionsMap(): Map<string, string> {
  if (!globalAuth.__ccSessions) {
    const map = new Map<string, string>();
    try {
      if (fs.existsSync(SESSIONS_FILE)) {
        const entries = JSON.parse(
          fs.readFileSync(SESSIONS_FILE, "utf8")
        ) as Array<[string, string]>;
        for (const [k, v] of entries) map.set(k, v);
      }
    } catch {
      // ignore
    }
    globalAuth.__ccSessions = map;
  }
  return globalAuth.__ccSessions;
}

function persistUsers(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(
      USERS_FILE,
      JSON.stringify(Array.from(getUsersMap().values()), null, 2)
    );
  } catch {
    // ignore
  }
}

function persistSessions(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(
      SESSIONS_FILE,
      JSON.stringify(Array.from(getSessionsMap().entries()), null, 2)
    );
  } catch {
    // ignore
  }
}

function toPublicUser(u: StoredDemoUser): AuthUser {
  return {
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    phone: u.phone,
    isDemo: u.isDemo,
    onboardingCompleted: u.onboardingCompleted,
  };
}

export function createSessionForUser(userId: string): string {
  const token = crypto.randomBytes(24).toString("hex");
  getSessionsMap().set(token, userId);
  persistSessions();
  return token;
}

export function getUserBySessionToken(token: string | undefined): AuthUser | null {
  if (!token) return null;
  const userId = getSessionsMap().get(token);
  if (!userId) return null;
  const user = getUsersMap().get(userId);
  return user ? toPublicUser(user) : null;
}

export function destroySession(token: string | undefined): void {
  if (!token) return;
  getSessionsMap().delete(token);
  persistSessions();
}

export function signupDemoUser(input: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}): { user: AuthUser; sessionToken: string } {
  const normEmail = input.email.trim().toLowerCase();
  const users = getUsersMap();
  const existing = Array.from(users.values()).find(
    (u) => u.email.toLowerCase() === normEmail
  );
  if (existing) {
    throw new Error("An account with this email already exists.");
  }

  const id = `usr-${crypto.randomBytes(6).toString("hex")}`;
  const salt = crypto.randomBytes(16).toString("hex");
  const stored: StoredDemoUser = {
    id,
    fullName: input.fullName.trim(),
    email: normEmail,
    phone: input.phone.trim(),
    passwordSalt: salt,
    passwordHash: hashPassword(input.password, salt),
    isDemo: true,
    onboardingCompleted: false,
    createdAt: new Date().toISOString(),
  };

  users.set(id, stored);
  persistUsers();

  const sessionToken = createSessionForUser(id);
  return { user: toPublicUser(stored), sessionToken };
}

export function loginDemoUser(input: {
  email: string;
  password: string;
}): { user: AuthUser; sessionToken: string } {
  const normEmail = input.email.trim().toLowerCase();
  const users = getUsersMap();
  const user = Array.from(users.values()).find(
    (u) => u.email.toLowerCase() === normEmail
  );
  if (!user || !verifyPassword(input.password, user.passwordSalt, user.passwordHash)) {
    throw new Error("Invalid email or password.");
  }
  const sessionToken = createSessionForUser(user.id);
  return { user: toPublicUser(user), sessionToken };
}

export function loginAsPresetDemoStudent(): {
  user: AuthUser;
  sessionToken: string;
} {
  const users = getUsersMap();
  const demo = users.get("student-demo-1");
  if (!demo) {
    throw new Error("Demo student account unavailable.");
  }
  const sessionToken = createSessionForUser(demo.id);
  return { user: toPublicUser(demo), sessionToken };
}

export function markUserOnboardingCompleted(
  userId: string,
  completed: boolean = true
): AuthUser | null {
  const users = getUsersMap();
  const user = users.get(userId);
  if (!user) return null;
  const updated: StoredDemoUser = { ...user, onboardingCompleted: completed };
  users.set(userId, updated);
  persistUsers();
  return toPublicUser(updated);
}
