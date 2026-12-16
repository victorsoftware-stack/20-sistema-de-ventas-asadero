"use client";

import Link from "next/link";
import { Flame, PackageCheck } from "lucide-react";
import type { OrderWithItems } from "@/services/order-service";
import { useI18n } from "@/i18n/context";
import { formatCurrency, formatDateTime } from "@/lib/format";

const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  GRILLING: "bg-[#d94e28]/20 text-[#c8431f] dark:text-[#fb923c]",
  READY: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  DELIVERED: "bg-stone-500/15 text-stone-700 dark:text-stone-300",
  CANCELLED: "bg-red-500/15 text-red-700 dark:text-red-300",
};

export function OrdersList({ orders }: { orders: OrderWithItems[] }) {
  const { locale, t } = useI18n();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#c8431f]/15 text-[#c8431f] dark:text-[#f59e0b]">
          <Flame className="h-5 w-5" />
        </span>
        <div>
          <h1 className="font-rustic text-2xl font-bold sm:text-3xl">
            {t.orders.title}
          </h1>
          <p className="text-sm text-[#665047] dark:text-[#bba99a]">
            {t.orders.subtitle}
          </p>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-[#e2d4c5] bg-white/80 p-10 text-center dark:border-[#3a2b24] dark:bg-[#1e1714]/80">
          <PackageCheck className="mx-auto h-10 w-10 text-[#c8431f]/50" />
          <p className="mt-3 text-sm text-[#665047] dark:text-[#bba99a]">
            {t.orders.empty}
          </p>
          <Link
            href="/"
            className="mt-4 inline-block rounded-xl bg-[#c8431f] px-4 py-2 text-sm font-semibold text-white"
          >
            {t.orders.goMenu}
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {orders.map((order) => (
            <article
              key={order.id}
              className="rounded-2xl border border-[#e2d4c5] bg-white p-5 shadow-xs dark:border-[#3a2b24] dark:bg-[#1e1714]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#efe4d6] pb-3 dark:border-[#3a2b24]">
                <div>
                  <span className="font-mono text-base font-bold text-[#c8431f] dark:text-[#f59e0b]">
                    {order.orderNumber}
                  </span>
                  <span className="ml-3 text-xs text-[#665047] dark:text-[#bba99a]">
                    {formatDateTime(order.createdAt, locale)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#f3eae0] px-2.5 py-1 text-xs font-medium dark:bg-[#281e1a]">
                    {t.orders.channel[order.channel]}
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      STATUS_STYLES[order.status] ?? ""
                    }`}
                  >
                    {t.orders.status[order.status]}
                  </span>
                </div>
              </div>

              <ul className="mt-3 space-y-1.5 text-sm">
                {order.items.map((item) => (
                  <li key={item.id} className="flex justify-between gap-2">
                    <span>
                      <strong>{item.quantity}x</strong>{" "}
                      {locale === "es" ? item.productNameEs : item.productNameEn}
                      {item.modifiersJson.length > 0 && (
                        <span className="ml-1 text-xs text-[#665047] dark:text-[#bba99a]">
                          (
                          {item.modifiersJson
                            .map((m) => (locale === "es" ? m.nameEs : m.nameEn))
                            .join(", ")}
                          )
                        </span>
                      )}
                    </span>
                    <span className="font-medium">
                      {formatCurrency(item.lineTotalCents, locale)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-3 flex items-center justify-between border-t border-[#efe4d6] pt-3 text-sm font-bold dark:border-[#3a2b24]">
                <span className="text-xs font-normal text-[#665047] dark:text-[#bba99a]">
                  {order.deliveryAddress || order.tableNumber || order.serviceType}
                </span>
                <span className="text-[#c8431f] dark:text-[#f59e0b]">
                  {formatCurrency(order.totalCents, locale)}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
