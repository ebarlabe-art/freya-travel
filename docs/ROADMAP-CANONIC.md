# Freya Travel · Roadmap canònic

**Versió:** 1.5
**Data de tall:** 27 de novembre de 2026  
**Versió de referència:** PWA v94 (`61f68a6`), ús físic confirmat per la Product Owner.  
**Estat del document:** CANÒNIC

> Aquest document substitueix els roadmaps anteriors com a guia operativa del projecte. Els documents i roadmaps previs es conserven com a historial de decisions. Qualsevol nova idea s'ha d'ubicar dins d'aquest roadmap o incorporar-se mitjançant una revisió numerada.

---

## Actualització operativa · 27/11/2026

- ✅ C1 · Travel Book digital i Portable: v92, PR #275, `bd9c233`. Exportació HTML autònoma amb fotos optimitzades i originals preservats; prova real d'un àlbum de 22 pàgines aprovada a l'iPhone. PDF natiu experimental i impressió professional fora del camí crític.
- ✅ B1.1 · Planificació de trajectes: prova física a l'iPhone de selecció, càlcul, marge, avís de temps insuficient i obertura de Google Maps, després de les correccions v87-v89.
- ✅ B3 · Consulta offline: reobertura de la PWA en mode avió, viatge, itinerari, vols, allotjament, activitats, checklist, indicador i reconnexió aprovats.
- ✅ B3 · Documents i gestor offline: v93 (#276) va revelar el topall de 30 documents; v94 (#277, `61f68a6`) elimina el topall i adapta l'espai a l'estimació del navegador, amb control explícit de còpies i protecció per document/viatge. 1.061 proves locals reportades i CI 7/7; Product Owner confirma que funciona a l'iPhone. No s'eliminen còpies per antiguitat o manca d'espai.
- ✅ B3 · Tancament voluntari de sessió: 6/6 comprovacions físiques reportades, inclosa lectura offline del PDF, bloqueig després de sortir offline i recuperació amb el mateix compte sense nova descàrrega.
- 🧪 B3 · Pendent caducitat real de token sense xarxa, reobertura i revalidació en reconnectar. No donar per tancat tot el gate P0 fins a verificar-ho. B1/B2 durant un viatge real també pendents.
- A2: importació real de vols BCN/BRU v90 (#273) aprovada per la Product Owner; no reobrir les incidències resoltes. La resta de variants A2 no es consideren acreditades per aquesta prova.
- C2 · Següent desenvolupament: Diari de viatge, captura ràpida amb veu i text, amb reutilització del context i dels records. Avançar sense desplaçar els gates P0 pendents.
- E3/E4 · Preparar un dossier tècnic i funcional de l'aplicació abans de la publicació: inventari de mòduls, arquitectura i mapa del codi, model de dades, integracions, seguretat, proves, desplegament, manteniment i costos. Referències al codi i a la documentació existent; no crear un segon roadmap ni incloure credencials o dades personals.

Les anotacions històriques inferiors es conserven; en cas de discrepància amb estats antics preval aquesta actualització datada. Les validacions físiques es basen en el retorn de la Product Owner, no en una nova auditoria.

## 1. Nord del producte

Freya Travel no és només una app per guardar reserves. És un **assistent personal de viatge** que acompanya tot el cicle:

**Somiar → Preparar → Viure → Recordar**

Aquesta seqüència és també la jerarquia de navegació del producte: Freya ha de canviar el protagonisme de la interfície segons el moment del viatge. Quan un viatge acaba, **Recordar passa al davant**.

Principis que continuen sent obligatoris:

1. **No fer perdre temps al viatger.**
2. **La informació s'introdueix una sola vegada.**
3. **La IA ajuda; l'usuari decideix.**
4. **Tot està relacionat:** activitats, reserves, documents, fotos, notes i context.
5. **Els records tenen el mateix valor que la planificació.**
6. **Freya no fingeix èxits:** si una dada no s'ha desat o actualitzat al servidor, no diu que ho ha fet.
7. **DURANT el viatge, la informació crítica ha de ser immediata i fiable.**

---

## 2. Llegenda

- ✅ **FET** — implementat i incorporat al producte.
- 🟡 **PARCIAL** — base real implementada, però falta completar l'experiència o l'abast.
- ⬜ **PENDENT** — encara no implementat com a funcionalitat de producte.
- 🔵 **FUTUR** — deliberadament fora del nucli que hem d'acabar ara.
- 🧪 **GATE** — comprovació obligatòria abans de considerar un bloc tancat.

---

## 3. Foto real del producte avui

### 3.1 Base i fiabilitat

| Bloc | Estat | Situació real |
| --- | :---: | --- |
| Login i sessió | 🟡 | Tancament voluntari offline i reentrada del mateix compte validats; pendent caducitat real sense Internet |
| Recuperació de contrasenya | ✅ | Validada també en ús real |
| PWA / instal·lació | ✅ | Operativa |
| Múltiples viatges | ✅ | Crear, llistar, seleccionar i reprendre |
| Navegació i retorn de context | ✅ | Home, viatge, Builder, historial i retorns específics |
| Checklist universal | ✅ | Compartida dins del viatge |
| Documents | ✅ | Mòdul operatiu |
| Offline V1/V2 | 🟡 | Consulta principal, documents i gestor v94 validats físicament; gate de caducitat real pendent |
| Escriure offline | 🔵 | No es fingeix desament; una possible cua offline queda per una V2 si aporta valor |

### 3.2 Peces operatives del viatge

| Peça | Estat | Situació real |
| --- | :---: | --- |
| Allotjaments | ✅ | Reserva, ubicació, contacte, documents, estat, cost |
| Vols | ✅ | Dades operatives, documents, estat, cost i cerca integrada |
| Activitats | ✅ | Reserva, entrada, documents, notes, Maps, fotos contextuals, estat |
| Transport local/intern | ✅ | Separat d'activitats i integrat al Build/itinerari |
| Cotxe de lloguer | ✅ | Reserva, contracte/dades, fotos entrega/devolució, estat i cost |
| Aparcament | ✅ | Reserva, plaça, GPS/foto |
| Estat de la peça | ✅ | Planificació / Reservat / Confirmat / Cancel·lat coherents |
| Fet / Desfer | ✅ | Progrés compartit sense alterar l'estat comercial |
| Itinerari consolidat | ✅ | Projecta peces operatives i elements manuals |
| Home contextual DURANT | ✅ | Ara, següent, plans, fets, accions operatives |
| Notificacions | ✅ | Circuit universal reparat després d'Eivissa i desplegat |

### 3.3 Fotos i records

| Bloc | Estat | Situació real |
| --- | :---: | --- |
| Fotos compartides | ✅ | Operatives |
| Fotos contextuals | ✅ | Dia/activitat/planning, editor i navegació |
| Crear àlbum | ✅ | Editor i lector digital operatius; prova física C1 |
| Diari | ⬜ | Pendent |
| Travel Book | ✅ | Lector digital i exportació Portable v92 validada físicament; impressió futura |

### 3.4 Col·laboració

| Bloc | Estat | Situació real |
| --- | :---: | --- |
| Membres per viatge | ✅ | Infraestructura i permisos existents |
| Unir-se amb codi | ✅ | Flux existent |
| Edició compartida / Realtime | ✅ | Present en els principals mòduls |
| Gestió completa de participants | 🟡 | Falta una experiència pròpia per veure, convidar, retirar i gestionar accés |

---

## 4. Estat del Travel Builder

| Bloc | Estat | Resultat |
| --- | :---: | --- |
| TB-01 / 01.1 · Trip Brief | ✅ | Model estructurat de necessitats i preferències |
| TB-02 · Entrada Builder | ✅ | Dissenya / Inspira'm / Ja sé on / Tinc una idea / reprendre |
| TB-03 · Brief viu | ✅ | Edició progressiva i segura |
| TB-04 · Propostes | ✅ | Generació, exploració, rondes i historial |
| TB-04.4 · Handoff | ✅ | Proposta → viatge operatiu |
| TB-04.4.2 · Resolució de llocs | ✅ | Llocs i zona horària factuals |
| TB-05 · Confirmació | ✅ | Confirmació manual i evidències |
| TB-06 · Costos i pressupost | ✅ | Cost per peça + pressupost viu |
| TB-07 · Cerca | ✅ | Contracte i infraestructura de cerca |
| TB-08 · Build operatiu | ✅ | Vols, allotjament, jerarquia de peces i integració amb pressupost |
| TB-08.5 · Cerca d'allotjament | 🟡 | UX/contracte fets; proveïdors d'hotel encara sense cerca live |
| TB-09 · Ajustos assistits | ✅ | CLOSED · revisió, propostes explícites, cobertura segura i porta final de seguretat |

### Proveïdors

- **Skyscanner Flights:** integració real existent.
- **Geoapify / resolució de llocs:** servei real desplegat.
- **Booking / Expedia / Kayak per hotels/cotxes:** adapters preparats, però la cerca live encara no està activada.
- Regla: **no prioritzar la capa comercial per davant de completar l'experiència Freya.**

---

# 5. Roadmap des d'ara fins al producte publicable

## FASE A · Tancar ABANS: el viatge es construeix i es prepara sol

### A1. TB-09 · Ajustos assistits del viatge
**Prioritat: ✅ CLOSED**

Objectiu: un cop existeix un viatge construït, Freya ajuda a millorar-lo sense substituir la decisió de l'usuari.

**TB-09.1 ✅** — revisió read-only del viatge: solapaments, marges curts, dies carregats, peces sense encaixar, estats pendents i documents absents. Cada avís porta al planning i no modifica cap dada.

**TB-09.2 ✅** — propostes deterministes sobre planning manual flexible, amb explicació, confirmació explícita, control de conflictes i opció personal “Ara no”. Cap vol, hotel, activitat reservada, estat comercial o document es modifica automàticament.

**TB-09.3 ✅** — cobertura ampliada: pot moure qualsevol costat flexible d’un conflicte exacte i redistribuir peces manuals opcionals/flexibles de dies massa carregats, preservant el tipus d’horari i comprovant col·lisions.

**TB-09.4 ✅** — tancament de qualitat: porta de seguretat abans de qualsevol escriptura, revalidació de peça manual/flexible, versió exacta i whitelist estricta dels únics camps temporals que Freya pot modificar.

Ha d'arribar a poder detectar/proposar, entre altres:
- incompatibilitats d'horaris;
- massa càrrega en una franja;
- buits aprofitables;
- distàncies/logística poc raonables;
- elements pendents de confirmar;
- alternatives que respectin el Brief;
- ajustos que l'usuari accepta o rebutja explícitament.

**CLOSED quan:** cap ajust canvia el viatge sense consentiment; cada proposta explica què modifica i per què; historial/estat queden coherents.

### A2. Importació intel·ligent

**P0 · Programa de Brussel·les (25/11/2026, v84 preparada).** Sobre la v83, cal convertir les propostes de taules horàries amb evidència vàlida en activitats incorporables. El selector de fitxers s’obre directament. Es revisen les activitats agrupades per dia, amb correccions al costat de les files afectades i conciliació avançada disponible. Confirmació expressa i desament atòmic existents. Cas sintètic de dos dies i 17 activitats. Validació física privada i publicació pendents d’autorització.

**P0 · Vall d’Aran (3/11/2026, branca no publicada).** Bloqueig de lectura de PDF llegible: associació visual hora/títol, dates contextuals del període global i alternatives opt-in. Reutilitzar extractor i RIG, amb cites verificables, confirmació humana i prova del PDF original. Branca `codex/p0-aran-pdf-import`; preval sobre noves funcionalitats. Tests anotats no acrediten lectura IA real ni validació física: aquestes dues proves són gates pendents. Es mantenen tots els pendents A2/A3 següents.

**Correcció física #210 (3/11/2026, branca no publicada).** Agrupar trajectes compartits també a l’agenda, conservant bitllets individuals, i retirar preferències concloents de la comparació PDF quan falta durada o el solapament només implica un àpat flexible. Reutilitza #207/#209; verificació museu/parc preservada. Cap publicació sense autorització; els pendents següents es mantenen.

**Correcció #208 (2/11/2026, branca no publicada).** Connectar identitat de vols #207 al motor RIG, fer explícita la comparació abans/després i prioritzar recomanacions horàries revisables amb confiança i dades pendents. Reutilitzar RIG-03B/RIG-04; cap nou motor, migració o canvi remot. Validació sintètica i autorització abans de publicar. Es conserven tots els pendents A2/A3 següents.
**Prioritat: P0/P1**

**Validació addicional Riga (1/11/2026, branca, no publicada).** Correcció limitada del fals solapament entre registres de vols completament idèntics, botó per tornar a revisar les decisions de coincidències mentre l'esborrany segueix obert i recomanacions més llegibles. No alterar el conflicte verificat del museu/parc ni les reserves. La importació tancada/recarregada no es recupera en aquesta correcció; no inventar persistència ni canviar el contracte del PDF temporal. Després de CI i verificació física autoritzada, reprendre A2/A3 sense ampliar aquesta fase.

**Tancament acotat #198 (1/11/2026).** Pantalles flaix de #197 validades físicament segons la usuària: conservar-les. Corregir només visibilitat dels conflictes horaris verificats (flaix després de coincidències i distintius al planning) i impedir confirmació sense revisió explícita. Branca `codex/verified-conflicts-198`, no publicada. Després de revisió/validació, reprendre A2/A3 sense una nova fase d’integració. Tots els pendents següents es mantenen.

**Últim ajust acotat P0 · issue #196 (1/11/2026).** PR #195 fusionada, però la validació física reportada encara mostra massa diagnòstics. Preparar pantalles flaix només per coincidències, recomanacions del planning complet i resum en dues seccions; prioritat al viatge buit. Reutilitzar RIG-03B/RIG-04, sense nova fase ni motor. Branca `codex/import-flash-review-196`, PR en esborrany; no desplegada. Si la prova física posterior amb el PDF real no supera aquest últim intent, aparcar aquesta integració i reprendre A2/A3. Es preserven tots els pendents següents.

**Correcció prioritària P0 · issue #194 (revisió 1/11/2026).** Després de RIG-03B/RIG-04 i la PR #193, unificar lectura del PDF, comparació, proposta d'integració i detecció de conflictes en un sol procés automàtic. L'usuari revisa les excepcions i confirma; cap coincidència parcial es considera automàticament nova. Reutilitzar els motors i el desament atòmic. Proves sintètiques Chromium/WebKit amb iPhone i viatges buits/existents; publicació i validació física encara pendents.

Aquesta correcció és un **bloqueig funcional d'A2**, no una línia de desenvolupament paral·lela. Un cop validada, reprendre els pendents d'A2 i després A3 segons l'ordre canònic. Es mantenen tots els pendents següents. La correcció prepara l'anàlisi temporal dels PDF nous i ajorna la conservació a Documents fins a la confirmació explícita. L'Edge corresponent ha de precedir el frontend en un desplegament futur autoritzat.


La base d'importació de reserves ja està implementada per PDF/imatge en vols, allotjament, activitats, transport local i cotxe, amb revisió abans d'escriure.

Pendents i ampliacions:
- correu/reserva quan sigui útil;
- Word/Excel quan aporti valor;
- **importar un itinerari complet des d'un PDF**: detectar dies, hores, llocs, activitats i altres elements del planning, mostrar una previsualització editable i, només després de confirmació, construir l'itinerari dins Freya;
- **revisar la coherència de l'itinerari abans d'escriure**: detectar solapaments, seqüències horàries incoherents, marges insuficients entre punts, canvis de dia o zona horària problemàtics i altres conflictes que es puguin acreditar amb les dades disponibles; reutilitzar les regles de revisió de TB-09 sempre que sigui possible;
- mostrar els conflictes com a avisos amb explicació, sense corregir ni reordenar automàticament el viatge;
- evitar duplicats si part de l'itinerari ja existeix;
- conservar el document original com a evidència/font del viatge.

Freya ha d'extreure una proposta de dades i **demanar confirmació abans d'escriure**.

**CLOSED quan:** una reserva o un itinerari en PDF es pot convertir en peces operatives de Freya sense reintroduir manualment la mateixa informació.

### A3. Participants
**Prioritat: ✅ CLOSED · 24/11/2026 · PR #258, PWA v76**

Completar la capa de producte sobre la infraestructura existent:
- llista de membres del viatge i rol de propietari;
- convidar/compartir amb el codi existent;
- nom visible autogestionat per cadascú, compartit amb Despeses sense duplicar dades;
- retirar accés de manera efectiva, inclosa la impossibilitat de tornar a entrar amb el mateix codi;
- determinar què passa amb despeses/liquidacions històriques i permisos quan un membre abandona el viatge;
- comportament clar quan s'acaba el viatge.

**A3.1 (publicat):** llista de participants i identificació de propietari, nom propi editable reutilitzant `trip_members` i `trip_expense_member_labels`. Prova física confirmada amb dos comptes; cap correu privat exposat.

**A3.2 (publicat):** revocació transaccional al servidor, rotació del codi d'invitació i bloqueig dels dos mecanismes d'entrada (actual i llegat). Despeses històriques preservades. Migració `20261124191045` aplicada i verificada, 7/7 CI i desplegament GitHub Pages correcte. Només la persona propietària pot retirar membres; comprovat per la usuària que els dos membres es veuen i que el botó correspon a l'organitzadora. Cap prova de revocació de participants reals, per evitar canviar accessos sense necessitat. Còpies offline preexistents fora de l'abast de revocació remota.

**CLOSED quan:** la propietària pot gestionar tot l'equip del viatge des de Freya sense dependre d'eines externes, amb els permisos revocats i revalidats.

---

### A4. Preparació intel·ligent · Consells de Freya
**Prioritat: P1 · A4.1 validada a l’iPhone (v78, PR #260) · A4.2 a `main` (v79, PR #261)**

Capa d'ajuda contextual abans i durant el viatge, **no** un calaix genèric de «Recomanacions» ni la IA predictiva futura. S'activa segons país/destinació, dates, etapa del viatge i activitat, amb font i data de verificació; no presenta informació legal o tarifària obsoleta com a actual.

- **Documentació:** passaport, ETA/visat, permisos, QR/registre d'entrada i requisits del país.
- **Diners:** moneda, pagaments, efectiu, targetes i consells contextuals.
- **Transport:** targetes locals, contactless, abonaments, apps, límits/topalls i funcionament.
- **Tecnologia:** endolls, eSIM, internet i apps útils.
- **Clima/equipatge:** previsió actualitzada i consells pràctics.
- **Cultura:** propines, normes, hàbits, festius i qüestions pràctiques.
- **Activitats:** durada, horaris, cues, punts imprescindibles i consells vinculats a la visita, sense alterar reserves.

**Exemples de referència:** Japó (Visit Japan Web/QR, Suica); Londres (ETA, contactless i topall de transport). Són casos a verificar per dates, no dades permanents.

**A4.1 (publicat amb PR #259, v77):** la IA cerca informació actual per **qualsevol destinació**, sense catàleg fix de països. S'activa automàticament en preparar o obrir el viatge, llegeix només les destinacions i dates ja registrades amb permisos de membre, cerca fonts web, i proposa avisos contextuals sobre entrada/documentació, pagaments, transports, connectivitat, equipatge i hàbits. Cada avís ha de contenir una font recuperada realment a la cerca, un enllaç HTTPS i la data de l'última consulta; si no hi ha evidència suficient, no inventa informació. Resultats temporals amb memòria cau per usuari/viatge (72 h) per limitar costos. El backend nou `trip-insights` és una Edge Function dins del Supabase original, amb les claus i l'arquitectura d'IA ja existents, sense modificar cap taula.

**A4.1 (v78, PR #260):** una targeta destacada obre una pantalla pròpia amb el progrés de la cerca, estats d’error i reintent, resultats, fonts i data. Validació física a l’iPhone confirmada per l’usuària.

**A4.2 (v79, PR #261):** localització del nom i dels textos de la interfície dels Consells de Freya, incorporada a `main`. Les recomanacions per activitat continuen pendents.

**CLOSED quan:** un viatger rep avisos pràctics i rellevants amb informació verificable, data de vigència i una manera clara de consultar la font oficial, sense haver de buscar-los en una pantalla buida.

### A5. Moneda i canvi de divisa
**Prioritat: P1 · TANCADA · PWA v80 publicada i validada físicament a l’iPhone (PR #262)**

- Conversor al tauler de cada viatge, accessible durant la preparació i durant el viatge. Detecta les divises de les parades i ofereix selecció manual en viatges amb una o més monedes.
- Converteix entre moneda habitual i moneda local, amb inversió en un toc. Quan els codis coincideixen, mostra l’import directament.
- Cotitzacions orientatives diàries d’ExchangeRate-API, amb font i hora de la publicació en UTC. L’última cotització vàlida es conserva al dispositiu per a ús fora de línia.
- La conversió i l’avís sobre comissions es mostren a l’eina de moneda. El pressupost i els registres de despeses i liquidacions mantenen les monedes i imports originals.
- El futur centre de despeses vinculat amb TB-06 i el mòdul de Despeses compartides queda fora de l’A5.

**CLOSED quan** es pot convertir una quantitat amb tipus i data coneguts i queda clar que el resultat és una estimació del canvi.

---

### UX-01. Convergència visual dels viatges

**Estat** · CLOSED. PWA v81 publicada (PR #263), validada físicament a l’iPhone i aprovada per la Product Owner.

El mosaic de Londres és el patró visual del tauler dels viatges. Es comparteixen les targetes amb icona, títol, subtítol i indicadors existents. Els taulers genèrics mostren dues columnes en mòbil quan hi ha espai i fins a tres a l’escriptori en les seccions amb més targetes. El contingut i els accessos continuen responent al tipus de viatge i a la fase. Els textos del mosaic segueixen els cinc idiomes d’A4.2.

En PREPARAR destaquen les entrades de preparació disponibles. En VIURE, el bloc Ara i Següent precedeix la preparació i les eines. En RECORDAR, l’àlbum i les fotos són les primeres entrades, amb les peces i l’arxiu disponibles a sota. El Londres llegat conserva el seu itinerari, la guia i els accessos propis.

Validació de Londres, Riga i Tallinn i Eivissa a 390 i 1280 px, amb comprovació addicional a 320 px. Després de validar UX-01, reprendre directament B1.

---

## FASE B · Tancar DURANT: Freya viatja amb tu

La base DURANT ja és funcional. Aquesta fase és de completar, no de reconstruir.

### B1. Temps per arribar / logística immediata
**Prioritat: P1 · PWA v82 a `main` (PR #264)**

Ara i Següent mostra una estimació per a la propera visita amb hora concreta i punt d’arribada verificable. L’origen pot ser la ubicació puntual del dispositiu, l’activitat anterior, un lloc desat o una adreça triada explícitament. El marge de seguretat és de 10 minuts per defecte. Freya mostra la durada, l’hora local recomanada de sortida, el marge restant, un avís i els accessos a la ruta i als documents vinculats.

Es reutilitzen les funcions `itinerary-route` i `place-resolution` i Geoapify. Hi ha opcions a peu, en vehicle o en transport públic segons cobertura. Els temps són estimacions, amb el trànsit i els horaris en directe fora de l’abast. El bloc conserva l’agenda visible quan un punt és ambigu, la ubicació es denega o la connexió falla. La ubicació puntual es consulta només a petició de l’usuari.

La v82 va introduir el contracte compatible de `itinerary-route` que reutilitza B1.1. Cap migració ni pla de pagament nou.

### B1.1. Planificació de trajectes abans del viatge
**Prioritat: P1 · PWA v83 publicada (PR #265)**

A Itinerari, selecciona un dia futur i calcula el trajecte fins a una activitat amb hora i ubicació conegudes. Es pot sortir de l’activitat immediatament anterior, de l’allotjament, d’un lloc desat o d’una adreça cercada explícitament. El càlcul reutilitza la targeta de B1, el servei de rutes i la comprovació de conflictes horaris. El marge es calcula des del final previst de l’activitat anterior o des de l’hora de sortida indicada. Quan falta aquesta dada, es mostren la durada i l’hora recomanada de sortida. Els trajectes de dies futurs es demanen individualment i es presenten com a estimacions. Ara i Següent manté la logística immediata de B1.

**CLOSED (26/11/2026):** validació física de B1.1 a l'iPhone amb un viatge futur real, inclosos càlcul, marge, conflicte i Google Maps. B1/B2 durant un viatge real continuen pendents.

### B2. Revisió E2E DURANT
**Prioritat: P0 abans de publicació**

Prova física real:
- iPhone/PWA;
- dos membres;
- notificacions;
- Home Ara/Següent;
- documents/entrades;
- Maps;
- Fet/Desfer;
- canvi de cobertura;
- reobertura de l'app;
- dades offline;
- conflictes Realtime.

### B3. Offline V2
**Prioritat: P0 abans de publicació**

La prova real ja ha demostrat que l'offline actual no és suficient: la PWA pot obrir l'esquelet de l'app, però no garanteix l'accés útil a les dades del viatge quan no hi ha xarxa.

**Primera capa obligatòria (P0): consulta offline fiable**
- Home Ara/Següent;
- itinerari;
- vols;
- allotjament;
- activitats;
- transport local;
- cotxe;
- checklist;
- aparcament;
- documents/entrades essencials;
- indicador clar de mode offline i hora de l'última sincronització;
- resincronització automàtica en recuperar connexió.

**Porta de seguretat P0, acordada el 8/10/2026: continuïtat local sense cobertura**
- Amb una sessió prèviament iniciada, el viatger ha de poder consultar la informació autoritzada i preparada offline sense necessitat d'Internet en cada reobertura.
- **Caducitat de la sessió/token mentre no hi ha xarxa:** validar que no bloqueja per si sola la consulta local. Un token caducat no permet accedir al servidor ni autoritzar edicions.
- **Tancament de sessió voluntari:** revocar l'accés a la interfície, tancar els visors i eliminar la concessió de consulta local; conservar els documents privats xifrats i la clau local per recuperar-los automàticament quan **el mateix compte** es torni a autenticar en línia. Les dades operatives no xifrades es netegen en sortir. Això **no és un bloqueig criptogràfic de la clau**: Face ID/desbloqueig segur i una opció per esborrar totes les dades locals continuen pendents.
- **Reconnexió:** revalidar l'accés al servidor; gestionar revocacions, canvis de compte i pèrdua de permisos sense filtracions entre usuaris.
- **Experiència d'error:** substituir el missatge tècnic «Load failed» per una explicació clara quan falta xarxa per iniciar sessió.
- **GATE:** no donar aquest bloc per tancat fins a provar amb Safari/PWA instal·lada una caducitat de sessió real, un tancament explícit, la reconnexió i la neteja de dades locals.

**Desbloqueig local amb Face ID / codi del dispositiu (P1, pendent d'estudi tècnic)**
- Estudiar la viabilitat amb WebAuthn i autenticadors de plataforma a Safari i en una PWA instal·lada, amb registre inicial en línia i alternativa accessible.
- Face ID no substitueix l'autenticació al servidor, no renova sessions de Supabase i no s'ha de presentar com a garantia de seguretat sense validar el control criptogràfic de les claus locals.
- Verificar si el desbloqueig és realment possible sense Internet, la revocació, el canvi de compte i la compatibilitat abans d'implementar-lo. No convertir-lo en requisit de publicació fins que la viabilitat estigui acreditada.

**Segona capa (P1): escriptures offline**
- valorar Fet/Desfer i altres canvis locals amb cua de sincronització;
- resolució explícita de conflictes entre participants;
- mai mostrar un fals "desat" si el canvi encara no ha arribat al servidor.

**CLOSED P0 quan:** un viatger pot perdre cobertura i continuar consultant la informació essencial del viatge de manera fiable.

---

## FASE C · Construir DESPRÉS: el viatge no s'acaba quan tornes

### C0. Records com a Home natural del viatge passat
**Prioritat: P0**

Quan el viatge passa a estat passat, Freya canvia la jerarquia de la pantalla: **Records passa al davant** i deixa de ser una eina més. Les peces operatives continuen accessibles com a arxiu, però ja no són la prioritat principal.

Records agrupa, sense duplicar dades:
- Travel Book;
- Fotos;
- Diari;
- Mapes del record.

Les fotos deixen de presentar-se com una eina independent en els viatges passats i passen a formar part de Records. La mateixa galeria i les mateixes dades es reutilitzen; només canvia la navegació.

### C1. Crear àlbum / Travel Book
**Prioritat: P0 dins de DESPRÉS · nucli digital CLOSED (v92, 26/11/2026)**

A partir de les fotos contextuals existents:
- agrupar per viatge/dia/activitat;
- drecera “Crear àlbum”;
- selecció/reordenació;
- títols i petits records;
- portada;
- mapa;
- itinerari;
- fotos;
- textos/diari;
- restaurants i moments;
- estadístiques;
- àlbum digital immersiu, atractiu i usable des de l'iPhone;
- compartir;
- impressió física amb partner en una fase comercial posterior, desacoblada del model editorial.

**CLOSED quan:** un viatge acabat pot transformar-se en un record coherent sense reconstruir-lo manualment.

**Decisió 21/11/2026:** després de la validació a l'iPhone, l'exportació PDF nativa es considera experimental i no bloquejarà la publicació del producte digital. Es prioritza l'experiència de lectura amb fotografies grans i els records ja desats. El format per a impremta i la connexió amb partners es valoraran després, sense crear una aplicació paral·lela.

**C2.4.1 · Fotos reconeixibles i comentari opcional.** Després de la v99 l'Eva ha validat vinculació/desvinculació a iPhone però ha detectat que les fotos apareixen identificades per noms numèrics. La v100 en branca prepara miniatures en la selecció, vinculació també des de Fotos i publicació **separada, opcional i explícita** d'un fragment del Diari a l'àlbum compartit de Fotos, sense compartir el Diari complet ni les gravacions. Migració incremental i prova física pendents. La integració amb Travel Book continua a C2.5.

### C2. Diari de viatge, pensat per capturar sense robar temps
**Prioritat: P1 · pròxim desenvolupament acordat el 27/11/2026**

**Criteris aprovats per la Product Owner (27/11/2026):** records privats per defecte, compartició explícita amb companys de viatge; captura de veu sense cobertura amb conservació local fins a recuperar connexió; redacció assistida opcional, sense inventar vivències ni substituir el text original sense confirmació.

**C2.1 · CLOSED.** Publicada a la PWA v95 (PR #279, `322341f`), migració aplicada i validació física a l’iPhone 9/9. Inclou diari per dia, text manual, enregistrament i reproducció, persistència protegida, sincronització i eliminació confirmada.

**C2.2 · PWA v96 publicada.** Transcripció editable amb consentiment propi, detecció o selecció d’idioma, recuperació offline i eliminacions selectives. El 29/11/2026 l’Eva va provar la transcripció real en català a l’iPhone i va informar «Clavat!». Pendent de qualitat real del català tancat. La resta de comprovacions físiques de C2.2 conserven el seu estat anterior. Segons el relleu, la incidència de quotes es va resoldre el 28/11 amb Supabase Pro i Spend Cap actiu, i l’Eva va confirmar que tornava a accedir a la PWA. La modalitat comercial Bàsic/Pro de Freya continua pendent. El 30/11/2026 s’ha comprovat que `main` és a la fusió de la PR #280 (`f12251c`).

**C2.3 · PWA v97 publicada, recuperada a v98 i validada a iPhone (30/11/2026).** Redacció assistida opcional amb consentiment específic i connexió per iniciar la generació. Prioritza la correcció de l’autor, mostra la font i permet editar, acceptar o descartar un únic suggeriment. El record conserva la font i els originals. Pilot amb el compte verificat de l’Eva i quotes conjuntes de transcripció i redacció (una activa per compte, 20 intents per compte i 500 globals en 24 h). `gpt-6-luna` amb 4.000 caràcters d’entrada, 2.200 tokens de sortida i 35 segons al proveïdor. Estimació de 0,072 USD per 100 propostes amb 1.200 tokens d’entrada i de sortida per proposta. Contractes locals amb respostes simulades, prova SQL, flux mòbil Chromium i WebKit, compilació de Pages i paritat d’entrades verificats. La prova real d'edició en català ha funcionat a l'iPhone. Després de la incidència de càrrega v97, PR #282 (`168e110`) ha publicat v98 i l'accés al Diari s'ha verificat físicament. [Tarifa oficial](https://developers.openai.com/api/docs/models/gpt-6-luna).

**C2.4 · PWA v99 en branca, no publicada.** Vinculacions privades i explícites del record amb fotos de `travel_documents`, activitats de `trip_activities` i llocs/plans de `trip_itinerary_items`, associades al dia existent. Sense copiar originals ni dades de reserva, sense presumir visites fetes. Migració incremental aplicada al Supabase original amb versió remota `20261130142643` i RLS verificades; les proves de permisos i la prova focalitzada del navegador han passat. Pendent fusió/publicació de la PR #283 i prova física a l'iPhone. Les vinculacions guardades es poden consultar offline; crear-les o retirar-les requereix connexió.

**C2.5 · En preparació a la PWA v101, PR pendent.** L'editor del Travel Book reutilitza només el fragment expressament publicat a Fotos per a la mateixa fotografia. Proposta de subtítol per a pàgines noves; als llibres existents, revisió i incorporació voluntària sense sobreescriure textos guardats. L'import crea una còpia editorial modificable: retirar posteriorment la publicació de Fotos no elimina automàticament el text de la pàgina. No es consulta el Diari privat. Pendent CI, UX de revocació, validació visual i publicació autoritzada.

El diari s'ha de poder alimentar durant el viatge amb el mínim esforç, especialment **amb veu** des del mòbil. L'objectiu no és obligar a escriure mentre es viatja.

Per dia:
- nota de veu ràpida;
- transcripció editable;
- text manual opcional;
- fotos;
- notes/records;
- activitats i llocs vinculats;
- restaurants i moments;
- data i context reutilitzats automàticament.

La veu s'ha de convertir en contingut reutilitzable pel Diari i pel Travel Book. No duplicar informació ja existent ni demanar a l'usuari que torni a explicar allò que Freya ja sap.

### C3. Mapes del record
**Prioritat: P1**

**C3.1 · v102 en branca (01/12/2026).** Primera pantalla de Mapes del record a Records i entrada des del Travel Book; lectura protegida dels llocs ja desats a itinerari, activitats i allotjaments. Mostra per defecte només els marcats com a fets; permet consultar explícitament també llocs previstos, amb etiqueta diferenciada. Tria de dia o viatge complet, esquema geogràfic orientatiu, ordre de dades disponibles i accés al mapa cartogràfic extern per cada punt. Sense GPS passiu, noves subscripcions, processador de fotos, migracions ni escriptures. **Límit:** l'esquema no és una ruta real, no inclou encara un mapa cartogràfic interactiu amb marcadors múltiples ni s'incorpora a la composició exportada del Travel Book. Pendent CI i validació física. No fusionar o desplegar sense autorització.


Crear una representació visual del que es va fer:
- mapa de cada dia;
- mapa global del viatge;
- punts procedents de l'itinerari, activitats, allotjaments i llocs marcats com a fets;
- ordre del recorregut quan es pugui derivar amb fiabilitat;
- reutilització dins de Records i del Travel Book.

Per defecte Freya **no ha de rastrejar contínuament la ubicació**. El mapa es reconstrueix a partir de la informació del viatge. Un eventual track GPS real seria una funcionalitat separada, explícita i opt-in.

---

## FASE D · Proveïdors i capa comercial

**Només després que el nucli Freya estigui funcionalment complet.**

### D1. Hotels live
Activar un o més proveïdors reals sobre el contracte ja preparat.

### D2. Cotxes live
Activar cerca real quan el mòdul de cotxe i el Builder estiguin definitivament tancats.

### D3. Ampliació de vols
Valorar nous proveïdors només si aporten cobertura/preu/fiabilitat respecte a l'actual.

Regles:
- cap resultat comercial es converteix automàticament en reserva;
- separar sempre “oferta trobada” de “peça confirmada”;
- evitar dependència d'un únic proveïdor quan sigui raonable;
- no afegir integracions que empitjorin la simplicitat de l'experiència.

---

## FASE E · PREPUBLICACIÓ

### E1. Auditoria funcional
Tots els mòduls principals han de tenir:
- crear;
- editar;
- eliminar/cancel·lar quan correspongui;
- estat;
- errors comprensibles;
- retorn de navegació;
- comportament Realtime;
- comportament amb mala connexió.

### E2. Proves reals
🧪 iPhone/PWA  
🧪 Android/web si entra en abast de publicació  
🧪 dos usuaris simultanis  
🧪 viatge futur / actiu / passat  
🧪 connexió intermitent  
🧪 documents i fotos grans  
🧪 recuperació de sessió/contrasenya  
🧪 caducitat real del token offline, reobertura sense xarxa i reconnexió  
🧪 tancament de sessió: bloqueig d'accés, persistència de còpies xifrades, reentrada del mateix compte amb Internet i comprovació que no cal tornar a descarregar  
🧪 errors de login comprensibles quan no hi ha xarxa  
🧪 notificacions reals

### E3. Qualitat de producte
- coherència visual;
- onboarding;
- textos finals;
- accessibilitat bàsica;
- rendiment;
- gestió d'errors;
- monitoratge;
- privacitat i condicions necessàries per a publicació;
- neteja del llegat específic de Londres quan sigui segur fer-ho.

### E4. Release candidate
Una versió es considera candidata a publicació només si:
1. no hi ha P0 oberts;
2. les dades no es perden;
3. no hi ha falsos “desat”;
4. els fluxos ABANS/DURANT/DESPRÉS essencials són complets;
5. build, tests i desplegament passen;
6. hi ha validació física en dispositiu real.

---

# 6. FUTUR deliberat

No forma part del camí crític fins a publicació:

- 🔵 IA que aprèn preferències de l'usuari al llarg del temps.
- 🔵 Personalització predictiva entre viatges.
- 🔵 Marketplace propi.
- 🔵 Pagaments/reserva automàtica dins de Freya.
- 🔵 Xarxa social o sistema d'“amics”.
- 🔵 Automatitzacions que decideixin o modifiquin el viatge sense confirmació.
- 🔵 Escriptures offline amb cua i resolució de conflictes, si l'ús real ho justifica.

---

# 7. Ordre de treball canònic

A partir d'aquest document, l'ordre per defecte és:

1. **TB-09 · Ajustos assistits**
2. **Importació intel·ligent**
3. **Participants (A3)**
4. **Freya Insights (A4) i divises (A5), lliurament progressiu sense desplaçar gates P0 DURANT**
5. **Tancar DURANT / temps per arribar + E2E**
6. **Crear àlbum**
7. **Diari**
8. **Travel Book**
9. **Proveïdors hotels/cotxes i ampliacions comercials**
10. **Prepublicació i Release Candidate**
11. **IA personalitzada**, ja com a evolució posterior

Una nova idea només altera aquest ordre si:
- resol un P0 real;
- evita pèrdua de dades;
- arregla una regressió;
- o la Product Owner decideix explícitament canviar la prioritat.

---

# 8. Definició de “FET” a Freya Travel

Un bloc no està FET perquè “es vegi”.

Està FET quan:
- la persistència és correcta;
- funciona amb dades reals;
- no duplica informació;
- respecta permisos i viatge/usuari;
- gestiona errors i conflictes;
- té navegació/retorn coherent;
- passa proves automatitzades pertinents;
- passa build/paritat;
- està desplegat;
- i, si afecta DURANT/PWA, s'ha comprovat físicament en dispositiu quan sigui necessari.

---

# 9. Regla de govern del roadmap

**Aquest és el roadmap de referència.**

Quan aparegui una nova “coseta més”:
1. es descriu;
2. es classifica com P0/P1/P2/Futur;
3. s'ubica en una fase existent;
4. es comprova si substitueix o modifica alguna decisió anterior;
5. només llavors entra al desenvolupament.

Les revisions d'aquest document seran **v1.1, v1.2, v1.3...**.  
No es crea un roadmap paral·lel.

---

## Pròxim pas

**C2 · Diari de viatge amb veu.** Preparar el primer lliurament útil per a un viatge real: captura ràpida, text manual, transcripció editable, context del dia i vinculacions amb dades existents. Privacitat, compartició explícita i captura offline aprovades. La política de conservació permanent de l'àudio després de transcriure queda pendent de decisió. Reutilitzar Travel Book, fotos i notes sense duplicar fonts.

En paral·lel, completar quan sigui possible la prova física de caducitat real del token offline (B3) i B1/B2 durant un viatge real. No es reobren Travel Book Portable, B1.1, consulta offline, desament/gestor offline ni tancament voluntari de sessió sense incidència nova. Mantenir la resta de pendents del roadmap.

Dossier tècnic i funcional a E3/E4, basat en l'inventari i en el codi real.
