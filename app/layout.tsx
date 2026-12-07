export const metadata = {
  title: 'Dorisio',
  description: 'Dorisio App',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
