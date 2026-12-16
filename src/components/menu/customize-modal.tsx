"use client";

import Image from "next/image";
import { useState } from "react";
import { Check, Minus, Plus, X } from "lucide-react";
import type {
  ModifierRecord,
  ProductRecord,
  SelectedModifier,
} from "@/db/schema";
import { useI18n } from "@/i18n/context";
import { formatCurrency } from "@/lib/format";
import { useCart } from "@/components/providers/cart-provider";

interface CustomizeModalProps {
  product: ProductRecord;
  modifiers: ModifierRecord[];
  onClose: () => void;
}

export function CustomizeModal({
  product,
  modifiers,
  onClose,
}: CustomizeModalProps) {
  const { locale, t } = useI18n();
  const { addItem } = useCart();

  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => {
    const firstSauce = modifiers.find((m) => m.groupType === "SAUCE");
    return firstSauce ? new Set([firstSauce.id]) : new Set();
  });
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");

  const sauces = modifiers.filter((m) => m.groupType === "SAUCE");
  const sides = modifiers.filter((m) => m.groupType === "SIDE");
  const extras = modifiers.filter((m) => m.groupType === "EXTRA");

  function toggleModifier(mod: ModifierRecord) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (mod.groupType === "SAUCE") {
        for (const s of sauces) {
          next.delete(s.id);
        }
        next.add(mod.id);
      } else if (next.has(mod.id)) {
        next.delete(mod.id);
      } else {
        next.add(mod.id);
      }
      return next;
    });
  }

  const chosenModifiers: SelectedModifier[] = modifiers
    .filter((m) => selectedIds.has(m.id))
    .map((m) => ({
      id: m.id,
      groupType: m.groupType,
      nameEs: m.nameEs,
      nameEn: m.nameEn,
      priceDeltaCents: m.priceDeltaCents,
    }));

  const unitCents =
    product.priceCents +
    chosenModifiers.reduce((acc, m) => acc + m.priceDeltaCents, 0);

  function handleConfirm() {
    addItem(product, quantity, chosenModifiers, notes);
    onClose();
  }

  const groups: Array<{ title: string; list: ModifierRecord[] }> = [
    { title: t.modal.sauces, list: sauces },
    { title: t.modal.sides, list: sides },
    { title: t.modal.extras, list: extras },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={t.modal.title}
    >
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#e2d4c5] bg-[#fbf7f2] shadow-2xl dark:border-[#3a2b24] dark:bg-[#1a1310]">
        <div className="relative h-44 w-full shrink-0">
          <Image
            src={product.imageUrl}
            alt={locale === "es" ? product.nameEs : product.nameEn}
            fill
            sizes="512px"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label={t.modal.cancel}
            className="absolute right-3 top-3 rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="absolute bottom-3 left-4 right-4 text-white">
            <h3 className="font-rustic text-xl font-bold">
              {locale === "es" ? product.nameEs : product.nameEn}
            </h3>
            <p className="text-xs text-white/80">
              {formatCurrency(product.priceCents, locale)}
            </p>
          </div>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {groups.map(
            (group) =>
              group.list.length > 0 && (
                <div key={group.title}>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#665047] dark:text-[#bba99a]">
                    {group.title}
                  </h4>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {group.list.map((mod) => {
                      const active = selectedIds.has(mod.id);
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          onClick={() => toggleModifier(mod)}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs transition ${
                            active
                              ? "border-[#c8431f] bg-[#c8431f]/12 text-[#211510] dark:text-[#f7efe5]"
                              : "border-[#e2d4c5] bg-white/80 hover:border-[#d9822b] dark:border-[#3a2b24] dark:bg-[#231b17]"
                          }`}
                        >
                          <span className="flex items-center gap-2 font-medium">
                            <span
                              className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                                active
                                  ? "border-[#c8431f] bg-[#c8431f] text-white"
                                  : "border-[#bba99a]"
                              }`}
                            >
                              {active && <Check className="h-3 w-3" />}
                            </span>
                            {locale === "es" ? mod.nameEs : mod.nameEn}
                          </span>
                          <span className="ml-2 shrink-0 font-semibold text-[#c8431f] dark:text-[#f59e0b]">
                            {mod.priceDeltaCents === 0
                              ? t.modal.free
                              : `+${formatCurrency(mod.priceDeltaCents, locale)}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )
          )}

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-[#665047] dark:text-[#bba99a]">
              {t.modal.notesLabel}
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.modal.notesPlaceholder}
              className="mt-1.5 w-full rounded-xl border border-[#e2d4c5] bg-white px-3 py-2 text-sm dark:border-[#3a2b24] dark:bg-[#231b17]"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-[#e2d4c5] bg-white px-5 py-4 dark:border-[#3a2b24] dark:bg-[#1e1714]">
          <div className="inline-flex items-center rounded-xl border border-[#e2d4c5] dark:border-[#3a2b24]">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="p-2.5 hover:text-[#c8431f]"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="px-3 text-sm font-bold">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(20, q + 1))}
              className="p-2.5 hover:text-[#c8431f]"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            data-testid="confirm-customize-add"
            onClick={handleConfirm}
            className="flex-1 rounded-xl bg-[#c8431f] px-4 py-3 text-sm font-bold text-white shadow transition hover:bg-[#b23615]"
          >
            {t.modal.addToCart} • {formatCurrency(unitCents * quantity, locale)}
          </button>
        </div>
      </div>
    </div>
  );
}
