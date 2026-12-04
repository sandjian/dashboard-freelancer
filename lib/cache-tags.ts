import { revalidateTag } from 'next/cache';

export const CACHE_TAGS = {
  user: (uid: string) => `user-${uid}`,
  dashboard: (uid: string) => `user-${uid}-dashboard`,
  invoices: (uid: string) => `user-${uid}-invoices`,
  expenses: (uid: string) => `user-${uid}-expenses`,
  cards: (uid: string) => `user-${uid}-cards`,
  banks: (uid: string) => `user-${uid}-banks`,
  clients: (uid: string) => `user-${uid}-clients`,
  companies: (uid: string) => `user-${uid}-companies`,
  agenda: (uid: string) => `user-${uid}-agenda`,
  catalogs: 'global-catalogs',
} as const;

export function invalidateUserCache(uid: string, extraTags: string[] = []) {
  revalidateTag(CACHE_TAGS.user(uid));
  revalidateTag(CACHE_TAGS.dashboard(uid));
  for (const tag of extraTags) {
    revalidateTag(tag);
  }
}
