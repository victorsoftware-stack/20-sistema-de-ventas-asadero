"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Flame,
  Minus,
  Plus,
  Printer,
  Receipt,
  Store,
  Trash2,
  X,
} from "lucide-react";
import type {
  CategoryRecord,
  ModifierRecord,
  OrderStatus,
  PaymentMethod,
  ProductRecord,
  SelectedModifier,
  ServiceType,
} from "@/db/schema";
import type { OrderWithItems } from "@/services/order-service";
import { useI18n } from "@/i18n/context";
import { formatCurrency, formatDateTime } from "@/lib/format";

interface PosTerminalProps {
  categories: CategoryRecord[];
  products: ProductRecord[];
  modifiers: ModifierRecord[];
  initialOrders: OrderWithItems[];
}

interface PosTicketLine {
  key: string;
  product: ProductRecord;
  quantity: number;
  modifiers: SelectedModifier[];
  notes: string;
}

export function PosTerminal({
  categories,
  products,
  modifiers,
  initialOrders,
}: PosTerminalProps) {
  const { locale, t } = useI18n();
  const [activeTab, setActiveTab] = useState<"pos" | "queue">("pos");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedSauceId, setSelectedSauceId] = useState<string>(
    modifiers.find((m) => m.groupType === "SAUCE")?.id ?? ""
  );
  const [ticketLines, setTicketLines] = useState<PosTicketLine[]>([]);
  const [serviceType, setServiceType] = useState<ServiceType>("DINE_IN");
  const [tableNumber, setTableNumber] = useState("Mesa 1");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");
  const [cashTenderedEur, setCashTenderedEur] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [orders, setOrders] = useState<OrderWithItems[]>(initialOrders);
  const [receiptOrder, setReceiptOrder] = useState<OrderWithItems | null>(null);

  const sauces = useMemo(
    () => modifiers.filter((m) => m.groupType === "SAUCE"),
    [modifiers]
  );

  const visibleProducts = useMemo(() => {
    if (selectedCategory === "all") return products;
    return products.filter((p) => p.categoryId === selectedCategory);
  }, [products, selectedCategory]);

  const subtotalCents = useMemo(() => {
    return ticketLines.reduce((sum, line) => {
      const modSum = line.modifiers.reduce(
        (mAcc, m) => mAcc + m.priceDeltaCents,
        0
      );
      return sum + (line.product.priceCents + modSum) * line.quantity;
    }, 0);
  }, [ticketLines]);

  const deliveryFeeCents =
    serviceType === "DELIVERY" && subtotalCents > 0 && subtotalCents < 5000000
      ? 500000
      : 0;
  const totalCents = subtotalCents + deliveryFeeCents;

  const cashReceivedCents = useMemo(() => {
    const num = Number.parseFloat(cashTenderedEur.replace(",", "."));
    if (!Number.isFinite(num) || num < 0) return null;
    return Math.round(num * 100);
  }, [cashTenderedEur]);

  const changeDueCents =
    paymentMethod === "CASH" && cashReceivedCents !== null
      ? cashReceivedCents - totalCents
      : null;

  function addProductToTicket(product: ProductRecord) {
    const sauce =
      product.allowCustomModifiers && selectedSauceId
        ? sauces.find((s) => s.id === selectedSauceId)
        : undefined;

    const chosenMods: SelectedModifier[] = sauce
      ? [
          {
            id: sauce.id,
            groupType: sauce.groupType,
            nameEs: sauce.nameEs,
            nameEn: sauce.nameEn,
            priceDeltaCents: sauce.priceDeltaCents,
          },
        ]
      : [];

    const key = `${product.id}::${chosenMods.map((m) => m.id).join(",")}`;
    setTicketLines((prev) => {
      const found = prev.find((l) => l.key === key);
      if (found) {
        return prev.map((l) =>
          l.key === key ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [
        ...prev,
        { key, product, quantity: 1, modifiers: chosenMods, notes: "" },
      ];
    });
  }

  function updateLineQty(key: string, nextQty: number) {
    if (nextQty <= 0) {
      setTicketLines((prev) => prev.filter((l) => l.key !== key));
    } else {
      setTicketLines((prev) =>
        prev.map((l) => (l.key === key ? { ...l, quantity: nextQty } : l))
      );
    }
  }

  async function submitPosOrder() {
    setErrorMsg("");
    if (ticketLines.length === 0) return;

    if (
      paymentMethod === "CASH" &&
      cashReceivedCents !== null &&
      cashReceivedCents < totalCents
    ) {
      setErrorMsg(t.pos.insufficientCash);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: "POS",
          serviceType,
          paymentMethod,
          customerName: customerName.trim() || t.pos.customerWalkIn,
          customerPhone: customerPhone.trim(),
          deliveryAddress:
            serviceType === "DELIVERY" ? deliveryAddress.trim() : "",
          tableNumber: serviceType === "DINE_IN" ? tableNumber.trim() : "",
          notes: "",
          cashReceivedCents:
            paymentMethod === "CASH"
              ? (cashReceivedCents ?? totalCents)
              : null,
          items: ticketLines.map((l) => ({
            productId: l.product.id,
            quantity: l.quantity,
            modifierIds: l.modifiers.map((m) => m.id),
            notes: l.notes,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || t.cart.validationError);
        return;
      }

      const created: OrderWithItems = data.order;
      setOrders((prev) => [created, ...prev]);
      setTicketLines([]);
      setCashTenderedEur("");
      setReceiptOrder(created);
    } catch {
      setErrorMsg(t.cart.validationError);
    } finally {
      setSubmitting(false);
    }
  }

  async function updateOrder(
    orderId: string,
    status: OrderStatus,
    paymentStatus?: "PENDING" | "PAID"
  ) {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status,
        ...(paymentStatus ? { paymentStatus } : {}),
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, ...data.order } : o))
      );
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between no-print">
        <div>
          <div className="flex items-center gap-2 text-[#c8431f] dark:text-[#f59e0b]">
            <Store className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-wider">
              {t.brand.name}
            </span>
          </div>
          <h1 className="font-rustic text-2xl font-bold sm:text-3xl">
            {t.pos.title}
          </h1>
          <p className="text-sm text-[#665047] dark:text-[#bba99a]">
            {t.pos.subtitle}
          </p>
        </div>

        <div className="flex rounded-xl border border-[#e2d4c5] bg-white p-1 dark:border-[#3a2b24] dark:bg-[#1e1714]">
          <button
            type="button"
            data-testid="pos-tab-ticket"
            onClick={() => setActiveTab("pos")}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              activeTab === "pos"
                ? "bg-[#c8431f] text-white"
                : "text-[#5c463c] dark:text-[#bba99a]"
            }`}
          >
            {t.pos.newTicket}
          </button>
          <button
            type="button"
            data-testid="pos-tab-queue"
            onClick={() => setActiveTab("queue")}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              activeTab === "queue"
                ? "bg-[#c8431f] text-white"
                : "text-[#5c463c] dark:text-[#bba99a]"
            }`}
          >
            {t.pos.activeQueue} ({orders.filter((o) => o.status !== "DELIVERED" && o.status !== "CANCELLED").length})
          </button>
        </div>
      </div>

      {activeTab === "pos" ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-12 no-print">
          {/* Left: Product Selector */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  selectedCategory === "all"
                    ? "bg-[#c8431f] text-white"
                    : "border border-[#e2d4c5] bg-white dark:border-[#3a2b24] dark:bg-[#1e1714]"
                }`}
              >
                {t.menu.allCategories}
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCategory(c.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    selectedCategory === c.id
                      ? "bg-[#c8431f] text-white"
                      : "border border-[#e2d4c5] bg-white dark:border-[#3a2b24] dark:bg-[#1e1714]"
                  }`}
                >
                  {locale === "es" ? c.nameEs : c.nameEn}
                </button>
              ))}
            </div>

            {/* Active Sauce/Rub Quick Selector */}
            {sauces.length > 0 && (
              <div className="rounded-xl border border-[#e2d4c5] bg-white/85 p-3 dark:border-[#3a2b24] dark:bg-[#1e1714]/85">
                <span className="text-xs font-bold uppercase tracking-wider text-[#665047] dark:text-[#bba99a]">
                  {t.modal.sauces}:
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {sauces.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedSauceId(s.id)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                        selectedSauceId === s.id
                          ? "border-[#c8431f] bg-[#c8431f]/15 text-[#c8431f] dark:text-[#f59e0b]"
                          : "border-[#e2d4c5] dark:border-[#3a2b24]"
                      }`}
                    >
                      {locale === "es" ? s.nameEs : s.nameEn}
                      {s.priceDeltaCents > 0
                        ? ` (+${formatCurrency(s.priceDeltaCents, locale)})`
                        : ""}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {visibleProducts.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  disabled={!product.isAvailable || product.stock <= 0}
                  data-testid={`pos-product-${product.slug}`}
                  onClick={() => addProductToTicket(product)}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[#e2d4c5] bg-white text-left shadow-xs transition hover:border-[#c8431f] active:scale-[0.98] disabled:opacity-45 dark:border-[#3a2b24] dark:bg-[#1e1714]"
                >
                  <div className="relative h-28 w-full">
                    <Image
                      src={product.imageUrl}
                      alt={locale === "es" ? product.nameEs : product.nameEn}
                      fill
                      sizes="220px"
                      className="object-cover"
                    />
                    <span className="absolute bottom-2 right-2 rounded-lg bg-[#14100e]/85 px-2 py-0.5 text-xs font-bold text-[#fcd34d]">
                      {formatCurrency(product.priceCents, locale)}
                    </span>
                  </div>
                  <div className="p-3">
                    <div className="line-clamp-2 text-xs font-bold leading-snug">
                      {locale === "es" ? product.nameEs : product.nameEn}
                    </div>
                    <div className="mt-1 text-[11px] text-[#665047] dark:text-[#bba99a]">
                      {t.admin.stock}: {product.stock}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Right: Active Ticket Builder */}
          <div className="lg:col-span-5">
            <div className="sticky top-20 rounded-2xl border border-[#e2d4c5] bg-white p-5 shadow-lg dark:border-[#3a2b24] dark:bg-[#1e1714]">
              <div className="flex items-center justify-between border-b border-[#efe4d6] pb-3 dark:border-[#3a2b24]">
                <h2 className="flex items-center gap-2 font-rustic text-lg font-bold">
                  <Receipt className="h-5 w-5 text-[#c8431f]" />
                  {t.pos.newTicket}
                </h2>
                {ticketLines.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setTicketLines([])}
                    className="text-xs font-semibold text-red-600 hover:underline dark:text-red-400"
                  >
                    {t.pos.clearTicket}
                  </button>
                )}
              </div>

              {/* Service Mode */}
              <div className="mt-3 grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "DINE_IN", label: t.pos.dineIn },
                    { id: "PICKUP", label: t.pos.pickup },
                    { id: "DELIVERY", label: t.pos.delivery },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setServiceType(mode.id)}
                    className={`rounded-lg border py-2 text-xs font-bold transition ${
                      serviceType === mode.id
                        ? "border-[#c8431f] bg-[#c8431f]/12 text-[#c8431f] dark:text-[#f59e0b]"
                        : "border-[#e2d4c5] dark:border-[#3a2b24]"
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder={t.pos.customerWalkIn}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="rounded-lg border border-[#e2d4c5] bg-transparent px-3 py-2 text-xs dark:border-[#3a2b24]"
                />
                {serviceType === "DINE_IN" ? (
                  <input
                    type="text"
                    placeholder={t.pos.tableNumber}
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    className="rounded-lg border border-[#e2d4c5] bg-transparent px-3 py-2 text-xs dark:border-[#3a2b24]"
                  />
                ) : (
                  <input
                    type="tel"
                    placeholder={t.cart.customerPhone}
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="rounded-lg border border-[#e2d4c5] bg-transparent px-3 py-2 text-xs dark:border-[#3a2b24]"
                  />
                )}
              </div>

              {serviceType === "DELIVERY" && (
                <input
                  type="text"
                  placeholder={t.cart.deliveryAddress}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  className="mt-2 w-full rounded-lg border border-[#e2d4c5] bg-transparent px-3 py-2 text-xs dark:border-[#3a2b24]"
                />
              )}

              {/* Lines */}
              <div className="mt-4 max-h-60 space-y-2 overflow-y-auto pr-1">
                {ticketLines.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#665047] dark:text-[#bba99a]">
                    {t.cart.empty}
                  </p>
                ) : (
                  ticketLines.map((line) => {
                    const unitCents =
                      line.product.priceCents +
                      line.modifiers.reduce((s, m) => s + m.priceDeltaCents, 0);
                    return (
                      <div
                        key={line.key}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#efe4d6] p-2.5 text-xs dark:border-[#3a2b24]"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold truncate">
                            {locale === "es"
                              ? line.product.nameEs
                              : line.product.nameEn}
                          </div>
                          {line.modifiers.length > 0 && (
                            <div className="text-[11px] text-[#665047] dark:text-[#bba99a]">
                              {line.modifiers
                                .map((m) => (locale === "es" ? m.nameEs : m.nameEn))
                                .join(", ")}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateLineQty(line.key, line.quantity - 1)
                            }
                            className="rounded border border-[#e2d4c5] p-1 dark:border-[#3a2b24]"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-5 text-center font-bold">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateLineQty(line.key, line.quantity + 1)
                            }
                            className="rounded border border-[#e2d4c5] p-1 dark:border-[#3a2b24]"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <div className="w-16 text-right font-bold text-[#c8431f] dark:text-[#f59e0b]">
                          {formatCurrency(unitCents * line.quantity, locale)}
                        </div>

                        <button
                          type="button"
                          onClick={() => updateLineQty(line.key, 0)}
                          className="text-[#8a7064] hover:text-red-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Payment & Cash Calculator */}
              <div className="mt-4 space-y-3 border-t border-[#efe4d6] pt-4 dark:border-[#3a2b24]">
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "CASH", label: t.pos.cash },
                      { id: "CARD_POS", label: t.pos.card },
                      { id: "TRANSFER_QR", label: t.pos.transfer },
                    ] as const
                  ).map((pm) => (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setPaymentMethod(pm.id)}
                      className={`rounded-lg border py-2 text-xs font-semibold transition ${
                        paymentMethod === pm.id
                          ? "border-[#c8431f] bg-[#c8431f]/12 text-[#c8431f] dark:text-[#f59e0b]"
                          : "border-[#e2d4c5] dark:border-[#3a2b24]"
                      }`}
                    >
                      {pm.label}
                    </button>
                  ))}
                </div>

                {paymentMethod === "CASH" && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] font-semibold text-[#665047] dark:text-[#bba99a]">
                        {t.pos.cashReceived}
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        data-testid="pos-cash-input"
                        placeholder="0.00"
                        value={cashTenderedEur}
                        onChange={(e) => setCashTenderedEur(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#e2d4c5] bg-transparent px-3 py-1.5 text-sm dark:border-[#3a2b24]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[#665047] dark:text-[#bba99a]">
                        {t.pos.changeDue}
                      </label>
                      <div
                        data-testid="pos-change-due"
                        className={`mt-1 rounded-lg border border-[#e2d4c5] px-3 py-1.5 text-sm font-bold dark:border-[#3a2b24] ${
                          changeDueCents !== null && changeDueCents < 0
                            ? "text-red-500"
                            : "text-emerald-600 dark:text-emerald-400"
                        }`}
                      >
                        {changeDueCents === null
                          ? "$ 0"
                          : formatCurrency(Math.max(0, changeDueCents), locale)}
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between text-lg font-bold">
                  <span>{t.cart.total}</span>
                  <span
                    data-testid="pos-total"
                    className="text-[#c8431f] dark:text-[#f59e0b]"
                  >
                    {formatCurrency(totalCents, locale)}
                  </span>
                </div>

                {errorMsg && (
                  <p className="rounded-lg bg-red-500/15 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-400">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="button"
                  disabled={submitting || ticketLines.length === 0}
                  data-testid="pos-charge-btn"
                  onClick={submitPosOrder}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#c8431f] px-4 py-3 text-sm font-bold text-white shadow transition hover:bg-[#b23615] disabled:opacity-50"
                >
                  <Flame className="h-4 w-4" />
                  {submitting ? t.cart.submitting : t.pos.chargeOrder}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Active Grill Queue */
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3 no-print">
          {orders.map((order) => (
            <article
              key={order.id}
              data-testid={`queue-order-${order.orderNumber}`}
              className="flex flex-col rounded-2xl border border-[#e2d4c5] bg-white p-4 shadow-xs dark:border-[#3a2b24] dark:bg-[#1e1714]"
            >
              <div className="flex items-start justify-between gap-2 border-b border-[#efe4d6] pb-3 dark:border-[#3a2b24]">
                <div>
                  <div className="font-mono text-sm font-bold text-[#c8431f] dark:text-[#f59e0b]">
                    {order.orderNumber}
                  </div>
                  <div className="text-xs text-[#665047] dark:text-[#bba99a]">
                    {order.customerName} •{" "}
                    {order.tableNumber || order.serviceType}
                  </div>
                </div>
                <span className="rounded-full bg-[#f3eae0] px-2.5 py-1 text-xs font-bold dark:bg-[#281e1a]">
                  {t.orders.status[order.status]}
                </span>
              </div>

              <ul className="my-3 flex-1 space-y-1 text-xs">
                {order.items.map((item) => (
                  <li key={item.id}>
                    <strong>{item.quantity}x</strong>{" "}
                    {locale === "es" ? item.productNameEs : item.productNameEn}
                  </li>
                ))}
              </ul>

              <div className="flex items-center justify-between border-t border-[#efe4d6] pt-3 text-xs dark:border-[#3a2b24]">
                <span className="font-bold">
                  {formatCurrency(order.totalCents, locale)} (
                  {order.paymentStatus})
                </span>
                <button
                  type="button"
                  onClick={() => setReceiptOrder(order)}
                  className="inline-flex items-center gap-1 font-semibold text-[#c8431f] hover:underline dark:text-[#f59e0b]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  {t.pos.printTicket}
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {order.status === "PENDING" && (
                  <button
                    type="button"
                    onClick={() => updateOrder(order.id, "GRILLING")}
                    className="rounded-lg bg-[#d94e28] px-2.5 py-1 text-xs font-semibold text-white"
                  >
                    {t.pos.markGrilling}
                  </button>
                )}
                {(order.status === "PENDING" || order.status === "GRILLING") && (
                  <button
                    type="button"
                    onClick={() => updateOrder(order.id, "READY")}
                    className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                  >
                    {t.pos.markReady}
                  </button>
                )}
                {order.status === "READY" && (
                  <button
                    type="button"
                    onClick={() =>
                      updateOrder(order.id, "DELIVERED", "PAID")
                    }
                    className="rounded-lg bg-stone-700 px-2.5 py-1 text-xs font-semibold text-white"
                  >
                    {t.pos.markDelivered}
                  </button>
                )}
                {order.paymentStatus === "PENDING" &&
                  order.status !== "CANCELLED" && (
                    <button
                      type="button"
                      onClick={() =>
                        updateOrder(order.id, order.status, "PAID")
                      }
                      className="rounded-lg border border-emerald-600 px-2.5 py-1 text-xs font-semibold text-emerald-600"
                    >
                      {t.pos.markPaid}
                    </button>
                  )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Printable Receipt Modal */}
      {receiptOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-[#1a120e] shadow-2xl">
            <div className="flex items-center justify-between no-print">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                {t.pos.ticketReceipt}
              </span>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="rounded p-1 hover:bg-stone-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 border-b border-dashed border-stone-300 pb-3 text-center">
              <h3 className="font-rustic text-xl font-bold">{t.brand.name}</h3>
              <p className="text-xs text-stone-600">{t.brand.address}</p>
              <p className="mt-1 font-mono text-sm font-bold">
                {receiptOrder.orderNumber}
              </p>
              <p className="text-[11px] text-stone-500">
                {formatDateTime(receiptOrder.createdAt, locale)}
              </p>
            </div>

            <div className="my-3 space-y-1.5 text-xs">
              {receiptOrder.items.map((item) => (
                <div key={item.id} className="flex justify-between gap-2">
                  <span>
                    {item.quantity}x{" "}
                    {locale === "es" ? item.productNameEs : item.productNameEn}
                  </span>
                  <span className="font-semibold">
                    {formatCurrency(item.lineTotalCents, locale)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1 border-t border-dashed border-stone-300 pt-3 text-xs">
              <div className="flex justify-between">
                <span>{t.cart.taxIncluded}</span>
                <span>{formatCurrency(receiptOrder.taxCents, locale)}</span>
              </div>
              <div className="flex justify-between text-base font-bold">
                <span>{t.cart.total}</span>
                <span>{formatCurrency(receiptOrder.totalCents, locale)}</span>
              </div>
              {receiptOrder.cashReceivedCents !== null && (
                <>
                  <div className="flex justify-between">
                    <span>{t.pos.cashReceived}</span>
                    <span>
                      {formatCurrency(receiptOrder.cashReceivedCents, locale)}
                    </span>
                  </div>
                  <div className="flex justify-between font-semibold">
                    <span>{t.pos.changeDue}</span>
                    <span>
                      {formatCurrency(receiptOrder.changeDueCents ?? 0, locale)}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="mt-5 flex gap-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#c8431f] px-4 py-2.5 text-sm font-bold text-white"
              >
                <Printer className="h-4 w-4" />
                {t.pos.printTicket}
              </button>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-medium"
              >
                {t.modal.cancel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
