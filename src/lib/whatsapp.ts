import { formatCurrency, type SupportedLocale } from "./format";
import type { SelectedModifier, ServiceType } from "@/db/schema";

export interface WhatsAppOrderItem {
  nameEs: string;
  nameEn: string;
  quantity: number;
  lineTotalCents: number;
  modifiers?: SelectedModifier[];
  notes?: string;
}

export interface WhatsAppOrderPayload {
  orderNumber?: string;
  customerName: string;
  customerPhone?: string;
  serviceType: ServiceType;
  deliveryAddress?: string;
  tableNumber?: string;
  notes?: string;
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  items: WhatsAppOrderItem[];
  locale: SupportedLocale;
}

export function sanitizeWhatsAppNumber(rawNumber: string): string {
  return rawNumber.replace(/[^\d]/g, "");
}

export function buildWhatsAppOrderMessage(
  payload: WhatsAppOrderPayload
): string {
  const isEs = payload.locale === "es";
  const lines: string[] = [];

  lines.push(
    isEs
      ? `🔥 *Nuevo Pedido - Biti Asadero*`
      : `🔥 *New Order - Biti Asadero*`
  );

  if (payload.orderNumber) {
    lines.push(
      isEs
        ? `🧾 *Pedido:* ${payload.orderNumber}`
        : `🧾 *Order:* ${payload.orderNumber}`
    );
  }

  lines.push(
    isEs
      ? `👤 *Cliente:* ${payload.customerName}`
      : `👤 *Customer:* ${payload.customerName}`
  );

  if (payload.customerPhone) {
    lines.push(`📞 *Tel:* ${payload.customerPhone}`);
  }

  const serviceLabel =
    payload.serviceType === "DELIVERY"
      ? isEs
        ? "Domicilio"
        : "Delivery"
      : payload.serviceType === "PICKUP"
        ? isEs
          ? "Recoger en asadero"
          : "Store Pickup"
        : isEs
          ? "Consumo en mesa"
          : "Dine-in";

  lines.push(
    isEs ? `🛵 *Modalidad:* ${serviceLabel}` : `🛵 *Service:* ${serviceLabel}`
  );

  if (payload.serviceType === "DELIVERY" && payload.deliveryAddress) {
    lines.push(
      isEs
        ? `📍 *Dirección:* ${payload.deliveryAddress}`
        : `📍 *Address:* ${payload.deliveryAddress}`
    );
  }

  if (payload.serviceType === "DINE_IN" && payload.tableNumber) {
    lines.push(
      isEs
        ? `🪑 *Mesa:* ${payload.tableNumber}`
        : `🪑 *Table:* ${payload.tableNumber}`
    );
  }

  lines.push("");
  lines.push(isEs ? "*Detalle del menú:*" : "*Order items:*");

  for (const item of payload.items) {
    const itemName = isEs ? item.nameEs : item.nameEn;
    const linePrice = formatCurrency(item.lineTotalCents, payload.locale);
    lines.push(`• ${item.quantity}x ${itemName} (${linePrice})`);
    if (item.modifiers && item.modifiers.length > 0) {
      const modNames = item.modifiers
        .map((m) => (isEs ? m.nameEs : m.nameEn))
        .join(", ");
      lines.push(`   ↳ ${modNames}`);
    }
    if (item.notes) {
      lines.push(`   📝 ${item.notes}`);
    }
  }

  lines.push("");
  lines.push(
    `${isEs ? "Subtotal" : "Subtotal"}: ${formatCurrency(payload.subtotalCents, payload.locale)}`
  );
  if (payload.deliveryFeeCents > 0) {
    lines.push(
      `${isEs ? "Envío" : "Delivery"}: ${formatCurrency(payload.deliveryFeeCents, payload.locale)}`
    );
  }
  lines.push(
    `💰 *${isEs ? "TOTAL" : "TOTAL"}:* ${formatCurrency(payload.totalCents, payload.locale)}`
  );

  if (payload.notes) {
    lines.push(
      isEs ? `📝 *Notas:* ${payload.notes}` : `📝 *Notes:* ${payload.notes}`
    );
  }

  return lines.join("\n");
}

export function buildWhatsAppUrl(
  payload: WhatsAppOrderPayload,
  phoneNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "34600123456"
): string {
  const cleanPhone = sanitizeWhatsAppNumber(phoneNumber);
  const text = encodeURIComponent(buildWhatsAppOrderMessage(payload));
  return `https://wa.me/${cleanPhone}?text=${text}`;
}
