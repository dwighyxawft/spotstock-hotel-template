import { NextRequest } from "next/server";
import * as jwt from "jsonwebtoken";

export function verifyAuth(request: NextRequest): { valid: boolean; decoded?: any } {
  const token =
    request.cookies.get("token")?.value || request.headers.get("Authorization")?.replace("Bearer ", "");

  if (!token) return { valid: false };

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!);
    return { valid: true, decoded };
  } catch {
    return { valid: false };
  }
}

export function generateToken(user: { name: string; id: string; role?: string }): string {
  return jwt.sign({ name: user.name, sub: user.id, role: user.role || "admin" }, process.env.JWT_SECRET!, { expiresIn: "1d" });
}
