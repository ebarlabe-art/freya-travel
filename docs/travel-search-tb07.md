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

## Partner Engine 03 · FareHarbor Distribution Network

FareHarbor reutilitza el pilot anterior amb la clau independent `PILOT_FAREHARBOR`. La configuració de partida fora del repositori és `{"activation":"off","testers":[],"products":[]}`. No cal crear el secret mentre estigui bloquejat. El servidor ignora aquesta configuració i la interfície descarta els enllaços mentre el domini sigui nul.

1. Obtenir un enllaç oficial FHDN i verificar amb la [documentació per a afiliats](https://help.fareharbor.com/hc/en-us/articles/42957556694811-FareHarbor-Distribution-Network-FHDN-for-affiliates) el domini exacte, el format de ruta, els paràmetres, les redireccions, els drets i l’avís obligatori. L’accés a l’article va retornar HTTP 403. La comissió del 15 %, l’absència de quota i de volum mínim són referències facilitades per l’Eva, pendents de confirmació.
2. En un canvi revisat, substituir el domini nul a `providers/partners.ts` i `activityOfferCards` pel domini exacte verificat, restringir el format si cal i actualitzar les proves de bloqueig amb casos positius i negatius. No admetre comodins. Verificar que l’URL completa, inclosos ordre, repeticions i codificació dels paràmetres, arriba intacta al navegador. Si caldria reescriure-la, mantenir el bloqueig.
3. Amb autorització, publicar travel-search i GitHub Pages. Seguir els passos 3 i 4 del pilot anterior amb productes aprovats i la cohort pròpia. Només activar `beta` amb autorització expressa de l’Eva. Per aturar el pilot tornar a `off`. Viator i Civitatis mantenen les seves configuracions independents.

## Partner Engine 04 · Travelpayouts

La xarxa distribueix marques. Cada marca té un identificador canònic, un servei i una cohort. La llista de programes aprovats és buida. No es pot activar cap marca només amb secrets. Les activitats reutilitzen l’acció existent. Les altres seccions demanen `partner_offers` només quan hi ha una marca publicada per al servei. Només s’envia el servei i la destinació es compara al dispositiu.

1. Abans d’autoritzar una marca, verificar el programa, condicions, atribució, drets, domini exacte, URL íntegra i destinació final de cada redirecció. Excloure identificadors personals, dades privades i marques amb adaptador directe. Reutilitzar l’identificador canònic sense àlies. Els partners directes del registre tenen preferència encara que estiguin apagats. Per a futurs adaptadors directes externs al registre, reservar també la seva clau a `commercialPartners`.
2. En una PR revisada, incorporar a `travelpayouts.approvedPrograms` la clau `brand` en minúscules alfanumèriques, `host` exacte, `category` i `linkHashes` (SHA-256 hexadecimal minúscul dels bytes UTF-8 de cada URL aprovada, sense salt de línia). A `travelpayoutsBrands` del client declarar només el nom visible, el mateix domini i categoria. Serveis disponibles: `flights`, `hotels`, `mobility` per al transport local, `cars` per al lloguer i `activities`. Sense comodins. Si el navegador normalitza l’URL, es rebutja. Un canvi de paràmetres requereix nova aprovació.
3. Amb autorització de publicació, desplegar travel-search amb JWT i GitHub Pages. Amb autorització comercial separada, configurar `PILOT_TRAVELPAYOUTS_<MARCA>` amb la clau en majúscules i el JSON del pilot 02. Només s’admet `beta` amb testers verificats. Per aturar una marca, posar-la en `off`. Verificar un compte inclòs i un d’exclòs.
4. Si s’autoritza l’API d’enllaços en el futur, el resultat haurà de passar pel mateix procés d’aprovació de l’URL abans d’entrar al camp `href`. No hi ha token, crides a Travelpayouts ni importació de catàlegs.

Les tres referències oficials han retornat HTTP 403 durant la preparació. Queda pendent contrastar [enllaços](https://support.travelpayouts.com/hc/en-us/articles/360027634052-How-to-create-and-use-affiliate-links), [API d’enllaços](https://support.travelpayouts.com/hc/en-us/articles/25289759198226-API-for-Travelpayouts-partner-links) i [APIs i fonts de dades](https://support.travelpayouts.com/hc/en-us/articles/41495156498578-Which-APIs-and-data-feeds-Travelpayouts-offers-and-how-they-differ).

## Partner Engine 05 · Verificacions pendents

L’accés als llocs de Discover Cars, Yesim, Saily, Holafly i Travelpayouts ha retornat HTTP 403. Per a cada marca falta confirmar l’admissió de Vola Vola, els termes i avisos aplicables, els costos, l’atribució i la disponibilitat del programa directe i a la xarxa. Triar un sol canal per identificador canònic. Si les condicions són equivalents, prioritzar Travelpayouts per reutilitzar-ne la gestió. Cal verificar el domini exacte, les redireccions i el SHA-256 de cada URL oficial completa abans de retirar el bloqueig i obtenir l’autorització de l’Eva.

- Discover Cars (`discovercars`). Verificar la destinació de recollida per ciutat i país i els drets del contingut de cada oferta.
- Yesim (`yesim`), Saily (`saily`) i Holafly (`holafly`). Confirmar per pla la llista de països ISO de dues lletres (`countries`). Per mostrar dades opcionals cal verificar amb el proveïdor la vigència (`verifiedPlan.validUntil`), cobertura, durada, dades, compatibilitat i preu amb moneda. No inferir la compatibilitat del dispositiu.

## Partner Engine 06 · Verificacions pendents

Les consultes a Expedia, Agoda, Trip.com i Travelpayouts han retornat HTTP 403. Per a cada marca falta verificar l’accés de Vola Vola al programa d’afiliació, els requisits i costos, les condicions d’atribució, els avisos exigibles i la disponibilitat directa o via Travelpayouts. Abans d’autoritzar un únic canal per marca cal confirmar els dominis exactes, redireccions, paràmetres i empremtes dels enllaços oficials i els drets del contingut. Per a Expedia cal acreditar l’afiliació independentment de l’accés B2B.

## Partner Engine 07 · Verificacions comercials pendents

Les consultes a KAYAK, Ferryhopper, Omio i Travelpayouts han retornat HTTP 403. Per a cada marca falta confirmar l’admissió de Vola Vola, els requisits i costos, l’atribució, els avisos exigibles i la disponibilitat directa o via Travelpayouts. Abans d’autoritzar un sol canal per marca, cal validar els dominis exactes, redireccions, paràmetres i empremtes dels enllaços oficials.

- KAYAK. Confirmar l’abast del programa d’afiliació per a vols i qualsevol servei addicional per separat.
- Ferryhopper. Confirmar les rutes de ferri, ports i sentits coberts pels enllaços.
- Omio. Confirmar les rutes i els modes admesos per a tren, autobús i qualsevol altre transport.

## Partner Engine 08 · Verificacions comercials pendents

Les consultes a TheFork, OpenTable i Travelpayouts han retornat HTTP 403. Per a cada marca i mercat cal confirmar l’elegibilitat de Vola Vola, els requisits d’accés, els costos, l’atribució, els avisos obligatoris i la disponibilitat directa o via Travelpayouts. Abans d’autoritzar un sol canal per marca, falta validar els dominis exactes, les redireccions, els paràmetres i les empremtes dels enllaços oficials, els drets del contingut i la correspondència dels identificadors d’un mateix restaurant entre proveïdors.

## Partner Engine 09 · Verificacions comercials pendents

Les consultes a byFood, AutoReserve i Travelpayouts han retornat HTTP 403. Per a cada marca falta confirmar elegibilitat, mercats, costos, atribució, avisos i drets sobre el contingut. Cal verificar el canal únic per marca, els dominis exactes, redireccions, paràmetres i empremtes de les URL oficials abans de sol·licitar l’activació.

- byFood. Verificar les categories autoritzades, incloses classes i degustacions. Assignar a cada experiència un `experienceId` públic compartit amb les ofertes equivalents dels altres proveïdors, conservant els codis de producte propis.
- AutoReserve. Verificar mercats i condicions de reserva i fer coincidir el camp `id` amb el de cada restaurant equivalent de TheFork o OpenTable.

## Partner Engine 10 · Assegurances de viatge

Les consultes públiques des de l’entorn han retornat HTTP 403, incloses Travelpayouts, EUR-Lex i BOE. Cap programa acreditat. Cal registrar per separat la font oficial vigent, el mercat, la data i les aprovacions de cada marca.

- Primera revisió per a Intermundial, IATI, Heymondo i Chapka. Després, Allianz Travel, AXA Assistance, World Nomads, SafetyWing i Europ Assistance.
- Per a cadascuna, confirmar admissió de Vola Vola com a aplicació, mercats i residències admesos, canal únic, costos, comissions, atribució, avisos i ús de marca. Si hi ha restriccions territorials, mantenir el bloqueig fins a poder garantir-ne el compliment.
- Validar jurídicament si la derivació remunerada sense assessorament, comparació ni venda constitueix distribució, i quins requisits de registre, informació i privacitat s’apliquen. Revisar l’article 2 de la [Directiva 2016/97](https://eur-lex.europa.eu/eli/dir/2016/97/oj), el [RDL 3/2020](https://www.boe.es/buscar/act.php?id=BOE-A-2020-1651) a Espanya i la normativa de cada mercat. No pressuposem cap exempció.
- Només amb autorització comercial i jurídica expressa per marca, revisar domini exacte, redireccions i SHA-256 d’un enllaç estàtic informatiu sense identificadors personals, dades mèdiques ni dades del viatge. Cal revisar el codi de servidor i client abans d’admetre el domini. El pilot existent PILOT_<ID> només necessita href i campaign per a aquesta categoria, amb accés beta verificat. Travelpayouts no admet la categoria i les nou identitats queden reservades.
