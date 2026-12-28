import prisma from '@/lib/database';

/** Records something for the funnel (vuxi-db/scripts/funnel.ts). Never fails the request it is part of. */
export async function recordEvent(name: string, { path, detail }: { path?: string; detail?: string } = {}) {
  await prisma.event
    .create({ data: { name, path: path?.slice(0, 200), detail: detail?.slice(0, 1000) } })
    .catch((error) => console.error('Failed to record event:', error));
}
