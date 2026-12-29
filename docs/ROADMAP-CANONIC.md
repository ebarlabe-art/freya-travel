# Vola Vola · Roadmap canònic

- **Versió del document** · 1.14
- **Data de tall** · 29 de desembre de 2026
- **Versió de referència** · PWA v109, `main` `c8f247f`. [PR #298](https://github.com/ebarlabe-art/freya-travel/pull/298) · [Desplegament confirmat a GitHub Pages](https://github.com/ebarlabe-art/freya-travel/actions/runs/47565723950)
- **Publicació funcional verificada** · [GitHub Pages](https://github.com/ebarlabe-art/freya-travel/actions/runs/52503513474) · `2328377a3fedd323b6e1f28f1140ac6ce7fb52da` · 29/12/2026
- **Desplegament anterior de referència** · PWA v126, `main` `370cf7f`, 12/12/2026. [PR #325](https://github.com/ebarlabe-art/freya-travel/pull/325) · [Pages v126](https://github.com/ebarlabe-art/freya-travel/actions/runs/49010891831)
- **Estat del document** · CANÒNIC

> Aquest document substitueix els roadmaps anteriors com a guia operativa del projecte. Els documents i roadmaps previs es conserven com a historial de decisions. Qualsevol nova idea s'ha d'ubicar dins d'aquest roadmap o incorporar-se mitjançant una revisió numerada.

---

## GC-02.3 · Fonts multilingües i ubicacions pendents · 29/12/2026

**Publicat.** [PR #391](https://github.com/ebarlabe-art/freya-travel/pull/391) · `d872426` · [GitHub Pages](https://github.com/ebarlabe-art/freya-travel/actions/runs/52503513474) · `2328377a3fedd323b6e1f28f1140ac6ce7fb52da`. Supabase confirma que `cultural-guide` v13 està activa amb JWT habilitat. Els cinc fitxers coincideixen amb la PR.

La guia pot mostrar una lectura amb font verificable sense coordenades. Cerca noms locals, diferencia l’esdeveniment del recinte acreditat i registra la referència dels errors de fonts abans de generar la proposta.

**Validació automatitzada.** 74 proves dirigides amb dades de prova. [CI](https://github.com/ebarlabe-art/freya-travel/actions/runs/52498562717) superada en Chromium i WebKit mòbil. Excepció acceptada de WebKit escriptori en obrir Riga des d’Inici.

**OpenAI.** Els registres consultats contenen errors 401 sense atribució confirmada a la clau nova. Les lectures públiques i les fitxes desades poden funcionar sense OpenAI. Cal acreditar una generació nova amb èxit.

**Pendent a l’iPhone.** Comprovar la Porta de Viru, el Mercat de Nadal i el carrer Pikk de Tallinn, les fonts reals i la ubicació quan sigui verificable. La consulta directa a Wikimedia durant el desenvolupament va quedar bloquejada pel proxy.

## IMP-04 · Importació de bitllets de transport · 29/12/2026

**Publicat.** [PR #390](https://github.com/ebarlabe-art/freya-travel/pull/390) · `d6128a7` · [GitHub Pages](https://github.com/ebarlabe-art/freya-travel/actions/runs/52489457971) · `d0150513a4678f08c0d23e6e51c8ab2b9c84820f`. Supabase confirma que `import-reservation` v8 està activa amb JWT habilitat. Els dos fitxers desplegats coincideixen amb els de la PR.

La importació prioritza la lectura local dels PDF de transport amb text suficient. Agrupa passatgers del mateix trajecte, conserva els originals i els QR, i proposa només costos documentats sense registrar pagaments. Si falla la lectura visual, es pot reintentar o completar el formulari manualment.

**Validació.** [CI](https://github.com/ebarlabe-art/freya-travel/actions/runs/52479680030) superada a Chromium i WebKit mòbil. Excepció acceptada de WebKit escriptori en obrir Riga des d’Inici. Amb el PDF real i persistència simulada, Chromium mòbil va recuperar 16 camps, un trajecte i el cost previst. La classe gràfica es va completar manualment.

**Pendent de validació real.** A l’iPhone, obrir Transport, importar el PDF ja desat a Documents i revisar passatgers, seients, classe i cost previst. La lectura visual en viu queda pendent de verificar amb la credencial renovada d’OpenAI. En aquesta publicació no s’han modificat secrets ni dades reals.

## GC-02.2 · Recuperació de la cerca manual · 29/12/2026

**Frontend publicat.** [PR #389](https://github.com/ebarlabe-art/freya-travel/pull/389) · `b0aac8e` · [GitHub Pages](https://github.com/ebarlabe-art/freya-travel/actions/runs/52473556004) · `85596680599dd9a9fd2753591ea95238493b352e`. Sense desplegament de Supabase ni migracions.

El límit local de 30 consultes per usuari, viatge i càrrega es renova a les 00:00 UTC. Les cerques automàtiques en poden consumir com a màxim 18. Les 12 restants queden disponibles per a cerques manuals. La pausa després d’un error permet reutilitzar la memòria cau. La guia pot recuperar lectures sense coordenades. Els trajectes interns requereixen extrems exactes. Es mantenen les quotes del servidor.

**[CI](https://github.com/ebarlabe-art/freya-travel/actions/runs/52468514676).** Chromium i WebKit mòbil han passat després de corregir la recuperació des de la memòria cau. L’única fallada és la coneguda de WebKit escriptori en obrir Riga des d’Inici.

**Canvi de versió verificat amb dades sintètiques.** GC-02.1 bloquejava els dos carrers amb 30 consultes consumides. GC-02.2 ha llegit el mateix itinerari, ha limitat a 18 les 30 cerques automàtiques intentades i ha retornat candidats per a les dues cerques manuals amb un proveïdor simulat. Les dades desades han quedat idèntiques.

**Pendent a l’iPhone.** Amb connexió, tornar a obrir la PWA actualitzada i cercar Alberta iela i Elizabetes iela dins de l’activitat existent. No cal esborrar dades ni reimportar el PDF.

## GC-02.1 · Carrers i patrimoni urbà · 28/12/2026

**Publicat.** [PR #388](https://github.com/ebarlabe-art/freya-travel/pull/388) · `349d764` · [GitHub Pages](https://github.com/ebarlabe-art/freya-travel/actions/runs/52355195876) · `d47434846a5075b868d78880238c882f4607dbd5`. Supabase ha activat `cultural-guide` v11 amb JWT habilitat. Els cinc fitxers coincideixen amb els de la PR.

El prefix «Barri modernista:» impedia extreure els dos carrers. El motor separa els noms i recupera consultes pendents sense reimportar. La guia pot explicar la història i l’arquitectura de vies, barris i conjunts urbans quan la font ho documenta. Si falten coordenades, contrasta nom, ciutat i país sense inventar punts al mapa.

**Validació automatitzada.** 65 proves dirigides superades amb dades de prova. A la [CI](https://github.com/ebarlabe-art/freya-travel/actions/runs/52349345444) han passat Chromium i WebKit mòbil. L’única fallada ha estat el temps d’espera conegut de WebKit escriptori en obrir Riga i Tallinn des d’Inici.

**Validació real parcial a l’iPhone.** Els dos carrers s’extreuen per separat. El límit local bloquejava la cerca manual. Seguiment a GC-02.2.

## GC-02 · Identificació geogràfica dinàmica · 28/12/2026

**Publicat.** [PR #387](https://github.com/ebarlabe-art/freya-travel/pull/387) · `54952a5` · [GitHub Pages](https://github.com/ebarlabe-art/freya-travel/actions/runs/52297447146) · `de34c51e558a7431a1792bbc962e30f3504bb233`. Supabase confirma que `cultural-guide` v10 està activa amb JWT habilitat. Els cinc fitxers publicats coincideixen amb els de la PR.

**[CI](https://github.com/ebarlabe-art/freya-travel/actions/runs/52264217482).** Chromium i WebKit mòbil han passat. L’única fallada és la incidència coneguda de WebKit d’escriptori en obrir Riga des d’Inici.

**Validació real a l’iPhone.** Funcionen el parc de l’Esplanāde i el Museu Nacional d’Art de Letònia. Alberta iela i Elizabetes iela van fallar amb GC-02. El seguiment continua a GC-02.1.

## GC-01.1 · Identificació automàtica de visites compostes · 27/12/2026

**Publicat.** [PR #386](https://github.com/ebarlabe-art/freya-travel/pull/386) · `7c17a11` · [GitHub Pages](https://github.com/ebarlabe-art/freya-travel/actions/runs/52188516209) · `f426ce5a6cd9c3c2aa0828c722aa0de1b3640428`. Supabase confirma que `cultural-guide` v9 està activa, amb verificació JWT i els cinc fitxers del commit autoritzat.

La guia recupera noms originals entre parèntesis, separa monuments en una mateixa activitat i reutilitza punts automàtics pendents sense reimportar el PDF. Conserva les vinculacions manuals. Wikidata aporta també les etiquetes en castellà i en la llengua inferida del país. Es mantenen les comprovacions de nom i distància.

**Validació automatitzada.** 54 proves dirigides superades. Chromium tàctil a 390 px ha mostrat les quatre guies amb dades sintètiques. [WebKit mòbil](https://github.com/ebarlabe-art/freya-travel/actions/runs/52185458196/job/161372586311) ha passat. L’Eva ha acceptat la incidència prèvia de WebKit d’escriptori en obrir Riga des d’Inici.

**Única validació pendent de GC-01.1.** A l’iPhone, obrir la guia del Mercat Central des de l’itinerari existent i comprovar que apareix el text. A la visita composta, consultar per separat la Casa dels Caps Negres i la plaça de l’Ajuntament. Confirmar que la catedral de Riga continua obrint la guia correcta amb els proveïdors reals.

## Publicació conjunta · 27/12/2026

[GitHub Pages](https://github.com/ebarlabe-art/freya-travel/actions/runs/52165187118) · `cd3f9a83d24a6aaac63159f641adc6e92fcc16f4`. Aquesta versió incorpora les dues PR. Les notes anteriors sobre treball en branca i CI pendent es conserven com a historial.

- **GC-01** · [PR #385](https://github.com/ebarlabe-art/freya-travel/pull/385), `871f6b7`. En obrir la guia, es torna a cercar el punt pendent amb el geocodificador de l’itinerari. Les variants de nom i els fragments truncats del PDF ajuden a identificar el monument. Els llocs del catàleg disposen de lectura breu sense coordenades. Si hi ha dubtes, la persona pot triar el lloc al planning.
- **ME-06** · [PR #381](https://github.com/ebarlabe-art/freya-travel/pull/381), `cd3f9a8`. Preu compartit explícit i reversible, pagaments parcials i totals conciliats per moneda i protecció contra duplicats. Si falta el preu confirmat, el pagament per si sol no liquida la reserva. Els clients antics poden perdre l’abast compartit si reescriuen el camp complet.

**Validació automatitzada.** [GC-01](https://github.com/ebarlabe-art/freya-travel/actions/runs/52163194762) ha superat les cinc proves específiques amb text de PDF i dades sintètiques. [ME-06](https://github.com/ebarlabe-art/freya-travel/actions/runs/52163001830) ha superat el recorregut del pressupost a Chromium i les comprovacions de persistència de fotos i esborranys en WebKit mòbil. En totes dues PR han passat Chromium i els passos mòbils de WebKit. Continua la incidència acceptada de WebKit d’escriptori en obrir Riga des d’Inici.

**Validació pendent a l’iPhone.** Obrir la catedral de Riga i el castell de Turaida des de l’agenda existent, comprovar la identificació amb el proveïdor real i la lectura cultural. Revisar els saldos de les reserves i la visualització de compres compartides. La validació física anterior de notificacions es manté com a antecedent. No s’ha repetit en aquesta publicació.

## Actualització operativa · 12/12/2026

- **Accés del participant convidat CLOSED.** L’Eva confirma que en Xesc va poder entrar. Es tanca la incidència física d’accés; les variants de caducitat de sessió tenen cobertura automatitzada, sense atribuir-los una nova prova física.
- **A2 · Importació PDF CLOSED.** v126 validada físicament a l’iPhone i tancada expressament per la Product Owner. Recuperació de 19 propostes de Tallinn, agenda preservada i finalització sense canvis. Pendent no bloquejant: retirar el missatge superior de confirmació pendent quan la revisió ja és completa, a la pròxima actualització funcional. Abast i límits de l’evidència a l’[inventari](PROJECT-INVENTORY.md). No reobrir sense incidència real.
- **Onboarding v121 publicat.** #319 fusionada (`07129c3`), funcionalitat present a v126; validació física amb compte sense viatges pendent.

## Actualització operativa · 05/12/2026

- **C1 · Travel Book CLOSED.** Lector digital i Portable (HTML autònom), descàrrega directa a PDF amb blindatge i nova pantalla de tres accions sobre el mateix àlbum. La Product Owner confirma, el 05/12, la validació física a l’iPhone de «Crea/Edita el teu àlbum», «Àlbum digital» i «Descarrega en PDF». [#275](https://github.com/ebarlabe-art/freya-travel/pull/275) · [#296](https://github.com/ebarlabe-art/freya-travel/pull/296) · [#297](https://github.com/ebarlabe-art/freya-travel/pull/297) · [#298](https://github.com/ebarlabe-art/freya-travel/pull/298)
- **C2 · Diari C2.1–C2.5 implementat.** Les validacions acreditades i les pendents es detallen a [C2](#c2-diari-de-viatge-pensat-per-capturar-sense-robar-temps). L’abast de la prova del Travel Book és el de les tres accions principals.
- **C3 · Mapes del record implementats.** Accés des de Records i «Àlbum digital», amb postals incorporables al Travel Book. [#286](https://github.com/ebarlabe-art/freya-travel/pull/286) · [#293](https://github.com/ebarlabe-art/freya-travel/pull/293) · [#298](https://github.com/ebarlabe-art/freya-travel/pull/298)

La [taula de prioritats](#7-ordre-de-treball-canònic) fixa l’ordre aprovat fins a la publicació. Els blocs resolts es reobren quan hi ha una incidència real. Les entrades datades conserven l’estat i les decisions del moment. Aquesta revisió i el [relleu de l’inventari](PROJECT-INVENTORY.md#relleu-vigent--roadmap-v16--pwa-v120-09122026) recullen l’estat vigent.

## Seguiment operatiu · PWA v113

- **B3 · CLOSED el 07/12/2026.** La Product Owner confirma a l’iPhone la caducitat natural de la sessió sense cobertura, la reobertura en mode de només lectura i la renovació de sessió amb accés autoritzat en reconnectar. [Evidència a l’inventari](PROJECT-INVENTORY.md#b3--tancament-físic-amb-la-pwa-v113-07122026)
- **Trajectes compartits · v113 publicada.** La PR #308 és a `main` `d5dc773` i el desplegament de Pages s’ha completat. La validació física del flux de trajectes compartits continua pendent. [PR #308](https://github.com/ebarlabe-art/freya-travel/pull/308) · [Pages v113](https://github.com/ebarlabe-art/freya-travel/actions/runs/47863836009)

## Historial operatiu · 27/11/2026 (v1.5)

- ✅ C1 · Travel Book digital i Portable: v92, PR #275, `bd9c233`. Exportació HTML autònoma amb fotos optimitzades i originals preservats; prova real d'un àlbum de 22 pàgines aprovada a l'iPhone. PDF natiu experimental i impressió professional fora del camí crític.
- ✅ B1.1 · Planificació de trajectes: prova física a l'iPhone de selecció, càlcul, marge, avís de temps insuficient i obertura de Google Maps, després de les correccions v87-v89.
- ✅ B3 · Consulta offline: reobertura de la PWA en mode avió, viatge, itinerari, vols, allotjament, activitats, checklist, indicador i reconnexió aprovats.
- ✅ B3 · Documents i gestor offline: v93 (#276) va revelar el topall de 30 documents; v94 (#277, `61f68a6`) elimina el topall i adapta l'espai a l'estimació del navegador, amb control explícit de còpies i protecció per document/viatge. 1.061 proves locals reportades i CI 7/7; Product Owner confirma que funciona a l'iPhone. No s'eliminen còpies per antiguitat o manca d'espai.
- ✅ B3 · Tancament voluntari de sessió: 6/6 comprovacions físiques reportades, inclosa lectura offline del PDF, bloqueig després de sortir offline i recuperació amb el mateix compte sense nova descàrrega.
- 🧪 B3 · Pendent caducitat real de token sense xarxa, reobertura i revalidació en reconnectar. No donar per tancat tot el gate P0 fins a verificar-ho. B1/B2 durant un viatge real també pendents.
- A2: importació real de vols BCN/BRU v90 (#273) aprovada per la Product Owner; no reobrir les incidències resoltes. La resta de variants A2 no es consideren acreditades per aquesta prova.
- C2 · Següent desenvolupament: Diari de viatge, captura ràpida amb veu i text, amb reutilització del context i dels records. Avançar sense desplaçar els gates P0 pendents.
- E3/E4 · Preparar un dossier tècnic i funcional de l'aplicació abans de la publicació: inventari de mòduls, arquitectura i mapa del codi, model de dades, integracions, seguretat, proves, desplegament, manteniment i costos. Referències al codi i a la documentació existent; no crear un segon roadmap ni incloure credencials o dades personals.

Les validacions físiques d’aquesta entrada reflecteixen el retorn de la Product Owner a la data indicada. L’ordre de treball anterior es conserva a la [revisió v1.5](https://github.com/ebarlabe-art/freya-travel/blob/c8f247fca3bf69d1e36d06c252eb9f628453a0a/docs/ROADMAP-CANONIC.md#7-ordre-de-treball-can%C3%B2nic).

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
| Offline V1/V2 | ✅ B3 P0 | Consulta, documents i sortida voluntària acreditats. Caducitat natural, només lectura i reconnexió validades amb v113 |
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
| Travel Book (C1) | ✅ CLOSED | Creació/edició, digital i Portable, i PDF directe amb blindatge. Tres accions principals validades físicament a l’iPhone el 05/12/2026 |
| Diari (C2) | ✅ Implementat | C2.1–C2.5 a `main`. Les proves físiques tenen abasts diferents segons el lliurament |
| Mapes del record (C3) | ✅ Implementats | Mapes per dia i viatge i postals dins del Travel Book. Validació física específica del mapa i la postal per acreditar |

### 3.4 Col·laboració

| Bloc | Estat | Situació real |
| --- | :---: | --- |
| Membres per viatge | ✅ | Infraestructura i permisos existents |
| Unir-se amb codi | ✅ | Flux existent |
| Edició compartida / Realtime | ✅ | Present en els principals mòduls |
| Gestió de participants (A3) | ✅ CLOSED | Llista, invitació i revocació amb rotació de codi. La validació física amb dos comptes cobreix la llista i la visibilitat del control, segons A3 |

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
| TB-06.1 · Pressupost intel·ligent i simplificació visual | 🟡 | PWA v112 publicada. Validació física pendent |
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

**Estat vigent v1.7 · CLOSED (12/12/2026).** Vegeu l’actualització operativa i l’inventari. Evidència prèvia: El flux de PDF permet extreure, revisar i confirmar abans de desar. Els vols BCN/BRU i la reimportació idèntica de les sis activitats de Barcelona tenen validació física acotada. Les dates de les taules de Brussel·les es van validar físicament a #269. La PR #214 conserva l’evidència del document anterior de la Vall d’Aran i les respostes capturades del proveïdor. [#214](https://github.com/ebarlabe-art/freya-travel/pull/214) · [#269](https://github.com/ebarlabe-art/freya-travel/pull/269) · [#273](https://github.com/ebarlabe-art/freya-travel/pull/273)

**Vall d’Aran · Validacions físiques del 06/12/2026.** La segona validació a l’iPhone va acreditar les 19 activitats del programa (7/6/6), les dates, les hores amb ≈ i la selecció opcional de les termes de Luchon. La tercera validació, després de publicar #302, confirma les 19 activitats, les dues alternatives meteorològiques visibles i desmarcades i la reducció de 17 a 12 coincidències pendents de revisió. La correcció acotada de la puntuació sense contingut que podia generar una falsa modificació s’ha publicat el 06/12/2026 amb #304 (`e8a440b`), amb CI i Pages superats. Cas de la Vall d’Aran tancat sobre l’evidència física prèvia i les proves automatitzades de regressió, sense nova validació física específica de #304. [PR #302](https://github.com/ebarlabe-art/freya-travel/pull/302) · [PR #304](https://github.com/ebarlabe-art/freya-travel/pull/304) · [Evidència a l’inventari](PROJECT-INVENTORY.md#a2--taules-del-pdf-de-la-vall-daran-06122026)

**Relleus històrics d’A2 (novembre de 2026)**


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

L’abast funcional següent orienta les validacions del flux existent. Les fonts addicionals (correu, Word i Excel) es valoraran segons ús i queden fora del P0 de publicació.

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

### TB-06.1. Pressupost intel·ligent i simplificació visual (ABANS i DURANT)
**Prioritat P1 · PWA v112 publicada (06/12/2026).** Pendent de validació física. [PR #307](https://github.com/ebarlabe-art/freya-travel/pull/307) · [Pages v112](https://github.com/ebarlabe-art/freya-travel/actions/runs/47712978097)

**Diagnòstic.** Les captures de la Product Owner mostren que Riga + Tallinn figurava amb 0/0 components, cap import i estat «Complet» a v109. `get_trip_budget_v1` només partia dels vincles TB-06, de manera que les reserves operatives sense vincle quedaven fora. La vista interpretava l’absència de components desconeguts com a pressupost complet, fins i tot amb zero components. El mecanisme es reprodueix amb reserves sintètiques sense vincles. Els imports del viatge real queden per contrastar en la validació autoritzada.

- Reutilitzar els imports dels vols, allotjaments, transports, activitats i altres peces existents. Substituir l'estimació pel preu confirmat de la mateixa peça, sense comptar-los dues vegades.
- Distingir el total previst, els imports confirmats i els efectivament pagats quan hi hagi evidència; indicar imports pendents o desconeguts. No mostrar «Complet» en un pressupost sense dades.
- Mostrar el desglossament per categories, l'objectiu, el marge i els avisos de desviació respecte del límit. Concentrar la configuració a «Edita el pressupost».
- Permetre afegir despeses manuals durant el viatge reutilitzant el mòdul de Despeses compartides (EXP-01) i els seus permisos. No duplicar imports, registres ni liquidacions; conservar la distinció entre cost previst, despesa i repartiment.
- Preservar imports i monedes originals; no sumar divises diferents sense canvi verificat, font i data.
- Simplificar la pantalla a una capçalera compacta amb totals, desglossament i accions clares; prioritzar iPhone/PWA i els cinc idiomes. Amagar diagnòstics tècnics darrere dels detalls pertinents.

**Contracte de la correcció.** La lectura nova parteix de les reserves operatives i recupera el cost de TB-06 pel tipus i identificador de l’origen. L’import estructurat d’activitat o transport serveix de previsió si falta el cost de TB-06. Els pagaments verificables al llibre de despeses EXP-01 es poden vincular explícitament a la reserva i es mostren sense tornar a sumar el seu import. La pantalla separa les divises originals i deixa el marge sense calcular si caldria convertir-les.

**Límits:** no refer TB-06 ni EXP-01 si els contractes existents són suficients. Cap canvi de dades reals, permisos o infraestructura sense autorització. Proves focals de viatge buit, reserves amb imports, substitució previst/confirmat, pagaments i despeses sense duplicació, imports desconeguts, divises i vista mòbil.

**CLOSED quan:** el viatger pot entendre el cost del viatge d'una ullada, els totals són verificables i no cal introduir cap import dues vegades. Validació física a l'iPhone amb un cas autoritzat. No desplaça els gates P0 pendents.

---

### Trajectes compartits i bitllets de transport

**Prioritat P1 · PWA v113 publicada (07/12/2026).** Seguiment de la integració operativa a v112. El model compartit dels vols inspira la projecció d’un únic trajecte amb els bitllets originals. Cadascun conserva passatgers, seients, localitzador, notes, documents, preu i vinculacions de despesa. Des del transport es pot afegir o importar un bitllet. Un servei coincident es proposa com a trajecte de destinació, i una coincidència dubtosa requereix triar entre afegir-hi el bitllet o crear un trajecte. [PR #308](https://github.com/ebarlabe-art/freya-travel/pull/308) · [Pages v113](https://github.com/ebarlabe-art/freya-travel/actions/runs/47863836009)

Els solapaments de registres antics amb indicis del mateix servei es poden resoldre des del resum del planning amb confirmació expressa. Els serveis diferents continuen generant un conflicte quan els seus horaris se solapen. Al pressupost, els bitllets amb preu propi compten per separat. Quan l’usuari indica que un bitllet ja està cobert per la reserva principal, es compta el preu conjunt i es mantenen els pagaments originals.

**Criteri de tancament.** La prova física a l’iPhone ha d’acreditar que dos bitllets d’un mateix servei Riga–Tallinn es mostren en un trajecte, amb documents accessibles i imports correctes. Un servei diferent ha de conservar l’avís de solapament. Aquesta prova física de la v113 continua pendent.

---

### UX-01. Convergència visual dels viatges

**Estat** · CLOSED. PWA v81 publicada (PR #263), validada físicament a l’iPhone i aprovada per la Product Owner.

El mosaic de Londres és el patró visual del tauler dels viatges. Es comparteixen les targetes amb icona, títol, subtítol i indicadors existents. Els taulers genèrics mostren dues columnes en mòbil quan hi ha espai i fins a tres a l’escriptori en les seccions amb més targetes. El contingut i els accessos continuen responent al tipus de viatge i a la fase. Els textos del mosaic segueixen els cinc idiomes d’A4.2.

En PREPARAR destaquen les entrades de preparació disponibles. En VIURE, el bloc Ara i Següent precedeix la preparació i les eines. En RECORDAR, l’àlbum i les fotos són les primeres entrades, amb les peces i l’arxiu disponibles a sota. El Londres llegat conserva el seu itinerari, la guia i els accessos propis.

Validació de Londres, Riga i Tallinn i Eivissa a 390 i 1280 px, amb comprovació addicional a 320 px. Després de validar UX-01, reprendre directament B1.

---

### UX-02. Entrada del Builder i «Inspira’m»

**Prioritat P1 · Publicat a la v114.** La decisió inicial de simplificar «Tinc una idea» i «Ja sé on vull anar» es va concretar en tres opcions amb el mateix pes visual i un apartat secundari per reprendre projectes. [PR #309](https://github.com/ebarlabe-art/freya-travel/pull/309) · [Pages v114](https://github.com/ebarlabe-art/freya-travel/actions/runs/47961876164)

«Inspira’m» posa el text lliure i dos exemples al davant. Les dates o la durada, el pressupost i les preferències s’obren quan cal. L’acció principal desa els canvis amb el Trip Brief existent i obre les propostes després de confirmar la revisió. El desament independent permet reprendre el projecte més endavant. Els modes interns i les eines de verificació d’ubicacions continuen accessibles. La revisió d’altres pantalles del Builder queda fora d’aquesta intervenció.

**Criteri de tancament.** A l’iPhone, les tres opcions i l’accés als projectes es distingeixen abans d’entrar. «Inspira’m» permet generar a partir del text lliure i recupera el mateix editor simplificat amb les dades desades després d’obrir altres projectes o confirmar una ubicació. Un desament pendent es resol sense crear cap còpia. La validació física resta pendent. [Entrada del Builder](travel-builder-tb02.md) · [Brief viu](live-trip-brief-tb03.md) · [PR #309](https://github.com/ebarlabe-art/freya-travel/pull/309)

### UX-02.1. Diferenciació funcional del Builder

**Prioritat P1 · Frontend v115 publicat.** Les tres entrades tenen el mateix pes amb el text aprovat per la Product Owner. «Inspira’m» acaba amb els detalls, el desament i l’acció d’inspiració en aquest ordre. «Dissenya’m el viatge» comença amb una o diverses destinacions ordenades i verificables. El formulari recull quan, les peces a preparar, el pressupost i les preferències o imprescindibles. [PR #310](https://github.com/ebarlabe-art/freya-travel/pull/310) · [Pages v115](https://github.com/ebarlabe-art/freya-travel/actions/runs/48101899301)

**Criteri de tancament.** Els dos recorreguts recuperen el mateix esborrany i mode. L’acció principal de disseny requereix una destinació i una revisió desada. El generador interpreta les peces seleccionades com a prioritats del Trip Brief i presenta propostes pendents de verificació. Queda pendent acreditar el recorregut físic i l’estat remot del generador.

---

## FASE B · Tancar DURANT: Freya viatja amb tu

La base DURANT ja és funcional. Aquesta fase és de completar, no de reconstruir.

### B1. Temps per arribar / logística immediata
**Estat: implementat des de la PWA v82 (PR #264) · pendent de validació P0 amb B2 en viatge real**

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
**P0 · CLOSED el 07/12/2026 amb la PWA v113**

La Product Owner acredita a l’iPhone la caducitat natural del token sense cobertura, la reobertura de la PWA, la consulta de les dades locals autoritzades en mode de només lectura, el bloqueig d’escriptures amb la sessió caducada i la renovació de la sessió amb accés autoritzat en reconnectar. Aquesta prova completa la validació física prèvia de la consulta offline, del gestor de documents i del tancament voluntari amb recuperació del mateix compte. [Evidència a l’inventari](PROJECT-INVENTORY.md#b3--tancament-físic-amb-la-pwa-v113-07122026)

**Incidència històrica · Pantalla blanca sense cobertura a Brussel·les.** La Product Owner va veure una pantalla completament blanca en obrir la PWA. La revisió va prioritzar la pàgina inicial, el service worker i la memòria cau. La causa al dispositiu continua sense confirmar. [Diagnòstic inicial a l’inventari](PROJECT-INVENTORY.md#b3--revisió-inicial-de-la-pantalla-blanca-a-brusselles)

**Evidència del 05/12/2026.** La Product Owner confirma a l’iPhone amb la PWA v109 que, després de tancar l’app i activar el mode avió amb el Wi-Fi desactivat, va poder obrir l’inici, entrar a Riga i Tallinn i consultar l’itinerari i els documents prèviament disponibles. La incidència de Brussel·les no es va reproduir. Una prova focalitzada en Chromium ha reproduït la fallada amb capçaleres HTTP rebudes i un cos d’HTML pendent. La correcció recupera la còpia desada en aquest cas. La causa del cas físic continua oberta. [Evidència i correcció a l’inventari](PROJECT-INVENTORY.md#b3--validació-física-v109-i-correcció-del-cos-de-lhtml-05122026)

**Correcció i criteri de regressió.** La correcció de la descàrrega interrompuda és a `main` des de #300 i forma part de la v113 publicada. Amb la PWA preparada, l’arrencada sense cobertura permet consultar les dades locals autoritzades. Si manca una còpia utilitzable, cal mostrar l’estat i una acció de recuperació. Investigar el cas de Brussel·les si reapareix. [PR #300](https://github.com/ebarlabe-art/freya-travel/pull/300)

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

### B4. Checklist de tornada

**Prioritat P1 · CLOSED. PWA v111 publicada i validada físicament per la Product Owner (06/12/2026).** Una sola pantalla amb Anada i Tornada, totes dues accessibles des de l’inici i amb progrés propi. La Tornada pren protagonisme al tauler durant les 48 hores prèvies a una sortida de retorn reservada o confirmada que es pugui identificar. Amb només la data, el tauler usa els dos dies naturals anteriors i el dia de fi segons el fus del viatge. La sisena comprovació de v110 havia detectat Tornada buida perquè les tasques bàsiques es mostraven com a suggeriments. [Inventari B4](PROJECT-INVENTORY.md#prioritat-i-represa)

Anada arrenca amb quatre preparatius universals de documentació, còpies, equipatge i dispositius. Els membres hi afegeixen les seves tasques amb els permisos compartits existents. La v110 deixa de generar tasques personals de Londres i manté les que ja hi eren. Els suggeriments d’Anada aprofiten la destinació verificada, les dates i les reserves per proposar comprovacions d’entrada i salut, adaptadors, moneda, connectivitat i equipatge. Les propostes de Tornada reutilitzen vols, transports, allotjaments, cotxes i altres serveis registrats.

Les decisions es comparteixen a `checklist_items`, amb les files històriques a Anada, descart persistent de plantilles, Realtime i consulta de les còpies preparades offline. Les comprovacions d’ESTA, ETA, ETIAS i visats indiquen quan cal consultar la font oficial. Aquesta fase manté les notificacions existents.

**Seguiment v111.** Tornada rep una base d’equipatge i documentació. Les tasques acabades d’Anada amb una acció de retorn identificada creen una tasca pendent. Els membres poden indicar aquesta acció a les tasques personals. Les plantilles reutilitzen les claus existents i els canvis o descarts de Tornada prevalen.

**Tancament.** La Product Owner confirma la validació física de v111 a l’iPhone. Aquesta confirmació completa l’evidència de les cinc comprovacions prèvies de v110. [PR #306](https://github.com/ebarlabe-art/freya-travel/pull/306) · [Pages v111](https://github.com/ebarlabe-art/freya-travel/actions/runs/47677359496)

#### Futur · Verificació personalitzada dels requisits

Per determinar si un tràmit concret és aplicable caldrien dades suficients i consentides sobre passaport, residència, trànsits, dates i tipus d’estada, a més d’una font oficial amb vigència acreditada per a cada regla. Freya Insights ja permet consultar fonts per destinació i dates. Una integració que determini l’elegibilitat individual és una línia separada de B4 i queda fora del camí crític.

---

### B5. On mengem?

**Prioritat P1 · Publicat a la PWA v116.** #311 es va fusionar a `main` (`cf61160`) i es va publicar a Pages. El tauler dels viatges genèrics obre la cerca de restaurants a Google Maps. L’usuari pot fer servir la ubicació del dispositiu, la pròxima visita amb hora coneguda, l’allotjament que correspon a l’etapa o una zona del viatge. També pot indicar una adreça o zona manualment. [Desplegament v116](https://github.com/ebarlabe-art/freya-travel/actions/runs/48119076487)

La #312 va indicar on reactivar el permís. La #314, publicada a v119, ofereix cerca directa a Maps, precisió estàndard fins a 1 km i reintent al cap de 12 segons. La Product Owner ha confirmat la comprovació física de B5.2 el 09/12/2026; CLOSED en l’abast comprovat. La recuperació de sessió v118 es conserva i la seva validació física continua pendent. [PR #314](https://github.com/ebarlabe-art/freya-travel/pull/314) · [Pages v119](https://github.com/ebarlabe-art/freya-travel/actions/runs/48327649556)

«Els meus restaurants» reutilitza la llista de favorits local, per compte i viatge. El mòdul de Londres i els seus records conserven el seu recorregut. El recomanador gastronòmic intel·ligent es preveu a P2.

**Criteri de tancament.** L’iPhone obre Maps amb el punt verificat o el text d’ubicació. La cerca manual és accessible si falta permís o context. Els restaurants manuals es recuperen en reobrir amb el mateix compte i viatge. Queda pendent acreditar el recorregut físic complet.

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
**Estat: CLOSED · PWA v109 · 05/12/2026.**

C1 es tanca amb la validació física de la Product Owner de les tres accions principals de #298. El Portable autònom v92 ja s’havia validat amb un àlbum de 22 pàgines. #296 va blindar el PDF directe amb càrrega acotada per pàgina, cancel·lació i reintent. #297 va mantenir la descàrrega validada a iPhone i la impressió nativa independent. La impressió professional amb partner queda per a una fase posterior. [#275](https://github.com/ebarlabe-art/freya-travel/pull/275) · [#296](https://github.com/ebarlabe-art/freya-travel/pull/296) · [#297](https://github.com/ebarlabe-art/freya-travel/pull/297) · [#298](https://github.com/ebarlabe-art/freya-travel/pull/298)

Abast editorial de referència, amb ampliacions opcionals fora del tancament C1:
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

**Decisió històrica del 21/11/2026, anterior al PDF directe:** després de la validació a l'iPhone, l'exportació PDF nativa es considera experimental i no bloquejarà la publicació del producte digital. Es prioritza l'experiència de lectura amb fotografies grans i els records ja desats. El format per a impremta i la connexió amb partners es valoraran després, sense crear una aplicació paral·lela.

### C2. Diari de viatge, pensat per capturar sense robar temps
**Estat: C2.1–C2.5 implementats a `main`.** El 27/11/2026 es va acordar que el Diari fos el desenvolupament següent. Avui les validacions pendents s’acoten als punts següents.

**Criteris aprovats per la Product Owner (27/11/2026):** records privats per defecte, compartició explícita amb companys de viatge; captura de veu sense cobertura amb conservació local fins a recuperar connexió; redacció assistida opcional, sense inventar vivències ni substituir el text original sense confirmació.

**C2.1 · CLOSED.** Publicada a la PWA v95 (PR #279, `322341f`), migració aplicada i validació física a l’iPhone 9/9. Inclou diari per dia, text manual, enregistrament i reproducció, persistència protegida, sincronització i eliminació confirmada.

**C2.2 · PWA v96 publicada.** Transcripció editable amb consentiment propi, detecció o selecció d’idioma, recuperació offline i eliminacions selectives. El 29/11/2026 l’Eva va provar la transcripció real en català a l’iPhone i va informar «Clavat!». Pendent de qualitat real del català tancat. La resta de comprovacions físiques de C2.2 conserven el seu estat anterior. Segons el relleu, la incidència de quotes es va resoldre el 28/11 amb Supabase Pro i Spend Cap actiu, i l’Eva va confirmar que tornava a accedir a la PWA. La modalitat comercial Bàsic/Pro de Freya continua pendent. El 30/11/2026 s’ha comprovat que `main` és a la fusió de la PR #280 (`f12251c`).

**C2.3 · PWA v97 publicada, recuperada a v98 i validada a iPhone (30/11/2026).** Redacció assistida opcional amb consentiment específic i connexió per iniciar la generació. Prioritza la correcció de l’autor, mostra la font i permet editar, acceptar o descartar un únic suggeriment. El record conserva la font i els originals. Pilot amb el compte verificat de l’Eva i quotes conjuntes de transcripció i redacció (una activa per compte, 20 intents per compte i 500 globals en 24 h). `gpt-6-luna` amb 4.000 caràcters d’entrada, 2.200 tokens de sortida i 35 segons al proveïdor. Estimació de 0,072 USD per 100 propostes amb 1.200 tokens d’entrada i de sortida per proposta. Contractes locals amb respostes simulades, prova SQL, flux mòbil Chromium i WebKit, compilació de Pages i paritat d’entrades verificats. La prova real d'edició en català ha funcionat a l'iPhone. Després de la incidència de càrrega v97, PR #282 (`168e110`) ha publicat v98 i l'accés al Diari s'ha verificat físicament. [Tarifa oficial](https://developers.openai.com/api/docs/models/gpt-6-luna).

**C2.4 · PWA v99 publicada.** Vinculacions privades del record amb fotos, activitats i llocs/plans del dia existent. Migració aplicada amb versió remota `20261130142643` i RLS verificades segons el relleu. L’Eva va confirmar en un iPhone que es poden vincular i desvincular fotos. La prova de navegador cobreix també l’activitat, la reobertura i la lectura offline. Les vinculacions noves i les retirades requereixen connexió. L’ús físic complet amb activitats, llocs i reobertura offline continua pendent d’acreditar. [#283](https://github.com/ebarlabe-art/freya-travel/pull/283) · [Pages v99](https://github.com/ebarlabe-art/freya-travel/actions/runs/46439215168)

**C2.4.1 · PWA v100 publicada.** Miniatures per identificar les fotos, vinculació des de Fotos i publicació explícita d’un fragment a la galeria compartida. L’estat d’aplicació de la migració `20261130224500` i la prova física del circuit de publicació i retirada queden per acreditar. [#284](https://github.com/ebarlabe-art/freya-travel/pull/284) · [Pages v100](https://github.com/ebarlabe-art/freya-travel/actions/runs/46525752823)

**C2.5 · PWA v101 publicada.** Només reutilitza el fragment autoritzat a Fotos per a la mateixa fotografia. En pàgines noves pot suggerir un subtítol. En un àlbum existent l’autor revisa i incorpora el fragment, amb confirmació per substituir un text. L’editor avisa que retirar el fragment de Fotos manté la còpia editorial ja desada. El flux sintètic s’ha verificat a la CI de #298. Continuen pendents la prova física d’incorporació i retirada i l’acreditació de la dependència remota de #284. [#285](https://github.com/ebarlabe-art/freya-travel/pull/285) · [Pages v101](https://github.com/ebarlabe-art/freya-travel/actions/runs/46534688884) · [CI de #298](https://github.com/ebarlabe-art/freya-travel/actions/runs/47541375514)

L’àudio es conserva després de transcriure i l’autor decideix quan eliminar-lo, segons els criteris aprovats recollits a l’inventari.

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
**Estat: implementats i integrats al Travel Book.**

La primera entrega v102 es va fusionar amb #286. Les PR #288–#293 van incorporar cartografia, trajectes previstos i la postal il·lustrada. Es pot desar la postal del dia o del viatge com a pàgina del Travel Book i veure-la al lector i al PDF. La v109 manté l’accés a Records i des d’«Àlbum digital». Hi ha evidència sintètica del recorregut i l’exportació. La validació física de les tres accions de C1 acredita el punt d’entrada a «Àlbum digital». L’ús físic complet de les vistes, els trajectes i la postal queda per acreditar. [#286](https://github.com/ebarlabe-art/freya-travel/pull/286) · [#289](https://github.com/ebarlabe-art/freya-travel/pull/289) · [#293](https://github.com/ebarlabe-art/freya-travel/pull/293) · [#298](https://github.com/ebarlabe-art/freya-travel/pull/298)

**Relleu històric del 01/12/2026 · proposta inicial v102:** mapa esquemàtic global i per dia amb punts geogràfics existents de l’itinerari, les activitats i els allotjaments. Separació estricta entre plans i visites marcades com a fetes, sense fer inferències ni rastreig de la ubicació. Accés des de Records i consulta des del Travel Book; encara no és una pàgina editorial exportable. No introdueix costos, proveïdors ni migracions. Pendent CI i validació. L'àlbum de la Vall d'Aran i el servei de processament de fotos de Railway es posposen expressament fins a prepublicació, sense activar cap nova subscripció.

Crear una representació visual del que es va fer:
- mapa de cada dia;
- mapa global del viatge;
- punts procedents de l'itinerari, activitats, allotjaments i llocs marcats com a fets;
- ordre del recorregut quan es pugui derivar amb fiabilitat;
- reutilització dins de Records i del Travel Book.

Per defecte Freya **no ha de rastrejar contínuament la ubicació**. El mapa es reconstrueix a partir de la informació del viatge. Un eventual track GPS real seria una funcionalitat separada, explícita i opt-in.

---

## FASE D · Proveïdors i capa comercial

**Prioritat P2.** Decidir l’abast comercial i verificar la viabilitat després del tancament funcional i els ajustos de qualitat del llançament.

### D1. Hotels live
Activar un o més proveïdors reals sobre el contracte ja preparat.

### D2. Cotxes live
Activar cerca real quan el mòdul de cotxe i el Builder estiguin definitivament tancats.

### D3. Ampliació de vols
Valorar nous proveïdors només si aporten cobertura/preu/fiabilitat respecte a l'actual. És una ampliació futura.

### D4. Afiliació, Vola Vola Bàsic/Pro i costos

Definir què inclou cada pla, el recorregut d’afiliació i els costos de proveïdors, IA, allotjament i suport. La decisió comercial ha de fixar quines integracions entren al llançament, com s’informa d’una redirecció afiliada i com es controla el consum. L’activació de serveis fora de l’abast aprovat queda per a una iteració posterior.

Regles:
- cap resultat comercial es converteix automàticament en reserva;
- separar sempre “oferta trobada” de “peça confirmada”;
- evitar dependència d'un únic proveïdor quan sigui raonable;
- no afegir integracions que empitjorin la simplicitat de l'experiència.

### D5. Recomanador gastronòmic intel·ligent

**Prioritat P2 · Pendent.** Definir com personalitzar suggeriments gastronòmics pel recorregut, l’horari i les preferències, amb fonts verificables i costos controlats. La cerca contextual de Google Maps d’«On mengem?» es pot lliurar a P1.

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

Reutilitzar l’evidència acreditada de les versions anteriors quan el flux i el contracte es mantenen. La llista serveix per preparar la beta i el Release Candidate. El recorregut DURANT en un viatge real és el gate P0 pendent de B1/B2.

🧪 iPhone/PWA  
🧪 Android/web si entra en abast de publicació  
🧪 dos usuaris simultanis  
🧪 viatge futur / actiu / passat  
🧪 connexió intermitent  
🧪 documents i fotos grans  
🧪 recuperació de sessió/contrasenya  
🧪 errors de login comprensibles quan no hi ha xarxa  
🧪 notificacions reals

La caducitat real offline, la reobertura i la reconnexió s’han validat a la v113. El tancament voluntari de sessió i la recuperació del mateix compte també estan acreditats al B3.

### E3. Qualitat de producte
- coherència visual;
- onboarding;
- textos finals;
- accessibilitat bàsica;
- rendiment;
- gestió d'errors;
- monitoratge, manteniment i responsables de suport i resposta a incidències;
- revisió de seguretat i privacitat i condicions d’ús aprovades;
- gestió de comptes, inclosos accés, recuperació i baixa;
- dossier tècnic i funcional sobre el codi i l’inventari vigents, amb arquitectura, dades, permisos, integracions, proves, desplegament, operació i costos.

### E4. Beta externa, Release Candidate i llançament comercial

La beta requereix un abast aprovat, accés i baixa de comptes, condicions d’ús i privacitat, monitoratge i un canal de suport. L’entrada al Release Candidate requereix haver classificat les incidències de beta i resolt les que bloquegen el llançament. El llançament comercial requereix la decisió expressa de la Product Owner sobre el Release Candidate.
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
- 🔵 Impressió professional del Travel Book, Face ID per a la consulta local, seguiment GPS del viatge i ampliació de formats d’importació.
- 🔵 Neteja del llegat de Londres quan es pugui fer de manera segura i aporti valor.

---

# 7. Ordre de treball canònic

| Prioritat | Bloc | Estat vigent | Dependència o bloqueig per resoldre | Criteri de tancament |
| --- | --- | --- | --- | --- |
| **P0 · Tancament funcional** | Arrencada de sessió a la PWA | CLOSED. Correcció #315 publicada a v118 i accés del participant convidat confirmat per l’Eva el 12/12/2026 | Cap bloqueig d’accés vigent; reobrir només si es reprodueix | Una sessió existent o caducada té una via de recuperació visible i acotada. Es respecten la invitació, els permisos i l’accés autoritzat a les còpies xifrades |
| **P0 · Tancament funcional** | B3 · Incidència d’obertura offline a Brussel·les | Incidència històrica. Arrencada en mode avió acreditada amb v109 i v113. Correcció de la descàrrega interrompuda publicada | Tornar a distingir document i sessió si es reprodueix al dispositiu | Arrencada sense cobertura i consulta autoritzada amb la PWA preparada. Pantalla i recuperació visibles davant d’una fallada |
| **P0 · Tancament funcional** | A2 · Importació intel·ligent | CLOSED. v126 validada a l’iPhone el 12/12/2026; Vall d’Aran tancada prèviament | Cap bloqueig vigent; missatge de confirmació obsolet pendent cosmètic per a la pròxima actualització | Camps buits o amb només puntuació tractats com a absents, amb regressió automatitzada superada i sense falses modificacions ni sobreescriptures per aquest motiu |
| **P0 · Tancament funcional** | B3 · Caducitat real offline i reconnexió | CLOSED. Prova física el 07/12/2026 amb v113 | Prova completada amb la sessió i les dades preparades al dispositiu | Caducitat natural observada, reobertura i consulta local en només lectura, bloqueig d’escriptures, renovació i accés autoritzat acreditats |
| **P0 · Tancament funcional** | Creació i disseny per país, regió o illa | CLOSED. #313 publicada a la v117 i creació amb Sri Lanka validada a l’iPhone | Cap bloqueig pendent del cas acreditat | Creació manual i des del Builder amb destinacions àmplies o mixtes; ubicacions confirmables amb el fus pendent si no és inequívoc; ciutats, esborranys i viatges existents preservats |
| **P0 · Tancament funcional** | B1/B2 · DURANT | Base operativa i B1.1 acreditada. Falta el recorregut integral en un viatge real | Viatge actiu, iPhone/PWA, dos membres, notificacions i canvi de cobertura | Ara/Següent, rutes, entrades, notificacions, Fet/Desfer i Realtime funcionen en l’ús real. Els canvis de cobertura preserven l’accés i mostren l’estat real |
| **P1 · Qualitat comercial** | Pantalles, onboarding, coherència visual, accessibilitat i usabilitat | Convergència dels taulers i Travel Book acreditats. Onboarding inicial fusionat (#319), present a v126; validació física pendent | Quatre vies existents directes per al compte sense viatges; Home habitual preservada | Una persona nova pot crear o reprendre un viatge i completar els fluxos principals a l’iPhone. Els controls, textos, errors i retorns són clars i accessibles |
| **P1 · Qualitat comercial** | B4 · Checklist d’anada i tornada | CLOSED. v111 publicada i validada físicament per la Product Owner | Migració de seguiment inclosa a #306. PWA v111 publicada | Tornada té tasques bàsiques des del primer moment i incorpora les accions pendents d’Anada sense duplicar ni reactivar descarts |
| **P1 · Qualitat comercial** | TB-06.1 · Pressupost intel·ligent i simplificació visual | PWA v112 publicada. Causa reproduïda amb reserves sense vincle | Prova física autoritzada | Totals previstos, confirmats i pagats quan constin, desglossament, marge i avisos, sense duplicacions; vista iPhone clara i validada |
| **P1 · Qualitat comercial** | Trajectes compartits i bitllets de transport | #308 fusionada i v113 publicada | Validació física pendent | Un únic trajecte per servei, tots els documents accessibles, conflictes reals visibles i costos conjunts o individuals verificats |
| **P1 · Qualitat comercial** | UX-02 i UX-02.1 · Builder | Entrada v114 i frontend de diferenciació v115 publicats | Validació física i verificació remota del generador pendents d’acreditar | Tres entrades equivalents, modes diferenciats amb recuperació d’esborranys, ubicacions verificables i peces desades que arriben al generador |
| **P1 · Qualitat comercial** | B5 · On mengem? | B5.2 CLOSED. Publicada a v119 (#314) i validada físicament el 09/12/2026 | Cap bloqueig pendent del cas acreditat | Cerques contextuals a Google Maps, alternativa manual i restaurants desats recuperables |
| **P1 · Qualitat comercial** | Targetes d’itinerari · simplificació visual | CLOSED. v120 publicada (#317), CI 8/8 i comprovació física confirmada el 09/12/2026 | Cap bloqueig pendent de l’abast acreditat | Les targetes a l’iPhone mostren primer l’hora, el títol i l’estat rellevant, amb accions comprensibles i menys elements redundants |
| **P2 · Model de negoci** | Hotels i cotxes reals, afiliació, Vola Vola Bàsic/Pro, costos | Contractes de cerca preparats. Activació, oferta i model de costos pendents | Criteris de cobertura i fiabilitat, acords de proveïdors, termes d’afiliació i pressupost | Abast comercial aprovat, costos i límits de consum documentats, afiliació identificable i serveis previstos al llançament verificats |
| **P2 · Model de negoci** | Recomanador gastronòmic intel·ligent | Definició pendent | Ubicacions, preferències, fonts i costos | Suggeriments contextuals verificables amb un cost i una cobertura acordats |
| **Prepublicació** | Seguretat, privacitat, condicions d’ús, comptes, monitoratge i manteniment, dossier, beta externa i llançament | Pendent de preparació i aprovació del Release Candidate | P0 tancat, abast inicial acordat, proves acreditades i responsables d’operació identificats | Dossier i polítiques revisats, beta externa amb incidències classificades, Release Candidate aprovat i autorització expressa de llançament |

**Seqüència aprovada.** Tancar els gates P0, fer els ajustos P1 necessaris, decidir l’abast i la viabilitat P2 i preparar el llançament. Els desplegaments i les validacions històriques continuen servint com a evidència. Els pendents d’ús físic de C2 i C3 es verifiquen en la beta quan entrin en l’abast aprovat, amb la dependència remota de C2 explícita.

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

**Accés amb participant convidat CLOSED.** Següent validació immediata: onboarding d’un compte sense viatges. B1/B2 es manté com a gate P0 en el viatge real.

**B1/B2 · Validar DURANT en un viatge real.** Acreditar el recorregut integral amb l’iPhone, inclosos els canvis de cobertura i la coordinació entre dos membres. La prova física de B3 a la v113 ja acredita la caducitat natural i la reconnexió.

**A2 · Vall d’Aran CLOSED.** Les validacions físiques prèvies acrediten el programa, les alternatives i la reducció de coincidències pendents. La correcció final de la puntuació sense contingut és publicada. [PR #304](https://github.com/ebarlabe-art/freya-travel/pull/304) · [Pages](https://github.com/ebarlabe-art/freya-travel/actions/runs/47666711652)
