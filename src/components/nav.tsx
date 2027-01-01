"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/rescue", n: "00", ar: "مركز الإنقاذ", en: "LIVE RESCUE" },
  { href: "/", n: "01", ar: "قراءة المستودع", en: "REPO READ" },
  { href: "/duress", n: "02", ar: "كلمة الاستغاثة", en: "DURESS KEY" },
  { href: "/aosp", n: "03", ar: "تعديلات النظام", en: "AOSP PATCH" },
  { href: "/lab", n: "04", ar: "بيئة الاختبار", en: "WIN10 LAB" },
];

export function SiteNav() {
  const path = usePathname();

  return (
    <>
      {/* الشريط الجانبي الأيمن — بطاقة إجراءات مرقّمة */}
      <nav
        aria-label="أقسام الدفتر"
        className="fixed inset-y-0 end-0 z-50 hidden w-[15.5rem] flex-col justify-between border-s border-ink/15 bg-paper-2/80 backdrop-blur-[2px] lg:flex"
      >
        <div>
          <div className="border-b border-ink/15 px-6 py-6">
            <p className="marker text-signal">DUAL-KEY SYSTEM</p>
            <p className="mt-2 font-display text-[1.35rem] leading-tight">FAMILY RESCUE AI</p>
            <p className="mt-1 text-[0.7rem] text-warm">دفتر هندسي — الإصدار الأول</p>
          </div>

          <ul className="px-3 py-4">
            {ITEMS.map((item) => {
              const active = path === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`group flex items-baseline gap-3 rounded-sm px-3 py-3 transition-colors ${
                      active ? "bg-ink text-paper" : "hover:bg-ink/8"
                    }`}
                  >
                    <span
                      className={`font-mono text-[0.7rem] tabular-nums ${
                        active ? "text-signal-l" : "text-warm"
                      }`}
                    >
                      {item.n}
                    </span>
                    <span className="flex-1">
                      <span className="block text-[0.95rem] leading-tight">{item.ar}</span>
                      <span
                        className={`marker mt-1 block text-[0.58rem] ${
                          active ? "text-paper/55" : ""
                        }`}
                      >
                        {item.en}
                      </span>
                    </span>
                    <span
                      className={`mt-1 h-1.5 w-1.5 shrink-0 ${
                        active ? "bg-signal pulse-dot" : "bg-transparent"
                      }`}
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="border-t border-ink/15 px-6 py-5">
          <p className="marker">STATUS</p>
          <p className="mt-2 text-[0.72rem] leading-5 text-ink-2">
            تطبيق عادي مُبنى بنجاح.
            <br />
            <span className="text-signal">لم يُنفَّذ أي تعديل على النظام بعد.</span>
          </p>
        </div>
      </nav>

      {/* شريط علوي للشاشات الصغيرة */}
      <nav
        aria-label="أقسام الدفتر"
        className="sticky top-0 z-50 border-b border-ink/15 bg-paper/95 backdrop-blur lg:hidden"
      >
        <div className="flex items-center justify-between px-4 py-3">
          <span className="font-display text-sm">FAMILY RESCUE AI</span>
          <span className="marker">DOSSIER</span>
        </div>
        <ul className="scroll-x flex gap-1 overflow-x-auto border-t border-ink/10 px-2 pb-2">
          {ITEMS.map((item) => {
            const active = path === item.href;
            return (
              <li key={item.href} className="shrink-0">
                <Link
                  href={item.href}
                  className={`flex items-center gap-2 whitespace-nowrap rounded-sm px-3 py-2 text-sm ${
                    active ? "bg-ink text-paper" : "text-ink-2"
                  }`}
                >
                  <span className={`font-mono text-[0.65rem] ${active ? "text-signal-l" : "text-warm"}`}>
                    {item.n}
                  </span>
                  {item.ar}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
