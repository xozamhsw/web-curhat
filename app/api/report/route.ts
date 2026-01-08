import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const body = await req.json();

  if (!body.curhatId) {
    return NextResponse.json({ error: "curhatId wajib" }, { status: 400 });
  }

  return NextResponse.json({ reported: true });
}
