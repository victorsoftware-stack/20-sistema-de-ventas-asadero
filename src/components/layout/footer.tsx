"use client";

import { Flame, MessageCircle } from "lucide-react";
import { useI18n } from "@/i18n/context";
import { sanitizeWhatsAppNumber } from "@/lib/whatsapp";

export function Footer() {
  const { t, locale } = useI18n();
  const rawPhone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "34600123456";
  const waHref = `https://wa.me/${sanitizeWhatsAppNumber(rawPhone)}?text=${encodeURIComponent(
    locale === "es"
      ? "Hola Biti Asadero, quiero consultar sobre cortes de pollo asado."
      : "Hi Biti Asadero, I'd like to ask about your roasted chicken cuts."
  )}`;

  return (
    <footer className="relative z-10 border-t border-[#e2d4c5] bg-[#f3eae0]/85 py-8 text-sm text-[#5c463c] dark:border-[#3a2b24] dark:bg-[#1a1310]/90 dark:text-[#bba99a] no-print">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div>
          <div className="flex items-center gap-2 font-rustic text-base font-bold text-[#211510] dark:text-[#f7efe5]">
            <Flame className="h-4 w-4 text-[#d94e28]" />
            <span>{t.brand.name}</span>
          </div>
          <p className="mt-1 text-xs">{t.brand.address}</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1f8b4d] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#18723e]"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            WhatsApp
          </a>
          <span className="text-xs">
            © {new Date().getFullYear()} {t.brand.name} • {t.brand.rights}
          </span>
        </div>
      </div>
    </footer>
  );
}
