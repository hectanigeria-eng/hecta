import { NextResponse } from "next/server";
import { api } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { status, database } = await api.getHealth();
    return NextResponse.json({ status, database });
  } catch {
    return NextResponse.json({ status: "unavailable" }, { status: 503 });
  }
}
