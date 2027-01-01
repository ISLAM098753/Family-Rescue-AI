import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { SiteNav } from "@/components/nav";

export const metadata: Metadata = {
  title: "FAMILY RESCUE AI — الدفتر الهندسي",
  description:
    "دفتر هندسي لمشروع FAMILY RESCUE AI: قراءة المستودع، آلية كلمة مرور الاستغاثة، تعديلات AOSP، بيئة البناء والاختبار على Windows 10.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Reem+Kufi:wght@400..700&family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <noscript>
          <style>
            {`.reveal { opacity: 1 !important; transform: none !important; }`}
          </style>
        </noscript>
      </head>
      <body className="min-h-screen bg-paper text-ink antialiased">
        <SiteNav />
        <main className="lg:pe-[15.5rem]">{children}</main>
        <footer className="lg:pe-[15.5rem] rule-t mt-24 px-6 py-10 md:px-10">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <p className="marker">FAMILY RESCUE AI / ENGINEERING DOSSIER</p>
            <p className="text-xs text-warm leading-6">
              ما لم يُختبر مكتوبٌ صراحةً بأنه لم يُختبر. لا يُقال إن شيئاً «يعمل» قبل تنفيذه.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
