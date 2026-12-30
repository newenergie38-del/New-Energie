export const CONTACT = {
  brandName: 'New Énergie',
  logoPath: '/assets/new-energie-logo.png',
  videoSrc: '/assets/hero-solar.mp4',
  videoPoster: '/assets/hero-solar-poster.jpg',
  whatsappNumberDisplay: '+225 01 41 10 57 07',
  whatsappHref: 'https://wa.me/2250141105707',
  phoneDisplay: '+225 07 79 43 37 67',
  phoneHref: 'tel:+2250779433767',
  email: 'newenergie38@gmail.com',
  country: "Côte d'Ivoire",
} as const;

export function buildWhatsAppLink(message: string): string {
  return `${CONTACT.whatsappHref}?text=${encodeURIComponent(message)}`;
}

export interface NavItem {
  label: string;
  href: string;
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Accueil', href: '#accueil' },
  { label: 'Services', href: '#services' },
  { label: 'Boutique', href: '#boutique' },
  { label: 'Réalisations', href: '#realisations' },
  { label: 'Contact', href: '#contact' },
];

export interface HeroSequence {
  id: number;
  title: string;
  subtitle: string;
  rangeStart: number;
  rangeEnd: number;
  align: 'left' | 'center';
  showCtas?: boolean;
}

export const HERO_SEQUENCES: HeroSequence[] = [
  {
    id: 1,
    title: "L'énergie qui fait avancer vos ambitions.",
    subtitle: "Solaire et électricité en Côte d'Ivoire.",
    rangeStart: 0.0,
    rangeEnd: 0.19,
    align: 'center',
  },
  {
    id: 2,
    title: 'Posé avec précision.',
    subtitle: 'Étude et installation de panneaux solaires.',
    rangeStart: 0.21,
    rangeEnd: 0.39,
    align: 'left',
  },
  {
    id: 3,
    title: 'Chaque rayon compte.',
    subtitle: "Une énergie pour la maison et l'entreprise.",
    rangeStart: 0.41,
    rangeEnd: 0.59,
    align: 'center',
  },
  {
    id: 4,
    title: 'Quand le soir tombe, la lumière reste.',
    subtitle: 'Lampes et lampadaires solaires.',
    rangeStart: 0.61,
    rangeEnd: 0.79,
    align: 'left',
  },
  {
    id: 5,
    title: 'Parlons de votre projet.',
    subtitle: 'Électricité du bâtiment, installation et maintenance.',
    rangeStart: 0.81,
    rangeEnd: 1.0,
    align: 'center',
    showCtas: true,
  },
];

export interface ServiceItem {
  id: string;
  title: string;
  description: string;
  highlights: string[];
  image: string;
  imageAlt: string;
  ctaLabel: string;
  whatsappMessage: string;
}

export const SERVICES: ServiceItem[] = [
  {
    id: 'panneaux-solaires',
    title: 'Panneaux solaires',
    description:
      "Étude de vos besoins, dimensionnement et pose soignée de panneaux solaires pour la maison comme pour l'entreprise.",
    highlights: ['Étude et dimensionnement', 'Pose sur toiture ou structure', 'Suivi et maintenance'],
    image: '/assets/service-panneaux.jpg',
    imageAlt: 'Techniciens New Énergie fixant des panneaux solaires sur une toiture',
    ctaLabel: 'Demander un devis',
    whatsappMessage:
      'Bonjour New Énergie, je souhaite obtenir un devis pour une installation de panneaux solaires.',
  },
  {
    id: 'eclairage-solaire',
    title: 'Éclairage solaire',
    description:
      "Solutions d'éclairage autonome fiables pour les cours, voies d'accès, jardins, parkings et espaces extérieurs.",
    highlights: ['Lampes solaires autonomes', 'Lampadaires extérieurs', 'Installation rapide sans tranchée'],
    image: '/assets/service-eclairage.jpg',
    imageAlt: 'Maison illuminée la nuit grâce à un lampadaire solaire installé par New Énergie',
    ctaLabel: 'Demander un devis',
    whatsappMessage:
      "Bonjour New Énergie, je souhaite des informations sur vos solutions d'éclairage solaire.",
  },
  {
    id: 'electricite-batiment',
    title: 'Électricité du bâtiment',
    description:
      "Travaux complets d'électricité générale pour constructions neuves, rénovations et locaux professionnels.",
    highlights: ['Installation et câblage', 'Tableaux et mise en conformité', 'Maintenance et dépannage'],
    image: '/assets/service-electricite.jpg',
    imageAlt: 'Vue extérieure d’un bâtiment moderne équipé en solaire et électricité',
    ctaLabel: 'Demander un devis',
    whatsappMessage:
      "Bonjour New Énergie, je souhaite un devis pour des travaux d'électricité du bâtiment.",
  },
];

export type ProductCategory = 'all' | 'eclairage' | 'chauffe-eau';

export type ProductArtworkType = 'lampe' | 'lampadaire' | 'chauffe-eau';

export interface ProductItem {
  id: string;
  name: string;
  category: Exclude<ProductCategory, 'all'>;
  categoryLabel: string;
  description: string;
  artwork: ProductArtworkType;
  priceLabel: string;
  whatsappMessage: string;
}

export const PRODUCTS: ProductItem[] = [
  {
    id: 'lampe-solaire',
    name: 'Lampe solaire',
    category: 'eclairage',
    categoryLabel: 'Éclairage autonome',
    description:
      "Éclairage pratique et résistant pour la maison, les terrasses, les façades et les zones sans raccordement direct.",
    artwork: 'lampe',
    priceLabel: 'Prix sur demande',
    whatsappMessage: 'Bonjour New Énergie, je souhaite commander une lampe solaire et connaître le prix.',
  },
  {
    id: 'lampadaire-solaire',
    name: 'Lampadaire solaire',
    category: 'eclairage',
    categoryLabel: 'Éclairage extérieur',
    description:
      "Solution lumineuse robuste pour sécuriser cours, allées, parkings et espaces publics dès la tombée du jour.",
    artwork: 'lampadaire',
    priceLabel: 'Prix sur demande',
    whatsappMessage: 'Bonjour New Énergie, je souhaite commander un lampadaire solaire et connaître le prix.',
  },
  {
    id: 'chauffe-eau-instantane',
    name: 'Chauffe-eau instantané',
    category: 'chauffe-eau',
    categoryLabel: 'Confort sanitaire',
    description:
      "Chauffe-eau électrique compact pour obtenir de l'eau chaude rapidement à la maison ou dans vos locaux professionnels.",
    artwork: 'chauffe-eau',
    priceLabel: 'Prix sur demande',
    whatsappMessage:
      'Bonjour New Énergie, je souhaite commander un chauffe-eau instantané et connaître le prix.',
  },
];

export interface RealizationSlot {
  id: string;
  title: string;
  category: string;
}

export const REALIZATIONS: RealizationSlot[] = [
  {
    id: 'realisation-1',
    title: 'Installation solaire résidentielle',
    category: 'Panneaux solaires',
  },
  {
    id: 'realisation-2',
    title: 'Éclairage solaire extérieur',
    category: 'Éclairage solaire',
  },
  {
    id: 'realisation-3',
    title: 'Électricité du bâtiment',
    category: 'Installation & maintenance',
  },
];
