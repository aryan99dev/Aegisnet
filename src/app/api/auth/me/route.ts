import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/auth";
import { findUserById, sanitizeUser } from "@/lib/auth";

export async function GET() {
  const store = await cookies();
  const token = store.get("aegis_session")?.value;
  if (!token) return NextResponse.json({ user: null }, { status: 401 });
  const session = await verifySession(token);
  if (!session) return NextResponse.json({ user: null }, { status: 401 });
  const user = findUserById(session.uid);
  if (!user) return NextResponse.json({ user: null }, { status: 401 });
  return NextResponse.json({ user: sanitizeUser(user) });
}
