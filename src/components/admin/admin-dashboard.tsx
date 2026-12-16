"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import {
  BarChart3,
  Edit3,
  Flame,
  Package,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import type {
  CategoryRecord,
  OrderStatus,
  ProductRecord,
  UserRole,
} from "@/db/schema";
import type { OrderWithItems } from "@/services/order-service";
import type { SafeUserView } from "@/services/auth-service";
import { useI18n } from "@/i18n/context";
import { formatCurrency, formatDateTime } from "@/lib/format";

const PRESET_IMAGES = [
  "/images/menu/grilled-breast.jpg",
  "/images/menu/whole-chicken.jpg",
  "/images/menu/sliced-breast.jpg",
  "/images/menu/half-chicken.jpg",
  "/images/menu/quarter-chicken.jpg",
  "/images/menu/charcoal-wings.jpg",
  "/images/menu/family-combo.jpg",
  "/images/menu/crispy-fries.jpg",
  "/images/menu/roasted-potatoes.jpg",
  "/images/menu/lemonade-jar.jpg",
  "/images/menu/citrus-drink.jpg",
];

interface AdminDashboardProps {
  categories: CategoryRecord[];
  initialProducts: ProductRecord[];
  initialOrders: OrderWithItems[];
  initialUsers: SafeUserView[];
  currentAdminId: string;
}

export function AdminDashboard({
  categories,
  initialProducts,
  initialOrders,
  initialUsers,
  currentAdminId,
}: AdminDashboardProps) {
  const { locale, t } = useI18n();
  const [tab, setTab] = useState<"overview" | "products" | "orders" | "users">(
    "overview"
  );
  const [products, setProducts] = useState<ProductRecord[]>(initialProducts);
  const [orders, setOrders] = useState<OrderWithItems[]>(initialOrders);
  const [usersList, setUsersList] = useState<SafeUserView[]>(initialUsers);

  const [editingProduct, setEditingProduct] = useState<ProductRecord | null>(
    null
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [formState, setFormState] = useState({
    categoryId: categories[0]?.id ?? "",
    slug: "",
    nameEs: "",
    nameEn: "",
    descriptionEs: "",
    descriptionEn: "",
    priceCents: 1200,
    imageUrl: PRESET_IMAGES[0],
    cutType: "WHOLE_CHICKEN",
    prepMinutes: 20,
    servings: 2,
    stock: 30,
    isAvailable: true,
    isFeatured: false,
    allowCustomModifiers: true,
  });

  const totalRevenueCents = orders
    .filter((o) => o.status !== "CANCELLED")
    .reduce((sum, o) => sum + o.totalCents, 0);
  const activeOrdersCount = orders.filter(
    (o) => o.status === "PENDING" || o.status === "GRILLING" || o.status === "READY"
  ).length;
  const availableProductsCount = products.filter((p) => p.isAvailable).length;

  function openCreateModal() {
    setEditingProduct(null);
    setFormError("");
    setFormState({
      categoryId: categories[0]?.id ?? "",
      slug: "",
      nameEs: "",
      nameEn: "",
      descriptionEs: "",
      descriptionEn: "",
      priceCents: 1290,
      imageUrl: PRESET_IMAGES[0],
      cutType: "WHOLE_CHICKEN",
      prepMinutes: 20,
      servings: 2,
      stock: 30,
      isAvailable: true,
      isFeatured: false,
      allowCustomModifiers: true,
    });
    setModalOpen(true);
  }

  function openEditModal(product: ProductRecord) {
    setEditingProduct(product);
    setFormError("");
    setFormState({
      categoryId: product.categoryId,
      slug: product.slug,
      nameEs: product.nameEs,
      nameEn: product.nameEn,
      descriptionEs: product.descriptionEs,
      descriptionEn: product.descriptionEn,
      priceCents: product.priceCents,
      imageUrl: product.imageUrl,
      cutType: product.cutType,
      prepMinutes: product.prepMinutes,
      servings: product.servings,
      stock: product.stock,
      isAvailable: product.isAvailable,
      isFeatured: product.isFeatured,
      allowCustomModifiers: product.allowCustomModifiers,
    });
    setModalOpen(true);
  }

  async function saveProduct(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    setSaving(true);

    try {
      const url = editingProduct
        ? `/api/admin/products/${editingProduct.id}`
        : "/api/admin/products";
      const method = editingProduct ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formState),
      });

      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || t.cart.validationError);
        return;
      }

      if (editingProduct) {
        setProducts((prev) =>
          prev.map((p) => (p.id === editingProduct.id ? data.product : p))
        );
      } else {
        setProducts((prev) => [data.product, ...prev]);
      }
      setModalOpen(false);
    } catch {
      setFormError(t.cart.validationError);
    } finally {
      setSaving(false);
    }
  }

  async function toggleAvailability(product: ProductRecord) {
    const res = await fetch(`/api/admin/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAvailable: !product.isAvailable }),
    });
    if (res.ok) {
      const data = await res.json();
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? data.product : p))
      );
    }
  }

  async function removeProduct(id: string) {
    if (!window.confirm(t.admin.confirmDelete)) return;
    const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
    }
  }

  async function updateUserRole(userId: string, role: UserRole) {
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    if (res.ok) {
      const data = await res.json();
      setUsersList((prev) =>
        prev.map((u) => (u.id === userId ? data.user : u))
      );
    }
  }

  async function updateOrderStatus(orderId: string, status: OrderStatus) {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-[#c8431f] dark:text-[#f59e0b]">
            <ShieldCheck className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-wider">
              {t.brand.name}
            </span>
          </div>
          <h1 className="font-rustic text-2xl font-bold sm:text-3xl">
            {t.admin.title}
          </h1>
          <p className="text-sm text-[#665047] dark:text-[#bba99a]">
            {t.admin.subtitle}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {(
          [
            { id: "overview", label: t.admin.tabOverview, icon: BarChart3 },
            { id: "products", label: t.admin.tabProducts, icon: Package },
            { id: "orders", label: t.admin.tabOrders, icon: Flame },
            { id: "users", label: t.admin.tabUsers, icon: Users },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`admin-tab-${item.id}`}
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                tab === item.id
                  ? "bg-[#c8431f] text-white shadow"
                  : "border border-[#e2d4c5] bg-white text-[#4a372f] dark:border-[#3a2b24] dark:bg-[#1e1714] dark:text-[#e6d8ca]"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === "overview" && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#e2d4c5] bg-white p-5 dark:border-[#3a2b24] dark:bg-[#1e1714]">
              <div className="text-xs font-semibold uppercase text-[#665047] dark:text-[#bba99a]">
                {t.admin.kpiSales}
              </div>
              <div className="mt-2 font-rustic text-2xl font-bold text-[#c8431f] dark:text-[#f59e0b]">
                {formatCurrency(totalRevenueCents, locale)}
              </div>
            </div>
            <div className="rounded-2xl border border-[#e2d4c5] bg-white p-5 dark:border-[#3a2b24] dark:bg-[#1e1714]">
              <div className="text-xs font-semibold uppercase text-[#665047] dark:text-[#bba99a]">
                {t.admin.kpiOrders}
              </div>
              <div className="mt-2 font-rustic text-2xl font-bold">
                {orders.length}
              </div>
            </div>
            <div className="rounded-2xl border border-[#e2d4c5] bg-white p-5 dark:border-[#3a2b24] dark:bg-[#1e1714]">
              <div className="text-xs font-semibold uppercase text-[#665047] dark:text-[#bba99a]">
                {t.admin.kpiActive}
              </div>
              <div className="mt-2 font-rustic text-2xl font-bold">
                {activeOrdersCount}
              </div>
            </div>
            <div className="rounded-2xl border border-[#e2d4c5] bg-white p-5 dark:border-[#3a2b24] dark:bg-[#1e1714]">
              <div className="text-xs font-semibold uppercase text-[#665047] dark:text-[#bba99a]">
                {t.admin.kpiProducts}
              </div>
              <div className="mt-2 font-rustic text-2xl font-bold">
                {availableProductsCount} / {products.length}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "products" && (
        <div className="mt-6 space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              data-testid="admin-new-product"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-xl bg-[#c8431f] px-4 py-2.5 text-sm font-bold text-white shadow hover:bg-[#b23615]"
            >
              <Plus className="h-4 w-4" />
              {t.admin.newProduct}
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <div
                key={product.id}
                className="flex flex-col rounded-2xl border border-[#e2d4c5] bg-white p-4 dark:border-[#3a2b24] dark:bg-[#1e1714]"
              >
                <div className="flex items-center gap-3">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl">
                    <Image
                      src={product.imageUrl}
                      alt={locale === "es" ? product.nameEs : product.nameEn}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-bold">
                      {locale === "es" ? product.nameEs : product.nameEn}
                    </h3>
                    <div className="mt-0.5 text-xs font-semibold text-[#c8431f] dark:text-[#f59e0b]">
                      {formatCurrency(product.priceCents, locale)} •{" "}
                      {t.admin.stock}: {product.stock}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#efe4d6] pt-3 dark:border-[#3a2b24]">
                  <button
                    type="button"
                    onClick={() => toggleAvailability(product)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                      product.isAvailable
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "bg-stone-500/20 text-stone-600 dark:text-stone-400"
                    }`}
                  >
                    {product.isAvailable
                      ? t.admin.available
                      : t.admin.unavailable}
                  </button>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(product)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#e2d4c5] px-2.5 py-1 text-xs font-semibold dark:border-[#3a2b24]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeProduct(product.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-400/40 px-2.5 py-1 text-xs font-semibold text-red-600 dark:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "orders" && (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-[#e2d4c5] bg-white dark:border-[#3a2b24] dark:bg-[#1e1714]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#e2d4c5] bg-[#f3eae0]/60 text-xs uppercase dark:border-[#3a2b24] dark:bg-[#281e1a]">
              <tr>
                <th className="px-4 py-3">{t.cart.orderNumber}</th>
                <th className="px-4 py-3">{t.cart.customerName}</th>
                <th className="px-4 py-3">Canal</th>
                <th className="px-4 py-3">{t.cart.total}</th>
                <th className="px-4 py-3">{t.admin.userStatus}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe4d6] dark:divide-[#3a2b24]">
              {orders.map((order) => (
                <tr key={order.id}>
                  <td className="px-4 py-3 font-mono font-bold">
                    {order.orderNumber}
                    <div className="text-[11px] font-normal text-[#665047] dark:text-[#bba99a]">
                      {formatDateTime(order.createdAt, locale)}
                    </div>
                  </td>
                  <td className="px-4 py-3">{order.customerName}</td>
                  <td className="px-4 py-3 text-xs">
                    {t.orders.channel[order.channel]}
                  </td>
                  <td className="px-4 py-3 font-bold text-[#c8431f] dark:text-[#f59e0b]">
                    {formatCurrency(order.totalCents, locale)}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={order.status}
                      onChange={(e) =>
                        updateOrderStatus(order.id, e.target.value as OrderStatus)
                      }
                      className="rounded-lg border border-[#e2d4c5] bg-transparent px-2 py-1 text-xs dark:border-[#3a2b24] dark:bg-[#14100e]"
                    >
                      {(
                        [
                          "PENDING",
                          "GRILLING",
                          "READY",
                          "DELIVERED",
                          "CANCELLED",
                        ] as const
                      ).map((st) => (
                        <option key={st} value={st}>
                          {t.orders.status[st]}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "users" && (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-[#e2d4c5] bg-white dark:border-[#3a2b24] dark:bg-[#1e1714]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#e2d4c5] bg-[#f3eae0]/60 text-xs uppercase dark:border-[#3a2b24] dark:bg-[#281e1a]">
              <tr>
                <th className="px-4 py-3">{t.auth.name}</th>
                <th className="px-4 py-3">{t.auth.email}</th>
                <th className="px-4 py-3">{t.admin.userRole}</th>
                <th className="px-4 py-3">{t.admin.userStatus}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe4d6] dark:divide-[#3a2b24]">
              {usersList.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-medium">{u.name}</td>
                  <td className="px-4 py-3 text-xs">{u.email}</td>
                  <td className="px-4 py-3">
                    <select
                      disabled={u.id === currentAdminId}
                      value={u.role}
                      onChange={(e) =>
                        updateUserRole(u.id, e.target.value as UserRole)
                      }
                      className="rounded-lg border border-[#e2d4c5] bg-transparent px-2 py-1 text-xs disabled:opacity-50 dark:border-[#3a2b24] dark:bg-[#14100e]"
                    >
                      <option value="CUSTOMER">CUSTOMER</option>
                      <option value="CASHIER">CASHIER</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {u.isActive ? t.admin.active : t.admin.inactive}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Product Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={saveProduct}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#e2d4c5] bg-[#fbf7f2] p-6 shadow-2xl dark:border-[#3a2b24] dark:bg-[#1a1310]"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-rustic text-xl font-bold">
                {editingProduct ? t.admin.editProduct : t.admin.newProduct}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 hover:bg-[#efe4d6] dark:hover:bg-[#281e1a]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <select
                value={formState.categoryId}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, categoryId: e.target.value }))
                }
                className="w-full rounded-xl border border-[#e2d4c5] bg-white px-3 py-2 dark:border-[#3a2b24] dark:bg-[#14100e]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {locale === "es" ? c.nameEs : c.nameEn}
                  </option>
                ))}
              </select>

              <input
                type="text"
                required
                placeholder="Slug (ej. medio-pollo-bbq)"
                value={formState.slug}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, slug: e.target.value }))
                }
                className="w-full rounded-xl border border-[#e2d4c5] bg-white px-3 py-2 dark:border-[#3a2b24] dark:bg-[#14100e]"
              />

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Nombre (ES)"
                  value={formState.nameEs}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, nameEs: e.target.value }))
                  }
                  className="rounded-xl border border-[#e2d4c5] bg-white px-3 py-2 dark:border-[#3a2b24] dark:bg-[#14100e]"
                />
                <input
                  type="text"
                  required
                  placeholder="Name (EN)"
                  value={formState.nameEn}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, nameEn: e.target.value }))
                  }
                  className="rounded-xl border border-[#e2d4c5] bg-white px-3 py-2 dark:border-[#3a2b24] dark:bg-[#14100e]"
                />
              </div>

              <textarea
                required
                rows={2}
                placeholder="Descripción (ES)"
                value={formState.descriptionEs}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, descriptionEs: e.target.value }))
                }
                className="w-full rounded-xl border border-[#e2d4c5] bg-white px-3 py-2 dark:border-[#3a2b24] dark:bg-[#14100e]"
              />
              <textarea
                required
                rows={2}
                placeholder="Description (EN)"
                value={formState.descriptionEn}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, descriptionEn: e.target.value }))
                }
                className="w-full rounded-xl border border-[#e2d4c5] bg-white px-3 py-2 dark:border-[#3a2b24] dark:bg-[#14100e]"
              />

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-semibold">
                    {t.admin.price}
                  </label>
                  <input
                    type="number"
                    required
                    min={50}
                    value={formState.priceCents}
                    onChange={(e) =>
                      setFormState((s) => ({
                        ...s,
                        priceCents: Number(e.target.value),
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-[#e2d4c5] bg-white px-3 py-2 dark:border-[#3a2b24] dark:bg-[#14100e]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold">
                    {t.admin.stock}
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={formState.stock}
                    onChange={(e) =>
                      setFormState((s) => ({
                        ...s,
                        stock: Number(e.target.value),
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-[#e2d4c5] bg-white px-3 py-2 dark:border-[#3a2b24] dark:bg-[#14100e]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold">
                  {t.admin.imageUrl}
                </label>
                <select
                  value={formState.imageUrl}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, imageUrl: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#e2d4c5] bg-white px-3 py-2 dark:border-[#3a2b24] dark:bg-[#14100e]"
                >
                  {PRESET_IMAGES.map((img) => (
                    <option key={img} value={img}>
                      {img}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {formError && (
              <p className="mt-3 rounded-lg bg-red-500/15 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-400">
                {formError}
              </p>
            )}

            <div className="mt-5 flex gap-2">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 rounded-xl bg-[#c8431f] px-4 py-2.5 text-sm font-bold text-white"
              >
                {t.admin.saveProduct}
              </button>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-[#e2d4c5] px-4 py-2.5 text-sm font-medium dark:border-[#3a2b24]"
              >
                {t.modal.cancel}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
