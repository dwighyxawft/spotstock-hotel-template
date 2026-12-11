export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { findAllServices, createService } from "@/lib/services/service.service";
import { createServiceSchema } from "@/lib/dtos";

export async function GET(request: NextRequest) {
  try {
    const services = await findAllServices();
    return NextResponse.json({ services }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json();
    const validated = createServiceSchema.parse(body);
    const service = await createService(validated);
    return NextResponse.json({ service }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
