import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PPT Agent — AI 기반 PPT 자동 제작기",
  description:
    "발표 주제, 목적, 대상을 입력하면 AI가 기획·검증·수정하여 수정 가능한 .pptx 파일을 만들어드립니다.",
  keywords: ["PPT", "AI", "발표", "파워포인트", "자동생성", "PptxGenJS"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ko"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
