import Link from 'next/link';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="border-b border-gray-200 bg-white px-6 py-3 flex items-center gap-6">
        <span className="font-semibold text-gray-900">Meritas</span>
        <Link href="/today" className="text-sm text-gray-600 hover:text-gray-900">
          Today
        </Link>
        <Link href="/signals" className="text-sm text-gray-600 hover:text-gray-900">
          Signals
        </Link>
        <Link href="/manager" className="text-sm text-gray-600 hover:text-gray-900">
          Manager
        </Link>
      </nav>
      <main className="mx-auto max-w-3xl px-4 py-8">{children}</main>
    </div>
  );
}
