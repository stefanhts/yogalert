export async function registerClass(store, id, now = () => new Date()) {
  if (!id) throw new Error('Missing class id');
  const fallback = Math.floor(now().getTime() / 1000) + 30 * 86400;
  const startMs = Date.parse(id.split('|')[1] ?? '');
  const ttl = Number.isNaN(startMs) ? fallback : Math.max(fallback, Math.floor(startMs / 1000) + 86400);
  await store.markRegistered(id, ttl);
}
