# TB-07 — Search preferences + first live provider adapter

## Scope
TB-07 is backend/domain plumbing only. TB-08 will expose search in the product UI.
No booking is created, no Trip Brief decision is mutated, and provider output never
becomes a confirmed reservation automatically.

## Brief → search contract
`compileFlightSearchFromBrief` builds a live-flight query only from explicit,
confirmed Trip Brief data. It fails closed when origin/destination are ambiguous,
dates are flexible rather than exact, there is no adult traveler, a child age is
unknown, or required search context (market/locale/currency/cabin) is absent.
It never picks the first of multiple user places and never turns an interpreted
decision into a search fact.

Flight decisions are carried as typed preferences with their decision ID and
strength. The first Skyscanner adapter deliberately does not claim support for
those preference filters yet. If an unsupported preference is hard, the adapter
returns no results. Preference/flexible items may accompany results but are
listed in `unapplied_preferences` so TB-08 can disclose them.

## Skyscanner Flights Live Prices
The server-only adapter uses the official Skyscanner partner APIs:
1. Flights Autosuggest resolves free-text origin and destination.
2. Flights Live Prices `/create` starts an exact-date round trip search.
3. `/poll` is called a bounded number of times and stops on COMPLETE.
4. Results are normalized to Freya's provider contract.

The API key is read only from `SKYSCANNER_API_KEY` in the Edge Function
environment. It is never returned to the client or added to the PWA bundle.

Prices respect Skyscanner's PriceUnit enum (whole/centi/milli/micro). Only HTTPS
booking links are exposed. If an itinerary has multiple booking links, Freya does
not pretend there is a single booking URL: all links are retained in sanitized
provider metadata and the top-level `deeplink` is omitted.

Provider place resolution is retained in each result so the future TB-08 UI can
show what Skyscanner actually resolved instead of silently treating provider
ranking as user intent.

## Non-goals
No hotel/car live adapter, no flexible-date indicative search, no ranking/winner,
no automatic price-to-budget write, no confirmation, no booking action, and no
frontend/PWA integration in TB-07.

## Partner Engine 02 · Pilot selectiu d’activitats

1. Abans d’activar, validar amb l’Eva els acords, els avisos exigibles, els drets del contingut i els enllaços generats a [Viator](https://partnerresources.viator.com/travel-content/links/create-links/) i [Civitatis](https://www.civitatis.com/en/affiliates). Revisar cada destinació i redirecció. Només s’accepten URL HTTPS canòniques de www.viator.com o www.civitatis.com sense credencials ni fragments. Si el format oficial o l’avís obligatori difereix, deixar el partner apagat i revisar el contracte. No editar paràmetres ni incorporar identificadors personals.
2. Amb autorització de publicació, desplegar primer la funció existent travel-search amb JWT i després GitHub Pages. Sense configuració, l’acció activity_offers retorna una llista buida. No cal migració.
3. Preparar fora del repositori un JSON per partner. Els camps són `activation` (inicialment `off`), `testers` (llista d’UUID de comptes autoritzats) i `products` (llista curta). Cada producte requereix `id` públic únic del proveïdor, `title`, `city` (nom canònic de la parada, London per a la guia de Londres), `country` (ISO de dues lletres en majúscules), `campaign` i `href` oficial íntegre. Només afegir `approvedDescription` amb permís explícit. No desar preus, inventari ni dades de viatges.
4. Amb autorització expressa d’activació, desar el JSON amb `activation` igual a `beta` a Edge Functions → Secrets del projecte existent, a `PILOT_VIATOR` o `PILOT_CIVITATIS` per separat. No hi ha mode públic. Comprovar amb un compte inclòs i un d’exclòs. Per retirar l’accés, treure l’UUID o posar `off` i tornar a obrir Activitats. Els enllaços externs ja lliurats no es poden revocar des de Vola Vola.
5. Cada compte verificat rep el petit catàleg públic dels partners autoritzats. La coincidència de ciutat i país es fa al dispositiu. L’ordre alfabètic només afecta les propostes externes. La reserva i la consulta de preus i disponibilitat es fan al proveïdor en obrir l’enllaç. No hi ha rastreig de clics.
