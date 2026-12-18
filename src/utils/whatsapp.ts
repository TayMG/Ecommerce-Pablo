import type { CartLine, Product } from '../types';
import type { StoreSettings, WhatsAppSettings } from '../types/site';
import { formatBRL } from './format';

export function normalizeWhatsAppPhone(phone: string): string {
  return phone.replace(/\D/g, '');
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = normalizeWhatsAppPhone(phone);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildContactWhatsAppUrl(whatsapp: WhatsAppSettings): string {
  return buildWhatsAppUrl(whatsapp.phone, whatsapp.contactMessage);
}

export interface CartOrderInput {
  whatsapp: WhatsAppSettings;
  store: StoreSettings;
  lines: CartLine[];
  subtotal: number;
  discount: number;
  couponApplied: boolean;
  shipping: number;
  total: number;
}

export function buildCartWhatsAppMessage({
  whatsapp,
  store,
  lines,
  subtotal,
  discount,
  couponApplied,
  shipping,
  total,
}: CartOrderInput): string {
  const parts: string[] = [whatsapp.cartIntro, '', '*Itens do carrinho:*'];

  lines.forEach(({ product, quantity, lineTotal }) => {
    parts.push(
      `• ${quantity}x ${product.name} (Cód. ${product.code}) — ${formatBRL(lineTotal)}`,
    );
  });

  parts.push('');
  parts.push(`Subtotal: ${formatBRL(subtotal)}`);

  if (couponApplied && discount > 0) {
    parts.push(
      `Cupom ${store.couponCode} (${store.couponPercent}%): -${formatBRL(discount)}`,
    );
  }

  parts.push(
    `Frete estimado: ${shipping === 0 ? 'Grátis' : formatBRL(shipping)}`,
  );
  parts.push(`*Total estimado: ${formatBRL(total)}*`);

  if (whatsapp.cartOutro.trim()) {
    parts.push('');
    parts.push(whatsapp.cartOutro.trim());
  }

  return parts.join('\n');
}

export function buildCartWhatsAppUrl(input: CartOrderInput): string {
  return buildWhatsAppUrl(
    input.whatsapp.phone,
    buildCartWhatsAppMessage(input),
  );
}

function formatUnitPrice(product: Product): string {
  const unit = product.priceUnit ? `/${product.priceUnit}` : '';
  return `${formatBRL(product.price)}${unit}`;
}

export function buildProductWhatsAppMessage(
  whatsapp: WhatsAppSettings,
  product: Product,
  quantity: number,
): string {
  const total = product.price * quantity;
  const parts = [
    whatsapp.productIntro,
    '',
    `• ${quantity}x ${product.name} (Cód. ${product.code})`,
    `Valor unitário: ${formatUnitPrice(product)}`,
    `*Total: ${formatBRL(total)}*`,
  ];

  if (whatsapp.productOutro.trim()) {
    parts.push('', whatsapp.productOutro.trim());
  }

  return parts.join('\n');
}

export function buildProductWhatsAppUrl(
  whatsapp: WhatsAppSettings,
  product: Product,
  quantity: number,
): string {
  return buildWhatsAppUrl(
    whatsapp.phone,
    buildProductWhatsAppMessage(whatsapp, product, quantity),
  );
}
