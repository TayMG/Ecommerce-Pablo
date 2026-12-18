import type { Category, Product } from './index';

export type BenefitIcon =
  | 'truck'
  | 'package'
  | 'refresh'
  | 'card'
  | 'whatsapp'
  | 'shield';

export interface WhatsAppSettings {
  /** Apenas dígitos, com DDI + DDD + número (ex.: 5571992317872). */
  phone: string;
  /** Como o número aparece no site (ex.: +55 (71) 99231-7872). */
  display: string;
  contactMessage: string;
  cartButtonLabel: string;
  cartIntro: string;
  cartOutro: string;
  productButtonLabel: string;
  productIntro: string;
  productOutro: string;
  /** Texto exibido abaixo do botão do carrinho. */
  cartNote: string;
  /** Texto exibido abaixo do botão na página do produto. */
  productNote: string;
}

export interface BrandSettings {
  name: string;
  logoLeft: string;
  logoRight: string;
  description: string;
  metaDescription: string;
}

export interface ContactSettings {
  address: string;
  email: string;
  hoursTitle: string;
  hoursText: string;
  instagramUrl: string;
  youtubeUrl: string;
  facebookUrl: string;
}

export interface StoreSettings {
  couponCode: string;
  couponPercent: number;
  freeShippingThreshold: number;
  shippingCost: number;
  installmentThreshold: number;
  installmentsHigh: number;
  installmentsLow: number;
  shippingDays: string;
  pickupTime: string;
}

export interface HeroSettings {
  enabled: boolean;
  eyebrow: string;
  titleLine1: string;
  titleItalic: string;
  description: string;
  primaryLabel: string;
  primaryTo: string;
  secondaryLabel: string;
  secondaryTo: string;
  ratingValue: string;
  ratingText: string;
  deliveryText: string;
  image: string;
  imageAlt: string;
  stampTop: string;
  stampValue: string;
  stampBottom: string;
  projectEyebrow: string;
  projectTitle: string;
  projectDescription: string;
  projectTo: string;
}

export interface BenefitItem {
  id: string;
  icon: BenefitIcon;
  title: string;
  description: string;
}

export interface BenefitsSettings {
  enabled: boolean;
  items: BenefitItem[];
}

export interface CatalogSectionSettings {
  showCategoryStrip: boolean;
  categoriesEyebrow: string;
  categoriesTitle: string;
  categoriesTitleItalic: string;
  categoriesDescription: string;
  eyebrow: string;
  title: string;
  description: string;
}

export interface NewsletterSettings {
  enabled: boolean;
  eyebrow: string;
  title: string;
  titleItalic: string;
  description: string;
  placeholder: string;
  buttonLabel: string;
  successLabel: string;
  disclaimer: string;
}

export interface FooterSettings {
  serviceTitle: string;
  serviceText: string;
  copyright: string;
  buyColumnTitle: string;
  institutionalTitle: string;
  serviceColumnTitle: string;
  payments: string[];
}

export interface SiteContent {
  version: number;
  brand: BrandSettings;
  contact: ContactSettings;
  whatsapp: WhatsAppSettings;
  store: StoreSettings;
  hero: HeroSettings;
  benefits: BenefitsSettings;
  home: CatalogSectionSettings;
  newsletter: NewsletterSettings;
  footer: FooterSettings;
  popularSearches: string[];
  categories: Category[];
  products: Product[];
}
