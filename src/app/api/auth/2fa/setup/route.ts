import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession, findUserById, generateTotp, totpQrDataUrl, updateUser } from "@/lib/auth";

export async function POST() {
  const store = await cookies();
  const token = store.get("aegis_session")?.value;
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const session = await verifySession(token);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = findUserById(session.uid);
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
  const { secret, uri } = generateTotp(user.email);
  updateUser(user.id, { totpSecret: secret, totpEnabled: false });
  const qr = await totpQrDataUrl(uri);
  return NextResponse.json({ secret, uri, qr });
}
