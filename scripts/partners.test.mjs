import test from 'node:test';
import assert from 'node:assert/strict';
import { commercialOffers, partnerRegistry } from '../supabase/functions/travel-search/providers/partners.ts';

const activity = (provider, commission) => ({
  provider, service: 'activities', id: 'product1', title: 'Riga', commission,
  deeplink: 'https://www.viator.com/?email=private', raw: { document: 'private', commission },
  price: { amount: 25, currency: 'EUR', commission },
});
const config = (host, activation = 'beta') => ({
  activation, testers: new Set(['A']),
  links: new Map([['product1', { href: 'https://' + host + '/product1', campaign: 'pilot' }]]),
});
const policy = () => ({
  viator: config('www.viator.com'),
  civitatis: config('www.civitatis.com', 'enabled'),
});
const ranked = [activity('viator', 0), activity('civitatis', 100)];

test('no activation or inventory by default, independent server beta access', () => {
  assert.ok(partnerRegistry().every(p => p.activation === 'off' && !p.capabilities.length));
  assert.deepEqual(commercialOffers(ranked), []);
  const settings = policy();
  for (const user of [undefined, '', 'B']) {
    assert.deepEqual(commercialOffers(ranked, settings, user).map(o => o.provider), ['civitatis']);
  }
  settings.civitatis.activation = 'off';
  assert.deepEqual(commercialOffers(ranked, settings, 'A').map(o => o.provider), ['viator']);
  settings.viator.links.clear();
  assert.deepEqual(commercialOffers(ranked, settings, 'A'), []);
});

test('swapping commissions leaves recommendations, order and attribution unchanged', () => {
  const before = structuredClone(ranked);
  const offers = commercialOffers([...ranked, ranked[0]], policy(), 'A');
  assert.deepEqual(offers, commercialOffers([activity('viator', 100), activity('civitatis', 0)], policy(), 'A'));
  assert.deepEqual(offers.map(o => o.provider), ['viator', 'civitatis']);
  assert.deepEqual(ranked, before);
  assert.deepEqual(offers[0], {
    id: 'product1', title: 'Riga', service: 'activities', provider: 'viator',
    price: { amount: 25, currency: 'EUR' }, deeplink: 'https://www.viator.com/product1',
    attribution: { partner: 'viator', campaign: 'pilot', offer: 'product1' },
  });
});

test('unapproved or broken partner cannot contaminate another partner or ordinary search', () => {
  const settings = policy();
  const expected = commercialOffers(ranked, settings, 'B');
  for (const href of ['invalid', 'http://www.viator.com/', 'https://www.viator.com.evil.test/',
    'https://user@www.viator.com/', 'https://www.civitatis.com/', 'https://www.viator.com/#private']) {
    settings.viator.links.get('product1').href = href;
    assert.deepEqual(commercialOffers(ranked, settings, 'A'), expected);
  }
  settings.viator.links = null;
  assert.deepEqual(commercialOffers(ranked, settings, 'A'), expected);
  assert.deepEqual(commercialOffers([{ ...ranked[1], service: 'flights' },
    { ...ranked[1], id: 'unknown' }, activity('unknown', 99)], settings, 'A'), []);
});

test('unverified FHDN host blocks even explicit activation and a matching tester', () => {
  for (const activation of ['beta','enabled']) {
    const settings = { ...policy(), fareharbor: config('www.fareharbor.com', activation) };
    const partner = partnerRegistry(settings, 'A').find(p => p.id === 'fareharbor');
    assert.equal(partner.activation, 'off');
    assert.deepEqual(partner.capabilities, []);
    assert.deepEqual(commercialOffers([activity('fareharbor', 999), ...ranked], settings, 'A'),
      commercialOffers(ranked, policy(), 'A'));
  }
});
