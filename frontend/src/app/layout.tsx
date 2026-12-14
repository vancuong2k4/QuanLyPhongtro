import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SkyStay — Hệ Thống Quản Lý Phòng Trọ",
  description:
    "Quản lý nhiều khu trọ, chốt điện nước nhanh, hóa đơn VietQR và cổng người thuê trực tuyến.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className="h-full antialiased">
      <body className="min-h-full bg-[#F8FAFC] text-[#0F172A] flex flex-col">
        {children}
      </body>
    </html>
  );
}
