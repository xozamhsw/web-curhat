import "./globals.css";

export const metadata = {
  title: "Curhat Anonim",
  description: "Tempat curhat tanpa identitas",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
