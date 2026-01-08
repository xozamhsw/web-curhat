import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4">
      <h1 className="text-4xl font-bold">404</h1>
      <p className="text-zinc-400">Halaman tidak ditemukan</p>
      <Link href="/" className="text-blue-500 underline">
        Kembali ke Home
      </Link>
    </main>
  );
}
