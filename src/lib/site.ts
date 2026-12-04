import { getCollection, type CollectionEntry } from 'astro:content';

export const SITE = {
  name: 'Karama Company',
  url: 'https://karamacompany.com',
  tagline: 'Homes that feel like someone lives there',
  description:
    'Color pairings with hex codes, small room layouts, houseplant care, cleaning methods and design styles explained, from an independent home publication.',
  locale: 'en-US',
};

export type SiloKey = 'colors' | 'rooms' | 'plants' | 'care' | 'calm' | 'styles';

export interface Photo {
  id: string;
  alt: string;
  credit: string;
}

export interface Silo {
  key: SiloKey;
  name: string;
  /** label of the button that opens the section */
  all: string;
  title: string;
  seoTitle: string;
  blurb: string;
  description: string;
  photo: Photo;
}

export const SILOS: Silo[] = [
  {
    key: 'colors',
    name: 'Colors',
    all: 'All color guides',
    title: 'Color pairings that work',
    seoTitle: 'Color Pairings, Palettes and Hex Codes',
    blurb: 'What goes with what, and why, with hex codes you can take to the paint counter.',
    description:
      'Color pairings for every room: what goes with sage green, navy, terracotta, gray, beige and more, with ready to use palettes and hex codes.',
    photo: { id: '1525909002-1b05e0c869d8', alt: 'Four paint rollers loaded with orange, green, blue and red paint', credit: 'David Pisnoy' },
  },
  {
    key: 'rooms',
    name: 'Rooms',
    all: 'All small room guides',
    title: 'Small rooms, solved',
    seoTitle: 'Small Room Layouts and Ideas With Real Measurements',
    blurb: 'Layouts, clearances and furniture sizes for the rooms most of us actually have.',
    description:
      'Layouts and ideas for small living rooms, bedrooms, hallways, entryways and studios, with the measurements designers use.',
    photo: { id: '1631679706909-1844bbd07221', alt: 'Compact living room with a round mirror, sofa and layered textiles', credit: 'Spacejoy' },
  },
  {
    key: 'plants',
    name: 'Plants',
    all: 'All plant guides',
    title: 'Houseplants that stay alive',
    seoTitle: 'Houseplant Care Guides That Keep Plants Alive',
    blurb: 'Light, water and soil in plain terms, plus honest notes on what is safe around pets.',
    description:
      'Houseplant care guides in plain language: light, watering, soil, common problems and which plants are safe for cats.',
    photo: { id: '1583753075968-1236ccb83c66', alt: 'Group of potted houseplants around a large monstera on a wooden stool', credit: 'Huy Phan' },
  },
  {
    key: 'care',
    name: 'Care',
    all: 'All care guides',
    title: 'Looking after your things',
    seoTitle: 'How to Clean and Care for Furniture, Fabrics and Finishes',
    blurb: 'Cleaning methods that work without wrecking the velvet, the linen or the brass.',
    description:
      'How to clean and care for velvet, linen, wood, jute, brass and bedding, with methods that work and mistakes to avoid.',
    photo: { id: '1517677208171-0bc6725a3e60', alt: 'Hands holding a stack of folded knitted textiles', credit: 'Dan Gold' },
  },
  {
    key: 'calm',
    name: 'Calm',
    all: 'All calm home guides',
    title: 'How a home feels',
    seoTitle: 'Lighting, Scent and Layouts for a Calmer Home',
    blurb: 'Light temperature, scent, bedroom layout and the small rituals that change a room.',
    description:
      'Make a home feel calmer: warm light bulbs explained, bedroom layouts, natural scent, cozy bedrooms and spa bathrooms on a budget.',
    photo: { id: '1634391922288-1a8e9661ee18', alt: 'Hand lighting a candle on a table in soft evening light', credit: 'Svitlana' },
  },
  {
    key: 'styles',
    name: 'Styles',
    all: 'All design style guides',
    title: 'Design styles, explained',
    seoTitle: 'Interior Design Styles Explained and How to Get the Look',
    blurb: 'Japandi, wabi sabi, mid century and more: where they come from and how to get the look.',
    description:
      'Interior design styles explained: japandi, wabi sabi, mid century modern, Scandinavian, modern cottage and boho, with palettes and practical steps.',
    photo: { id: '1643148636541-bca753f22846', alt: 'Wooden chair with a draped blanket beside a small table and vase', credit: 'Priscilla Du Preez' },
  },
];

export const siloOf = (key: string) => SILOS.find((s) => s.key === key)!;

export type Article = CollectionEntry<'articles'>;

export const slugOf = (a: Article) => a.id.split('/').pop()!;
export const urlOf = (a: Article) => `/${a.data.silo}/${slugOf(a)}/`;
// The brand suffix is only added when the whole title still fits in a search result.
export const pageTitle = (t: string) => (t.length + SITE.name.length + 3 <= 60 ? `${t} | ${SITE.name}` : t);
export const abs = (path: string) => new URL(path, SITE.url).href;

export async function allArticles(): Promise<Article[]> {
  const all = await getCollection('articles');
  return all.sort(
    (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf() || a.id.localeCompare(b.id),
  );
}

export const readingTime = (a: Article) =>
  Math.max(2, Math.round((a.body ?? '').split(/\s+/).length / 220));

export const longDate = (d: Date) =>
  d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

// Unsplash serves through imgix, so every size is one URL parameter away. Browsers get AVIF,
// where quality 50 looks the same as 70 at full size and weighs a third less.
const BASE = 'https://images.unsplash.com/photo-';

export function unsplash(id: string, w: number, ratio?: number, q = 50) {
  const h = ratio ? `&h=${Math.round(w / ratio)}` : '';
  return `${BASE}${id}?auto=format&fit=crop&w=${w}${h}&q=${q}`;
}

export function unsplashSet(id: string, widths: number[], ratio?: number) {
  return widths.map((w) => `${unsplash(id, w, ratio)} ${w}w`).join(', ');
}
