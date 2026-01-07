import { cookies } from "next/headers";
import { RateLimiterMemory } from "rate-limiter-flexible";
import crypto from "crypto";

const PASSCODE = "3645";
const SESSION_DURATION = 24 * 60 * 60; // 24 hours in seconds
const SESSION_COOKIE_NAME = "smart-home-session";
const SESSION_SECRET = process.env.SESSION_SECRET || "default-secret-change-in-production";

// Rate limiter: 5 attempts per 15 minutes per IP
const rateLimiter = new RateLimiterMemory({
  points: 5,
  duration: 15 * 60, // 15 minutes
});

export interface SessionData {
  authenticated: boolean;
  expiresAt: number;
  createdAt: number;
}

/**
 * Validate passcode with rate limiting
 */
export async function validatePasscode(
  passcode: string,
  ipAddress: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Check rate limit
    await rateLimiter.consume(ipAddress);
  } catch (rejRes) {
    return {
      success: false,
      error: "Too many attempts. Please try again in 15 minutes.",
    };
  }

  if (passcode === PASSCODE) {
    return { success: true };
  }

  return { success: false, error: "Invalid passcode" };
}

/**
 * Create a session token
 */
export function createSessionToken(): string {
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_DURATION;
  const sessionData = JSON.stringify({
    authenticated: true,
    expiresAt,
    createdAt: Math.floor(Date.now() / 1000),
  });

  // Create a simple signed token
  const hmac = crypto.createHmac("sha256", SESSION_SECRET);
  hmac.update(sessionData);
  const signature = hmac.digest("hex");

  return `${Buffer.from(sessionData).toString("base64")}.${signature}`;
}

/**
 * Verify session token
 */
export function verifySessionToken(token: string): SessionData | null {
  try {
    const [data, signature] = token.split(".");
    if (!data || !signature) {
      return null;
    }

    // Verify signature
    const sessionData = Buffer.from(data, "base64").toString("utf-8");
    const hmac = crypto.createHmac("sha256", SESSION_SECRET);
    hmac.update(sessionData);
    const expectedSignature = hmac.digest("hex");

    if (signature !== expectedSignature) {
      return null;
    }

    const parsed: SessionData = JSON.parse(sessionData);

    // Check expiration
    if (parsed.expiresAt < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

/**
 * Get session from cookies
 */
export async function getSession(): Promise<SessionData | null> {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!sessionToken) {
    return null;
  }

  return verifySessionToken(sessionToken);
}

/**
 * Clear session
 */
export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

