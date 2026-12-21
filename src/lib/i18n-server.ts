import { cookies } from 'next/headers';
import { langFromCookie, tr as trClient, type Lang } from './i18n';

/** Server-side language resolution from the `zv_lang` cookie. */
export async function getServerLang(): Promise<Lang> {
  const jar = await cookies();
  return langFromCookie(jar.get('zv_lang')?.value);
}

export async function serverTr(key: string): Promise<string> {
  return trClient(await getServerLang(), key);
}
