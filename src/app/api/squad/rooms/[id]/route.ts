import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { getRoomWithBill } from "@/lib/squad/server-store";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const data = getRoomWithBill(id);
  if (!data) {
    return NextResponse.json({ error: "Squad room not found." }, { status: 404 });
  }

  const origin = new URL(req.url).origin;
  const inviteUrl = `${origin}/squad/${id}`;
  const qrUrl = `${origin}/squad/${id}?via=qr`;
  let qrDataUrl = "";
  try {
    qrDataUrl = await QRCode.toDataURL(qrUrl, {
      width: 220,
      margin: 1,
    });
  } catch {
    qrDataUrl = "";
  }

  return NextResponse.json({ ...data, inviteUrl, qrUrl, qrDataUrl });
}
