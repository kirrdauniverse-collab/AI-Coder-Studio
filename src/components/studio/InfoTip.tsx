'use client';

/* Kódstúdió — InfoTip
 * Kis ⓘ jel, aminek magyarázó szövege NEM állandóan látszik, hanem
 * buborékban bukkan fel: asztalon rámutatásra, telefonon nyomva tartásra
 * (450 ms) vagy koppintásra. Így a hosszú magyarázatok nem takarják a felületet. */

import { useEffect, useRef, useState } from 'react';
import { Info } from 'lucide-react';

export default function InfoTip({ text, side = 'top' }: { text: string; side?: 'top' | 'bottom' }) {
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const root = useRef<HTMLSpanElement>(null);

  // Koppintással/nyomva tartással nyitva: kattintás vagy érintés máshol bezárja
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (root.current && e.target instanceof Node && root.current.contains(e.target)) return;
      setOpen(false);
    };
    document.addEventListener('click', close);
    document.addEventListener('touchstart', close);
    return () => {
      document.removeEventListener('click', close);
      document.removeEventListener('touchstart', close);
    };
  }, [open]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <span ref={root} className="relative inline-flex items-center">
      <button
        type="button"
        aria-label="Magyarázat megjelenítése"
        aria-expanded={open}
        className="inline-flex text-zinc-500 hover:text-emerald-300 transition-colors align-middle"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        onTouchStart={(e) => {
          e.stopPropagation();
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(() => setOpen(true), 450);
        }}
        onTouchEnd={() => {
          if (timer.current) clearTimeout(timer.current);
        }}
        onTouchMove={() => {
          if (timer.current) clearTimeout(timer.current);
        }}
      >
        <Info className="size-3.5" />
      </button>
      {open && (
        <span
          className={`absolute z-50 w-72 max-w-[78vw] rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-200 text-[11px] leading-snug px-3 py-2 shadow-xl shadow-black/70 whitespace-pre-wrap ${
            side === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          } left-1/2 -translate-x-1/2`}
          role="tooltip"
          onClick={(e) => e.stopPropagation()}
        >
          {text}
        </span>
      )}
    </span>
  );
}
