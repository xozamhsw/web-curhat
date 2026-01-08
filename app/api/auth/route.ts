import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, password } = body;

    /* ================= VALIDASI ================= */
    if (!email || !password) {
      return NextResponse.json(
        { error: "Email dan password wajib diisi" },
        { status: 400 }
      );
    }

    /* ================= ENV ================= */
    const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
    const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH;

    if (!ADMIN_EMAIL || !ADMIN_PASSWORD_HASH) {
      return NextResponse.json(
        { error: "Konfigurasi server belum lengkap" },
        { status: 500 }
      );
    }

    /* ================= AUTH CHECK ================= */
    const emailMatch = email === ADMIN_EMAIL;
    const passwordMatch = await bcrypt.compare(password, ADMIN_PASSWORD_HASH);

    if (!emailMatch || !passwordMatch) {
      return NextResponse.json(
        { error: "Email atau password salah" },
        { status: 401 }
      );
    }

    /* ================= SUCCESS ================= */
    return NextResponse.json({
      success: true,
      role: "admin",
      message: "Login admin berhasil",
    });
  } catch (error) {
    console.error("AUTH ERROR:", error);
    return NextResponse.json({ error: "Request tidak valid" }, { status: 500 });
  }
}
