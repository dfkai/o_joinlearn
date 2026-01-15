import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '圆满 | 一笔画圆',
  description: '一笔画圆，观心自在。融入禅宗智慧的极简画圆游戏。',
  keywords: ['圆满', '画圆', '禅', '冥想', '专注', '正念'],
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh">
      <body>{children}</body>
    </html>
  )
}
