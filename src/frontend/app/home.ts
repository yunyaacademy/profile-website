import * as v from 'valibot';

const text = v.pipe(v.string(), v.nonEmpty());
const paragraphs = v.pipe(v.array(text), v.nonEmpty());
const image = v.pipe(v.string(), v.regex(/^\/[^/]/));
const galleryItem = v.object({
  image_url: image,
  motion_url: v.nullable(image),
});
const project = v.object({
  slug: text,
  name: text,
  category: text,
  metric: text,
  caption: text,
  images: v.pipe(v.array(image), v.length(3)),
  details: paragraphs,
});
const home = v.object({
  profile: v.object({
    name: text,
    english_name: text,
    headline: text,
    intro_lines: paragraphs,
    portrait_url: image,
    story: paragraphs,
    email: v.pipe(v.string(), v.email()),
  }),
  gallery: v.array(v.array(galleryItem)),
  skills: v.array(v.object({ name: text, description: text })),
  projects: v.array(project),
});

export type HomeData = v.InferOutput<typeof home>;
export type Project = v.InferOutput<typeof project>;

const base = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') ?? '';

export async function fetchHome(signal: AbortSignal): Promise<HomeData> {
  const response = await fetch(`${base}/api/home`, {
    signal,
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`首页请求失败 (${response.status})`);
  return v.parse(home, await response.json());
}
