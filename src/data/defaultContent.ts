import type { SiteContent } from '../types/site';
import {
  defaultCategories,
  defaultPopularSearches,
  defaultProducts,
} from './products';

export const SITE_CONTENT_VERSION = 1;

export function createDefaultContent(): SiteContent {
  return {
    version: SITE_CONTENT_VERSION,
    brand: {
      name: 'ObraViva',
      logoLeft: 'obra',
      logoRight: 'viva',
      description:
        'Materiais selecionados e curadoria especializada para transformar projetos em lugares que duram.',
      metaDescription:
        'ObraViva: materiais de construção selecionados, entrega rápida e curadoria para transformar sua obra.',
    },
    contact: {
      address: 'Av. das Nações Unidas, 1.200 — São Paulo, SP',
      email: 'ola@obraviva.com.br',
      hoursTitle: 'Atendimento de segunda a sábado',
      hoursText:
        'Das 8h às 20h, com suporte especializado para sua obra.',
      instagramUrl: '',
      youtubeUrl: '',
      facebookUrl: '',
    },
    whatsapp: {
      phone: '5571992317872',
      display: '+55 (71) 99231-7872',
      contactMessage:
        'Olá! Vim pelo site ObraViva e gostaria de mais informações.',
      cartButtonLabel: 'Comprar pelo WhatsApp',
      cartIntro:
        'Olá! Vim pelo site *ObraViva* e gostaria de negociar este pedido:',
      cartOutro:
        'Aguardo a confirmação de disponibilidade, frete e formas de pagamento. Obrigado(a)!',
      productButtonLabel: 'Comprar pelo WhatsApp',
      productIntro:
        'Olá! Vim pelo site *ObraViva* e gostaria de comprar este produto:',
      productOutro:
        'Aguardo a confirmação de disponibilidade, frete e formas de pagamento. Obrigado(a)!',
      cartNote: 'Atendimento e negociação pelo WhatsApp',
      productNote: 'Atendimento e negociação diretos pelo WhatsApp',
    },
    store: {
      couponCode: 'OBRA10',
      couponPercent: 10,
      freeShippingThreshold: 399,
      shippingCost: 29.9,
      installmentThreshold: 300,
      installmentsHigh: 10,
      installmentsLow: 6,
      shippingDays: '3 a 6 dias úteis',
      pickupTime: 'Disponível em 2 horas',
    },
    hero: {
      enabled: true,
      eyebrow: 'Materiais para uma vida bem construída',
      titleLine1: 'Sua obra,',
      titleItalic: 'do primeiro traço ao último detalhe.',
      description:
        'Materiais selecionados, curadoria especializada e entrega que acompanha o ritmo do seu projeto. Tudo o que você precisa para construir algo que dure.',
      primaryLabel: 'Explorar catálogo',
      primaryTo: '/catalogo',
      secondaryLabel: 'Ver ofertas da semana',
      secondaryTo: '/catalogo?ofertas=true',
      ratingValue: '4,9',
      ratingText: 'Mais de 12 mil clientes satisfeitos',
      deliveryText: 'Entrega rápida em todo o Brasil',
      image: 'asset:heroHouse',
      imageAlt:
        'Casa moderna iluminada ao entardecer, cercada por jardim',
      stampTop: 'até',
      stampValue: '30%',
      stampBottom: 'off',
      projectEyebrow: 'Projeto em destaque',
      projectTitle: 'Casa Horizonte',
      projectDescription: 'Luz natural e materiais que acolhem',
      projectTo: '/catalogo?categoria=pisos',
    },
    benefits: {
      enabled: true,
      items: [
        {
          id: 'entrega',
          icon: 'truck',
          title: 'Entrega rápida',
          description: 'Em até 48h para sua região',
        },
        {
          id: 'frete',
          icon: 'package',
          title: 'Frete grátis',
          description: 'Em compras acima de R$ 399',
        },
        {
          id: 'troca',
          icon: 'refresh',
          title: 'Troca fácil',
          description: 'Até 30 dias para trocar',
        },
        {
          id: 'parcelamento',
          icon: 'whatsapp',
          title: 'Atendimento próximo',
          description: 'Negociação direta pelo WhatsApp',
        },
      ],
    },
    home: {
      showCategoryStrip: true,
      categoriesEyebrow: 'Departamentos',
      categoriesTitle: 'Escolha por',
      categoriesTitleItalic: 'tipo de material.',
      categoriesDescription:
        'Do alicerce ao acabamento, encontre tudo organizado por categoria.',
      eyebrow: 'Catálogo ObraViva',
      title: 'Materiais de construção',
      description:
        'Ferramentas, acabamentos e insumos para cada etapa da sua obra — com curadoria e entrega para todo o Brasil.',
    },
    newsletter: {
      enabled: true,
      eyebrow: 'Ideias que chegam junto',
      title: 'Inspire-se para',
      titleItalic: 'construir melhor.',
      description:
        'Tendências, projetos e condições especiais. Uma vez por semana, sem excessos.',
      placeholder: 'Seu melhor e-mail',
      buttonLabel: 'Quero receber',
      successLabel: 'Inscrito',
      disclaimer:
        'Ao se inscrever, você concorda com nossa política de privacidade. Cancele quando quiser.',
    },
    footer: {
      buyColumnTitle: 'Comprar',
      institutionalTitle: 'Institucional',
      serviceColumnTitle: 'Atendimento',
      serviceTitle: 'Atendimento de segunda a sábado',
      serviceText:
        'Das 8h às 20h, com suporte especializado para sua obra.',
      copyright:
        '© {ano} ObraViva Comércio de Materiais. Todos os direitos reservados.',
      payments: ['WhatsApp', 'Pix', 'Cartão', 'Boleto'],
    },
    popularSearches: [...defaultPopularSearches],
    categories: structuredClone(defaultCategories),
    products: structuredClone(defaultProducts),
  };
}
