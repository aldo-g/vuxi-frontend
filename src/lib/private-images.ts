import { createClient } from '@supabase/supabase-js';

// Images of scans behind a login. The pipeline creates this bucket and stores addresses in it that can't be
// opened: they become links that expire just before they are sent to someone allowed to see them.
const PRIVATE_BUCKET = 'screenshots-private';
const LINK_SECONDS = 4 * 60 * 60;

const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

const base = () => `${new URL(process.env.SUPABASE_URL!).origin}/storage/v1/object`;
const storedPrefix = () => `${base()}/authenticated/${PRIVATE_BUCKET}/`;
const linkPrefix = () => `${base()}/sign/${PRIVATE_BUCKET}/`;

/** The storage path of a private image, if it belongs to this capture. */
export function privateImagePath(url: unknown, captureJobId: string): string | null {
  if (typeof url !== 'string' || !url.startsWith(storedPrefix())) return null;
  try {
    const [folder, name, ...rest] = decodeURIComponent(url.slice(storedPrefix().length)).split('/');
    return folder === `job_${captureJobId}` && name && rest.length === 0 ? `${folder}/${name}` : null;
  } catch {
    return null;
  }
}

/** Copies a response with this capture's private images turned into links. Check first that the user may see it. */
export async function withImageLinks<T>(data: T, captureJobId: string | null): Promise<T> {
  if (!captureJobId) return data;
  const paths = new Set<string>();
  const json = JSON.stringify(data, (_key, value) => {
    const path = privateImagePath(value, captureJobId);
    if (path) paths.add(path);
    return value;
  });
  if (paths.size === 0) return data;

  const { data: signed, error } = await supabase.storage.from(PRIVATE_BUCKET).createSignedUrls(Array.from(paths), LINK_SECONDS);
  if (error) throw error;
  const links = new Map(signed.map(({ path, signedUrl }) => [path, signedUrl]));
  return JSON.parse(json, (_key, value) => links.get(privateImagePath(value, captureJobId) ?? '') || value);
}

/** The reverse, for what the browser sends back: links expire, so they must not be saved. */
export function withoutImageLinks<T>(data: T): T {
  return JSON.parse(JSON.stringify(data), (_key, value) =>
    typeof value === 'string' && value.startsWith(linkPrefix())
      ? storedPrefix() + value.slice(linkPrefix().length).split('?')[0]
      : value
  );
}

/** True once anything private was stored for a capture. Later images of it must be private too. */
export async function hasPrivateImages(captureJobId: string): Promise<boolean> {
  const { data, error } = await supabase.storage.from(PRIVATE_BUCKET).list(`job_${captureJobId}`, { limit: 1 });
  // Without the bucket there has never been a private scan
  if (error && !/not found/i.test(error.message)) throw error;
  return !!data?.length;
}

export async function uploadPrivateImage(path: string, body: Buffer, contentType: string) {
  const { error } = await supabase.storage.from(PRIVATE_BUCKET).upload(path, body, { contentType, upsert: true });
  return { error, url: storedPrefix() + encodeURI(path) };
}

export async function removePrivateImages(paths: string[]) {
  if (paths.length > 0) await supabase.storage.from(PRIVATE_BUCKET).remove(paths);
}

/** Deletes all of a capture's images, public and private. */
export async function removeCaptureImages(captureJobId: string) {
  const folder = `job_${captureJobId}`;
  await Promise.all(['screenshots', PRIVATE_BUCKET].map(async (name) => {
    const bucket = supabase.storage.from(name);
    const { data } = await bucket.list(folder, { limit: 1000 }); // the default of 100 is less than one large capture
    if (!data?.length) return;
    const { error } = await bucket.remove(data.map((file) => `${folder}/${file.name}`));
    if (error) throw error;
  }));
}
