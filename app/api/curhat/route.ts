import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const body = await req.json();

  if (!body.content) {
    return NextResponse.json({ error: "Content kosong" }, { status: 400 });
  }

  return NextResponse.json({ success: true });
}
