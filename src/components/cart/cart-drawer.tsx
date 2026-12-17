"use client";

import Image from "next/image";
import { useState } from "react";
import {
  CheckCircle2,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { useCart } from "@/components/providers/cart-provider";
import { useI18n } from "@/i18n/context";
import { useAuth } from "@/components/providers/auth-provider";
import { formatCurrency } from "@/lib/format";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import type { PaymentMethod, ServiceType } from "@/db/schema";

const FREE_DELIVERY_THRESHOLD = 5000000;
const STANDARD_DELIVERY_FEE = 500000;

export function CartDrawer() {
  const {
    items,
    isOpen,
    subtotalCents,
    closeCart,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const { locale, t } = useI18n();
  const { user } = useAuth();

  const [serviceType, setServiceType] = useState<ServiceType>("DELIVERY");
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("CASH_ON_DELIVERY");
  const [customerName, setCustomerName] = useState(user?.name ?? "");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderNumber: string;
    totalCents: number;
    whatsappUrl: string;
  } | null>(null);

  if (!isOpen) return null;

  const deliveryFeeCents =
    serviceType === "DELIVERY" &&
    subtotalCents > 0 &&
    subtotalCents < FREE_DELIVERY_THRESHOLD
      ? STANDARD_DELIVERY_FEE
      : 0;
  const totalCents = subtotalCents + deliveryFeeCents;
  const taxIncludedCents = Math.round(totalCents - totalCents / 1.1);

  const effectiveName = customerName.trim() || user?.name || "";

  const liveWhatsappUrl = buildWhatsAppUrl({
    customerName: effectiveName || (locale === "es" ? "Cliente" : "Customer"),
    customerPhone: customerPhone.trim(),
    serviceType,
    deliveryAddress: deliveryAddress.trim(),
    notes: notes.trim(),
    subtotalCents,
    deliveryFeeCents,
    totalCents,
    items: items.map((i) => ({
      nameEs: i.nameEs,
      nameEn: i.nameEn,
      quantity: i.quantity,
      lineTotalCents: i.unitPriceCents * i.quantity,
      modifiers: i.modifiers,
      notes: i.notes,
    })),
    locale,
  });

  async function submitOrder(channel: "ONLINE" | "WHATSAPP") {
    setErrorMsg("");

    if (effectiveName.length < 2) {
      setErrorMsg(t.cart.validationError);
      return;
    }
    if (serviceType === "DELIVERY" && deliveryAddress.trim().length < 5) {
      setErrorMsg(t.cart.validationError);
      return;
    }
    if (
      channel === "ONLINE" &&
      serviceType === "DELIVERY" &&
      customerPhone.trim().length < 6
    ) {
      setErrorMsg(t.cart.validationError);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel,
          serviceType,
          paymentMethod,
          customerName: effectiveName,
          customerPhone: customerPhone.trim(),
          deliveryAddress: deliveryAddress.trim(),
          tableNumber: "",
          notes: notes.trim(),
          items: items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            modifierIds: i.modifiers.map((m) => m.id),
            notes: i.notes,
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(data.error || t.cart.validationError);
        return;
      }

      const orderWhatsappUrl = buildWhatsAppUrl({
        orderNumber: data.order.orderNumber,
        customerName: effectiveName,
        customerPhone: customerPhone.trim(),
        serviceType,
        deliveryAddress: deliveryAddress.trim(),
        notes: notes.trim(),
        subtotalCents: data.order.subtotalCents,
        deliveryFeeCents: data.order.deliveryFeeCents,
        totalCents: data.order.totalCents,
        items: items.map((i) => ({
          nameEs: i.nameEs,
          nameEn: i.nameEn,
          quantity: i.quantity,
          lineTotalCents: i.unitPriceCents * i.quantity,
          modifiers: i.modifiers,
          notes: i.notes,
        })),
        locale,
      });

      setConfirmedOrder({
        orderNumber: data.order.orderNumber,
        totalCents: data.order.totalCents,
        whatsappUrl: orderWhatsappUrl,
      });
      clearCart();

      if (channel === "WHATSAPP") {
        window.open(orderWhatsappUrl, "_blank", "noopener,noreferrer");
      }
    } catch {
      setErrorMsg(t.cart.validationError);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs no-print"
      role="dialog"
      aria-modal="true"
      aria-label={t.cart.title}
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-[#e2d4c5] bg-[#fbf7f2] shadow-2xl dark:border-[#3a2b24] dark:bg-[#16110f]">
        <div className="flex items-center justify-between border-b border-[#e2d4c5] px-5 py-4 dark:border-[#3a2b24]">
          <div className="flex items-center gap-2 font-rustic text-lg font-bold">
            <ShoppingBag className="h-5 w-5 text-[#d94e28]" />
            <span>{t.cart.title}</span>
          </div>
          <button
            type="button"
            data-testid="close-cart-button"
            onClick={() => {
              setConfirmedOrder(null);
              closeCart();
            }}
            className="rounded-lg p-1.5 text-[#665047] hover:bg-[#efe4d6] dark:text-[#bba99a] dark:hover:bg-[#281e1a]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {confirmedOrder ? (
            <div
              data-testid="order-confirmation"
              className="flex flex-col items-center rounded-2xl border border-[#2f855a]/40 bg-[#ecfdf5] p-6 text-center dark:bg-[#13261c]"
            >
              <CheckCircle2 className="h-12 w-12 text-[#1f8b4d]" />
              <h3 className="mt-3 font-rustic text-xl font-bold text-[#14532d] dark:text-[#dcfce7]">
                {t.cart.successTitle}
              </h3>
              <p className="mt-1 text-sm text-[#166534] dark:text-[#bbf7d0]">
                {t.cart.successSubtitle}
              </p>
              <div className="mt-4 w-full rounded-xl bg-white/80 p-3 text-sm dark:bg-[#1a1310]">
                <div className="text-xs uppercase tracking-wider text-[#665047] dark:text-[#bba99a]">
                  {t.cart.orderNumber}
                </div>
                <div
                  data-testid="confirmed-order-number"
                  className="mt-0.5 font-mono text-lg font-bold text-[#d94e28]"
                >
                  {confirmedOrder.orderNumber}
                </div>
                <div className="mt-1 font-semibold">
                  {formatCurrency(confirmedOrder.totalCents, locale)}
                </div>
              </div>
              <a
                href={confirmedOrder.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1f8b4d] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#18723e]"
              >
                <MessageCircle className="h-4 w-4" />
                {t.cart.sendTicketWhatsapp}
              </a>
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  closeCart();
                }}
                className="mt-2 w-full rounded-xl border border-[#e2d4c5] px-4 py-2 text-sm font-medium dark:border-[#3a2b24]"
              >
                {t.cart.newOrder}
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center">
              <ShoppingBag className="h-12 w-12 text-[#c8431f]/40" />
              <p className="mt-3 text-sm text-[#665047] dark:text-[#bba99a]">
                {t.cart.empty}
              </p>
              <button
                type="button"
                onClick={closeCart}
                className="mt-4 rounded-xl bg-[#c8431f] px-4 py-2 text-sm font-semibold text-white"
              >
                {t.cart.browseMenu}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#d9822b]/30 bg-[#f59e0b]/10 px-3 py-2 text-xs font-medium text-[#8a4b08] dark:text-[#fcd34d]">
                🔥 {t.cart.freeDeliveryHint}
              </div>

              <ul className="space-y-3">
                {items.map((item) => (
                  <li
                    key={item.key}
                    className="flex gap-3 rounded-xl border border-[#e2d4c5] bg-white p-3 dark:border-[#3a2b24] dark:bg-[#1e1714]"
                  >
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg">
                      <Image
                        src={item.imageUrl}
                        alt={locale === "es" ? item.nameEs : item.nameEn}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm font-semibold leading-snug">
                          {locale === "es" ? item.nameEs : item.nameEn}
                        </h4>
                        <button
                          type="button"
                          onClick={() => removeItem(item.key)}
                          aria-label="Remove item"
                          className="text-[#8a7064] hover:text-[#c8431f]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      {item.modifiers.length > 0 && (
                        <p className="mt-0.5 text-xs text-[#665047] dark:text-[#bba99a]">
                          {item.modifiers
                            .map((m) => (locale === "es" ? m.nameEs : m.nameEn))
                            .join(" • ")}
                        </p>
                      )}
                      {item.notes && (
                        <p className="mt-0.5 text-xs italic text-[#8a7064]">
                          “{item.notes}”
                        </p>
                      )}
                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-lg border border-[#e2d4c5] dark:border-[#3a2b24]">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.key, item.quantity - 1)
                            }
                            className="p-1 hover:text-[#c8431f]"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="px-2 text-xs font-bold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.key, item.quantity + 1)
                            }
                            className="p-1 hover:text-[#c8431f]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-bold text-[#c8431f] dark:text-[#f59e0b]">
                          {formatCurrency(
                            item.unitPriceCents * item.quantity,
                            locale
                          )}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Checkout Details */}
              <div className="space-y-3 rounded-xl border border-[#e2d4c5] bg-white p-4 dark:border-[#3a2b24] dark:bg-[#1e1714]">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-[#665047] dark:text-[#bba99a]">
                    {t.cart.serviceType}
                  </label>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setServiceType("DELIVERY")}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                        serviceType === "DELIVERY"
                          ? "border-[#c8431f] bg-[#c8431f]/10 text-[#c8431f] dark:text-[#f59e0b]"
                          : "border-[#e2d4c5] dark:border-[#3a2b24]"
                      }`}
                    >
                      {t.cart.delivery}
                    </button>
                    <button
                      type="button"
                      onClick={() => setServiceType("PICKUP")}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                        serviceType === "PICKUP"
                          ? "border-[#c8431f] bg-[#c8431f]/10 text-[#c8431f] dark:text-[#f59e0b]"
                          : "border-[#e2d4c5] dark:border-[#3a2b24]"
                      }`}
                    >
                      {t.cart.pickup}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-[#665047] dark:text-[#bba99a]">
                    {t.cart.paymentMethod}
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) =>
                      setPaymentMethod(e.target.value as PaymentMethod)
                    }
                    className="mt-1 w-full rounded-lg border border-[#e2d4c5] bg-transparent px-3 py-2 text-sm dark:border-[#3a2b24] dark:bg-[#16110f]"
                  >
                    <option value="CASH_ON_DELIVERY">
                      {t.cart.cashOnDelivery}
                    </option>
                    <option value="TRANSFER_QR">{t.cart.transferQr}</option>
                  </select>
                </div>

                <input
                  type="text"
                  data-testid="checkout-name"
                  placeholder={t.cart.customerName}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-lg border border-[#e2d4c5] bg-transparent px-3 py-2 text-sm dark:border-[#3a2b24]"
                />
                <input
                  type="tel"
                  data-testid="checkout-phone"
                  placeholder={t.cart.customerPhone}
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full rounded-lg border border-[#e2d4c5] bg-transparent px-3 py-2 text-sm dark:border-[#3a2b24]"
                />
                {serviceType === "DELIVERY" && (
                  <input
                    type="text"
                    data-testid="checkout-address"
                    placeholder={t.cart.deliveryAddress}
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    className="w-full rounded-lg border border-[#e2d4c5] bg-transparent px-3 py-2 text-sm dark:border-[#3a2b24]"
                  />
                )}
                <textarea
                  rows={2}
                  placeholder={t.cart.notes}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-[#e2d4c5] bg-transparent px-3 py-2 text-sm dark:border-[#3a2b24]"
                />
              </div>

              {errorMsg && (
                <p
                  data-testid="checkout-error"
                  className="rounded-lg bg-red-500/15 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-400"
                >
                  {errorMsg}
                </p>
              )}
            </div>
          )}
        </div>

        {items.length > 0 && !confirmedOrder && (
          <div className="border-t border-[#e2d4c5] bg-white px-5 py-4 dark:border-[#3a2b24] dark:bg-[#1e1714]">
            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-[#665047] dark:text-[#bba99a]">
                <span>{t.cart.subtotal}</span>
                <span>{formatCurrency(subtotalCents, locale)}</span>
              </div>
              <div className="flex justify-between text-[#665047] dark:text-[#bba99a]">
                <span>{t.cart.deliveryFee}</span>
                <span>
                  {deliveryFeeCents === 0
                    ? t.cart.deliveryFree
                    : formatCurrency(deliveryFeeCents, locale)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-[#8a7064]">
                <span>{t.cart.taxIncluded}</span>
                <span>{formatCurrency(taxIncludedCents, locale)}</span>
              </div>
              <div className="flex justify-between pt-2 text-base font-bold">
                <span>{t.cart.total}</span>
                <span
                  data-testid="cart-total"
                  className="text-[#c8431f] dark:text-[#f59e0b]"
                >
                  {formatCurrency(totalCents, locale)}
                </span>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                disabled={submitting}
                data-testid="confirm-online-order"
                onClick={() => submitOrder("ONLINE")}
                className="w-full rounded-xl bg-[#c8431f] px-4 py-2.5 text-sm font-semibold text-white shadow transition hover:bg-[#b23615] disabled:opacity-50"
              >
                {submitting ? t.cart.submitting : t.cart.confirmOrder}
              </button>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  data-testid="send-whatsapp-order"
                  onClick={() => submitOrder("WHATSAPP")}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1f8b4d] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#18723e] disabled:opacity-50"
                >
                  <MessageCircle className="h-4 w-4" />
                  {t.cart.sendWhatsapp}
                </button>
                <a
                  href={liveWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="whatsapp-direct-link"
                  className="text-center text-xs font-medium text-[#1f8b4d] underline dark:text-[#6ee7b7]"
                >
                  wa.me →
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
