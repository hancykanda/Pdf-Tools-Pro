import Link from 'next/link';
import { GraduationCap, MapPin, Mail } from 'lucide-react';
import { SCHOOL_TYPES, schoolTypeSlug } from '@/lib/schools';

export function SchoolsFooter() {
  return (
    <footer className="bg-slate-900 text-slate-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid gap-10 md:grid-cols-4">
          <div>
            <Link href="/schools" className="flex items-center gap-2 text-white">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0f6b46]"><GraduationCap className="h-5 w-5" /></span>
              <span className="font-display text-lg font-extrabold">ZevPdf <span className="text-emerald-400">Schools</span></span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-slate-400">
              A directory of schools in Tanzania — find by level, region and curriculum, then explore free study resources on ZevPdf.
            </p>
            <p className="mt-4 flex items-center gap-2 text-sm"><MapPin className="h-4 w-4 text-emerald-400" /> Dar es Salaam, Tanzania</p>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">Explore Schools</h3>
            <ul className="space-y-2 text-sm">
              {SCHOOL_TYPES.map((type) => (
                <li key={type}>
                  <Link href={`/schools/${schoolTypeSlug(type)}`} className="hover:text-emerald-400">{type} Schools</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">Resources</h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="https://zevpdf.com/past-papers" className="hover:text-emerald-400">NECTA Past Papers</Link></li>
              <li><Link href="https://zevpdf.com/notes" className="hover:text-emerald-400">Study Notes & TIE Books</Link></li>
              <li><Link href="https://zevpdf.com/books-analysis" className="hover:text-emerald-400">Book Analyses</Link></li>
              <li><Link href="https://zevpdf.com/tools" className="hover:text-emerald-400">Free PDF Tools</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">ZevPdf</h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="https://zevpdf.com/about" className="hover:text-emerald-400">About ZevPdf</Link></li>
              <li><Link href="https://zevpdf.com/contact" className="hover:text-emerald-400">Contact</Link></li>
              <li><Link href="https://zevpdf.com/privacy" className="hover:text-emerald-400">Privacy Policy</Link></li>
              <li><Link href="https://zevpdf.com/terms" className="hover:text-emerald-400">Terms</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-10 border-t border-slate-800 pt-6 text-xs text-slate-500">
          © {new Date().getFullYear()} ZevPdf Schools. Part of ZevPdf Tanzania.
        </div>
      </div>
    </footer>
  );
}
