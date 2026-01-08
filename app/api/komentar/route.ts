import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const body = await req.json();

  if (!body.text || !body.curhatId) {
    return NextResponse.json({ error: "Data tidak lengkap" }, { status: 400 });
  }

  return NextResponse.json({ success: true });
}
