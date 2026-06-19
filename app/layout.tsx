import type {Metadata} from 'next';
import { Inter } from 'next/font/google';
import './globals.css'; // Global styles

const inter = Inter({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Hệ thống Quản lý Đoàn viên - Dashboard Điểm danh',
  description: 'Phần mềm quản lý, điểm danh đoàn viên hàng ngày, thống kê số liệu, gửi thông báo nhắc nhở tự động và xuất báo cáo.',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="vi" className={`${inter.variable}`}>
      <body className="font-sans antialiased bg-slate-50 text-slate-900 min-h-screen selection:bg-emerald-500/10 selection:text-emerald-700" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
