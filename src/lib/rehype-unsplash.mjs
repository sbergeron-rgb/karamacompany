// Turns a Markdown image that points at images.unsplash.com into a responsive
// <figure>: fixed 3:2 crop, srcset, lazy loading, intrinsic size (no layout
// shift) and a figcaption built from the image title ("Photo by X on Unsplash").

const WIDTHS = [480, 760, 1080, 1520];
const RATIO = 2 / 3;

const src = (base, w) =>
  `${base}?auto=format&fit=crop&w=${w}&h=${Math.round(w * RATIO)}&q=50`;

function toFigure(img) {
  const base = String(img.properties.src).split('?')[0];
  const caption = img.properties.title;
  const picture = {
    type: 'element',
    tagName: 'img',
    properties: {
      src: src(base, WIDTHS[1]),
      srcset: WIDTHS.map((w) => `${src(base, w)} ${w}w`).join(', '),
      sizes: '(min-width: 900px) 860px, 100vw',
      alt: img.properties.alt || '',
      width: 1080,
      height: Math.round(1080 * RATIO),
      loading: 'lazy',
      decoding: 'async',
    },
    children: [],
  };
  const children = [picture];
  if (caption) {
    children.push({
      type: 'element',
      tagName: 'figcaption',
      properties: {},
      children: [{ type: 'text', value: caption }],
    });
  }
  return { type: 'element', tagName: 'figure', properties: { className: ['shot'] }, children };
}

const isUnsplash = (node) =>
  node.type === 'element' &&
  node.tagName === 'img' &&
  String(node.properties?.src || '').startsWith('https://images.unsplash.com/');

function walk(node) {
  if (!node.children) return;
  node.children = node.children.map((child) => {
    if (child.type === 'element' && child.tagName === 'p') {
      const real = child.children.filter((c) => !(c.type === 'text' && !c.value.trim()));
      if (real.length === 1 && isUnsplash(real[0])) return toFigure(real[0]);
    }
    walk(child);
    return child;
  });
}

export default function rehypeUnsplash() {
  return (tree) => walk(tree);
}
