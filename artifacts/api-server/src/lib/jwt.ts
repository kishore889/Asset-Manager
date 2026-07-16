import jwt from "jsonwebtoken";

const SECRET = process.env["SESSION_SECRET"] || "aegis-q-dev-secret-2024";
const ACCESS_EXPIRES = "1h";
const REFRESH_EXPIRES = "7d";

export interface JwtPayload {
  userId: number;
  username: string;
  role: string;
  department: string;
}

export function signAccessToken(payload: JwtPayload): string {
  return jwt.sign(payload, SECRET, { expiresIn: ACCESS_EXPIRES });
}

export function signRefreshToken(payload: JwtPayload): string {
  return jwt.sign(payload, SECRET, { expiresIn: REFRESH_EXPIRES });
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, SECRET) as JwtPayload;
}

export function extractBearer(authHeader?: string): string | null {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  return authHeader.slice(7);
}
