export type Photo = { name: string; src: string; preview: string; alt: string };
export type Content = {
  texts: Record<string, string>;
  prices: Record<string, { name: string; price: number }>;
  images: Record<string, { src: string; alt: string }>;
  galleries: Record<string, Photo[]>;
};
export type NewsBlock = {
  type: "paragraph" | "heading" | "list" | "quote";
  text: string;
};
export type News = {
  seoTitle?: string;
  seoDescription?: string;
  id: string;
  slug: string;
  title: string;
  date: string;
  cover: string;
  coverAlt: string;
  blocks: NewsBlock[];
  gallery: { src: string; alt: string }[];
  video: string;
};
let content: Content | null = null;
export function setContent(value: Content) {
  content = value;
}
export function getContent() {
  return content;
}
export function text(id: string, initial: string): string {
  const value = content?.texts[id] ?? initial;
  return value.replace(/\{\{price:([a-z0-9-]+)\}\}/g, (_match, key: string) => {
    const price = content?.prices[key]?.price;
    return price === undefined
      ? "Уточните стоимость"
      : price.toLocaleString("ru-RU");
  });
}
export function imagePath(path: string) {
  return content?.images[path]?.src ?? path;
}
export function imageAlt(path: string, initial: string) {
  return content?.images[path]?.alt || initial;
}
export function resolvedImageAlt(path: string, initial: string) {
  const image = Object.entries(content?.images ?? {}).find(
    ([original, value]) =>
      path === "/" + original || path === value.src || path === "/" + value.src,
  );
  return image?.[1].alt || initial;
}
