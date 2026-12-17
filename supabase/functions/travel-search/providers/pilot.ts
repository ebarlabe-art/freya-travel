import { commercialOffers, partners } from './partners.ts';
import type { PartnerPolicy } from './partners.ts';

type Product = {
  id: string; title: string; city: string; country: string;
  href: string; campaign: string; approvedDescription?: string;
};

// Server configuration only. No destination, ranking or user ID from the request.
export async function pilotOffers(
  authorization: string | null, env: (name: string) => string | undefined, request = fetch,
) {
  if (!authorization?.startsWith('Bearer ')) return [];
  const policy: PartnerPolicy = {};
  const ranked = [];
  for (const { id: provider, category: service, host } of partners) {
    if (!host) continue;
    try {
      const config = JSON.parse(env('PILOT_' + provider.toUpperCase()) || 'null');
      if (config?.activation !== 'beta' || !Array.isArray(config.testers) ||
          !config.testers.length || !Array.isArray(config.products)) continue;
      const links = new Map<string, Product>();
      for (const item of config.products) {
        if (!item || !['id','title','city','country','href','campaign'].every(k =>
          typeof item[k] === 'string' && item[k].trim()) || !/^[A-Z]{2}$/.test(item.country) ||
          links.has(item.id)) continue;
        links.set(item.id, item);
        ranked.push({ provider, service, id: item.id as string, title: item.title as string });
      }
      policy[provider] = { activation: 'beta', testers: new Set<string>(config.testers), links };
    } catch { /* Invalid partner configuration stays off. */ }
  }
  if (!ranked.length) return [];
  try {
    const response = await request(env('SUPABASE_URL') + '/auth/v1/user', {
      headers: { Authorization: authorization, apikey: env('SUPABASE_ANON_KEY')! },
      signal: AbortSignal.timeout(5000), redirect: 'error',
    });
    if (!response.ok) return [];
    const user = await response.json();
    if (typeof user?.id !== 'string' || !user.id || user.is_anonymous) return [];
    ranked.sort((a,b) => a.title.localeCompare(b.title, 'ca') || a.id.localeCompare(b.id));
    return commercialOffers(ranked, policy, user.id).map(({provider,id,title,deeplink}) => {
      const item = policy[provider]!.links.get(id) as Product;
      const description = typeof item.approvedDescription === 'string' ? item.approvedDescription : '';
      return { provider, id, title, deeplink, description, city: item.city, country: item.country };
    });
  } catch { return []; }
}
