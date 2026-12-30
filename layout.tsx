import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Winzxshop — Digital Product Store",
  description: "Toko produk digital Winzxshop."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}
