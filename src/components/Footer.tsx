import Link from 'next/link';
import { Building2 } from '@/components/MaterialIcons';

export default function Footer() {
  return (
    <footer className="mt-auto bg-[#171a2f] text-slate-300">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-9 px-5 py-10 sm:px-8 md:grid-cols-[1.6fr_0.7fr_0.7fr] md:gap-12">
        <div>
          <p className="mb-3 text-[11px] font-semibold text-slate-200">About</p>
          <div className="mb-2 flex items-center gap-2 text-base font-bold text-white">
            <Building2 size={18} className="text-blue-400" />
            Kibabii Hostel Hub
          </div>
          <p className="max-w-sm text-xs leading-5 text-slate-400">
            Helping Comrades find verified accommodation, stay informed, and
            move with confidence.
          </p>
        </div>
        <div>
          <h4 className="mb-3 text-[11px] font-semibold text-white">Quick Links</h4>
          <ul className="space-y-2 text-xs text-slate-400">
            <li><Link href="/?browse=1" className="transition hover:text-white">Browse</Link></li>
            <li><Link href="/wellbeing" className="transition hover:text-white">Student wellbeing</Link></li>
            <li><Link href="/report" className="transition hover:text-white">Report</Link></li>
            <li><Link href="/alerts" className="transition hover:text-white">Security alerts</Link></li>
            <li><Link href="/privacy" className="transition hover:text-white">Privacy notice</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-[11px] font-semibold text-white">For Caretakers</h4>
          <ul className="space-y-2 text-xs text-slate-400">
            <li><Link href="/list-hostel" className="transition hover:text-white">List Hostel</Link></li>
            <li><Link href="/login" className="transition hover:text-white">Login</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-700/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-4 text-[10px] text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span>© {new Date().getFullYear()} Kibabii Hostel Hub. All rights reserved.</span>
          <span>Built for Comrades. Designed for peace of mind.</span>
        </div>
      </div>
    </footer>
  );
}