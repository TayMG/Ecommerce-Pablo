import { z } from 'zod';

const slugField = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Use apenas letras minúsculas, números e hífens.',
    );

const trimmed = (max: number) => z.string().trim().max(max);
const requiredText = (max: number) => z.string().trim().min(1).max(max);

const optionalLink = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) =>
      value === '' || (value.startsWith('/') && !value.startsWith('//')),
    'Use um caminho interno começando por "/".',
  );

const emailOrEmpty = z.union([
  z.literal(''),
  z.string().trim().email('E-mail inválido.').max(254),
]);

const httpUrlOrEmpty = z.union([
  z.literal(''),
  z
    .string()
    .trim()
    .max(500)
    .url('Link inválido.')
    .refine(
      (value) => /^https?:\/\//i.test(value),
      'Use um link http(s).',
    ),
]);

const imageReference = z
  .string()
  .trim()
  .min(1)
  .max(2048)
  .refine((value) => {
    if (/^asset:[a-zA-Z0-9_-]+$/.test(value)) return true;
    if (value.startsWith('/') && !value.startsWith('//')) return true;
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }, 'Use uma imagem do projeto (asset:...), um caminho iniciado por "/" ou um link http(s).');

const brandSchema = z.object({
  name: requiredText(100),
  logoLeft: requiredText(40),
  logoRight: requiredText(40),
  description: trimmed(1000),
  metaDescription: trimmed(500),
});

const contactSchema = z.object({
  address: trimmed(500),
  email: emailOrEmpty,
  hoursTitle: trimmed(200),
  hoursText: trimmed(300),
  instagramUrl: httpUrlOrEmpty,
  youtubeUrl: httpUrlOrEmpty,
  facebookUrl: httpUrlOrEmpty,
});

const whatsappSchema = z.object({
  phone: z
    .string()
    .trim()
    .max(20)
    .regex(
      /^\d{10,15}$/,
      'Use apenas dígitos (DDI + DDD + número), entre 10 e 15 dígitos.',
    ),
  display: trimmed(40),
  contactMessage: trimmed(4000),
  cartButtonLabel: requiredText(80),
  cartIntro: trimmed(4000),
  cartOutro: trimmed(4000),
  productButtonLabel: requiredText(80),
  productIntro: trimmed(4000),
  productOutro: trimmed(4000),
  cartNote: trimmed(300),
  productNote: trimmed(300),
});

const storeSchema = z.object({
  couponCode: z
    .string()
    .trim()
    .max(40)
    .regex(
      /^[A-Za-z0-9_-]*$/,
      'O cupom aceita apenas letras, números, hífen e sublinhado.',
    ),
  couponPercent: z.number().finite().min(0).max(100),
  freeShippingThreshold: z.number().finite().min(0).max(100_000_000),
  shippingCost: z.number().finite().min(0).max(1_000_000),
  installmentThreshold: z.number().finite().min(0).max(100_000_000),
  installmentsHigh: z.number().int().min(1).max(36),
  installmentsLow: z.number().int().min(1).max(36),
  shippingDays: trimmed(80),
  pickupTime: trimmed(80),
});

const heroSchema = z.object({
  enabled: z.boolean(),
  eyebrow: trimmed(200),
  titleLine1: trimmed(300),
  titleItalic: trimmed(300),
  description: trimmed(1000),
  primaryLabel: trimmed(80),
  primaryTo: optionalLink,
  secondaryLabel: trimmed(80),
  secondaryTo: optionalLink,
  ratingValue: trimmed(20),
  ratingText: trimmed(200),
  deliveryText: trimmed(200),
  image: imageReference,
  imageAlt: trimmed(300),
  stampTop: trimmed(40),
  stampValue: trimmed(40),
  stampBottom: trimmed(40),
  projectEyebrow: trimmed(80),
  projectTitle: trimmed(120),
  projectDescription: trimmed(300),
  projectTo: optionalLink,
});

const benefitIconSchema = z.enum([
  'truck',
  'package',
  'refresh',
  'card',
  'whatsapp',
  'shield',
]);

const benefitItemSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Identificador de benefício inválido.'),
  icon: benefitIconSchema,
  title: requiredText(80),
  description: trimmed(300),
});

const benefitsSchema = z.object({
  enabled: z.boolean(),
  items: z.array(benefitItemSchema).max(30),
});

const catalogSectionSchema = z.object({
  showCategoryStrip: z.boolean(),
  categoriesEyebrow: trimmed(200),
  categoriesTitle: trimmed(300),
  categoriesTitleItalic: trimmed(300),
  categoriesDescription: trimmed(1000),
  eyebrow: trimmed(200),
  title: trimmed(300),
  description: trimmed(1000),
});

const newsletterSchema = z.object({
  enabled: z.boolean(),
  eyebrow: trimmed(200),
  title: trimmed(300),
  titleItalic: trimmed(300),
  description: trimmed(1000),
  placeholder: trimmed(120),
  buttonLabel: trimmed(80),
  successLabel: trimmed(80),
  disclaimer: trimmed(1000),
});

const footerSchema = z.object({
  serviceTitle: trimmed(200),
  serviceText: trimmed(300),
  copyright: trimmed(300),
  buyColumnTitle: trimmed(120),
  institutionalTitle: trimmed(120),
  serviceColumnTitle: trimmed(120),
  payments: z.array(trimmed(40)).max(30),
});

const categorySchema = z.object({
  id: slugField(80),
  name: requiredText(120),
  shortName: trimmed(120),
  description: trimmed(500),
  image: imageReference,
});

const badgeSchema = z.object({
  label: requiredText(60),
  tone: z.enum(['offer', 'new', 'bestseller']),
});

const specSchema = z.object({
  label: requiredText(80),
  value: requiredText(300),
});

const productSchema = z
  .object({
    id: slugField(200),
    slug: slugField(200),
    name: requiredText(200),
    code: requiredText(60),
    brand: trimmed(80),
    category: slugField(80),
    price: z.number().finite().positive().max(10_000_000),
    oldPrice: z.number().finite().positive().max(10_000_000).optional(),
    priceUnit: trimmed(20).optional(),
    installments: z.number().int().min(1).max(36),
    rating: z.number().finite().min(0).max(5),
    reviewCount: z.number().int().min(0).max(10_000_000),
    image: imageReference,
    imageAlt: trimmed(300),
    description: trimmed(5000),
    highlights: z.array(trimmed(300)).max(40),
    specs: z.array(specSchema).max(60),
    badge: badgeSchema.optional(),
    bestseller: z.boolean().optional(),
    isNew: z.boolean().optional(),
  })
  .superRefine((product, ctx) => {
    if (product.oldPrice !== undefined && product.oldPrice <= product.price) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['oldPrice'],
        message: 'O preço antigo precisa ser maior que o preço atual.',
      });
    }
  });

export const siteContentSchema = z
  .object({
    version: z.number().int().min(1).max(100),
    brand: brandSchema,
    contact: contactSchema,
    whatsapp: whatsappSchema,
    store: storeSchema,
    hero: heroSchema,
    benefits: benefitsSchema,
    home: catalogSectionSchema,
    newsletter: newsletterSchema,
    footer: footerSchema,
    popularSearches: z.array(trimmed(100)).max(50),
    categories: z.array(categorySchema).max(200),
    products: z.array(productSchema).max(2000),
  })
  .superRefine((content, ctx) => {
    const categoryIds = new Set<string>();
    content.categories.forEach((category, index) => {
      if (categoryIds.has(category.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['categories', index, 'id'],
          message: `Identificador de categoria duplicado: "${category.id}".`,
        });
      }
      categoryIds.add(category.id);
    });

    const productIds = new Set<string>();
    const productSlugs = new Set<string>();

    content.products.forEach((product, index) => {
      if (productIds.has(product.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['products', index, 'id'],
          message: `Identificador de produto duplicado: "${product.id}".`,
        });
      }
      productIds.add(product.id);

      if (productSlugs.has(product.slug)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['products', index, 'slug'],
          message: `Já existe um produto com o link "/produto/${product.slug}".`,
        });
      }
      productSlugs.add(product.slug);

      if (!categoryIds.has(product.category)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['products', index, 'category'],
          message: `O produto "${product.name}" está em uma categoria inexistente ("${product.category}").`,
        });
      }
    });
  });

export type SiteContentPayload = z.infer<typeof siteContentSchema>;

export function formatContentIssues(
  issues: z.ZodIssue[],
  limit = 10,
): Array<{ path: string; message: string }> {
  return issues.slice(0, limit).map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
}
