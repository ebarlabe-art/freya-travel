import { commercialOffers, commercialPartners, travelpayouts } from './partners.ts';
import type { PartnerPolicy } from './partners.ts';

type Product = {
  id: string; title: string; city?: string; country?: string; countries?: string[];
  originCity?: string; originCountry?: string; transportMode?: string;
  verifiedPlan?: { validUntil: string; coverage?: string; duration?: string;
    data?: string; compatibility?: string; price?: string };
  href: string; campaign: string; approvedDescription?: string; experienceId?: string;
};

// Static links and any future link API output must pass the same review.
async function approvedLink(href: string, hashes: readonly string[]) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(href));
  const hex = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  return hashes.includes(hex);
}

// Only reviewed, unexpired display facts. Never infer device compatibility.
function planFacts(plan: Product['verifiedPlan']) {
  if (!plan || typeof plan.validUntil !== 'string' || !(Date.parse(plan.validUntil) > Date.now())) return {};
  return Object.fromEntries((['coverage','duration','data','compatibility','price'] as const)
    .filter(key => typeof plan[key] === 'string' && plan[key]?.trim())
    .map(key => [key, plan[key]]));
}

// Server configuration only. No destination, ranking or user ID from the request.
export async function pilotOffers(
  authorization: string | null, env: (name: string) => string | undefined, request = fetch,
  category = 'activities', programs = travelpayouts.approvedPrograms,
) {
  if (!authorization?.startsWith('Bearer ')) return [];
  const policy: PartnerPolicy = {};
  const ranked = [];
  for (const partner of commercialPartners(programs)) {
    const { id: provider, category: service, host } = partner;
    const insurance = service === 'insurance';
    const requiresExperienceId = provider === 'byfood';
    const routeModes: readonly string[] | null = 'routeModes' in partner ? partner.routeModes : null;
    if (!host || service !== category) continue;
    try {
      const config = JSON.parse(env('PILOT_' + provider.toUpperCase()) || 'null');
      if (config?.activation !== 'beta' || !Array.isArray(config.testers) ||
          !config.testers.length || !Array.isArray(config.products)) continue;
      const links = new Map<string, Product>();
      for (const raw of config.products) {
        // One static referral per insurer. Ignore all catalog, policy and destination fields.
        const item = insurance ? { id: provider, title: provider, href: raw?.href, campaign: raw?.campaign } : raw;
        if (!item || !['id','title','href','campaign'].every(k =>
          typeof item[k] === 'string' && item[k].trim()) || links.has(item.id)) continue;
        // Public catalog identity across activity providers, separate from their own product codes.
        if (requiresExperienceId && (typeof item.experienceId !== 'string' || !item.experienceId.trim())) continue;
        if (service === 'esim') {
          if (!Array.isArray(item.countries) || !item.countries.length ||
              !item.countries.every((code: unknown) => typeof code === 'string' && /^[A-Z]{2}$/.test(code))) continue;
        } else if (!insurance && (typeof item.city !== 'string' || !item.city.trim() ||
                   typeof item.country !== 'string' || !/^[A-Z]{2}$/.test(item.country))) continue;
        if (routeModes && (!routeModes.includes(item.transportMode) ||
            typeof item.originCity !== 'string' || !item.originCity.trim() ||
            typeof item.originCountry !== 'string' || !/^[A-Z]{2}$/.test(item.originCountry))) continue;
        if ('linkHashes' in partner && !await approvedLink(item.href, partner.linkHashes)) continue;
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
    return commercialOffers(ranked, policy, user.id, programs).map(({provider,id,title,deeplink,service,network,brand}) => {
      if (service === 'insurance') return { provider, id, deeplink };
      const item = policy[provider]!.links.get(id) as Product;
      const description = typeof item.approvedDescription === 'string' ? item.approvedDescription : '';
      const offer = service === 'esim'
        ? { provider, id, title, deeplink, countries: item.countries, facts: planFacts(item.verifiedPlan) }
        : { provider, id, title, deeplink, description, city: item.city, country: item.country };
      if (provider === 'ferryhopper' || provider === 'omio') {
        return { ...offer, originCity: item.originCity, originCountry: item.originCountry, transportMode: item.transportMode };
      }
      const result = network ? { ...offer, network, brand, service } : offer;
      return service === 'activities' && typeof item.experienceId === 'string' && item.experienceId.trim()
        ? { ...result, experienceId: item.experienceId.trim() } : result;
    });
  } catch { return []; }
}
