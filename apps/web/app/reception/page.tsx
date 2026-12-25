import Link from 'next/link';
import ReceptionBoard from '@/components/ReceptionBoard';

export default function ReceptionPage() {
  return (
    <main className="min-h-screen bg-[#f6f1e8]">
      <header className="border-b border-[#1f3a2e]/10 bg-[#14251d] px-6 py-5 text-[#f6f1e8]">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link href="/" className="text-[0.8rem] tracking-[0.34em]">PURESMILE</Link>
          <span className="text-[0.62rem] tracking-[0.24em] text-[#c9bca6]">RECEPTION</span>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-6 py-12">
        <p className="eyebrow text-[#8a6a3b]">Front desk</p>
        <h1 className="display mt-3 text-[2.4rem] text-[#14251d]">Today at the clinic</h1>
        <p className="mt-3 max-w-lg text-sm text-[#4b4a45]">
          Bookings and walk-ins update here the moment they happen, pushed over Redis pub/sub and GraphQL subscriptions.
        </p>
        <div className="mt-10">
          <ReceptionBoard />
        </div>
      </div>
    </main>
  );
}
