"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import {
  Clock,
  Flame,
  MessageCircle,
  Plus,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import type {
  CategoryRecord,
  ModifierRecord,
  ProductRecord,
} from "@/db/schema";
import { useI18n } from "@/i18n/context";
import { formatCurrency } from "@/lib/format";
import { useCart } from "@/components/providers/cart-provider";
import { sanitizeWhatsAppNumber } from "@/lib/whatsapp";
import { CustomizeModal } from "./customize-modal";

interface StorefrontViewProps {
  categories: CategoryRecord[];
  products: ProductRecord[];
  modifiers: ModifierRecord[];
}

export function StorefrontView({
  categories,
  products,
  modifiers,
}: StorefrontViewProps) {
  const { locale, t } = useI18n();
  const { addItem } = useCart();

  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [priceFilter, setPriceFilter] = useState<
    "all" | "under10" | "10to20" | "over20"
  >("all");
  const [onlyFeatured, setOnlyFeatured] = useState(false);
  const [customizingProduct, setCustomizingProduct] =
    useState<ProductRecord | null>(null);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== "all" && p.categoryId !== selectedCategory) {
        return false;
      }
      if (onlyFeatured && !p.isFeatured) {
        return false;
      }
      if (priceFilter === "under10" && p.priceCents > 1500000) return false;
      if (
        priceFilter === "10to20" &&
        (p.priceCents < 1500000 || p.priceCents > 3500000)
      ) {
        return false;
      }
      if (priceFilter === "over20" && p.priceCents <= 3500000) return false;

      if (q) {
        const text =
          `${p.nameEs} ${p.nameEn} ${p.descriptionEs} ${p.descriptionEn}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [products, selectedCategory, onlyFeatured, priceFilter, searchQuery]);

  const rawPhone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "34600123456";
  const heroWhatsappUrl = `https://wa.me/${sanitizeWhatsAppNumber(rawPhone)}?text=${encodeURIComponent(
    locale === "es"
      ? "🔥 Hola Biti Asadero, quiero hacer un pedido de pollo asado al carbón."
      : "🔥 Hi Biti Asadero, I'd like to place a charcoal roasted chicken order."
  )}`;

  function getBadgeLabel(badge: string | null): string | null {
    if (!badge) return null;
    const dict = t.menu.badges as Record<string, string>;
    return dict[badge] ?? badge;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[#3a2b24]/40 bg-[#1a120f] text-[#f7efe5] shadow-2xl">
        <div className="absolute inset-0">
          <Image
            src="/images/bg/grill-fire.jpg"
            alt="Biti Asadero Charcoal Grill"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#140e0c]/95 via-[#1a120f]/82 to-[#140e0c]/55" />
        </div>

        <div className="relative z-10 grid items-center gap-8 px-6 py-12 sm:px-10 sm:py-16 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f59e0b]/40 bg-[#d94e28]/20 px-3.5 py-1 text-xs font-semibold tracking-wide text-[#fcd34d]">
              <Flame className="h-3.5 w-3.5 text-[#f59e0b]" />
              {t.hero.badge}
            </span>
            <h1 className="mt-4 font-rustic text-3xl font-bold leading-tight sm:text-5xl">
              {t.brand.name}:{" "}
              <span className="text-[#f59e0b]">{t.brand.tagline}</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#e6d8ca] sm:text-base">
              {t.brand.subtitle}
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="#menu-section"
                className="inline-flex items-center gap-2 rounded-xl bg-[#d94e28] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#d94e28]/30 transition hover:bg-[#c03e1b]"
              >
                <Flame className="h-4 w-4" />
                {t.hero.ctaMenu}
              </a>
              <a
                href={heroWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-[#25d366]/50 bg-[#1f8b4d]/90 px-5 py-3 text-sm font-bold text-white transition hover:bg-[#18723e]"
              >
                <MessageCircle className="h-4 w-4" />
                {t.hero.ctaWhatsapp}
              </a>
            </div>

            <div className="mt-8 flex flex-wrap gap-4 text-xs font-medium text-[#e6d8ca]/90">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#f59e0b]" />
                {t.hero.highlight1}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#f59e0b]" />
                {t.hero.highlight2}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#f59e0b]" />
                {t.hero.highlight3}
              </span>
            </div>
          </div>

          <div className="hidden lg:col-span-5 lg:flex justify-end">
            <div className="relative h-72 w-72 overflow-hidden rounded-3xl border-2 border-[#f59e0b]/40 shadow-2xl rotate-2">
              <Image
                src="/images/menu/grilled-breast.jpg"
                alt="Pollo al Espiedo Biti Asadero"
                fill
                sizes="300px"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Menu Section */}
      <section id="menu-section" className="mt-10">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="font-rustic text-2xl font-bold sm:text-3xl">
              {t.menu.title}
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-[#665047] dark:text-[#bba99a]">
              {t.menu.subtitle}
            </p>
          </div>
        </div>

        {/* Search + Price + Featured Filter Bar */}
        <div className="mt-6 grid gap-3 rounded-2xl border border-[#e2d4c5] bg-white/85 p-4 shadow-xs backdrop-blur-xs dark:border-[#3a2b24] dark:bg-[#1e1714]/85 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a7064]" />
            <input
              type="search"
              data-testid="menu-search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.menu.searchPlaceholder}
              className="w-full rounded-xl border border-[#e2d4c5] bg-[#fbf7f2] py-2.5 pl-9 pr-3 text-sm focus:border-[#c8431f] focus:outline-none dark:border-[#3a2b24] dark:bg-[#14100e]"
            />
          </div>

          <div className="md:col-span-4">
            <select
              data-testid="price-filter"
              value={priceFilter}
              onChange={(e) =>
                setPriceFilter(
                  e.target.value as "all" | "under10" | "10to20" | "over20"
                )
              }
              className="w-full rounded-xl border border-[#e2d4c5] bg-[#fbf7f2] px-3 py-2.5 text-sm focus:border-[#c8431f] focus:outline-none dark:border-[#3a2b24] dark:bg-[#14100e]"
            >
              <option value="all">{t.menu.priceAll}</option>
              <option value="under10">{t.menu.priceUnder10}</option>
              <option value="10to20">{t.menu.price10to20}</option>
              <option value="over20">{t.menu.priceOver20}</option>
            </select>
          </div>

          <div className="md:col-span-3 flex items-center">
            <button
              type="button"
              onClick={() => setOnlyFeatured((prev) => !prev)}
              className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                onlyFeatured
                  ? "border-[#c8431f] bg-[#c8431f] text-white"
                  : "border-[#e2d4c5] bg-[#fbf7f2] text-[#4a372f] dark:border-[#3a2b24] dark:bg-[#14100e] dark:text-[#e6d8ca]"
              }`}
            >
              <Sparkles className="h-4 w-4" />
              {t.menu.onlyFeatured}
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div
          className="mt-4 flex flex-wrap gap-2"
          role="tablist"
          aria-label="Menu categories"
        >
          <button
            type="button"
            data-testid="category-all"
            onClick={() => setSelectedCategory("all")}
            className={`rounded-full px-4 py-2 text-xs font-bold transition sm:text-sm ${
              selectedCategory === "all"
                ? "bg-[#c8431f] text-white shadow-sm"
                : "border border-[#e2d4c5] bg-white text-[#4a372f] hover:border-[#c8431f] dark:border-[#3a2b24] dark:bg-[#1e1714] dark:text-[#e6d8ca]"
            }`}
          >
            {t.menu.allCategories}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              data-testid={`category-${cat.slug}`}
              onClick={() => setSelectedCategory(cat.id)}
              className={`rounded-full px-4 py-2 text-xs font-bold transition sm:text-sm ${
                selectedCategory === cat.id
                  ? "bg-[#c8431f] text-white shadow-sm"
                  : "border border-[#e2d4c5] bg-white text-[#4a372f] hover:border-[#c8431f] dark:border-[#3a2b24] dark:bg-[#1e1714] dark:text-[#e6d8ca]"
              }`}
            >
              {locale === "es" ? cat.nameEs : cat.nameEn}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-[#e2d4c5] bg-white/70 p-10 text-center dark:border-[#3a2b24] dark:bg-[#1e1714]/70">
            <h3 className="font-rustic text-lg font-bold">{t.menu.emptyTitle}</h3>
            <p className="mt-1 text-sm text-[#665047] dark:text-[#bba99a]">
              {t.menu.emptyDesc}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all");
                setSearchQuery("");
                setPriceFilter("all");
                setOnlyFeatured(false);
              }}
              className="mt-4 rounded-xl bg-[#c8431f] px-4 py-2 text-sm font-semibold text-white"
            >
              {t.menu.resetFilters}
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product) => {
              const badgeText = getBadgeLabel(product.badge);
              const soldOut = product.stock <= 0;

              return (
                <article
                  key={product.id}
                  data-testid={`product-card-${product.slug}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#e2d4c5] bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-[#c8431f]/60 hover:shadow-lg dark:border-[#3a2b24] dark:bg-[#1e1714]"
                >
                  <div className="relative h-52 w-full overflow-hidden bg-[#281e1a]">
                    <Image
                      src={product.imageUrl}
                      alt={locale === "es" ? product.nameEs : product.nameEn}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="object-cover transition duration-300 group-hover:scale-105"
                    />
                    {badgeText && (
                      <span className="absolute left-3 top-3 rounded-full bg-[#1a120f]/85 px-3 py-1 text-xs font-bold text-[#fcd34d] backdrop-blur-xs">
                        {badgeText}
                      </span>
                    )}
                    <span className="absolute bottom-3 right-3 rounded-xl bg-[#1a120f]/90 px-3 py-1 text-sm font-bold text-white shadow">
                      {formatCurrency(product.priceCents, locale)}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="font-rustic text-lg font-bold leading-snug text-[#211510] dark:text-[#f7efe5]">
                      {locale === "es" ? product.nameEs : product.nameEn}
                    </h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-[#665047] dark:text-[#bba99a]">
                      {locale === "es"
                        ? product.descriptionEs
                        : product.descriptionEn}
                    </p>

                    <div className="mt-4 flex items-center justify-between border-t border-[#efe4d6] pt-3 text-xs text-[#665047] dark:border-[#3a2b24] dark:text-[#bba99a]">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-[#d94e28]" />
                        {product.servings} {t.menu.servings}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-[#d9822b]" />
                        {product.prepMinutes} {t.menu.prepTime}
                      </span>
                      <span>
                        {product.stock} {t.menu.stockLeft}
                      </span>
                    </div>

                    <div className="mt-4 flex gap-2">
                      {product.allowCustomModifiers ? (
                        <>
                          <button
                            type="button"
                            disabled={soldOut}
                            data-testid={`customize-btn-${product.slug}`}
                            onClick={() => setCustomizingProduct(product)}
                            className="flex-1 rounded-xl bg-[#c8431f] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#b23615] disabled:opacity-50"
                          >
                            {soldOut ? t.menu.outOfStock : t.menu.customize}
                          </button>
                          <button
                            type="button"
                            disabled={soldOut}
                            data-testid={`quick-add-${product.slug}`}
                            onClick={() => addItem(product, 1, [], "")}
                            title={t.menu.quickAdd}
                            className="inline-flex items-center justify-center rounded-xl border border-[#e2d4c5] px-3 py-2.5 text-[#c8431f] transition hover:bg-[#c8431f]/10 dark:border-[#3a2b24] dark:text-[#f59e0b]"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={soldOut}
                          data-testid={`quick-add-${product.slug}`}
                          onClick={() => addItem(product, 1, [], "")}
                          className="w-full rounded-xl bg-[#c8431f] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#b23615] disabled:opacity-50"
                        >
                          {soldOut ? t.menu.outOfStock : t.menu.quickAdd}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {customizingProduct && (
        <CustomizeModal
          product={customizingProduct}
          modifiers={modifiers}
          onClose={() => setCustomizingProduct(null)}
        />
      )}
    </div>
  );
}
