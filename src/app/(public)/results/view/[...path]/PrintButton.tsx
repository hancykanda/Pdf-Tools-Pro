'use client';

import { FileDown } from 'lucide-react';

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="zv-print-btn inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full bg-[#5c0632] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#450425]"
    >
      <FileDown className="h-4 w-4" aria-hidden="true" /> Print / Download PDF
    </button>
  );
}
