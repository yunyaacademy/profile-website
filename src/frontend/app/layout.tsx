import type { Metadata } from 'next';
import '@fontsource/kanit/latin-900.css';
import '@fontsource/kanit/latin-500.css';
import '@fontsource-variable/noto-sans-sc';
import './globals.css';
import './portrait.css';

export const metadata: Metadata = {
  icons: { icon: '/decor/deco0.png' },
  title: '许嘉禾 | AI 产品作品集',
  description:
    '苏州大学信息管理与信息系统专业，2027 届本科生。了解我的 AI 求职助手、宠物店智能客服和 AI 娱乐助手。',
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
