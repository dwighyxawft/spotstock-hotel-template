export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { validateAdminCreds, findAdminById } from "@/lib/services/admin.service";
import { generateToken, verifyAuth } from "@/lib/middleware/auth";
import { loginSchema } from "@/lib/dtos";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = loginSchema.parse(body);
    const admin = await validateAdminCreds(validated.email, validated.password);
    if (!admin) return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    const token = generateToken({ name: admin.name, id: admin.id, role: admin.role });
    const response = NextResponse.json({ token, admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role } }, { status: 200 });
    response.cookies.set("token", token, { httpOnly: true, maxAge: 86400, path: "/" });
    return response;
  } catch (error: any) {
    const status = error.message?.includes("suspended") ? 403 : 400;
    return NextResponse.json({ error: error.message || "Login failed" }, { status });
  }
}

export async function GET(request: NextRequest) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ valid: false }, { status: 200 });
    const admin = await findAdminById(auth.decoded.sub);
    return NextResponse.json({ valid: true, admin }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ valid: false }, { status: 200 });
  }
}
