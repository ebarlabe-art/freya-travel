# FREYA TRAVEL — INVENTARI I CONTINUÏTAT DEL PROJECTE

## Relleu vigent · Roadmap v1.6 · PWA v118 (09/12/2026)

**Lliurament v118.** La correcció P0 d’arrencada de sessió de la #315 és a `main` (`962c041`) i s’ha desplegat a GitHub Pages. La CI de la PR ha superat les comprovacions d’arrencada amb Chromium i WebKit. La validació de la recuperació amb un participant convidat a l’iPhone continua pendent. [PR #315](https://github.com/ebarlabe-art/freya-travel/pull/315) · [CI de la PR](https://github.com/ebarlabe-art/freya-travel/actions/runs/48281412885) · [Pages v118](https://github.com/ebarlabe-art/freya-travel/actions/runs/48293110632)

**Lliurament v117.** La #313 incorpora la recuperació del permís de localització de la #312 i les destinacions de país, regió i illa. El registre de la #313 recull la migració, la versió de l’Edge i el resultat del desplegament de Pages. La Product Owner ha validat a l’iPhone la creació d’un viatge triant Sri Lanka com a país. Incidència tancada. [Lliurament i verificació v117](https://github.com/ebarlabe-art/freya-travel/pull/313)

**Base verificada.** La PWA v116 de `main` `cf61160`, fusió de #311, s’ha publicat a Pages. La PWA v115 de `main` `e2e8b77`, fusió de #310, s’ha publicat a Pages. La v114 (`dc9b3a9`, #309) va publicar el nou accés al Builder. Els trajectes compartits van sortir a la v113 (`d5dc773`, #308) sobre la base de la v112 (`7bb18e1`, #307). La Product Owner va validar a l’iPhone les tres accions principals del Travel Book el 05/12/2026 amb v109 (`c8f247f`, #298). [Pages v116](https://github.com/ebarlabe-art/freya-travel/actions/runs/48119076487) · [Pages v115](https://github.com/ebarlabe-art/freya-travel/actions/runs/48101899301) · [Pages v114](https://github.com/ebarlabe-art/freya-travel/actions/runs/47961876164) · [Pages v113](https://github.com/ebarlabe-art/freya-travel/actions/runs/47863836009) · [Pages v112](https://github.com/ebarlabe-art/freya-travel/actions/runs/47712978097) · [Pages v109](https://github.com/ebarlabe-art/freya-travel/actions/runs/47565723950)

### Fites contrastades

| Bloc | Implementació i publicació | Validació física acreditada i pendent |
| --- | --- | --- |
| **C1 · Travel Book CLOSED** | Lector immersiu, Portable, PDF directe blindat i pantalla simplificada sobre el mateix àlbum. La impressió nativa és una acció independent. [#245](https://github.com/ebarlabe-art/freya-travel/pull/245) · [#275](https://github.com/ebarlabe-art/freya-travel/pull/275) · [#296](https://github.com/ebarlabe-art/freya-travel/pull/296) · [#297](https://github.com/ebarlabe-art/freya-travel/pull/297) · [#298](https://github.com/ebarlabe-art/freya-travel/pull/298) | Lector v71, Portable v92 amb 22 pàgines, descàrrega directa i, el 05/12, creació/edició, àlbum digital i PDF a la v109. La impressió professional és futura. |
| **C2.1 · Captura i sincronització** | v95 publicada. Migració aplicada segons el relleu. [#279](https://github.com/ebarlabe-art/freya-travel/pull/279) | 9/9 comprovacions físiques a iPhone. |
| **C2.2 · Transcripció editable** | v96 publicada. Migració i funció remotes documentades al relleu. [#280](https://github.com/ebarlabe-art/freya-travel/pull/280) | Transcripció real en català confirmada el 29/11. La confirmació acredita aquest cas i la resta de variants mantenen l’estat del seu relleu. |
| **C2.3 · Redacció assistida** | v97 publicada amb migració i funció remotes segons el relleu. Hotfix d’obertura publicat a v98. [#281](https://github.com/ebarlabe-art/freya-travel/pull/281) · [#282](https://github.com/ebarlabe-art/freya-travel/pull/282) | Redacció real en català i recuperació de l’obertura del Diari confirmades el 30/11 a iPhone. |
| **C2.4 · Context del Diari** | v99 publicada. Aplicació remota `20261130142643` i RLS verificades al relleu. [#283](https://github.com/ebarlabe-art/freya-travel/pull/283) · [Pages v99](https://github.com/ebarlabe-art/freya-travel/actions/runs/46439215168) | Vincular i desvincular fotos confirmat per l’Eva a iPhone. Activitats i lectura offline cobertes pel navegador amb fixtures. Falta evidència física del circuit complet amb activitats, llocs i reobertura offline. |
| **C2.4.1 · Miniatures i fragment a Fotos** | v100 fusionada i frontend publicat. El registre inicial de branca indica migració `20261130224500` encara per aplicar. L’aplicació posterior al projecte remot queda per acreditar. [#284](https://github.com/ebarlabe-art/freya-travel/pull/284) · [Pages v100](https://github.com/ebarlabe-art/freya-travel/actions/runs/46525752823) | La prova física de v99 va identificar els títols opacs. Queda pendent acreditar a iPhone les miniatures, la vinculació des de Fotos i la publicació i retirada del fragment a la galeria. |
| **C2.5 · Text autoritzat al Travel Book** | v101 fusionada i frontend publicat. Reutilitza els fragments explícitament compartits a Fotos i la seva RLS. L’editor explica que el text desat com a còpia editorial es manté si es retira el fragment a la galeria. [#285](https://github.com/ebarlabe-art/freya-travel/pull/285) · [Pages v101](https://github.com/ebarlabe-art/freya-travel/actions/runs/46534688884) | CI amb fragments sintètics. Pendent acreditar la dependència remota de #284 i validar físicament la incorporació i la retirada en un cas autoritzat. |
| **C3 · Mapes del record** | Mapes del dia i del viatge a Records i al Travel Book. Vistes cartogràfica i il·lustrada, trajectes previstos i postal incorporable al lector i al PDF. L’obertura de #287 en esborrany correspon a una proposta històrica. [#286](https://github.com/ebarlabe-art/freya-travel/pull/286) · [#289](https://github.com/ebarlabe-art/freya-travel/pull/289) · [#293](https://github.com/ebarlabe-art/freya-travel/pull/293) · [#298](https://github.com/ebarlabe-art/freya-travel/pull/298) | Accés i postal coberts amb evidència sintètica. L’entrada d’Àlbum digital queda acreditada dins C1. Pendent evidència física específica de mapa, trajectes i postal. |

El desplegament de Pages acredita el frontend. Les migracions i les funcions remotes tenen la seva pròpia evidència. En aquest relleu s’han consultat el repositori, les PR i els desplegaments registrats. La Product Owner és la font de la validació física del Travel Book a la v109 i del tancament de B3 a la v113.

### Prioritat i represa

L’únic ordre de treball vigent és el de la [taula del roadmap v1.6](ROADMAP-CANONIC.md#7-ordre-de-treball-canònic). A2 conserva l’abast de les validacions físiques acreditades. B3 queda tancat amb la validació de la v113. B1.1 conserva la validació física i B1/B2 depenen del recorregut en un viatge actiu. Els retocs P1 es prioritzaran per fricció observada. P2 necessita una decisió de model i viabilitat. Prepublicació defineix les condicions per entrar a beta i aprovar el Release Candidate.

**P0 · Bloqueig d’accés a la PWA v117 (08/12/2026).** Un participant convidat al viatge Sri Lanka i Maldives va quedar aturat a l’iPhone amb «La comprovació de la sessió no ha acabat» i l’identificador `pwa-inline-sdk-v22 · session`. A la v117, si `getSession()` queda pendent amb una connexió aparentment disponible, la via de recuperació pot quedar darrere de la mateixa espera. El temporitzador ofereix «Torna a obrir Freya», que recarrega l’entrada i pot repetir l’espera. L’avís acredita que s’havia arribat a la fase de sessió. L’origen exacte de l’espera al dispositiu queda per confirmar. [Risc documentat a B3](#b3--revisió-inicial-de-la-pantalla-blanca-a-brusselles)

**Correcció publicada a la v118.** Als 10 segons, si hi ha una concessió local vàlida, l’arrencada activa la comprovació de connexió existent independentment de l’SDK, amb un límit de 3 segons. La consulta offline en només lectura requereix la concessió del mateix compte. Si el servidor respon o manca la concessió, «Inicia sessió de nou» obre una entrada de recuperació que conserva l’adreça, els paràmetres i l’emmagatzematge local. L’SDK reprèn la inicialització després d’una autenticació nova o de revalidar el mateix compte en reconnectar. Els enllaços d’autenticació i de recuperació de contrasenya segueixen el flux habitual.

Les respostes tardanes de l’arrencada es descarten quan hi ha una decisió d’autenticació posterior. L’avís mostra el marcador `pwa-session-recovery-v118` i distingeix la comprovació de sessió de la càrrega del viatge.

**Verificació focalitzada.** 74 proves, compilació i paritat de les dues entrades superades abans de fusionar. Amb dades sintètiques i l’SDK empaquetat, Chromium i WebKit han comprovat l’accés d’un participant convidat amb sessió existent, el nou inici de sessió quan queda pendent la renovació d’una sessió caducada i l’obertura de la còpia xifrada del mateix compte, també en només lectura si Auth és inabastable. [Controls superats a la #315](https://github.com/ebarlabe-art/freya-travel/actions/runs/48281412885)

**P0 · B3 · CLOSED el 07/12/2026.** La Product Owner ha acreditat a l’iPhone amb v113 la caducitat natural, la reobertura sense cobertura, la consulta en només lectura i la renovació de la sessió amb accés autoritzat en reconnectar. La incidència de Brussel·les es conserva a l’historial, amb la causa al dispositiu sense confirmar i la correcció del cas reproduït a #300. [Evidència física](#b3--tancament-físic-amb-la-pwa-v113-07122026) · [B3 al roadmap](ROADMAP-CANONIC.md#b3-offline-v2)

**P1 · B4 · Checklist d’anada i tornada (06/12/2026).** La PR #305 es va fusionar a `main` `d02b978` i el desplegament de Pages va publicar la PWA v110. La Product Owner ha superat cinc de les sis comprovacions físiques. Tornada apareixia buida perquè les dues comprovacions bàsiques només es proposaven com a suggeriments. L’accés a la llista es manté disponible des de l’inici i el tauler la destaca quan s’acosta el retorn. [PR #305](https://github.com/ebarlabe-art/freya-travel/pull/305) · [Pages v110](https://github.com/ebarlabe-art/freya-travel/actions/runs/47674579445)

**Persistència i relleu B4.** La migració `20261206154921_b4_checklist_phases.sql` assigna Anada a les files històriques i en preserva els estats. La correcció publicada a v111 amplia l’inicialitzador perquè hi hagi dues tasques bàsiques de Tornada, equipatge i documentació. Quan es completa una tasca d’Anada amb una acció de retorn coneguda o escrita pel membre, el servidor crea l’acció de Tornada com a pendent. Les gestions exclusives d’Anada queden a la seva fase. Si la tasca de Tornada ja existeix, conserva el seu text, estat i descart. El membre edita o retira la còpia des de Tornada. Es reutilitzen els permisos, Realtime i la consulta offline. [B4 al roadmap](ROADMAP-CANONIC.md#b4-checklist-de-tornada)

**Suggeriments d’Anada.** Els països de les parades verificades, les dates i les reserves aporten comprovacions d’autoritzacions i visats, salut, adaptadors, moneda, connectivitat i equipatge. Els consells d’entrada indiquen que cal consultar si la tramitació escau i enllacen les fonts oficials quan s’identifica el programa. L’accés a Freya Insights reutilitza la recerca existent quan el viatge té destinacions admeses. [Verificació futura de requisits](ROADMAP-CANONIC.md#futur--verificació-personalitzada-dels-requisits)

**Verificació v111.** 148 proves focalitzades, build i paritat de les dues entrades verificats. Amb PostgreSQL aïllat s’han comprovat les tasques històriques, les dues bàsiques, les accions personals, els permisos compartits i els descarts. Chromium mòbil confirma la primera obertura, la creació pendent en completar Anada i la consulta offline. Una còpia local anterior completa la base que falti en mode de consulta i conserva les marques de descart.

**B4 · CLOSED.** La PWA v111 es va publicar amb la correcció de Tornada. La PR de seguiment inclou la migració `20261206165120_b4_seed_and_carry_return_tasks.sql`. La Product Owner ha confirmat la validació física a l’iPhone. Els suggeriments de reserves i transports continuen disponibles. [PR #306](https://github.com/ebarlabe-art/freya-travel/pull/306) · [Pages v111](https://github.com/ebarlabe-art/freya-travel/actions/runs/47677359496)

**P1 · TB-06.1 · Pressupost intel·ligent i simplificació visual (06/12/2026).** La v109 de Riga + Tallinn mostrava 0/0 i «Complet». La lectura antiga ometia les reserves sense un vincle TB-06. El mecanisme es reprodueix amb un viatge sintètic. Els imports reals de Riga + Tallinn queden per contrastar en una prova física autoritzada. [TB-06.1 al roadmap](ROADMAP-CANONIC.md#tb-061-pressupost-intelligent-i-simplificació-visual-abans-i-durant)

- TB-06.1 llegeix vols, allotjaments, transports, activitats i cotxes amb els seus costos TB-06. L’import estructurat disponible d’activitat o transport es manté com a previst si manca el cost TB-06. Els imports absents s’indiquen com a pendents. Els dipòsits i les franquícies descriuen la garantia del lloguer.
- El preu confirmat substitueix el previst. La despesa real es registra a EXP-01, en la moneda original. Amb un vincle i la mateixa moneda es mostra el major entre l’import de la reserva i els pagaments acumulats. Amb un pagament en una altra moneda, se’n mostra l’import pagat separat. Les liquidacions entre membres i els repartiments queden al llibre de despeses. Una despesa conserva l’import i el repartiment quan es cancel·la o s’esborra la reserva vinculada.
- La vista compacta mostra totals, objectiu, marge, avisos i categories en cinc idiomes. L’acció de despesa obre el formulari d’EXP-01. L’autor d’una despesa existent hi pot afegir o canviar la reserva amb la revisió de concurrència i els permisos que ja tenia.
- Verificació en branca amb 109 proves focalitzades, paritat, build de Pages, PostgreSQL 17 aïllat i Chromium a 390 px. El cas de pressupost inclou PK/RLS del contracte local, imports desconeguts, liquidacions excloses i pagaments en una altra moneda. El navegador comprova el desament de l’objectiu, l’enllaç EXP-01 i els recorreguts Enrere/Endavant, amb captures sintètiques. Els vuit controls de #307 van passar. La validació física continua pendent. [CI de #307](https://github.com/ebarlabe-art/freya-travel/actions/runs/47711958216)
- La migració `20261206204530_tb06_1_operational_budget.sql` afegeix la lectura v2 i els vincles optatius. Manté la lectura v1 i les escriptures TB-06. La PR es va fusionar a `main` i Pages va publicar v112. El tancament requereix contrastar els imports a l’iPhone amb dades autoritzades.

**P1 · Trajectes compartits i bitllets de transport (07/12/2026).** La PR #308 és a `main` `d5dc773` i la PWA v113 està publicada. Agrupa bitllets a partir de les files operatives de transport, reutilitzant l’agrupació de vols, els documents privats i el motor de conflictes. Cada bitllet conserva el seu identificador, passatgers, seient, localitzador, notes i documents. Es pot afegir des del trajecte, importar amb el lector existent o agrupar i separar amb confirmació. El planning conserva els solapaments de serveis diferents. [PR #308](https://github.com/ebarlabe-art/freya-travel/pull/308) · [Pages v113](https://github.com/ebarlabe-art/freya-travel/actions/runs/47863836009) · [Roadmap](ROADMAP-CANONIC.md#trajectes-compartits-i-bitllets-de-transport)

- La coincidència forta utilitza sortida, recorregut, operador i servei. Les coincidències dubtoses tenen una tria explícita. Reimportar un document ja vinculat obre el bitllet existent.
- L’horari i el servei del trajecte principal es validen contra els bitllets vinculats abans de desar. Si hi ha incompatibilitats, el formulari indica com separar els bitllets afectats. Les reserves originals es conserven.
- TB-06.1 manté cada import individual. L’opció explícita de preu inclòs comparteix la identitat del càrrec de la reserva principal i conserva les vinculacions EXP-01 i les monedes originals.
- El canvi inclou la migració `20261207001820_shared_transport_journeys.sql` i l’extractor `import-reservation`, que afegeix els camps de bitllet quan el frontend els demana. 246 proves focalitzades, paritat i build superats. Chromium a 390 px i PostgreSQL 17 aïllat reprodueixen Riga–Tallinn amb dades sintètiques. Queda pendent la validació física a l’iPhone de l’agrupació, els documents, els imports i els conflictes de la v113.

**P1 · UX-02 · Entrada del Builder i «Inspira’m» (08/12/2026).** La PR #309 és a `main` `dc9b3a9` i la v114 està publicada. [Pages v114](https://github.com/ebarlabe-art/freya-travel/actions/runs/47961876164) · [UX-02 al roadmap](ROADMAP-CANONIC.md#ux-02-entrada-del-builder-i-inspiram)

- `designTripView` ofereix «Inspira’m», «Dissenya el meu viatge» i «Organitzo el meu viatge» amb la mateixa jerarquia. «Reprèn un projecte de viatge» conserva l’accés als esborranys. Els modes interns, inclòs `idea`, continuen disponibles.
- «Inspira’m» reuneix el text lliure, dos exemples i els blocs plegables de calendari, pressupost i preferències. Els detalls del viatge i el resolutor d’ubicacions continuen disponibles. L’acció principal verifica el desament abans d’obrir les propostes. El desament independent reutilitza la mateixa operació del Trip Brief i permet reprendre un projecte sense generar propostes. La interfície nova té textos en català, castellà, anglès, francès i italià.
- El navegador conserva el mode de l’editor per compte i esborrany. «Inspira’m» recupera l’edició simplificada tant després d’obrir altres projectes com en confirmar una ubicació. El contingut es recupera del Trip Brief i es reutilitza el contracte del resolutor. La intervenció és de frontend i no requereix migracions.
- Verificació del seguiment amb 94 proves focalitzades, build de Pages, paritat entre `index.html` i `404.html` i Chromium mòbil a 390 i 320 px. La prova sobre el build de Pages usa dades sintètiques i comprova la navegació, la recuperació de l’esborrany després d’altres projectes, la confirmació d’una ubicació i el reintent verificable abans de generar. Les captures a 390 px s’adjunten a #309. Queda pendent la validació del recorregut a l’iPhone. [PR #309](https://github.com/ebarlabe-art/freya-travel/pull/309)

**P1 · UX-02.1 · Diferenciació funcional del Builder.** Frontend v115 publicat des de `main`, a la fusió de #310. «Inspira’m» posa els detalls abans del desament i l’acció principal. «Dissenya’m el viatge» usa el mode `destination`, destinacions ordenades, el resolutor existent, dates o durada, pressupost optatiu i una nota que es pot marcar com a imprescindible. [PR #310](https://github.com/ebarlabe-art/freya-travel/pull/310) · [Pages v115](https://github.com/ebarlabe-art/freya-travel/actions/runs/48101899301)

- Les sis peces es desen com a decisió explícita `custom.planning_focus` del Trip Brief v1 i arriben al generador en la revisió confirmada. L’adaptador de propostes les interpreta com a prioritats, amb els tipus de components i les garanties de verificació existents. Notes, decisions prèvies, permisos i historial es conserven.
- 281 proves focalitzades, build de Pages, paritat entre `index.html` i `404.html` i prova de Chromium mòbil a 390 i 320 px. La prova comprova el retorn a l’esborrany original, els camps de dues destinacions i el resolutor, les peces a preparar i la revisió enviada a generació. Captures a 390 px a la CI de la PR.
- La PR inclou l’ajust de l’Edge `proposal-engine`. El desplegament verificat de Pages acredita el frontend. L’estat remot de l’Edge i la validació física del recorregut queden pendents d’acreditar en aquest relleu.

**P0 · Destinacions de país, regió i illa.** La correcció sobre v116 separa la confirmació geogràfica del fus horari en la creació manual, els esborranys i la construcció de propostes. La cerca reutilitza Geoapify. Per a les àrees àmplies, la base IANA `zone.tab` 2026b permet assignar un fus a les destinacions d’un territori amb un únic fus. Si la font no ho acredita, es desa la ubicació amb el fus pendent. Cada parada conserva el seu fus propi, i el del viatge correspon a la base principal quan és conegut.

- La migració `20261208110000_trip_destinations_without_timezone.sql` conserva els contractes i permisos actuals i permet parades i propostes planificades sense fus, mantenint-lo obligatori per confirmar un allotjament o desar-hi una hora. Cap recàlcul de viatges existents.
- La v117 es va publicar amb #313 després d’aplicar la migració i d’activar l’Edge `place-resolution` v7. La creació manual amb Sri Lanka com a país està validada físicament a l’iPhone. [PR #313](https://github.com/ebarlabe-art/freya-travel/pull/313)

**P1 · B5 · On mengem?** Publicat a la PWA v116 amb #311. Validació física del recorregut complet pendent d’acreditar. El tauler genèric obre una vista en cinc idiomes amb cerques a Google Maps des de la ubicació puntual del dispositiu, la pròxima visita amb hora coneguda, l’allotjament de l’etapa o una zona escollida. La geolocalització es demana en prémer «A prop meu». Si falta permís o context, es pot triar una ubicació del viatge o escriure’n una.

- Les cerques aprofiten la projecció de l’itinerari i les dates locals de les estades. Utilitzen el punt verificat d’entrada d’una visita o el text contextual disponible. En cas d’ambigüitat o manca de dades, la vista ofereix tria manual.
- «Els meus restaurants» reutilitza el contracte de favorits de `localStorage`, separat per compte i viatge. Els registres es desen en aquest dispositiu i són modificables amb la sessió activa. En mode de només lectura es poden consultar. El mòdul original de Londres manté els restaurants, favorits i records propis. B5 és un canvi de frontend sense migracions, APIs de pagament ni canvis de permisos. [On mengem? al roadmap](ROADMAP-CANONIC.md#b5-on-mengem) · [Recomanador P2](ROADMAP-CANONIC.md#d5-recomanador-gastronòmic-intelligent)
- 181 proves focalitzades, build de Pages, paritat entre `index.html` i `404.html` i recorregut de Chromium a 390 i 320 px. La prova comprova el punt verificat, el canvi d’etapa, el permís de localització, la cerca manual, la recuperació dels favorits amb el compte i viatge correctes, la consulta en només lectura i el recorregut original de Londres. La bateria local de 1.122 proves també ha passat. Les captures a 390 px es generen a la CI.
- La #312, fusionada a `main` com a `1e56115`, indica on reactivar la ubicació i ofereix tornar-ho a provar després de denegar «A prop meu». El permís el gestiona el navegador o el dispositiu. La v117 incorpora aquesta correcció. [PR #312](https://github.com/ebarlabe-art/freya-travel/pull/312) · [Pages de la #312](https://github.com/ebarlabe-art/freya-travel/actions/runs/48167848900)
- B5.2 queda en esborrany. Proposa obrir una cerca directa a Maps quan «On mengem?» no pot obtenir les coordenades. La preparació de la v119 a la #314 queda pendent de la validació física de la recuperació de sessió a l’iPhone amb la v118. [PR #314](https://github.com/ebarlabe-art/freya-travel/pull/314)

**P1 · Targetes d’itinerari.** Simplificació visual pendent d’acordar. Prioritzar hora, títol i estat, i reduir controls i informació redundants a l’iPhone reutilitzant les dades i accions existents. La correcció A2 es limita a mostrar els horaris i les opcions de la proposta.

**Estat A2 · Vall d’Aran — CLOSED (06/12/2026).** Flux principal validat a l’iPhone després de la publicació de #302. La correcció acotada dels camps amb només puntuació està publicada a #304 (`e8a440b`), amb la CI i el desplegament de Pages superats. La validació física del flux principal continua acreditada. [PR #304](https://github.com/ebarlabe-art/freya-travel/pull/304) · [Ordre canònic](ROADMAP-CANONIC.md#7-ordre-de-treball-canònic)

**Següent comprovació física.** Amb la v118, comprovar a l’iPhone que un participant convidat obre la PWA amb una sessió existent i que pot recuperar l’accés quan ha caducat. Les entrades següents conserven l’historial de decisions i comprovacions.

---

## A2 · Taules del PDF de la Vall d’Aran (06/12/2026)

**Evidència física.** A l’iPhone es van observar 20 activitats detectades, 2 alternatives, 18 activitats pendents de revisió, dues sortides sense dia i hores absents de les targetes. El PDF adjunt del 7 al 9 de novembre conté 19 files amb hores orientatives (7/6/6), incloses les termes de Luchon com a activitat opcional. Tres files de dilluns continuen a la segona pàgina, que conté també dues alternatives meteorològiques a les notes. És un document diferent del fixture històric de #214.

**Diagnòstic.** La validació semàntica exigia que cada parella de títol i hora fos única a tota la pàgina i podia rebutjar les sortides repetides. Les capçaleres abreujades amb subtítol i les continuacions dificultaven recuperar la data. El contracte no recollia la qualificació global d’hora orientativa i la presentació comptava les alternatives dins del total d’activitats. La revisió demana decisions quan falten camps obligatoris, queda evidència pendent o hi ha coincidències. Sense la resposta remota de la prova física no es pot atribuir cadascuna de les 18 decisions ni identificar quina proposta va alterar el recompte.

**Correcció preparada en PR sobre `main` `1c0f8fe`.** Reutilitza el lector de pàgines per acreditar les files de taules explícites, conserva la data a la continuació, manté les notes fora del programa i separa les alternatives condicionals de les activitats opcionals. Mostra les hores locals aproximades, les conserva amb el tipus existent i manté la verificació del fus, la comparació, les proteccions de reserves i la confirmació final. La regressió reprodueix l’estructura amb una transcripció de prova. En Chromium amb viewport mòbil, s’ha seleccionat el PDF original i s’ha reproduït el flux amb una transcripció local i serveis simulats, inclosa la cancel·lació final. Amb un fus de prova verificat només per a la base, dues arribades encara van requerir confirmar el fus. La versió 3 del contracte de lectura requereix publicar l’Edge abans del frontend quan s’autoritzi. Validació física de la correcció pendent.

**Segona validació física (06/12/2026).** Confirmades 19 activitats (7/6/6) amb dates i hores correctes, el símbol ≈ i les termes de Luchon opcionals i seleccionables. «Plans alternatius (1)» es mostrava sense contingut visible. La PR inicial ja és a `main` `337da14`. [#301](https://github.com/ebarlabe-art/freya-travel/pull/301) · [Publicació del frontend](https://github.com/ebarlabe-art/freya-travel/actions/runs/47586640396)

**Seguiment publicat (06/12/2026).** La PR #302 és a `main` `3d4ec7e`. La CI ha superat els vuit controls. A Riga s’ha verificat el canvi explícit de dia i hora d’inici, l’absència d’un canvi d’hora final a la comparació, la detecció de conflictes i l’avís de viabilitat pendent. WebKit ha instal·lat, activat i substituït el worker v54 pel v109 a `main` i a la PR, amb memòries cau diferenciades. La correcció es limita a la simulació de prova. [PR #302](https://github.com/ebarlabe-art/freya-travel/pull/302) · [Proves focalitzades](https://github.com/ebarlabe-art/freya-travel/actions/runs/47594704064) · [CI completa](https://github.com/ebarlabe-art/freya-travel/actions/runs/47594885296)

**Publicació coordinada.** S’ha aplicat només `20261206100000_preserve_partial_itinerary_reconciliation.sql`, registrada a Supabase com a `20261206015412`. S’ha verificat que la funció interna coincideix amb la migració i conserva els permisos. La RPC real ha conservat els camps absents i un compromís fix, i ha retornat el mateix rebut en repetir l’operació. La transacció sintètica s’ha revertit íntegrament i se n’ha confirmat l’absència posterior. L’Edge `import-itinerary` v21 és actiu amb JWT verificat i els cinc fitxers desplegats coincideixen amb el commit fusionat. GitHub Pages ha completat la publicació del mateix commit. Cap dada real de viatge modificada. [Publicació de Pages](https://github.com/ebarlabe-art/freya-travel/actions/runs/47595509376)

**Tercera validació física (06/12/2026).** La Product Owner confirma a l’iPhone 19 activitats i dues alternatives meteorològiques visibles i desmarcades per defecte. Les coincidències pendents de revisió han baixat de 17 a 12. Aquesta evidència acredita la lectura i la revisió del PDF de la Vall d’Aran després de #302. Es conserva l’evidència prèvia sobre dies, hores orientatives i termes opcionals.

**Puntuació sense contingut.** A l’iPhone s’ha observat «/» en algunes notes. Amb dades sintètiques, el codi publicat ha reproduït una falsa modificació i la inclusió del caràcter en una proposta de desament d’una activitat nova. La correcció acotada tracta com a absents les notes, els llocs, les adreces i les ciutats que només contenen puntuació i espais. Es mantenen els textos amb contingut i les dades existents. Les 140 proves focalitzades i la conciliació a PostgreSQL local han passat segons el relleu de Codex. La PR #304 ha superat la [CI](https://github.com/ebarlabe-art/freya-travel/actions/runs/47596815244), s’ha fusionat a `main` (`e8a440b`) i el [desplegament de Pages](https://github.com/ebarlabe-art/freya-travel/actions/runs/47666711652) del mateix commit s’ha completat correctament el 06/12/2026. Sense migracions noves ni escriptures de dades reals. Tancament del cas de la Vall d’Aran amb les tres validacions físiques prèvies i la regressió automatitzada de la puntuació; no s’acredita una nova prova física específica de #304. [PR #304](https://github.com/ebarlabe-art/freya-travel/pull/304)

## B3 · Tancament físic amb la PWA v113 (07/12/2026)

La Product Owner confirma que el token va caducar de manera natural sense cobertura. La PWA instal·lada a l’iPhone es va poder reobrir i va permetre consultar les dades locals autoritzades en mode de només lectura. Les escriptures que requereixen sessió vàlida van quedar bloquejades. En recuperar la connexió, es va renovar la sessió i es va restablir l’accés d’acord amb els permisos del compte. Es tanca el P0 de B3 sobre la v113. [B3 al roadmap](ROADMAP-CANONIC.md#b3-offline-v2) · [Pages v113](https://github.com/ebarlabe-art/freya-travel/actions/runs/47863836009)

## B3 · Validació física v109 i correcció del cos de l’HTML (05/12/2026)

**Validació física confirmada per la Product Owner.** A l’iPhone amb la PWA v109, després de tancar l’app, activar el mode avió i desactivar el Wi-Fi, es van verificar l’arrencada normal, la pantalla d’inici, l’accés al viatge de Riga i Tallinn, l’itinerari i els documents prèviament disponibles. La pantalla blanca de Brussel·les no es va reproduir. Aquesta comprovació acredita el tall complet abans d’obrir. El tall durant la descàrrega i la caducitat real de la sessió tenen evidència separada.

**Resultat focalitzat amb dades sintètiques.** Sobre `main` `b1051a2`, una navegació controlada pel worker de Chromium, amb l’HTML complet a la memòria cau, rebia capçaleres HTTP 200 mentre el servidor deixava el cos pendent. El termini avortava la descàrrega i la navegació fallava amb `ERR_FAILED`. El mateix cas, amb el worker corregit, obre l’HTML desat. La regressió s’ha incorporat a `scripts/pwa-bootstrap.test.mjs`, amb 10 comprovacions aprovades. La prova acredita el defecte del worker. La causa a Brussel·les continua sense confirmar.

**Correcció fusionada a #300.** La navegació i les peticions a l’entrada HTML validen el cos sencer abans d’intentar desar-lo. Si la lectura s’interromp o supera el termini existent, el worker serveix la còpia desada. Si el cos és complet i falla l’escriptura a la memòria cau, es conserva la resposta vàlida. El canvi va reutilitzar la memòria cau de v109 i és present a la v113. El codi de recuperació de sessió queda com a segona via d’investigació si l’HTML arriba i reapareix el bloqueig. [PR #300](https://github.com/ebarlabe-art/freya-travel/pull/300)

---

## B3 · Revisió inicial de la pantalla blanca a Brussel·les

**Fet acreditat.** La Product Owner va veure una pantalla completament blanca en obrir la PWA sense cobertura. Revisió estàtica sobre `main` `c8f247f`, frontend v109 desplegat. Les proves existents cobreixen la reobertura en mode avió, la recuperació sintètica amb una concessió local vàlida, el token sintètic caducat i la revalidació. El cas sintètic de sessió pendent verifica l’avís i el reintent, i el cas amb `navigator.onLine=true` avorta les peticions a Supabase. Aquestes evidències no determinen què va passar a l’iPhone. [CI de #298](https://github.com/ebarlabe-art/freya-travel/actions/runs/47541375514) · [Pages v109](https://github.com/ebarlabe-art/freya-travel/actions/runs/47565723950)

**Hipòtesi principal · document inicial indisponible o interromput.** L’HTML conté «Carregant Freya Travel…» i Pages hi incrusta l’SDK de Supabase. Si es manté la pantalla totalment blanca, primer cal comprovar si la mateixa icona va rebre l’HTML complet. El worker controla `/freya-travel/`, prepara tots els recursos en bloc i cerca l’HTML només a la memòria cau de la versió activa. Si aquesta còpia manca, la navegació falla. Hi ha un segon punt concret si la cobertura es perd durant l’obertura. Després de rebre les capçaleres HTTP, el temporitzador de quatre segons encara pot avortar el cos mentre `cache.put` l’espera. El seu `catch` absorbeix el problema i el worker pot retornar la resposta interrompuda en lloc de servir l’HTML desat. Cap dels dos escenaris s’ha confirmat al dispositiu. [Worker](https://github.com/ebarlabe-art/freya-travel/blob/c8f247f/sw.js#L1-L44) · [SDK empaquetat](https://github.com/ebarlabe-art/freya-travel/blob/c8f247f/scripts/package-pages.mjs#L86-L105) · [Carregador inicial](https://github.com/ebarlabe-art/freya-travel/blob/c8f247f/index.html#L821-L836)

**Via alternativa · recuperació de sessió.** Si l’HTML arriba, amb `navigator.onLine=false` s’intenta la recuperació local immediata. Amb un indicador de connexió positiu, el probe amb termini pot quedar darrere de `getSession()` si la crida queda pendent. L’avís d’arrencada ofereix reintentar, i `renderSession` també pot ocultar les vistes abans que la següent estigui disponible. La concessió local vàlida i les còpies del mateix compte són els requisits per entrar en només lectura. La caducitat del token del servidor és independent de la concessió local. [Concessió i probe](https://github.com/ebarlabe-art/freya-travel/blob/c8f247f/index.html#L4476-L4530) · [Canvi de pantalla](https://github.com/ebarlabe-art/freya-travel/blob/c8f247f/index.html#L10309-L10350) · [Arrencada de sessió](https://github.com/ebarlabe-art/freya-travel/blob/c8f247f/index.html#L14785-L14857)

**Confirmació mínima.** Recollir la versió o ruta d’entrada si es coneixen, si es va perdre cobertura abans d’obrir o durant la càrrega, i si va aparèixer «Carregant…» o cap avís després d’uns deu segons. Fer una sola obertura amb la mateixa icona i les còpies ja preparades, en la mateixa transició de cobertura. Registrar si hi ha worker controlador, si hi ha HTML disponible a la memòria cau i si la pàgina arriba a la comprovació de sessió. És suficient l’estat de la concessió i de la còpia del viatge, sense valors de sessió ni dades privades. Preservar la instal·lació i les còpies. Si no es reprodueix al telèfon, aïllar només el tram sospitós en el banc existent amb dades sintètiques.

**Correcció proposada, pendent d’autorització.** Si la fallada és al worker, fer que una navegació amb cos interromput caigui al document desat, i oferir una resposta visible de recuperació si el worker controla la navegació però manca una còpia. Si arriba a sessió, activar el probe existent dins d’un termini acotat encara que `getSession()` segueixi pendent, reutilitzar només la concessió vàlida i mantenir una vista d’arrencada o recuperació visible fins al relleu. En reconnectar es manté la verificació de l’usuari i els permisos. Amb la PWA preparada, l’acceptació requereix arrencar sense cobertura amb les dades locals autoritzades i evitar la pantalla blanca davant d’una fallada de connexió. Revisió de només lectura, sense proves noves ni canvis funcionals.

---

## C1 · Travel Book simplificat · PWA v109 EN BRANCA (05/12/2026)

La pantalla del Travel Book mostra el nom del viatge, els recomptes disponibles i tres accions sobre el mateix àlbum principal. **Crea/Edita el teu àlbum** obre l’editor, amb format global i per pàgina, personalització i accés als dies. **Àlbum digital** agrupa el lector immersiu, el llibre HTML autònom i els Mapes del record. **Descarrega en PDF** obre el diàleg validat amb descàrrega directa i impressió nativa. Tornar des de l’editor o el mapa recupera el Travel Book. Tornar des del Travel Book recupera el tauler o Fotos, segons l’entrada.

Obrir l’àlbum consulta l’edició i les pàgines existents. La creació i la represa explícites reutilitzen les comandes i la cobertura editorial existents. Cada lot salta les fotos preparades i deixa una acció de represa si en queden de pendents. Les pàgines antigues sense document de composició continuen reconstruint-se amb les fonts editorials disponibles, dins dels espais ja desats en una consulta. La recuperació explícita pot afegir pàgines al mateix àlbum. No hi ha canvis a Supabase, el motor editorial, l’exportador HTML autònom ni el motor i el blindatge del PDF.

**Base i estat.** Branca `feat/travel-book-simple-ux` sobre `main` `62599f2`. Les PR #296 i #297 ja són a `main`. El workflow de Pages de #297 consta com a completat correctament. L’entrada antiga del roadmap que qualifica el PDF d’experimental és anterior a la validació física de la descàrrega directa de #297. La impressió professional continua pendent. La branca del Travel Book simplificat es lliura en una [PR independent en esborrany](https://github.com/ebarlabe-art/freya-travel/pulls?q=is%3Apr+head%3Afeat%2Ftravel-book-simple-ux).

**Verificació focal.** Build de Pages i paritat de les dues entrades. Proves de navegador amb dades sintètiques a 390 px i comprovació d’amplada a 320 px. El recorregut comprova l’entrada sense escriptures, la creació, l’edició, la represa exclusiva de la foto pendent, Back/Forward, l’accés al mapa, la lectura i les dues descàrregues. La regressió existent comprova el llibre autònom llarg, el desament/reintent editorial i la impressió. La prova del PDF es manté amb la tolerància raster original i el fixture amaga el formulari de login per reproduir la posició de desplaçament d’una sessió autenticada. El mòdul PDF empaquetat coincideix byte a byte amb `62599f2`. Les captures mòbils s’adjunten al lliurament del xat.

**Relleu.** Revisar les captures i la CI de la PR. WebKit local pendent per un bloqueig de la descàrrega del navegador. La prova física de la nova interfície a iPhone/PWA també queda pendent. Qualsevol fusió o desplegament requereix autorització expressa.

---

## C1 · Travel Book v108, descàrrega directa del PDF EN BRANCA (05/12/2026)

La validació física comunicada a l’iPhone confirma que «Descarrega el PDF» funciona i ha detectat un problema de maquetació amb «Comparteix o desa a Fitxers». Sobre la fusió de #296 (`6887eca`), la branca `fix/travel-book-pdf-download` retira l’acció de compartir i els textos i el codi exclusius d’aquesta acció. «Descarrega el PDF» queda com a via principal. Es mantenen «Imprimeix» i «Tanca».

**Verificació focal.** Build de Pages, paritat byte a byte de les dues entrades i test existent d’identificadors únics i de sintaxi superats. En Chromium a 390 px, la prova del diàleg comprova que es descarrega el PDF, que l’acció de compartir és absent i que es pot imprimir i tancar el diàleg. Les quatre pàgines del PDF de prova coincideixen píxel a píxel amb #296, incloses les imatges incrustades. El mòdul PDF empaquetat és idèntic byte a byte.

**Relleu.** [PR de la branca `fix/travel-book-pdf-download`](https://github.com/ebarlabe-art/freya-travel/pulls?q=is%3Apr+head%3Afix%2Ftravel-book-pdf-download) en esborrany. Revisió i autorització expressa pendents per fusionar o desplegar el canvi.

---

## C1 · Travel Book v108, blindatge de l’exportació directa a PDF (04/12/2026)

La branca `fix/travel-book-v108-pdf-resilience` parteix de `f209e427`, fusió de la PR #295 a `main`. El diàleg permet iniciar el PDF directe sense preparar l’àlbum sencer per imprimir. «Imprimeix» prepara a part les pàgines per a la impressió nativa i el segon toc obre el diàleg del sistema.

El PDF directe carrega i descodifica les fotos d’una sola pàgina cada vegada, amb un límit de 15 segons per fotografia que inclou la lectura del cos HTTP i la descodificació. Una fallada atura les altres descàrregues de la pàgina. Cancel·lar o tancar atura l’intent i les descàrregues actives. El reintent inicia un PDF nou des de la primera pàgina. Si una URL signada ha caducat, reobrir l’àlbum permet tornar-la a obtenir pel flux existent. El fitxer només s’ofereix quan totes les pàgines s’han renderitzat. Es retiren el DOM temporal i el llenç de cada pàgina en acabar la feina. El mòdul PDF porta una clau de versió pròpia per a la memòria cau de la v108.

**Verificació focal amb Chromium a 390 px i fotos sintètiques.** Una connexió amb retard permet completar el PDF i el límit tanca un cos HTTP bloquejat. Un 404 tardà avorta la descàrrega simultània i impedeix oferir un PDF parcial. «Cancel·la», «Tanca» i Escape tanquen la connexió activa. El reintent al mateix diàleg genera les tres pàgines. L’àlbum llarg genera 25 pàgines amb 48 descàrregues totals, un màxim de dues en paral·lel per a aquest àlbum i allibera el marc de renderització. La regressió compara amb #295 els JPEG incrustats i les pàgines rasteritzades de portada i tres plantilles en orientacions mixtes. Les dimensions coincideixen, amb una diferència màxima d’un nivell RGB (1/255) en 62 píxels entre totes les comparacions. També comprova l’activació de la impressió nativa. Build de Pages i paritat `index.html` / `404.html` verificats.

**Verificació focal amb WebKit 26.6 a GitHub Actions.** Sis proves superades amb les mateixes comprovacions i fotos sintètiques: connexió lenta, fotografia inaccessible, cancel·lació, reintent, àlbum de 25 pàgines i regressió amb el paquet de #295. La regressió comprova les dimensions, les imatges incrustades, les pàgines rasteritzades i l’activació de la impressió nativa. Poppler s’instal·la al runner per fer la comparació. Corregits els dos IDs literals duplicats del diàleg d’impressió. El test existent d’IDs únics i la paritat entre `index.html` i `404.html` passen. [Execució de WebKit](https://github.com/ebarlabe-art/freya-travel/actions/runs/47439289032/job/145412458835)

**Reproducció.** Executa `scripts/check-travel-book-pdf-browser.mjs` amb `PAGES_DIST` apuntant al paquet actual, `PDF_BASELINE_DIST` al paquet de `f209e427`, `PLAYWRIGHT_MODULE` a Playwright i `pdfimages` i `pdftoppm` disponibles. `CHROME_PATH` permet indicar un Chromium instal·lat.

**Estat.** [PR #296](https://github.com/ebarlabe-art/freya-travel/pull/296) fusionada a `main` amb `6887eca`. La validació física i el seguiment del diàleg consten a l’entrada del 05/12/2026.

---

## C3 · Mapes del record, primera entrega v102 EN BRANCA (01/12/2026)

**Abast focalitzat:** nou accés «Mapes del record» a Records dels viatges genèrics, amb mapa esquemàtic global i selector per dies; drecera de consulta des del Travel Book. S'usen únicament coordenades ja registrades a `trip_itinerary_items`, `trip_activities` i `trip_accommodations`. Es reutilitzen les validacions del mòdul existent `itinerary-place-points.mjs`, sense geocodificar, fer seguiment GPS, obrir nous serveis ni aplicar migracions.

**Certesa i privacitat:** només es representen punts amb coordenades vàlides i relació geogràfica vigent. «Consta com a fet» requereix `status='completed'` en l'itinerari manual, `completed_at` en una activitat o `check_in_completed_at` en allotjament; les reserves i els viatges passats no es converteixen per defecte en visites confirmades. Posicions representatives i coordenades d'allotjament es mostren com aproximades. Ni les notes, ni el Diari privat, ni les dades personals s'envien a un servei cartogràfic. Els enllaços Google Maps (ja existents a Freya) són voluntaris i contenen només les coordenades del punt.

**Límit explícit:** el gràfic és una distribució geogràfica de punts, no un mapa de carrers, una ruta real ni un track GPS. Encara no s'incrusta com a pàgina exportable del Travel Book ni es reconstrueixen trajectes reals. Aquestes millores queden per una següent intervenció dins de C3, si justifiquen l'esforç i el cost. Cap canvi a Railway ni al processament d'àlbums pendent.

**Implementació:** branca `feat/c3-memory-maps-v102`, mòduls `domain/trip-memory-map.mjs` i `domain/trip-memory-map-ui.mjs`, shell existent i cache v102, proves focals `scripts/trip-memory-map.test.mjs`. PR/CI/publicació encara pendents.

---


## C2.5 · Text del Diari autoritzat al Travel Book · PWA v101 EN BRANCA (30/11/2026)

**Objectiu concret:** reutilitzar exclusivament els fragments publicats voluntàriament a `trip_photo_journal_captions` quan una fotografia de Fotos ha estat incorporada al Travel Book. La correspondència és `travel_book_assets.source_document_id_at_capture → travel_documents.id → trip_photo_journal_captions.photo_document_id`, acotada al viatge vigent i a fotos existents, sense consultar `trip_journal_entries`, `trip_journal_links`, gravacions, transcripcions privades ni fer noves migracions. RLS de v100 continua sent la frontera de lectura.

**Comportament:** per a una proposta editorial nova, el primer fragment publicat de fins a 320 caràcters pot suggerir-se com a subtítol de pàgina. Per a llibres amb pàgines ja desades, la versió editorial preval i no es reescriu automàticament: l'usuari pot obrir el text publicat corresponent a cada foto, revisar-lo/editar-lo en un camp i prémer «Incorpora el text a la pàgina». Si hi ha un comentari editorial diferent, es demana confirmació abans de substituir-lo. Per als fragments de més de 320 caràcters cal escriure o resumir expressament el text que es vol incorporar, sense truncament silenciós. Després, el desament usa la cua i els documents editorials existents.

**Abast i límit de privacitat:** importar un fragment al Travel Book crea una còpia editorial modificable en una pàgina, diferent de la publicació a la galeria. Retirar més endavant la publicació de Fotos no esborra automàticament el text ja incorporat i desat a una composició editorial; això s'ha de mostrar clarament a la UX abans de considerar C2.5 tancada. No es duplica l'editor, no es toquen dades reals, no s'apliquen migracions ni es desplega la branca.

**Implementació:** `feat/c25-journal-travel-book-v101`; `index.html`, `404.html` i `domain/travel-book-proposal.mjs`, proves de proposta i contracte UI, cache v101. **Pendent:** CI, prova visual mòbil, tractament explícit de revocació del fragment i validació física a iPhone després de publicació autoritzada. La v100 continua sent la versió pública.


## C2.4.1 · Fotos reconeixibles i comentari opcional a l'àlbum · proposta v100 (30/11/2026)

La v99 està publicada i l'Eva ha confirmat en un iPhone real que es poden vincular i desvincular fotografies al Diari. **Incidència d'usabilitat:** alguns títols són identificadors numèrics i no permeten reconèixer la foto; la vinculació només es pot iniciar des del Diari. No es dona C2.4 per plenament tancat fins a resoldre-ho.

**Abast de v100 en branca:** la selecció des del Diari reutilitza la Storage signatura temporal del mateix àlbum i mostra miniatures, amb substitut si un navegador no pot representar una foto (HEIC inclosa). Els títols opacs tenen una etiqueta llegible basada únicament en el dia contextual si és conegut; no s'infereix ni la data real de captura ni la visita efectiva. Les URL signades no es desen a la caixa forta xifrada ni es comparteixen.

El visor existent de **Fotos** podrà vincular un record privat de l'autora, sense publicar el text. Si l'autora vol mostrar un comentari, pot obrir una vista prèvia editable i prémer explícitament **«Confirma i mostra a l'àlbum»**. S'hi publicarà **només aquell fragment**, visible per als participants del viatge, a la galeria de Fotos; no es comparteix l'àudio, el text original complet ni l'accés al Diari. «Amaga el text de l'àlbum» el revoca sense trencar el vincle; «Desvincula el record» elimina també el fragment publicat, sense esborrar la foto ni el record. No es copia text automàticament en vincular. **El Travel Book editorial** continua sent C2.5 i no s'actualitza automàticament.

Migració incremental **no aplicada**: `20261130224500_trip_photo_journal_captions_v1.sql`. Taula compartida només per a fragments voluntàriament publicats; RLS de lectura per a membres del viatge, escriptura només per a l'autora del vincle privat i FK triple per impedir associar el fragment a una foto incorrecta. No es modifica l'RLS del Diari, i l'eliminació del vincle elimina el fragment.

**Estat:** implementat en `feat/journal-photo-previews-album-v100`; proves focals i CI pendents. No fusionar, migrar ni desplegar sense validació i autorització. No s'han modificat records reals.

## C2.4 · Context del Diari · PWA v99 en branca (30/11/2026)

**Branca de treball:** `feat/journal-context-links-c24`; `main` segueix a v98 fins a una fusió autoritzada. La migració `20261130141000_trip_journal_links_v1.sql` **ja està aplicada al Supabase original** amb versió remota `20261130142643` (el contingut SQL és el de la branca). Verificació posterior: RLS activa, tres polítiques, quatre claus foranes i zero vinculacions preexistents. No s'han modificat registres personals.

**Funció proposada.** Els records mantenen el dia original (zona horària del viatge), la veu, la transcripció i la redacció; l'autora pot seleccionar explícitament una foto existent (`travel_documents` de categoria `Foto`), una activitat (`trip_activities`) o un lloc/pla (`trip_itinerary_items`). Els elements del mateix dia apareixen primer. El lligam no vol dir que l'activitat s'hagi fet ni que una data de pujada sigui data de captura. No es dupliquen imatges ni es copien contactes, reserves, preus o altres camps sensibles al Diari. La vinculació es pot treure sense eliminar la font ni el record.

**Privacitat i integritat.** `trip_journal_links` té FK compostes per viatge i una única font tipada per fila. RLS de lectura, alta i baixa limitada a l'autora activa que encara pertany al viatge; cap altre membre veu les vinculacions. Eliminar un record també elimina els seus enllaços; eliminar la font retira l'enllaç corresponent. No es creen permisos de compartició nous. La lectura reutilitza la caixa forta xifrada per consultar enllaços guardats sense connexió. L'alta i la baixa exigeixen connexió i record sincronitzat: no hi ha una nova cua de mutacions offline en aquest lliurament.

**Proves focalitzades i publicació pendent.** La prova de navegador del paquet real de Pages a Chromium ha passat el 30/11/2026 en el workflow C2.4 #46438629862: vincular foto i activitat, lectura offline, desvincular, originals intactes i reobertura del Diari. L'última prova específica del Diari en WebKit també ha passat. Els errors anteriors de la CI eren instal·lació de Chromium o fallada interna de WebKit en una recàrrega del test antic de service worker, sense alteracions funcionals a aquest test respecte de v98.  `scripts/trip-journal-context.test.mjs` prova les dates i les fonts; `scripts/test-trip-journal-links-db.mjs` comprova RLS, autoria, altres viatges, categoria de foto, referències i eliminacions amb PGlite. S'han afegit a la CI de la PR. No declarar C2.4 publicada o validada a iPhone abans d'aplicar migració amb autorització, obtenir CI verda, publicar la PWA i provar un enllaç i un desenllaç reals. C2.5 (Travel Book editorial) continua pendent.

**Pas següent:** fusionar la PR #283 i verificar el desplegament v99 a GitHub Pages; després prova física a l'iPhone de vincular, reobrir i desvincular, sense eliminar els originals. No fer proves sobre dades personals abans de l'aprovació.

## Validació de C2.3 i recuperació del Diari · 30/11/2026

La PR #281 es va fusionar (`eead3ca`) i es va publicar la PWA v97 amb la migració i la funció remotes. L'Eva va comprovar a iPhone que el suggeriment de «Millora la redacció» modifica un text amb errors i respecta un text ja correcte, sense inventar dades. Després de la incidència de càrrega v97, la PR #282 es va fusionar (`168e110`), Pages va publicar la v98 i l'Eva va confirmar que tornaven a aparèixer tots els records. El problema d'obertura queda tancat. El bloqueig d'instal·lació d'Ubuntu a la CI WebKit del hotfix no equival a una prova WebKit superada; la validació física del Safari de l'iPhone és positiva.

## Hotfix · Obertura del Diari · PWA v98 publicada i validada (30/11/2026)

Després de publicar v97 (PR #281, `eead3ca`), l’Eva va informar que el Diari mostrava «No s’ha pogut obrir el diari» a Safari i a la PWA de l’iPhone. L’artefacte de Pages de v97 reprodueix el missatge quan falla la petició del mòdul en la primera obertura. Vite fa que la pàgina demani `assets/trip-journal-ClPDiEQd.mjs` i el service worker només desa `domain/trip-journal.mjs`. La importació acaba amb un `TypeError`. La causa de la fallada de xarxa a l’iPhone queda per confirmar. [Desplegament de v97](https://github.com/ebarlabe-art/freya-travel/actions/runs/46415777356)

La branca `fix/trip-journal-open-v98` carrega el mòdul publicat a la mateixa URL que desa el service worker i actualitza la memòria cau a v98. El flux sintètic de Chromium del paquet de Pages passa amb la ruta del mòdul retornant un 503 en la primera obertura. El flux també cobreix records xifrats de v95/v96, àudio, transcripcions i «Millora la redacció». La publicació i la comprovació física a Safari i a la PWA instal·lada queden pendents d’autorització.

## C2 · Criteris de producte aprovats · 27/11/2026

Privat per defecte, compartició explícita amb companys de viatge; captura de veu fora de línia i conservació local protegida fins a reconnexió; assistència editorial opcional que preserva els originals i no inventa records. C2.1: diari per dia, veu, reproducció, text i desament verificable; C2.2 transcripció editable; C2.3 redacció assistida; C2.4 vinculacions; C2.5 Travel Book. L’àudio es conserva després de transcriure i l’autor decideix quan eliminar-lo. Qualsevol enviament a IA requereix una acció informada. L’estat d’implementació es recull als relleus C2.2 i C2.3.

## C2.3 · Redacció assistida del Diari · PWA v97 en revisió · PR #281 (30/11/2026)

**Abast.** «Millora la redacció» ofereix una sola proposta després de confirmar l’enviament del text a OpenAI. La font és la correcció de l’autor si n’hi ha, seguida del text manual i de la transcripció original. La PWA mostra la font abans d’enviar-la i durant la revisió. L’autor pot editar, acceptar o descartar la proposta. La versió acceptada i la seva font es desen al mateix record i es poden consultar, editar o eliminar després de revocar l’accés a noves crides. El text manual, l’àudio, la transcripció i les correccions continuen disponibles per separat. La PWA ofereix el flux en català, castellà, anglès, francès i italià. La instrucció al model conserva l’idioma del record, la veu, els noms, els fets i les expressions ambigües.

**Dades i connexió.** La migració incremental `20261130094947_trip_journal_writing_v1` afegeix la proposta i la versió acceptada al record privat. El servidor lliga cada petició a la revisió del record i a l’empremta del text que s’ha mostrat en confirmar. Una correcció concurrent bloqueja l’acceptació d’una proposta antiga. La caixa forta xifrada conserva l’identificador de la petició, l’edició de la proposta i les modificacions pendents de sincronitzar. Cal connexió i un record sincronitzat per iniciar una generació. Després d’una interrupció, la PWA consulta l’estat amb el mateix identificador. El flux manual continua disponible fora de línia. El descart i l’eliminació impedeixen restaurar el resultat amb una resposta tardana.

**Proveïdor i cost.** L’Edge Function existent `trip-journal-transcribe` reutilitza la clau d’OpenAI i la mateixa autorització del Vault. Només les noves peticions del compte verificat de l’Eva poden passar la comprovació. La crida a Responses amb `gpt-6-luna` envia únicament el text seleccionat i les instruccions d’edició, amb `store: false`, sense eines de cerca i amb l’esforç de raonament a `none`. Límits de 4.000 caràcters d’entrada, 2.200 tokens i 12.000 caràcters de sortida, 35 segons al proveïdor i 90 segons per permetre completar una feina reclamada. Transcripció i redacció comparteixen el registre i els límits d’una petició activa per compte, 20 intents per compte i 500 globals en una finestra mòbil de 24 hores. La tarifa estàndard consultada el 30/11/2026 és de **0,10 USD per milió de tokens d’entrada** i **0,50 USD per milió de sortida**. Amb 1.200 tokens d’entrada (incloses les instruccions) i 1.200 de sortida, l’estimació és **0,00072 USD per proposta** o **0,072 USD per 100 propostes**, sense impostos. El Spend Cap de Supabase s’aplica a la infraestructura de Supabase. OpenAI factura el consum per separat. [Tarifa oficial de GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna).

**Verificació de la branca.** 1.073 proves Node, comprovació Deno de l’Edge Function, contractes locals del proveïdor simulat i de la base de dades amb PGlite. La base de dades comprova autoria, revocació, quotes conjuntes, recuperació, preservació del record, invalidació i descart. Compilació de Pages i paritat exacta de les entrades font i empaquetades. Flux mòbil del Diari aprovat en Chromium i WebKit a GitHub Actions, amb pèrdua de resposta, reobertura, acceptació offline, descart, correcció concurrent i revocació. Chromium també s’ha verificat localment amb la recuperació de la PWA i l’actualització de records de la caixa forta de v95 i v96. [Execució de CI amb la prova de navegador](https://github.com/ebarlabe-art/freya-travel/actions/runs/46395688051). Totes les proves de redacció fan servir respostes sintètiques. La prova física de redacció i la publicació continuen pendents.

**Represa.** Revisar la branca `feat/trip-journal-writing-v97` i els checks de la [PR #281](https://github.com/ebarlabe-art/freya-travel/pull/281). Després de l’autorització de publicació, verificar l’historial del projecte Supabase original i aplicar únicament la migració incremental C2.3. Desplegar la versió nova de `trip-journal-transcribe` i comprovar disponibilitat i denegació amb operacions sense consum. Fusionar per publicar GitHub Pages v97 i comprovar que l’iPhone ha actualitzat la PWA. L’Eva pot fer servir un record curt en català amb text manual o una transcripció corregida: confirmar la font, generar, comparar, editar, acceptar sense connexió, reconnectar i reobrir per verificar que tot es conserva. Per comprovar el descart, tancar el consentiment abans de generar o descartar un suggeriment en una segona prova expressament autoritzada. C2.4, C2.5 i Bàsic/Pro comercial continuen pendents.

## C2.2 · Transcripció del Diari · PWA v96 publicada

**Relleu.** La PR #280 va fusionar C2.2 a `main` (`f12251c66af8583c31148e09ced868e920e7f06c`). PWA v96 publicada segons el relleu previ. S’ha comprovat el SHA remot de `main` el 30/11/2026. C2.1 continua **CLOSED** (PR #279, `322341f`, PWA v95 i validació física 9/9).

**Accés.** Segons el relleu previ, el 28/11/2026 es va resoldre la incidència de quotes. Es va activar Supabase Pro amb el Spend Cap actiu i l’Eva va confirmar que podia tornar a accedir a la PWA. Supabase Pro és el pla d’infraestructura. La modalitat comercial Bàsic/Pro de Freya continua pendent.

**Implementació.** El Diari demana consentiment abans d’enviar l’àudio. L’autor pot indicar l’idioma parlat o mantenir la detecció automàtica, independentment de l’idioma de la PWA. El resultat obre un editor i roman vinculat al mateix record. Es conserven per separat l’àudio, el resultat del proveïdor i les correccions. Si es torna a transcriure, el nou resultat substitueix només la versió del proveïdor. Les eliminacions són explícites, selectives quan queda contingut i completes quan s’elimina l’últim contingut. Els reintents i les respostes tardanes respecten les eliminacions.

**Validació inicial amb accés restringit.** Les noves crides a OpenAI requereixen que l’UUID del compte autenticat consti al secret `JOURNAL_TRANSCRIPTION_ALLOWED_USER_IDS` del Vault del projecte original. La configuració admet UUIDs separats per comes. Un valor absent, buit o malformat denega les crides noves. El navegador rep només si pot iniciar una transcripció. El compte confirmat de l’Eva s’ha verificat a Supabase Auth i és l’únic autoritzat per a la validació. La retirada d’accés deixa la petició offline sense enviar i atura el reintent automàtic. L’autor pot recuperar resultats ja processats i continuar consultant, editant o eliminant els records. La distinció comercial Bàsic/Pro continua pendent.

**Offline.** L’autorització i el text desat es protegeixen a la caixa forta IndexedDB del Diari. La cua es reprèn amb el Diari obert en reconnectar o quan es torna a obrir amb connexió. Una sol·licitud amb resultat incert es comprova amb el mateix identificador. Una fallada confirmada requereix un nou intent explícit. El consentiment per iniciar una petició nova caduca al cap de set dies i es pot renovar. Un resultat existent es pot recuperar amb el mateix identificador mentre en quedi constància. El text i l’àudio local es mantenen disponibles segons el contingut desat. La interfície separa la petició de transcripció, el desament local i la sincronització.

**Proveïdor i privacitat.** L’Edge Function `trip-journal-transcribe` utilitza la clau OpenAI existent, al servidor, i el model `gpt-transcribe` amb transcripció de fitxers. Envia els bytes originals i, si s'ha escollit, la pista d’idioma. Verifica autenticació, autoria i pertinença al viatge. Exposa estats genèrics i evita registrar contingut. El registre temporal de peticions conté identificadors tècnics i estats. Conserva 30 dies d’historial i es neteja en reclamar feina nova. El límit és una petició activa per compte, 20 intents per compte i 500 globals per finestra mòbil de 24 hores. Es manté la mida màxima del Diari (4 MiB) i la durada declarada de C2.1 (2 minuts a la PWA, 150 segons de tolerància al servidor). El preu publicat és **0,0045 USD/minut** i **0,90 USD per 100 enregistraments de dos minuts**, sense impostos ni infraestructura. OpenAI documenta que aquest endpoint exclou l’entrenament i la retenció per vigilància d’abús o estat d’aplicació. [Model i preus](https://developers.openai.com/api/docs/models/gpt-transcribe) · [Formats i idiomes](https://developers.openai.com/api/docs/guides/speech-to-text) · [Tractament de dades](https://developers.openai.com/api/docs/guides/your-data).

**Migracions.** C2.1 és aplicada. El fitxer històric GitHub té la versió `20261127130000` i Supabase registra `20261127163650`, nom `trip_journal_v1`. Consulta de només lectura i SHA-256 idèntic del SQL complet (`7f9cf2b89eb8b7354be2f8f015c5950cf5009794c5942bce1322d1ee40b78b39`). Es proposa reconciliar només la metadada de versió quan s’autoritzi, en una finestra sense altres migracions i amb còpia de l’historial. En una transacció cal verificar que existeix la fila remota amb aquesta empremta i que el número de GitHub és lliure, corregir la versió preservant nom i sentències, i tornar a comparar la llista amb el repositori abans d’aplicar C2.2. La migració incremental C2.2 `20261127165955`, la funció i la PWA v96 corresponen a la PR #280 i la publicació consta al relleu previ. Cal comprovar la metadada remota abans d’aplicar C2.3.

**Verificació.** 102 proves focalitzades, contracte SQL local, compilació de Pages i paritat index/404. Les proves focalitzades del pilot verifiquen el bloqueig de crides directes, la revocació de peticions offline, la recuperació idempotent i la gestió dels continguts existents. Prova sintètica mòbil de consentiment, error del proveïdor, pèrdua de confirmació, correccions offline, reintents i eliminacions selectives en el flux Chromium/WebKit de la CI. El 29/11/2026 l’Eva va provar la transcripció real en català a l’iPhone i va informar «Clavat!». Es tanca el pendent de qualitat real del català. La resta de comprovacions físiques de C2.2 conserven el seu estat anterior.

## Relleu verificat · PWA v94 · 27/11/2026

Roadmap canònic v1.5. Main de referència `61f68a6` (PR #277). Aquest relleu substitueix els estats de branca/publicació pendents de les entrades històriques següents.

- C1: PR #274 v91 fusionada; la prova real va revelar el pressupost de mida. PR #275 v92 fusionada (`bd9c233`), optimització seqüencial de fotografies i HTML complet dins del pressupost de 24 MiB. CI 7/7; prova física real d'exportació a l'iPhone aprovada. Nucli Portable tancat, sense tornar a obrir PDF.
- B1.1: prova física real a l'iPhone aprovada (càlcul de trajecte, hora de sortida, marge insuficient, indicacions externes). Tancat. B1 immediat/B2 integral durant un viatge real queden pendents.
- B3: prova física de consulta en mode avió després de reobrir l'app, accés al viatge i peces principals, indicador de connexió i reconnexió aprovada. Documents inicialmente pendents.
- B3: PR #276 v93 fusionada (`00685fd`). Primer desplegament fallit en prova de navegador; segon intent de GitHub Pages verificat build/deploy correcte (run 45977113998). Prova física posterior va identificar el topall de 30 documents.
- B3: PR #277 v94 fusionada (`61f68a6`), CI 7/7 i 1.061 proves locals reportades; 37 còpies sintètiques en tres viatges. Product Owner confirma ús físic correcte del gestor i desament a l'iPhone. Cap eliminació automàtica per antiguitat o manca d'espai; l'usuari decideix. La protecció no és una garantia contra l'expulsió de dades pel sistema operatiu.
- B3: tancament voluntari de sessió offline, 6/6 comprovacions físiques confirmades: PDF disponible amb/sense xarxa, bloqueig d'accés després de sortir, reentrada online amb el mateix compte i recuperació del PDF sense nova descàrrega. Pendent caducitat real de token offline i revalidació; no considerar complet el gate B3.
- Següent: C2 Diari de viatge amb veu, text manual, transcripció editable i reutilització contextual del dia i del Travel Book. Definir explícitament privacitat i política d'àudio. B1/B2 i gate B3 pendents es preserven.
- E3/E4: dossier tècnic i funcional amb mapa de mòduls i codi, arquitectura, dades, integracions, permisos, costos, proves i manteniment; referències al repositori, sense secrets ni informació privada.

Validació física segons el retorn de la Product Owner; no s'ha inspeccionat cap document privat ni s'han modificat dades reals. Canvi documental exclusiu, sense proves ni desplegament.

## B3 · Gestor de còpies i pressupost adaptable · branca PWA v94 (27/11/2026)

La prova física de la v93 ha confirmat el límit de 30 documents per compte. La v94 elimina aquest recompte i els pressupostos fixos de viatge i compte. Utilitza l’estimació d’espai de l’origen del navegador amb una reserva del 10 % de la quota, limitada a 32 MiB. Si l’estimació és absent, la transacció IndexedDB decideix la disponibilitat. El límit per fitxer passa a 15 MB, el mateix que la pujada de documents.

Des de l’inici o Documents, el gestor agrupa les còpies xifrades i l’espai per viatge. Es poden preparar o retirar còpies individuals o del viatge complet. «Conserva sempre offline» es desa per compte i permet excepcions per document. La preferència es pot aplicar a qualsevol data i manté la preparació inclús si l’automàtica general està desactivada. Sense cobertura, les còpies pendents es poden preparar en tornar a obrir els documents del viatge amb connexió. El gestor pot recuperar una còpia antiga encara que la fitxa general hagi caducat. Les eliminacions del gestor només afecten còpies locals. No hi ha eliminació per antiguitat ni per manca d’espai. Es mantenen les còpies actuals, les claus i el format IndexedDB.

**Verificació i relleu**. Prova sintètica de 37 documents en tres viatges, amb protecció individual i de viatge, manca d’espai, reobertura offline, protecció que sobreviu a la caducitat de la fitxa i retirada explícita. Queda pendent la validació física i l’autorització per publicar.

## C2.1 · Diari de viatge amb veu i text · PWA v95 · CLOSED (27/11/2026)

Sobre `61f68a6` (v94) i d’acord amb els criteris de la PR #278. El Diari té accés des del tauler i des de Records. Agrupa les entrades per dia de la zona horària del viatge. Inclou text editable, eliminació confirmada dels records de text i veu, captura de veu amb permís puntual, durada, aturada i escolta abans de confirmar. Prioritza MP4 quan el navegador el suporta, amb WebM i Ogg com a alternatives. Cada enregistrament té un màxim de dos minuts. Els fragments que el navegador emet es desen progressivament i el Diari permet recuperar-los i escoltar-los després d’una interrupció. Les entrades d’àudio confirmades mantenen el fitxer original fins que l’autor en confirma l’eliminació.

Els esborranys, les entrades i l’àudio reutilitzen la caixa forta IndexedDB i la clau AES-GCM no exportable del compte. La neteja de les còpies de Documents conserva el diari. El desament al dispositiu i la sincronització es mostren per separat. La cua desada al dispositiu es reprèn en recuperar connexió amb el Diari obert o quan es torna a obrir. Una operació conserva l’identificador en els reintents, i els conflictes d’edició conserven la còpia local. En eliminar un record de veu es retira la còpia xifrada i es tanca la reproducció local. El servidor retira el contingut en la mateixa operació que registra l’eliminació. Si faltava connexió, la cua conserva l’ordre d’eliminació i descarta la pujada de l’original.

Es prepara una migració incremental per a un magatzem privat de records. L’autor ha de pertànyer al viatge i cada alta d’àudio curt confirma de manera atòmica el record i el fitxer original. El contracte inclou visibilitat privada i queda preparat per a una autorització explícita futura. C2.1 no concedeix accés a participants. La migració és aplicada amb l’identificador remot documentat al relleu C2.2. La transcripció, l’edició assistida, les vinculacions i la integració editorial continuen als lliuraments C2.2–C2.5.

**Verificació i relleu.** Proves de data local, formats i cua, contracte SQL local d’aïllament, reintents i conflictes, i prova Chromium mòbil de captura, permís denegat, interrupció, reobertura offline, text i escolta. Proves dirigides de confirmació, tancament de la reproducció, retirada local, eliminació en reconnexió i impossibilitat que un reintent torni a afegir l’àudio. Validació física de la PWA instal·lada a l’iPhone, 9/9 comprovacions superades.

## B3 · Desament de documents offline · branca PWA v93 (27/11/2026)

La validació física de Brussel·les a la v92 ha superat 9 de 10 comprovacions. El desament de documents queda pendent de revalidació física. S’han reproduït dos defectes amb fitxers sintètics: el filtre MIME rebutjava capçaleres vàlides amb paràmetres i l’estat de la targeta donava per bona qualsevol fila amb el mateix camí, fins i tot si no es podia desxifrar.

La fase exacta de la incidència al dispositiu queda pendent de confirmar en la revalidació física.

El desament manual i automàtic comparteixen el circuit de descàrrega, validació, xifratge i relectura després de completar la transacció IndexedDB. En reobrir l’app també es verifica la recuperació abans de marcar una còpia com a disponible, i es comprova que la fitxa s’hagi desat per trobar-la sense cobertura. La targeta mostra el progrés, l’error i el reintent. Es mantenen el format d’emmagatzematge, les claus, l’aïllament de comptes i les quotes existents. La correcció no exigeix esborrar les còpies anteriors.

## C1 · Mida del Travel Book Portable · branca PWA v92 (26/11/2026)

La prova física de la v91 a l’iPhone amb l’àlbum d’Eivissa (106 fotos preparades i 21 pàgines més portada) va superar el límit. L’exportació HTML v92 prioritza les variants digitals ja disponibles. Optimitza una foto cada vegada, ajusta la qualitat i la resolució segons l’espai restant i allibera els recursos temporals. El límit de 24 MiB inclou l’HTML, els textos i la codificació de les imatges. L’edició desada i les fotos originals es conserven.

**Verificació i relleu**. Amb 108 fotos i 22 pàgines sintètiques, Chromium ha desat un HTML de menys de 24 MiB a partir de 99,4 MiB de variants. Es comproven el contingut i l’ordre de totes les pàgines, la lectura offline i l’ampliació. Proves focalitzades, paritat de les entrades i compilació superades. L’entrega queda pendent d’autorització i de validació física amb l’àlbum d’Eivissa.

## C1 · Travel Book Portable · branca PWA v91 (26/11/2026)

El patch rebut encaixa amb la v90 (`8757bad`). L’àlbum es pot desar com un fitxer HTML autònom amb fotos incrustades, navegació per pàgines i ampliació de fotos. La preparació es fa al navegador a partir del lector i de la proposta desada. El fitxer conté records i fotografies privades i es pot obrir sense connexió. La preparació s’atura si falta una fotografia o se supera el límit de mida. El canvi no incorpora dependències ni migracions.

**Verificació i relleu**. Paritat de les entrades, build de Pages i 147 proves focalitzades superades. La comprovació sintètica prèvia de la Product Owner cobreix un llibre de 22 pàgines. L’entrega queda pendent d’autorització per fusionar i publicar.

## P0 · Evidència geogràfica a B1 i B1.1 · branca v86 (25/11/2026)

Sobre la v85 de la PR #268. Es recuperen les evidències literals de les notes i els noms de lloc identificables del títol. Els noms i les notes originals es conserven. L’enriquiment automàtic existent pot revisar punts pendents que coincideixen amb l’extracció anterior, amb la memòria cau i el control de versió existents. Una coincidència de nom o adreça queda limitada al país i a una àrea corroborada pel proveïdor. Els enllaços de Google Maps es resolen al mateix servei de llocs amb salts acotats i una llista de dominis tancada. Només s’aplica un punt exacte confirmat per Geoapify. El flux d’importació amb IA conserva les evidències geogràfiques literals de cada fila.

**Verificació i relleu**. La resposta real de Geoapify per a Parlamentarium a Ixelles - Elsene és acceptada i la seva identitat exacta arriba a B1, B1.1 i al resolutor de rutes en una reproducció en memòria. Les respostes reals antigues per a la catedral de Riga corresponen a altres llocs i es rebutgen. Parlament Europeu, Hotel Van Belle, Le Cercle des Voyageurs i la catedral de Riga continuen pendents de confirmació positiva amb Geoapify. La Product Owner ha autoritzat fins a 12 consultes reals, limitades als quatre llocs pendents. El proxy de l’entorn ha bloquejat l’accés al banc de proves oficial de Geoapify i la configuració publicada ha denegat el permís de xarxa. S’han consumit 0 de les 12 consultes. PR #269 en esborrany, pendent de verificació real i d’autorització per publicar. L’ordre de publicació autoritzat serà actualitzar `place-resolution` i `import-itinerary` i després el frontend v86. Cap migració.

## P0 · Ubicacions automàtiques dels itineraris · PWA v85 en esborrany (25/11/2026)

La validació física amb Brussel·les i Riga/Tallinn ha trobat activitats desades amb ubicacions pendents i sense punts exactes per a B1.1. En el cas reproduït, la cerca automàtica enviava l’adreça a Geoapify, però la validava com si fos el nom de l’edifici. Les files sense ciutat també es podien marcar com a comprovades abans que es construís l’agenda. Ara es compara el carrer i el número amb l’adreça retornada. El codi postal, el municipi i el país aporten la verificació geogràfica. Un fus horari registrat permet recuperar el context d’una única parada quan falta la ciutat. Es revisen els punts pendents extrets automàticament quan s’obre el viatge, amb la memòria cau i el desament amb control de versió existents.

**Verificació i relleu**. Proves sintètiques d’adreces belgues, punts pendents en un viatge de dues ciutats, B1 i B1.1, amb rebuig de números diferents, centroides i coincidències distants. Es mantenen les seleccions manuals i només es persisteixen ubicacions recuperades. No s’ha executat cap escriptura sobre dades reals. PR de frontend en esborrany, pendent d’autorització. Després de publicar, obrir Brussel·les i Riga/Tallinn a l’iPhone i comprovar que les activitats inequívoces es verifiquen sense reimportar ni seleccionar ubicacions i que es poden calcular els trajectes.

## P0 · Importació d’itineraris de dues taules · PWA v84 (PR #266) (25/11/2026)

Sobre la base pública v83, un PDF analitzat a l’iPhone mostrava 17 propostes noves, cap visita incorporable i l’agenda buida. En el programa sintètic de dues taules, el lector no acceptava la barra entre l’hora i el títol i el filtre geogràfic descartava la grafia «Brussel·les». Es valida el vincle hora–títol només en cel·les contigües de la mateixa fila. L’enriquiment existent pot confirmar el fus de Brussel·les. Les adreces, notes i enllaços amb evidència es mantenen. Quan manca una dada necessària, la previsualització indica l’activitat concreta i permet editar-la o excloure-la explícitament.

El flux obre el selector de fitxers des del botó de l’agenda i demana consentiment abans d’enviar el fitxer al lector. La revisió mostra els dies i tres accions principals. Es mantenen la conciliació, les proteccions, la detecció de duplicats, les alternatives i la recuperació. La incorporació encara demana confirmació explícita i reutilitza l’RPC atòmica existent.

**Verificació de la PR #266**. Cas sintètic inicial amb 17 files, repartides 9 i 8. Proves dirigides del lector i de la conciliació, comprovació Deno, build de Pages i flux mòbil en CI. Cap migració ni canvi de dades reals.

**Seguiment del PDF privat**. La interfície simplificada s’ha comprovat físicament a l’iPhone. En aquesta prova les 17 activitats quedaven a «Dia pendent». El resolutor de dates ara interpreta el període de la capçalera general i el contrasta amb el dia de la setmana de cada taula. El cas sintètic reprodueix l’any només a la capçalera general i comprova 10 activitats l’1 de desembre i 7 el dia 2, amb hores, adreces, notes i confirmació conservades. També es comproven els cinc idiomes i el rebuig dels dies contradictoris. La Product Owner ha confirmat la validació física. La correcció de la PR #267 s’integra a la branca v86 i queda pendent d’autorització per publicar.

## B1 · Temps per arribar i logística immediata · v82 a `main` (PR #264) (25/11/2026)

El bloc del tauler Ara i Següent selecciona una visita amb hora exacta i punt d’arribada verificable. Calcula per petició des de la ubicació puntual del dispositiu, de l’activitat anterior, d’un lloc desat o d’una adreça seleccionada mitjançant la cerca existent. Indica quan l’origen és una hipòtesi. Si s’escull l’activitat anterior, compta el marge a partir del seu final programat quan encara no ha acabat. Mostra la durada estimada, la sortida recomanada amb la zona horària local, el marge restant i els avisos. El marge de 10 minuts per defecte és l’única preferència que es desa al dispositiu. Les dades dels resultats viuen en memòria mentre la targeta és activa. La ubicació del dispositiu i els punts cercats puntualment no es desen a la memòria cau de rutes del servidor.

**Serveis i límits**. Geolocalització web amb permís puntual, Geoapify Routing i OpenStreetMap a través de la funció existent `itinerary-route`, més la cerca d’adreces de `place-resolution` i l’enllaç existent de Google Maps. A peu, en vehicle i en transport públic quan el proveïdor hi troba ruta. El servei no proporciona trànsit, esperes ni horaris en viu en aquest flux. Cap contracte de pagament nou. Cada càlcul explícit consumeix quota del projecte existent. Geoapify anuncia 3.000 crèdits diaris al pla gratuït i indica que una petició simple acostuma a costar un crèdit. La quota real del projecte no s’ha comprovat. [Geoapify Routing](https://apidocs.geoapify.com/docs/routing/) · [Tarifes](https://www.geoapify.com/pricing/)

**Verificació**. Proves enfocades de càlcul, canvi d’hora, permisos, registres del mateix viatge i respostes insuficients. Comprovació de l’Edge Function amb Deno i compilació i paritat de Pages. A Chromium mòbil de 390 px, amb respostes controlades, s’han validat la selecció de la visita, l’entrada vinculada, GPS denegat i concedit, origen desat i cercat, modes, marge i falta de connexió. La prova física i una consulta real al proveïdor queden pendents. El tauler històric de Londres conserva la seva experiència estàtica.

## B1.1 · Planificació de trajectes · PWA v83 a `main` (PR #265) (25/11/2026)

A Itinerari, la targeta de B1 s’adapta al dia futur seleccionat. L’origen pot ser una activitat consecutiva, un allotjament, un altre lloc desat o un resultat de cerca verificat. La durada, la sortida recomanada en hora local i el marge es basen en els horaris previstos. Un origen triat manualment admet indicar l’hora a partir de la qual es pot sortir. Si falta una hora fiable, el marge queda indeterminat. Es manté el marge de seguretat configurable de B1 i s’identifiquen els trajectes que no hi caben.

**Serveis i límits**. Reutilitza Geoapify per `itinerary-route` i la cerca de `place-resolution`, amb la cobertura i quota de B1. En dies futurs es calcula cada trajecte a petició. Les estimacions no incorporen trànsit, sortides ni esperes en directe. Cap migració, canvi d’itinerari ni contracte nou. El càlcul amb GPS puntual i els avisos d’Ara i Següent continuen disponibles durant el viatge.

**Verificació**. Càlcul d’horaris i canvi d’hora verificats amb proves unitàries. A Chromium de 390 px, amb dades simulades, s’han comprovat el canvi de dia sense peticions automàtiques, el conflicte d’horaris, l’ajust del marge, l’allotjament, l’origen cercat i la continuïtat de B1.

**Relleu**. PWA v83 publicada. Validació física amb el viatge real de Riga i Tallinn amb les seves dates actuals. Després de validar, reprendre B2.

## UX-01 · Convergència visual dels viatges · CLOSED (25/11/2026)

Els taulers genèrics adopten el mosaic de Londres. Tots dos utilitzen els mateixos estils de targeta, amb icona, títol i subtítol. Es mantenen els comptadors i els estats que ja calcula cada mòdul. A 390 px hi ha dues columnes. A 320 px, el tauler genèric passa a una columna. En escriptori, les peces i eines genèriques poden mostrar-ne tres. Londres conserva la seva distribució i els seus accessos.

La preparació agrupa el Builder i els Consells de Freya quan estan disponibles. En curs, Ara i Següent té prioritat. En viatges passats, Records precedeix les peces i l’arxiu. Es reutilitza l’idioma d’A4.2 per a les targetes, encapçalaments del mosaic, estats i comptadors. La decisió visual queda limitada als taulers. Dates, accessos, permisos i dades continuen amb els contractes existents.

**Verificació**. Captures revisades en Chromium a 390 i 1280 px amb Londres, Riga i Tallinn en preparació i Eivissa en curs i passat. S’han comprovat la versió de 320 px i els accessos i retorns des d’itinerari, llista de tasques i Travel Book. S’ha verificat l’accés a viatgers i configuració, i l’ocultació de configuració per als participants. Les proves de navegador fan servir viatges de prova en el paquet de Pages local. L’A5 ja té la seva validació física independent.

**Tancament**. La PR #263 consta fusionada a `main` (`b654f52`). GitHub Pages va confirmar la publicació de la v81. La Product Owner confirma la validació física a l’iPhone i l’aprovació. [Desplegament](https://github.com/ebarlabe-art/freya-travel/actions/runs/45513696363)

## A5 · Moneda i canvi de divisa · v80 publicada i validada físicament a l’iPhone (25/11/2026)

El conversor és accessible des del tauler genèric i el de Londres. Mostra les divises de les parades del viatge a partir del seu codi de país i del mapa de curs legal de Unicode CLDR 48.2.0. Fa servir la zona horària registrada quan falta el país i hi ha una correspondència coneguda. Detecta GBP per al Londres llegat. Permet seleccionar una divisa manualment, conservar la moneda habitual per compte i dispositiu, i invertir la conversió amb un toc. La interfície segueix A4.2 en català, castellà, anglès, francès i italià.

El navegador consulta directament ExchangeRate-API Open Access. Una taula amb base EUR serveix per a conversions creuades. Es conserva l’última resposta vàlida al dispositiu, amb l’hora de la font en UTC i estat explícit fora de línia o si no s’ha pogut actualitzar. EUR/EUR funciona sense petició. La consulta només envia la petició pública de tipus de canvi. Imports i destinacions es processen al dispositiu. L’eina és orientativa i preserva els imports, pressupostos, despeses i liquidacions. No necessita canvis de Supabase.

**Proveïdor i límits**. Accés gratuït sense clau, atribució visible, actualització diària, límits per IP i disponibilitat condicionada al servei. El proveïdor documenta 165 monedes, incloent GBP, JPY, LKR i MVR. Les cotitzacions de referència poden diferir del tipus i de les comissions bancàries. La primera conversió entre dues divises diferents requereix connexió si el dispositiu encara no té cap cotització. [ExchangeRate-API Open Access](https://www.exchangerate-api.com/docs/free) · [Cobertura](https://www.exchangerate-api.com/docs/supported-currencies)

**Verificació**. 188 proves locals seleccionades, compilació de Pages, paritat d’entrades i comprovació del paquet v80. La prova amb Chromium mòbil (390 px) ha verificat els quatre casos, la inversió, enrere i endavant, l’aïllament entre comptes i la reobertura en fred amb la cotització fora de línia. La prova ha utilitzat respostes de cotització controlades. La xarxa d’execució ha denegat la consulta directa al proveïdor i la descàrrega de WebKit. La Product Owner ha confirmat la validació física posterior a l’iPhone. L’A5 queda tancada. La PR #262 es va fusionar a `main` (`d6e0cff`) i GitHub Pages va confirmar la publicació de la v80. [Desplegament](https://github.com/ebarlabe-art/freya-travel/actions/runs/45504818170)

## A4.2 · Nom i interfície dels Consells de Freya · PR #261 fusionada a main, v79 (24/11/2026)

El nom de la targeta i de la pantalla, el nom accessible de la secció i les referències dels estats es tradueixen amb la mateixa entrada de catàleg. Català «Consells de Freya», castellà «Consejos de Freya», anglès «Freya Insights», francès «Conseils de Freya» i italià «Consigli di Freya». També es tradueixen els controls, els temes i els missatges propis de la pantalla.

El `main` de partida (`c2f844d`) incorpora la PR #260. L’A4.1 queda validada físicament a l’iPhone segons la confirmació de l’usuària. El codi de partida no té un selector ni un catàleg d’idiomes per a la interfície. L’A4.2 reutilitza la preferència del navegador i aplica el català per defecte. Els consells generats continuen arribant en català i els títols de fonts es mostren tal com arriben.

Criteri de producte incorporat a `AGENTS.md`: els noms de funcionalitats i els textos visibles han de seguir l’idioma seleccionat, amb l’excepció de marques i títols originals de fonts externes.

**Proves:** contracte de localització en cinc idiomes i reserva en català, paritat d’entrades i comprovacions d’empaquetat de la PWA v79. La PR #261 consta fusionada a `main` (`ca98961`), la base de l’A5.

## A4.1 · Correcció de visibilitat i lectura a iPhone · PR #260 fusionada i validada (24/11/2026)

**Evidència real:** captura de Riga/Tallinn on Freya Insights mostrava únicament «Freya està buscant fonts actuals» com a text pla, sense entrada clicable ni pantalla de resultats. Els registres de la funció `trip-insights` mostren una sol·licitud autenticada amb resposta HTTP 200, cos JSON i durada d'uns 54 segons; això **no acredita que el text fos visible al mòbil**. La recerca d'IA és llarga però el problema visual és propi del frontend.

**Correcció mínima:** PR de la branca `fix/a4-insights-ux-loading-20261124`: targeta destacada «✨ Freya Insights» que obre la vista `insightsView`; estats ben diferenciats de càrrega (amb temes i avís de durada), èxit amb nombre de consells, error amb motiu i reintent, i botó manual per actualitzar. El resultat queda agrupat per destinació, amb fonts i data. El procés manté la recerca automàtica, la memòria cau de 72 h, el control de generació/usuari, els límits de consultes i la funció `trip-insights` actual. Temps màxim de càrrega de client 90 s; no es canvia el servidor, les dades ni Supabase. La PR #260 incorpora la PWA v78 a `main`.

**Validació:** l’usuària confirma la prova física a l’iPhone.


## A4.1 · Freya Insights amb recerca IA per qualsevol destinació · antecedent de la v78 (24/11/2026)

A petició de l'usuària, eliminat el catàleg tancat GB/JP/LK. Branca `feat/a4-freya-insights-contextual-20261124`, sempre dins de `ebarlabe-art/freya-travel`. El nou mòdul `domain/trip-insights.mjs` calcula l'abast utilitzant únicament `trip_stops` i les dates del viatge, amb deduplicació de destinacions i memòria cau temporal local per compte, viatge i abast (72 h). La vista del viatge activa automàticament `renderTripInsights()` en preparar-lo, i mostra avisos útils per cada destinació, la font i la data de la cerca. No es pressuposa nacionalitat, ETA o visat concret; no s'inventen tarifes.

**Backend:** `supabase/functions/trip-insights` reutilitza l'autenticació amb JWT, els permisos RLS del projecte original, la clau OpenAI i el patró de les Edge Functions actuals; valida la pertinença, llegeix destins del servidor (no del navegador), genera una sola resposta per consulta amb `web_search`, demana fins a 24 avisos en sis categories i descarta els enllaços que no consten entre les fonts realment recuperades. Límits simples per usuari i missatges d'error sense dades sensibles. No modifica itineraris, despeses, documents ni cap taula. Funciona independentment del país; si falten parades o fonts, ho indica sense inventar consells.

La PR #259 precedeix la correcció de la v78. La cobertura de recomanacions per activitat continua pendent, així com A5 moneda/divises.

## A3 · Participants · PUBLICAT I VALIDAT (24/11/2026)

La PR #258 ha quedat fusionada al repositori original; PWA v76 publicada per GitHub Pages. La migració `20261124191045_secure_trip_member_revocation.sql` consta aplicada a Supabase i verificada amb permisos per autenticats, no anònims, i serialització de les dues vies d'invitació. CI 7/7. L'usuària confirma que dues persones es veuen i que la propietària pot retirar l'accés. S'ha decidit mantenir la retirada reservada al propietari, fins i tot quan un altre participant ha convidat una tercera persona. Despeses històriques preservades. No es fa cap prova de retirada real ni es modifica cap viatge de producció.


## A3.2 · Revocació segura dels participants · EN BRANCA, NO PUBLICAT (24/11/2026)

A la mateixa PR #258, `revoke_trip_member_v1` comprova al servidor que qui demana la baixa és la persona propietària i elimina la pertinença del participant; en la mateixa transacció renova el codi d'invitació amb 122 bits aleatoris. `join_trip_v2` i l'antic `join_trip` bloquegen la fila del viatge mentre comproven el codi, impedint la reincorporació amb codis antics fins i tot en curses concurrents. Interfície de confirmació només per a la persona organitzadora. Sense noves taules, nous rols ni destrucció d'històrics de despeses, repartiments, liquidacions o etiquetes de nom. La vista de Despeses ja permet saldos d'antics participants i bloqueja l'edició de repartiments amb membres retirats.

**Estat de desplegament:** no s'ha aplicat la migració, fusionat la PR ni publicat res. Cal validar CI i contracte de seguretat, després autorització específica de migració Supabase abans de la nova PWA; prova física de dos comptes amb un viatge autoritzat. La revocació actua al servidor, però no pot esborrar còpies ja descarregades en dispositius offline. A3.1 havia passat 7/7 jobs; la CI dels canvis d'A3.2 encara s'ha de verificar.

---

## A3.1 · Participants visibles i nom propi · EN BRANCA, NO PUBLICAT (24/11/2026)

Branca `feat/a3-participants-roster-20261124`, després de la PR #257 fusionada i desplegada. Es reutilitzen `trip_members` (pertinença al viatge i data) i `trip_expense_member_labels` (nom autogestionat, compartit amb Despeses). El mòdul `domain/trip-participants.mjs` llegeix els membres amb el RLS existent, diferencia propietari i participant, evita mostrar correus personals i permet que cada persona editi **només el seu nom** (1–60 caràcters), validat també per la BD. El panell existent «Viatgers» mostra una llista actualitzable amb recompte; conserva invitació amb codi, copiar i compartir. Sense migració ni escriptures de dades de producció. Londres continua separat.

**Porta pendent A3.2:** la propietària encara no pot retirar accessos amb garantia, perquè `join_trip_v2` accepta codis ja compartits: expulsar una persona sense invalidar-ne el codi no seria revocació. S'ha de definir revocació efectiva i el tractament de les despeses/liquidacions històriques abans de programar-la; no s'ha inventat rol nou ni donat fals control de seguretat.

**Estat:** codi i documentació només a la PR #258, no publicats. A3.1 ha superat 7/7 jobs de CI; A3.2 necessita nova CI i validació amb dos comptes. Cal autorització expressa abans de migrar, fusionar o desplegar. Prova de dades reals no executada.

## Roadmap recuperat d'agost · Freya Insights i moneda/divises (24/11/2026)

La revisió de `docs/ROADMAP-CANONIC.md` incorpora **A4 Freya Insights** (ETA/visat, moneda/pagaments, transport local, endolls/eSIM, clima/equipatge, cultura, consells per activitat) amb informació contextual, font i data de vigència. Incorpora **A5 Moneda i canvi de divisa** (moneda local, tipus verificable i marca temporal, conversor dins del viatge, sense alterar imports del pressupost o repartiments). Aquests dos blocs no figuraven explícitament al roadmap canònic v1.3, i ara es restitueixen a v1.4. El pressupost TB-06 i les Despeses compartides existeixen, però **no equivalen** a un conversor de canvi live. En el moment d'aquesta recuperació, A4/A5 encara estaven pendents. L’estat vigent es recull al començament de l’inventari.

## Importació PDF A2 · Comprovació real 24/11/2026

La persona usuària ha presentat captura d'iPhone amb el missatge: «Ja ho tens tot al viatge», «Hem comparat 6 activitats del document. 6 ja són a l'agenda i no hi ha cap canvi pendent. No cal tornar a desar-les.» És una validació física de la **reimportació idèntica sense duplicacions ni confirmacions repetides** amb el PDF Barcelona. La captura no mostra encara el recompte posterior a «Torna a l'agenda», ni prova variants de PDFs nous. No reobrir A2 indiscriminadament.

---

## EXP-01 · Despeses compartides i liquidacions entre membres — EN BRANCA, NO PUBLICAT

Petició (24/11/2026): incorporar una experiència tipus Settle Up a **l'única** aplicació, reutilitzant els participants de \`trip_members\`, el registre de despesa real \`travel_expenses\` i la navegació dels viatges genèrics. Londres manté la pantalla de despeses llegat amb els seus tiquets i CSV.

La proposta afegeix a \`travel_expenses\` \`payer_user_id\` i un repartiment atòmic \`split_shares\` per identificador d'usuari i cèntims; **no** crea un segon llibre de despeses. Admet repartiment igualitari amb arrodoniment exacte, subconjunts i imports personals validats per la BD; cada despesa és d'una sola moneda ISO. Una nova taula \`trip_expense_settlements\` guarda únicament liquidacions **ja realitzades**, introduïdes per un dels dos implicats. La taula \`trip_expense_member_labels\` permet que cadascú esculli el nom visible per a aquest viatge. Saldos per divisa, propostes de pagament, històric i CSV, sense conversió automàtica ni transferència real. Les despeses antigues de Londres (sense \`split_shares\`) es preserven i no es converteixen en deutes.

**Abast de seguretat:** una migració nova, a revisar abans d'aplicar, activa RLS de les dues taules noves, valida que els implicats siguin membres del viatge, les sumes exactes i la unicitat de parts, i limita el registre de liquidacions als participants afectats. Conserva les polítiques de lectura/inserció del registre existent i introdueix protecció de supressió de despeses compartides per autor; el comportament llegat de Londres es manté. La migració flexibilitza els CHECK històrics GBP/EUR i Eva/Xesc/compte comú perquè puguin operar els viatges nous; cal revisar aquesta modificació abans d'aplicar-la. No modifica dades de producció.

**Fitxers:** \`domain/shared-trip-expenses.mjs\`, \`index.html\` (navegació nova), \`404.html\` generat, \`scripts/package-pages.mjs\`, \`sw.js\` (cache), \`scripts/shared-trip-expenses.test.mjs\`, \`supabase/migrations/20261124005200_shared_trip_expenses_v1.sql\`.

**Estat:** preparat a la branca \`feat/shared-trip-expenses-v1-20261124\`; pendent de CI i revisió de la PR, no fusionat, no desplegat, **migració no aplicada**, dades reals intactes. La pantalla mostra un avís d'error si s'obre abans d'aplicar la migració. Gate abans de publicar: revisar SQL contra l'esquema remot actual i aprovar/aplicar migració, verificar a iPhone i amb dos participants reals amb despeses fictícies abans d'acceptar ús operatiu. No executar tests de dades reals sense permís.

**Límits conscients de V1:** participants només membres autenticats, sense convidats externs; els diners i deutes s'agrupen per moneda sense FX; no hi ha verificació bancària de liquidacions, ni importació de tiquets al mòdul nou, ni migració automàtica de les despeses de Londres. El nom visible és optatiu i autogestionat. El pressupost TB-06 continua separat.


## A2.21 · Itinerari i PDF: experiència guiada sense comandaments tècnics — PR, NO PUBLICADA

Petició de producte (23/11/2026): simplificar la pantalla de planning i el procés de càrrega PDF després de validar a iPhone la conciliació de Barcelona. Els tres botons originals («Afegir al planning», «Reprèn la proposta», «Actualitza») i l'apartat separat «Estat de l'app i actualitzacions» exposaven detalls de desenvolupament en lloc d'accions comprensibles.

Canvi acotat de frontend: capçalera amb només «Importa un itinerari» i «Afegir activitat». Si hi ha una revisió local pendent, es mostra una targeta contextual «Tens una importació pendent de revisar» amb «Continua la revisió»; l'entrada genèrica d'importació no competeix visualment amb ella. «Actualitza» es conserva com a «Torna a carregar l'agenda» sota «Més opcions de l'agenda», plegat amb l'estat/diagnòstics. El PDF mostra els tres passos (document, revisió, confirmació). Si la conciliació unificada és completa i no hi ha canvis ni decisions pendents, es veu «Ja ho tens tot al viatge» amb «Torna a l'agenda», que elimina únicament l'esborrany local. Les alternatives opcionals continuen disponibles per seleccionar explícitament.

Sense canvis al parser, reconciliació, permisos, desament, dades ni infraestructura; «Tancar sessió» global queda fora d'abast. Paritat `index.html` i `404.html`. Regressions de navegador per dues portes, opcions plegades, passos, recuperació contextual i final sense escriptures.

**Estat:** PR pendent de CI, no fusionada ni desplegada.


## A2.20 · Duplicats en PDF: classificació real 'activity' i comparador únic — PR, NO PUBLICADA

Validació iPhone 23/11/2026 després de #253: la targeta de Sagrada Família encara diu `Activitat existent, sense canvis` però presenta el flash `Conservar l'existent`. També apareixen temps lliures com a exclusions pendents. A2.18/A2.19 tenien fixtures que forçaven `classification_hint:'manual'` per a visites; l'extractor real classifica els títols que comencen per `Visita` com a `activity`, de manera que la regla automàtica les descartava abans de comparar.

Correcció concreta en memòria: per a `activity` i `manual` es reutilitza `compareImportActivity` de la mateixa UI; una única activitat `unchanged` genera `keep` automàtic (o `skip` sense escriptura si la proposta ja venia exclosa), sempre que no sigui alternativa opcional o hi hagi duplicats en el PDF. Els canvis reals i coincidències ambigües continuen requerint revisió. Nova prova de classificació `activity` + etiqueta `unchanged` + `flashQueue` buida; el fixture de sis activitats ara representa les categories de l'extractor real. El PDF original no conté notes en «Passeig lliure i descans», mentre que la primera importació va desar la nota literal `:`. El comparador tracta aquest únic signe buit com a no-canvi, però continua detectant notes reals diferents.

**Estat:** branca i PR pendents, cap merge, desplegament, modificació de dades o Supabase. Cal CI i una última prova al mateix iPhone.


## A2.19 · Reimportació de Barcelona: conservació automàtica també amb evidència pendent — PR, NO PUBLICADA

Captures iPhone (23/11/2026): malgrat #252, quatre visites iguals mostren el flash «Conservar l'existent», i dos temps lliures ja desats apareixen com a «excloses pendents de decidir». Comprovació de només lectura a Supabase: les sis activitats consten al viatge «Barcelona prova». Per tant, no falta desar-les; la comparació obliga a decisions redundants.

Causa concreta al codi: `exactManualDuplicate` (#252) rebutjava qualsevol proposta `included=false`, avisos `Evidència pendent:` i altres flags encara que tots els camps coincidissin literalment; les exclusions resultants obligaven a una elecció explícita. Canvi conservador: coincidència literal, única i completa de títol, data, hores, zona horària, lloc, ciutat, adreça i notes guanya prioritat sobre avisos de confiança. Si l'ítem ja és inclòs, `keep` automàtic; si era una exclusió per evidència pendent, `skip` automàtic (cap escriptura) que conserva l'activitat real. Alternativa opcional continua opt-in. Duplicats dins del PDF, canvis reals, coincidències múltiples i exclusions no coincidents mantenen revisió explícita. Regressió basada en les 6 activitats i els 2 temps lliures del viatge real; cap canvi d'esquema, dades, APIs o pantalla.

**Estat:** branca i PR, no fusionada ni desplegada. CI i prova al mateix iPhone pendents.


## A2.18 · Conciliació silenciosa de duplicats literals — BRANCA, NO PUBLICADA

Validació iPhone comunicada (23/11/2026): després de fusionar i desplegar #251, l'usuària ha pogut incorporar «Temps lliure pel centre», i les sis activitats consten a la interfície. Millora de producte: no tornar a preguntar «Conservar» per activitats **literalment idèntiques** al planning; mostrar exclusivament noves, modificades i dubtoses.

Canvi mínim al comparador existent `domain/import-itinerary-planning.mjs`: abans dels criteris aproximats, detectar coincidència **única i exacta** del contracte editable complet (nom, dia, hores, zona horària, lloc, ciutat, adreça i notes), amb activitat manual i hora explícita. Les advertències informatives i confiança mitjana no converteixen una igualtat factual en un conflicte. Es conserva l'element existent amb `keep` automàtic, sense escriptura ni confirmació per fila. Si canvia qualsevol camp, hi ha diversos candidats, activitat repetida al PDF o evidència pendent, es manté la revisió i les proteccions. Es conserva la resta del comportament d'aliases existent. Prova focalitzada de Barcelona i casos negatius. Cap canvi en Supabase, desament, RLS ni dades del viatge.

**Estat:** PR pendent, no fusionada, no desplegada. Abans de donar-ho per resolt cal CI i prova real de reimportació a l'iPhone. No crear un nou viatge ni duplicar infraestructura.


## A2.17 · Revisió explícita de propostes descartades del PDF — BRANCA, NO PUBLICADA

Cas Barcelona, 22/11/2026: el PDF mostra sis propostes, però l'operació atòmica a Supabase va incloure i desar només cinc. La sisena, «Temps lliure pel centre» (11/04/2027 a les 15:00), no consta a la petició. El codi marca automàticament `included=false` les propostes amb avís `Evidència pendent:` i la conciliació les convertia a `skip` sense exigir una decisió de l'usuari. No disposem de la transcripció original del sisè ítem; el mecanisme és un defecte demostrat, però l'atribució d'aquest cas concret encara és una hipòtesi.

Correcció mínima: les exclusions amb `Evidència pendent:` es mantenen pendents (`excluded_needs_decision`), bloquegen la confirmació i s'ofereixen en un avís visible abans de les coincidències, amb botons «Inclou al viatge» / «No incorporis». Les alternatives opcionals es mantenen desmarcades sense bloquejar. La conciliació i el desament existents es reutilitzen; cap nova escriptura o infraestructura. La sortida explícita `Tanca` ja guarda una revisió local; no s'ha alterat la navegació sense reproducció concloent. Regressions unitàries i browser centrades en una exclusió i en mantenir les dades existents. `index.html` i `404.html` sincronitzats.

**Estat:** PR pendent, cap merge ni desplegament; prova real iPhone pendent. Cap dada de viatge tocada.


## A2.16 · Camps Lloc/Adreça/Ciutat entre pàgina i blocs — BRANCA, NO PUBLICADA

Prova real iPhone (22/11/2026): després de #248/#249, el PDF fictici de Barcelona carrega les sis activitats però la fitxa de Sagrada Família mostra Lloc correcte i Adreça/Ciutat buits. El PDF original de dues pàgines, inspeccionat directament, conté els tres camps literals per a quatre visites: Sagrada Família, Casa Batlló, Palau de la Música i Catedral. Les dues activitats de temps lliure no tenen ubicació. La resposta estructurada real del model no és accessible en aquest relleu, així que encara no es pot confirmar en quin pas de la transcripció es perden les etiquetes.

Canvi mínim: instruir la transcripció a conservar les etiquetes i, al camí semàntic existent, reutilitzar `extractItineraryProposalFromPages` per completar només camps literals que no apareixen a l'excerpt. Exigir coincidència única de títol, pàgina, data i hora, i conservar la citació original de cada línia; amb ambigüitat o absència no inventar res ni transferir dades entre visites. Regressió focalitzada amb les quatre ubicacions exactes i les dues activitats sense ubicació. Cap canvi de RLS, escriptures o dades reals.

**Pendent:** CI de la PR i validació end-to-end amb el mateix PDF a iPhone abans de tancar la incidència. L'error inicial de desament continua separat; cap merge ni desplegament d'aquesta correcció.

## A2.15 · Sortida d'una conciliació d'importació pendent — EN PR, NO PUBLICADA

Prova real iPhone, 22/11/2026: la importació de Barcelona mostrava `No s’ha confirmat el desament. Pots reintentar la mateixa operació sense duplicar-la.` En tancar i tornar a entrar al viatge, `recoverItineraryReconciliation` recuperava la mateixa proposta de `sessionStorage`, mentre el botó de descartar estava bloquejat per `pendingRequest`; impossible carregar un altre PDF sense intervenció tècnica. La causa exacta de l'error inicial de desament encara no està provada; les dates fictícies del PDF poden ser fora del viatge, però no atribuïm la incidència a això sense evidència.

Solució mínima sobre l'UI existent: mostrar sempre l'opció explícita de descartar una revisió oberta i, si hi ha una operació de desament amb resultat desconegut, advertir que no desfà possibles canvis al servidor. Amb confirmació humana, consultar la instantània actual via `read_itinerary_reconciliation` (només lectura) abans d'abandonar l'operació; si falla, conservar-ne la recuperació. Esborrar només l'esborrany local IndexedDB i la clau de recuperació de sessió del viatge/usuari; no tocar dades, RLS ni l'escriptura idempotent del servidor. Tornar a mostrar el selector de PDF i avisar que cal comprovar les activitats existents abans de confirmar una nova importació. Les operacions encara pendents poden haver-se desat remotament: l'abandonament **no les desfà**.

Prova browser focalitzada en el test RIG-03B existent: després d'una resposta de desament perduda, abandonar amb confirmació, comprovar que no es fan escriptures noves, que la recuperació local desapareix i que torna el selector de documents. Cache PWA v72 amb paritat index/404. **PR i CI pendents, cap merge ni publicació feta.** No executar proves sobre dades reals ni manipular la base de dades de Barcelona.

## A2.14 · Ubicacions dins de descripcions de blocs semàntics — FUSIONAT, EDGE V15 ACTIVA

Prova física a iPhone, 22/11/2026: amb el PDF fictici de Barcelona, Freya detecta 6 propostes i 4 visites noves, però els camps **Lloc, Adreça i Ciutat** de la Sagrada Família estan buits. Els tres valors apareixen agrupats dins de **Notes**, amb evidència de pàgina 1. A2.13 no es pot donar per validada end-to-end. El camí `pages[]` processa correctament les línies etiquetades; el camí de lectura `blocks[]` convertia sistemàticament l'`excerpt` en `notes`.

Correcció mínima: `semanticBlocksToProposal` a `supabase/functions/import-itinerary/transcript.mjs` reconeix un fragment literal que **comença** amb etiquetes explícites `Lloc/Place`, `Adreça/Address` o `Ciutat/City` (en espais o línies), només quan `blockEvidence` acredita el fragment a la mateixa pàgina. Assigna els valors a `location_name`, `address` i `city` amb evidència `text` i confiança mitjana; no toca `notes` ordinàries, i conserva fragments amb etiquetes duplicades, buides o amb prosa no estructurada a Notes per revisió manual. No crea un nou extractor ni modifica desament, RLS o dades.

Proves focalitzades a `scripts/import-itinerary-pdf.test.mjs` per reproduir el cas de Barcelona, evitar filtracions entre activitats i protegir notes normals. **PR #248 fusionada (commit `d0fda510`, CI 7/7 PASS)**; actualitzada exclusivament la funció existent de Supabase `import-itinerary` a **v15 ACTIVE**, amb `verify_jwt=true`, comprovada paritat exacta del mòdul desplegat respecte de `main` i sense canvis als altres quatre fitxers del paquet. No s'ha modificat el frontend ni les dades dels viatges. **Pendent**: descartar la proposta local antiga, reimportar una vegada el mateix PDF de Barcelona sense confirmar el desament i verificar els tres camps a l'iPhone. L'error genèric de desament de la prova anterior no està diagnosticat: mantenir separat fins a provar-ho amb dates dins del viatge.

## A2.13 · Etiquetes explícites de lloc en PDFs — FUSIONADA, EDGE V14 ACTIVA

Relleu 22/11/2026, des de main posterior a #246: el Travel Book digital v71 de #245 és a producció i validat visualment a l'iPhone; el PDF natiu queda experimental, i la impressió física queda per a més endavant. La prioritat torna a ser la importació intel·ligent A2. Els estats «branca, no publicada» de les entrades històriques de #213 són fotografies del moment de redacció, no l'estat vigent.

Canvi A2 acotat a `fix/a2-explicit-pdf-place-labels`: reutilitzar `domain/import-itinerary-text-extractor.mjs` i `import-itinerary-proposal.mjs`, sense segon parser ni escriptures. Interpretar una etiqueta independent `Lloc/Ubicació/Location/Place/Venue`, `Adreça/Address` o `Ciutat/City` com a camp literal de la visita immediatament anterior en la mateixa pàgina. Conservar l'evidència de text i pàgina; la primera etiqueta literal guanya; un lloc explícit de la mateixa línia té prioritat; una etiqueta independent pot substituir el lloc inferit del títol. Cap propagació a través de notes, buits, altres activitats o salts de pàgina; valors massa llargs o buits es marquen per revisar. No es geocodifica, no es reordena, no es creen ni dupliquen activitats.

La PR antiga #123 és una proposta històrica no fusionada i ja no encaixa amb el parser modern, que té `clockRows` i `joinWrappedActivityRows`. No fusionar-la. **PR #247 fusionada a `main` (commit `25a3f06`), CI 7/7 PASS**, inclosa la regressió de Riga i Chromium/WebKit. La funció Edge de producció `import-itinerary` s'ha desplegat per separat a **v14 ACTIVE**, conservant exactament els altres quatre fitxers, amb `verify_jwt=true`. El canvi és exclusivament d'extracció literal: no modifica viatges, registres, configuracions de permisos ni bases de dades. No s'ha executat una importació amb un PDF real autenticat: validació funcional final a l'iPhone encara pendent. El merge té `[skip ci]` perquè els canvis no afecten el frontend i no requereixen un nou desplegament GitHub Pages; el darrer desplegament del frontend públic segueix sent el v71.

**Següent acció:** fer una única prova controlada d'importació d'un PDF amb `Lloc/Adreça/Ciutat` en línies separades a la PWA pública, sense confirmar desament ni duplicar activitats; si es veuen els camps amb evidència i els valors correctes, tancar A2.13 i avançar.

## #213 · Lector digital immersiu Travel Book — BRANCA, NO PUBLICADA

Decisió de producte 21/11/2026 després de la prova física de l'iPhone amb PR #244: Safari ja no divideix l'àlbum (22 pàgines en lloc de 44), però el PDF A4 té massa marge blanc i el resultat visual no és acceptable per a un producte publicable. S'atura la inversió en el PDF natiu. Impressió física i eventual partner passen a una fase comercial posterior del roadmap, sense dependència o proveïdor nou ara.

Nova implementació proposada a la branca feat/travel-book-immersive-reader: un lector digital a pantalla completa dins del Travel Book existent. Portada fotogràfica; un sol bloc/pàgina renderitzat cada cop; mosaic visual responsive per pàgina; text i comentaris desats; fotografia ampliable a pantalla completa; navegació per botons, teclat i gestos horitzontals; retorn a l'editor. Reutilitza proposal, visuals i la persistència existents, sense migracions, fotos noves, escriptures o sistema paral·lel. L'exportació nativa existent no és reescrita; és experimental i queda desprioritzada. Canvi a cache PWA v71, paritat index/404, prova sintètica de lectura sense escriptures. PR #245 oberta. CI i validació física a l'iPhone pendents; la publicació no està autoritzada. Següent acció: revisar les proves de la PR i validar visualment l'àlbum digital abans de fusionar-lo.

## #213 · iPhone AirPrint A4 amb marges de seguretat — BRANCA, NO PUBLICADA

Incidència real iPhone (captura 21/11/2026): el selector d'impressió mostra 44 pàgines, i fotografies/composicions apareixen tallades o gairebé buides. La PR #243 aïlla correctament l'àlbum de la interfície, però no resol la paginació. El codi actual dimensionava cada full a pràcticament tot l'A4 (297 × 209,8 mm en horitzontal); Safari imprimeix URL, data i numeració i pot reservar àrea per a aquests peus malgrat @page margin:0. Hipòtesi concreta: el contingut sobrepassa la zona física i cada pàgina es fragmenta.

Correcció acotada a la branca: el full temporal es limita al 87% de cada dimensió física A4 en format vertical; en horitzontal, a un màxim de 180 mm d'amplada (aprox. 60,6% de l'A4) per encaixar fins i tot si iOS pagina internament com a vertical. Conserva les proporcions de la composició sencera, fotos, crops, textos i ordre de les pàgines. Marges blancs acceptats per impedir talls. El diàleg informa que els peus d'iOS poden continuar apareixent si Safari no permet desactivar-los; no es promet impressió a sang. No es modifiquen dades ni documents desats, dependències o arquitectura. Test de navegador existent ampliat amb simulació de 12 mm de zona reservada per cada orientació, i una segona simulació on una pàgina editorial horitzontal es pagina amb mida física vertical, amb recompte de pàgines; CI pendent. Cal una única validació real a l'iPhone abans de considerar resolt i abans de fusionar/publicar.

## #213 · v70, pàgines editorials — BRANCA, NO PUBLICADA

Pàgines noves horitzontals per defecte (A4), alternativa vertical; renderer únic de dimensions fixes amb viewport mòbil a escala i ampliació. Les tres plantilles distribueixen les fotos en una superfície editorial, no en columnes dependents del viewport. Foto protagonista prioritza una imatge; Collage usa regions asimètriques amb marcs i girs moderats; Història combina una imatge ampla i secundàries. No s'introdueix moviment lliure ni un motor paral·lel.

Compatibilitat: l'absència de `f` en les metadades manté la representació antiga. Un canvi de format mostra previsualització i requereix «Confirma i desa el format»; descartar no escriu. `f:l/p` reutilitza metadata.label (límit 160 validat), la cua de desament i les restriccions existents. Elements, IDs, geometries i crops persistits no es reescriuen. La representació editorial mostra la regió crop desada sense retallar-la de nou per encaixar: poden quedar espais dins dels marcs per conservar tota la imatge. No s'aplica detecció de cares ni s'inventa un enquadrament. La portada adopta el format de la primera pàgina i mostra la foto completa.

PDF natiu: còpia del mateix DOM de pàgina, sense l'escala de navegació mòbil, fulls A4 amb orientació corresponent i contingut fora del flux de fragmentació. Previsualitzacions no confirmades, fotos absents i text desbordat impedeixen una exportació parcial. El text llarg s'ha d'ajustar explícitament, no es retalla ni es redueix silenciosament.

Validació focalitzada: compatibilitat/crops/bloquejos, previsualitzar/descartar/confirmar/reobrir, sis combinacions de plantilla i orientació, zoom mòbil, paritat geomètrica pantalla/impressió, PDF de quatre fulls i absència d'escriptures. Resultats i captures a la PR. WebKit automatitzat valida media print; el diàleg Quartz d'iPhone requereix comprovació física. Sense migracions, dependències ni producció. Cache v70 preparada.

## #213 · v69.1, PDF amb fons complet — BRANCA, NO PUBLICADA

Correcció de l'exportació nativa v69: el fons de la composició ocupa l'A4, el contingut es centra i s'escala proporcionalment sense canviar fotografies ni enquadraments. El contenidor transformat queda absolut i confinat al full, evitant que la seva mida sense transformar provoqui pàgines buides a WebKit. La portada conserva la imatge i el títol, amb fons complet. S'eliminen les vores/ombres de targeta i s'oculten les etiquetes de l'editor en la còpia impresa. No es modifiquen dades ni el contracte editorial.

Referència local revisada: PDF Eivissa produït per Safari/iOS, 44 pàgines; les primeres quatre mostren targetes sobre blanc, etiquetes editorials, peus del navegador i fulls buits intercalats. No s'incorpora el document privat al repositori. Prova sintètica ampliada: portada + tres plantilles en un únic PDF, geometria dels fulls, fons complet, absència d'escriptures i captures Chromium/WebKit al runner existent. Resultats finals a la PR.

Modalitat implementada: fons complet predeterminat. Foto a sang pendent: no hi ha un marc de pàgina/enquadrament A4 amb consentiment en el renderitzat actual; omplir el full amb la imatge canviaria el retall. No s'amplia ara l'editor ni s'aplica aquesta transformació als collages. Cal revisar el PDF a l'iPhone físic; WebKit automatitzat no valida el diàleg Quartz d'iOS. Impressió: A4, marges zero, fons activats i capçaleres/peus desactivats; la impressora pot imposar marges físics. Cache v69.1 preparada, sense desplegament.

## #213 · v69, PDF de l'aspecte visible — BRANCA, NO PUBLICADA

«Exporta a PDF» prepara una còpia temporal del DOM visible del Travel Book amb estils i dimensions calculats fixats; no incorpora un segon renderer ni reconstrueix composicions. Portada i cada pàgina ocupen un full A4, escalats proporcionalment amb marges. Reutilitza la impressió nativa del navegador, amb una segona acció explícita compatible amb el requisit d'activació de Safari. Sense llibreries, serveis, migracions ni escriptures de persistència.

Comprova fotos, fonts, canvis pendents/previsualitzacions no desades i text amb contingut desbordat. Errors clars i sense impressió parcial. Les pàgines bloquejades es poden exportar perquè l'operació és de lectura. Les geometries genèriques desades no bloquegen l'exportació.

Discrepància coneguda: la geometria física desada no descriu les disposicions CSS de les plantilles actuals. v69 exporta l'aspecte visible autoritzat, no interpreta aquestes coordenades ni els retalls no representats. Unificar aquest contracte és una possible millora posterior, fora d'abast.

Proves: 29 contractes editorials PASS; control Chromium existent ampliat per generar PDFs de les tres plantilles amb colors personalitzats, comptar pàgines, preservar les dades i impedir exportació amb fotos absents o textos tallats. PDFs/captures de prova sintètics a l'artefacte CI; resultat a la PR. iPhone físic pendent. Cal seleccionar A4, fons i capçaleres/peus desactivats al diàleg natiu; no es promet qualitat d'impremta ni una descàrrega directa. Cache v69 preparada. Sense fusió ni desplegament.


## #213 · Fase 3.1, ampliació de colors — BRANCA, NO PUBLICADA

Manté els índexs 0–3 de la v67. Afegeix Bordeus, Terracota, Xocolata, Gris i Negre; fons Rosa pàl·lid, Sàlvia, Sorra, Blau cel i Lavanda. Text/accents i fons admeten també #rrggbb amb selectors natius. Previsualització sense RPC i desament explícit amb la cua existent.

Les metadades continuen al label de 160 caràcters: cas estàndard amb dos colors personalitzats, 83 caràcters. Es preserven altres metadades; si el document no té espai, el canvi es rebutja abans de mutar l'estat, mai es trunca. Sense migracions ni dependències.

Contrast mínim 4,5:1 per al text i els accents textuals sobre el fons de pàgina, inclòs l'interval del degradat de plantilla. Validació a la previsualització i al convertidor persistent; cap ajust automàtic dels colors seleccionats. Gris de l'etiqueta auxiliar de plantilla enfosquit a #6c6174 per garantir també els predeterminats. Els overlays sobre fotografies i decoracions conserven els estils existents: no són recolorits per aquests selectors.

Validació: 29 proves focalitzades PASS (compatibilitat v67, paletes, llindar de contrast, metadades, conservació i bloquejos). Control Chromium existent ampliat amb colors personalitzats, contrast rebutjat sense escriptures, desament/reobertura i amplada mòbil. Resultat remot a la PR; iPhone físic i recorregut específic WebKit pendents. Cache v68 preparada, sense fusió ni desplegament.


## #213 · Fase 3, personalització visual — BRANCA, NO PUBLICADA

Personalització per pàgina dins l'editor existent: tres paletes (pruna, bosc, oceà), tres fons (blanc, crema, boira) i tres combinacions de fonts locals (editorial, moderna, clàssica), més els valors de la plantilla. Els controls previsualitzen sense escriure; «Desa l'aspecte» reutilitza la cua i confirmació persistent de #234. Recuperar els predeterminats també requereix desar.

Metadades compactes opcionals en el label existent (límit 160), sense migracions ni dependències. Es preserven elements, IDs, fotos, textos, retalls, geometria i ordre. Bloquejos de layout, geometria o contingut impedeixen canvis visuals. Els documents antics sense personalització mantenen la presentació de plantilla. Metadades que no hi caben es rebutgen sense truncar-les.

Proves focalitzades de roundtrip/preservació/bloquejos, UI i cua; control Chromium existent ampliat amb previsualització sense RPC, desament/reobertura, restauració i amplada 390 px. Resultat remot a la PR. Cache v67 preparada. Pendent iPhone físic i validació específica de personalització en WebKit; les miniatures de plantilla continuen sent orientatives. Cap fusió ni desplegament autoritzat.


## #213 · Fase 2, plantilles visuals — BRANCA, NO PUBLICADA

Base `main` `ad15580`, amb PR #234 fusionada (verificat 18/11/2026; aquesta observació substitueix l’estat històric de branca de l’entrada inferior). Branca `feat/213-visual-templates`, [PR #235](https://github.com/ebarlabe-art/freya-travel/pull/235). La prova de navegador va detectar un sticker que interceptava un toc; els controls s’han separat de la superfície editorial dins de la mateixa pàgina, sense modificar coordenades. El desplegable de composició es converteix en tres targetes amb miniatures de les fotos: Foto protagonista (`hero_editorial`), Collage (`scrapbook`) i Història (`narrative`). Reutilitza la disposició existent (hero/duo/triptych/grid/story_grid), el renderer i el desament de #234; no recalcula geometries ni genera composicions substitutives.

Els canvis de plantilla només modifiquen la presentació de la pàgina. Les propietats editorials es conserven; els bloquejos de layout/geometria, spreads i presentacions antigues no reconegudes impedeixen el canvi, amb explicació visible. Un bloqueig de contingut es respecta sense impedir un canvi de presentació que no altera el contingut. Les miniatures són orientatives: no són una previsualització d’impressió ni un nou renderer de geometria física.

Verificació local: 27 proves focalitzades PASS (editor-state, proposal-ui i save-queue), build, paritat i paquet públic. Control de navegador existent ampliat per seleccionar les tres targetes, desar/reobrir, comparar íntegrament el document editorial i impedir escriptures amb bloquejos. Resultat remot i captura disponibles a la PR; iPhone físic pendent. Cache v66 preparada; sense SQL, dependències, Edge, dades reals, merge ni desplegament. Següent pas: revisar la PR vinculada a #213 i el resultat del control de navegador abans d’autoritzar la publicació.

## #213 · Fiabilitat del desament editorial — BRANCA, NO PUBLICADA

Branca `fix/213-editor-save-recovery`, base main `2b4d484`. Correcció focalitzada: captura `input`/`focusout` abans de navegar, cua amb resposta persistent verificada, CAS i reintent de la mateixa operació després d’una resposta perduda. Estats pendent/desat/error i botó de reintent. Els pendents reutilitzen la caixa forta xifrada del navegador; no contenen URLs signades i cada instància conserva un esborrany independent. Eliminar les còpies privades del dispositiu també elimina aquests pendents.

La recuperació prioritza ordre, fotos i documents editorials desats davant la proposta regenerada. Editar text conserva IDs, geometria, retall i bloquejos; documents antics sense etiqueta Freya continuen llegint-se. Documents que l’editor actual no pot representar es rebutgen sense sobreescriure’ls. No s’afegeixen controls ni s’alteren SQL/Edge/dades reals. Cache preparada v65; `404.html` generat.

Verificació local: 38 proves focalitzades PASS (editor-state, proposal, proposal-ui, save-queue), build, paritat i control del paquet públic PASS. La prova de navegador #213 està incorporada al control runtime existent, amb RPC sintètic i IndexedDB/WebCrypto reals: text→focusout→desar→reobrir, composició, error→recàrrega→reintent i resposta perduda. Execució local bloquejada en arrencar Chrome; pendent de CI, sense donar-la per passada. iPhone físic/suspensió del sistema pendent; cap navegador pot garantir l’última pulsació si el procés es tanca abans d’acabar l’escriptura local. El missatge “desat” només correspon a confirmació del servidor.

Següent acció: revisar PR/CI de la branca i autoritzar qualsevol fusió/publicació separadament. #213 continua oberta.

## #228 · Cerca automàtica fora de les parades — BRANCA, NO PUBLICADA

Base main `edd5507` (#231 fusionada). Cas confirmat: Tour Eiffel, París en un viatge Vall d’Aran. `proposeActivityPoints()` descartava l’activitat quan `itineraryAutoPlaceDestination()` retornava null. Ara cerca amb la ciutat explícita sense heretar el país d’una parada diferent; sense ciutat també pot cercar, però no autoconfirma. `chooseAutomaticPoint()` admet context sense país només amb ciutat i nom coincidents, candidats del mateix país i a menys de 120 m, i almenys una ubicació exacta. Es mantenen la protecció de seleccions manuals/retirades, CAS i comprovació de la resposta persistent.

Prova focalitzada `automatic-location-outside-trip.test.mjs`: FAIL abans (zero cerques), PASS després. Executa el handler de creació, càrrega, cerca, selecció, PATCH verificat i lectura de la Guia amb transport/base de dades sintètics; no és una prova de proveïdor live ni una prova visual. Cache v63 preparada, paritat index/404 verificada. Sense SQL, Edge, dades reals ni infraestructura nova. Següent pas: revisar la PR i CI; autoritzar fusió/desplegament i verificar el cas real abans de tancar #228.

## #228 · Auditoria transversal de geografia — BRANCA, NO DESPLEGADA (13/11/2026)

Entrada vigent per a aquesta tasca; les notes de #225 «no fusionada» inferiors són històriques. `main` verificat: `4bee578` (#225 i #227 ja fusionades); branca independent `fix/228-stable-geographic-identity`, checkout `/workspace/freya-228`. El checkout anterior i els seus canvis locals queden intactes. No es treballa a main, no es recrea Sites ni cap altra app.

**Diagnòstic comprovat:** el formulari manual copiava només el nom de la selecció; els triggers desplegats anul·laven els snapshots per canvis de prosa; el desament de punts comprovava només un id; mapa/editor/guia/rutes consumien variants diferents. #227 ja havia retirat la comparació rígida de nom per a llocs confirmats i aquesta correcció es preserva. Metadades Supabase llegides en READ ONLY, sense files de viatges: RLS activa i polítiques de membres; bundles cultural-guide v7 i itinerary-route v7 idèntics a main. No s'atribueix el defecte a una versió Edge antiga ni es descarten errors particulars de sessió/dispositiu no observats.

**Correcció en branca:** selecció manual completa desada en l'activitat i comprovació del snapshot retornat; lector geogràfic compartit per punts/legacy, mapes, editor, guia i rutes; consultes separades de poble/restaurant explícits, pobles i espais naturals amb precisió representativa conservada i homònims protegits. Migració local `20261113124532_preserve_confirmed_activity_geography.sql` manté seleccions vigents en edicions descriptives, no eleva suggeriments ni ressuscita eliminacions/snapshots obsolets. No hi ha backfill, polítiques, privilegis ni arquitectura nous. Canviar el lloc requereix selecció o retirada explícita, no editar-ne només el text. Cache preparada v60 i paritat generada.

**Resultats locals:** 968/968 proves Node, build/paritat, control del paquet públic; Chromium Aran complet amb Postgres descartable, triggers/RLS reals, manual/importat, tancament/reobertura de la base i recàrrega, mapa i guia; regressions de punts, rutes, automatismes, guia/audioguia (Bolonya/Eivissa/Londres) i bootstrap/caches antigues, correctes. Proves SQL de punts i guia cultural correctes. Generació, fonts, auth/JWT de proveïdor i dades del viatge són fixtures; no es presenten com a proves live. La CI manté les dues branques Chromium/WebKit i incorpora persistència SQL al flux cultural.

**Pendents que impedeixen declarar el tancament real:** WebKit local no instal·lable (HTTP403 de la política de xarxa); CI remota de la PR #229 en revisió: consultar els checks del SHA actual, sense assumir-ne el resultat; entorn Supabase/proveïdors live de prova no configurat; iPhone físic/PWA, suspensió i sincronització de dos membres pendents de validació de l'usuari. Un punt representatiu d'un bosc no acredita un accés exacte per a rutes. Les identitats ja perdudes no es poden reconstruir sense evidència.

**Relleu i publicació:** diagnòstic, cadena completa, criteris, inventari d'altres issues i passos de reversió a [location-identity-228-audit.md](location-identity-228-audit.md). Correcció al commit local `312a788`; [text de PR d’esborrany preparat](PR-228-DRAFT.md), refs #228/#226 sense tancament automàtic. El bloqueig de push anterior queda superat per l’autorització expressa del 13/11/2026: només aquesta branca, PR DRAFT i CI. [PR #229](https://github.com/ebarlabe-art/freya-travel/pull/229) oberta, sense merge. Els resultats remots i la validació física s’han de contrastar al SHA actual abans de publicar; no es dona #228 per resolta. Només amb autorització específica: migració local → bundles Edge cultural-guide i itinerary-route amb domini compartit → frontend v60 → prova física. No s'ha aplicat cap migració, escrit cap dada remota, fusionat ni desplegat. L'evidència remota i els logs locals són fora de Git; cap snapshot real afegit al repositori.

---


Revisió: **22/10/2026 (UTC)**. Base tècnica: `main` **`4846b3e4cdbdf1a65bb1233e0c5f8903f69ae0d9`**, després de la PR #174. Auditoria completada sobre les fonts accessibles; la recuperació d'arxius externs i la validació funcional remota continuen limitades tal com s'explica aquí.

**Prioritats canòniques:** [ROADMAP-CANONIC.md](ROADMAP-CANONIC.md), v1.2. Aquest inventari registra evidència i relleu; no és un altre roadmap. Les discrepàncies no canvien silenciosament l'ordre canònic. Aquesta revisió es prepara a `docs/historical-audit-20261022`: fins al merge és documentació de branca, no de `main`.



## #223 / PR #225 · Guia cultural en un itinerari nou d’Aran (12/11/2026) — BRANCA, NO PUBLICAT

Mateixa PR [#225](https://github.com/ebarlabe-art/freya-travel/pull/225), branca `test/223-aran-new-trip-cultural-identity`. Corregit el recorregut de la PWA real: guia sense identitat → editor de punts de la mateixa activitat → cerca manual sense imposar ciutat/país base → confirmació explícita → preparació cultural automàtica. Homònims distants requereixen selecció; es mantenen els filtres de l'automatisme. Luchon confirmat conserva la identitat canònica de Bagnères-de-Luchon; Bosc/Bòsc de Carlac funciona en passeig i frase composta. Compatibilitat amb ubicacions antigues verificades i correcció de cursa en carregar l'editor. Cache v58, paritat index/404.

**Executat localment:** 958 tests Node, build, paritat i verificació de diff; cinc scripts de navegador a Chromium i WebKit, incloent importació confirmada del PDF sintètic → vinculació geogràfica → text de les tres guies; regressions Bolonya/Eivissa/Londres, punts, automatismes i PDF original capturat. Guia en tauleta també superada; bootstrap PWA en tots dos motors, actualització v57→v58 i controls de packaging també superats. Expectatives de versió obsoletes detectades per la primera CI i corregides. Nova prova incorporada a les dues branques de CI. Proveïdors/persistència de la prova nova són sintètics i totes les connexions externes estan bloquejades: no acredita generació live ni iPhone físic. Cap dada real, migració, desplegament ni merge. CI del SHA final s'ha de consultar a la PR.

[Diagnòstic, comandes, abast i límits](cultural-guide-223-aran-validation.md). Següent acció: revisar CI de #225 i demanar autorització per publicar; quan s'autoritzi, bundle Edge `cultural-guide` abans del frontend i validació física posterior amb un viatge de prova nou. No FREYA PROVES.


## FOTOS-01.2 · Visor després del primer tancament — BRANCA, NO PUBLICADA

Base remota `8553327` (#219 fusionada, v56 segons #220); l'apartat FOTOS-01 inferior conserva el relleu anterior a la fusió. L'usuària confirma càrregues físiques de 6 i 26 fotos; això no és una revalidació remota independent. Branca `fix/fotos-01-2-gallery-viewer`, [PR #221 en esborrany](https://github.com/ebarlabe-art/freya-travel/pull/221). [Diagnòstic, proves i reversió](fotos-01-2-gallery-viewer.md).

Causa reproduïda amb historial natiu: el `popstate` de tancament no arribava al controlador de fotos quan `photoNavigation` i el marcador ja eren nuls; el guard quedava activat. Reproduïble també amb v55. Correcció d'una condició, pujada/cua intactes. 12 fotos antigues/noves en WebKit i Chromium, retorn d'editor i Back/Forward, sense escriptures. Suite 954/954, fotos57/57, build/packaging/paritat; cache v57 preparada amb regressió d'actualització des de v56. Detalls i CI a la PR.

Relleu: revisar PR específica; no fusionar ni publicar sense autorització. Després, validació física de 10 obertures/tancaments a l'iPhone abans de tancar #220. Cap canvi a producció ni als canvis locals aliens. No reprèn A-04 ni amplia el roadmap.

## FOTOS-01 · P0 fiabilitat de càrrega — BRANCA, NO PUBLICADA

Branca `fix/fotos-01-upload-reliability`, base main `574d52d`. [Auditoria, correcció i prova física pendent](fotos-01-upload-reliability.md). Codi públic v55 verificat en lectura; límit20/cua volàtil preexistents també al codi disponible a Bolonya. Storage/RPC/RLS/recomptes contrastats sense escriptures; no es coneix la causa exacta del Load failed individual.

Selecció50 en sublots20, cua local xifrada, reintents amb identitat estable, verificació document/metadades/objecte i originals sense recompressió. Cap SQL/Edge ni canvi de dades. CI de fotos obligatòria; resultats finals a la PR. **IMPLEMENTAT, PENDENT DE VALIDACIÓ**, no tancat. Cal revisar, autoritzar desplegament i provar fotos autèntiques a iPhone. Canvis locals aliens preservats; no reprèn ni barreja A-04.

## Fase A-03 · Extraccions agrupades — BRANCA, NO DESPLEGADA

Base remota `8643306`, després de #217 fusionada; els apartats inferiors conserven l'històric, no acrediten desplegaments. Branca `codex/a03-grouped-domain-extractions`. [Anàlisi, contractes i reversió](architecture-a03.md).

Tres extraccions en commits separables: `suggestedReconciliationTarget`, `initialPlanningDecisions` i `refreshAutomaticDecisions`, amb reexportacions compatibles i sense canviar motors ni regles. 33/33 proves abans/després de cada pas; 1.296 comparacions equivalents amb main. Cache v55 preparada, amb prova des de v54; cap canvi SQL/Edge/dades. Resultats finals de suite/build/navegadors/CI a la PR.

Relleu: revisar una única PR en esborrany, sense fusió/publicació automàtica. A-04 candidata: `analyzePlanning`, no iniciada. Pendents i prioritats del roadmap preservats.


## Fase A-02 · Propostes de conciliació — BRANCA, NO DESPLEGADA

Base remota verificada `c2f9ea4`, que inclou #216 fusionada (el text A-01 inferior és el registre de la fase anterior, no una verificació de desplegament). Branca `codex/a02-unmatched-reconciliation`; [contracte, anàlisi i reversió](architecture-a02.md).

`proposeUnmatchedReconciliationDecisions` i el predicat d'elegibilitat passen al domini existent; la UI reexporta i planning/flaix importen del domini. Mateix comparador, flags, ordre i no-mutació. Caracterització 30/30 abans/després, diferencial de 1.080 casos, suite final 941/941. Build/paritat/packaging correctes; resultats finals de navegadors i CI a la PR. Cache v54 preparada, no publicada. Sense SQL, Edge, dependències noves ni dades remotes.

Relleu: revisar la PR en esborrany; no fusionar ni desplegar sense autorització. A-03 candidata: `suggestedReconciliationTarget`, encara no iniciada. Es preserven totes les prioritats del roadmap.


## Fase A-01 · Primera extracció de domini — BRANCA, NO DESPLEGADA

Base remota verificada `b1c2c764` (inclou #214 i #215 fusionades; l'apartat P0 inferior conserva el registre històric anterior a la fusió). Branca `codex/a01-reconciliation-timing`. Contractes i límits: [architecture-a01.md](architecture-a01.md).

Únic canvi funcionalment equivalent: `classifyReconciliationTiming` passa al domini de conciliació existent; planning deixa d'importar-la de la UI, que conserva una reexportació compatible. Mateixos permisos, writer atòmic, idempotència, esborranys i flux PDF; sense migracions, Edge ni dades remotes. Cache v53 preparada, no publicada. Validació i resultats finals a la PR/CI del commit.

Relleu: revisar PR en esborrany i evidències; no fusionar/desplegar sense autorització. Següent extracció candidata: `proposeUnmatchedReconciliationDecisions`, amb caracterització pròpia. No iniciada. Totes les prioritats del roadmap canònic es conserven.


## P0 · Lectura contextual del PDF Vall d’Aran — BRANCA, NO PUBLICADA (3/11/2026)

PR #214 en esborrany. Branca `codex/p0-aran-pdf-import`, checkout `/private/tmp/freya-aran-import`, base `main` `d27669a` després de #211 fusionada. Prioritat per davant de noves funcionalitats A2/A3; referència #194. Els canvis locals aliens del checkout principal continuen intactes.

**Causa demostrada:** el PDF real lliurat a `Aran_original.zip` té 4 pàgines i text seleccionable. La lectura local ordena títol i hora en línies separades; el parser exigia hora + títol junts i retorna exactament `no_itinerary_candidates`. La inspecció visual confirma les dues columnes. `06 DIVENDRES`/`07 DISSABTE` tampoc obtenien mes/any de la portada. No tenim la transcripció original de l’intent de l’iPhone: aquesta reproducció acredita un mecanisme causal, no el contingut exacte d’aquella resposta IA.

**Canvi:** contracte de transcripció amb blocs semàntics ancorats a cites literals/pàgina (hora, títol, capçalera, rol), reutilitzant el constructor de candidats i el motor de revisió/RIG existents. Cap segon writer. Resolució contextual només amb període únic, data possible i coincidència del dia de setmana; també períodes entre anys. Dates/franges ambigües queden pendents, no es completen amb el rellotge del mòbil. BASE: ARTIES es consulta al resolutor geogràfic existent per obtenir una zona verificada; si falla, queda pendent. Alternatives desmarcades per defecte i seleccionables individualment; restaurants i context no creen reserves. No es mostren mitjanits fictícies per dates sense hora. Resum explicita les alternatives excloses.

**Compatibilitat:** proposta externa v1 i RLS/JWT/confirmació/idempotència conservats. `reader_version:2` anuncia suport a alternatives opt-in; l’Edge retorna 409 `reader_update_required` als clients antics si la proposta conté alternatives. Un futur desplegament autoritzat ha de publicar l’Edge abans del frontend; la PWA antiga no ha de poder preseleccionar aquestes alternatives. Esquema intern IA v2; mateix model/proveïdor. Límit de sortida 5.000 → 12.000 tokens per incloure text i cites de blocs, màxim 2 intents com abans: pot incrementar el cost per document, no s’ha activat cap servei ni canviat cap pla. Marcador de branca `pwa-contextual-pdf-aran`, cache v51.

**Evidències/tests:** original sense dades personals de viatgers i SHA-256 a `scripts/fixtures/aran/`; text extret i anotació explícitament identificada com a anotació, NO resposta real del model. Resultat anotat: 17 propostes (13 principals, 2 alternatives dilluns, 2 plans B), quatre dates, cinc activitats amb hora dissabte i cinc diumenge; sense hores finals inventades. Proves de cites falses, duplicats, dates impossibles/ambigües, altres idiomes i canvi d’any. Handler Edge real amb bytes originals i transport simulat verifica autenticació, RLS de lectura i protecció del client antic. Prova mòbil selecciona els bytes originals i en contrasta el SHA-256; revisió, alternatives i cancel·lació de la confirmació, sense escriptures. Altres originals locals: Bolonya 21/21 dates, Riga itinerari 30/30, Riga guia 20/20; no s’han publicat aquests PDF ni continguts personals.

**Correcció del contracte d’evidències (mateixa PR #214):** `excerpt` és descripció complementària; títol/hora/capçalera es contrasten separadament amb `pages`. L’hora exigeix adjacència de fila i no pot ser una coincidència numèrica parcial ni compartida ambiguament entre títols; una capçalera no pot travessar un altre dia. Capçaleres multilínia admeses. Les inconsistències d’un bloc baixen la confiança, eliminen hora/data no justificades i deixen aquell candidat desmarcat amb «Evidència pendent», sense descartar els altres. Les notes literals es conserven (inclòs el sopar de divendres). Clients antics sense `reader_version:2` reben 409 també si hi ha evidència pendent. Proteccions de reserves, duplicats, dates, confirmació i esborranys preservades; cap segon motor, dependència de l’app o migració.

**Lectura real OpenAI: SUPERADA amb revisió humana pendent.** S’ha utilitzat la configuració local existent amb permisos 0600, només en memòria; no s’ha exposat ni copiat cap clau ni acreditat que el model local coincideixi amb els secrets desplegats. L’original genera 16 propostes: 12 plans principals i 4 alternatives desmarcades. Quatre dates 6–9/11/2026; dissabte 09:00, 10:00, 13:30, 15:00, 17:00 i diumenge 09:15, 10:00, 12:00, 13:30, 15:30 amb els títols correctes; divendres conserva sortida, arribada i sopar a les notes. Dues alternatives dilluns i dos plans B; el de diumenge, situat després de dilluns, conserva un avís de data pendent. Casa Irene, Biniaran i Tauèrna Urtau classificats `recommendation`, mai reserves. Cap hora final inventada. No confondre 16 propostes reals amb les 17 de l’anotació (el sopar separat en l’anotació és una nota en la resposta real).

**Evidència reproduïble:** resposta real inicial que fallava a `scripts/fixtures/aran/openai-real-transcript.json`; nova lectura a `openai-verified-transcript.json`, sense claus ni dades personals de viatgers. Oracle semàntic `scripts/aran-provider-assertions.mjs`, usat també pel diagnòstic del proveïdor. `native-layout.json` extret independentment amb pdfplumber i hash de l’original acredita les 10 associacions hora/títol per coordenades; regeneració amb `scripts/extract-aran-layout.py`. Chromium/WebKit 390×844 reprodueixen el payload PDF original i la resposta real capturada: 16 propostes, 12 seleccionades, alternativa amb avís seleccionable/desseleccionable, confirmació cancel·lada, zero escriptures. El handler Edge també reprodueix aquesta resposta i verifica el bloqueig de clients antics. Les crides OpenAI són locals i autoritzades; CI només reprodueix fixtures.

**Límit explícit:** en producció, l’adaptador contrasta la transcripció visual del model; NO incorpora un extractor/OCR independent universal. La comprovació nativa de coordenades és independent per a aquest PDF en regressió, no una garantia general sobre qualsevol document. Fonts escanejades reals i universalitat de formats/idiomes continuen sense acreditar. Les cites s’han de revisar contra l’original quan hi ha dubtes; no s’ha relaxat la confirmació final.

**Relleu:** branca `codex/p0-aran-pdf-import`, `/private/tmp/freya-aran-import`, PR #214 en esborrany. 927/927 tests locals finals (execució seqüencial), build, paritat i Chromium/WebKit superats. L’execució simultània inicial va esgotar el límit d’un test de l’instal·lador; la suite final seqüencial passa sense relaxar cap test. Consultar CI al nou commit abans de fusionar. No hi ha merge, desplegament, producció, Freya Proves, migracions ni canvis als altres checkouts. El criteri P0 continua obert fins a validació física del PDF original i confirmació per la usuària a l’iPhone, després d’una autorització expressa de publicació.


---

## Issue #210 · IB7848 a l’agenda i recomanació Catedral — BRANCA, NO PUBLICAT (3/11/2026)

[PR #211](https://github.com/ebarlabe-art/freya-travel/pull/211), vinculada a la #210. Base `main` `3f7b26b`, amb #209 fusionada. La prova física de la usuària és l’evidència de la incidència; no s’han consultat les reserves reals ni es pot certificar si són bitllets legítims o registres duplicats. Branca `codex/iphone-flight-advice-210`, checkout `/private/tmp/freya-import210`.

**Causes verificades al codi:** #207 agrupava targetes de la vista Vols i #209 el càlcul RIG, però `renderGenericItinerary()` encara renderitzava cada bitllet individual. `flashRecommendation()` triava conservar/actualitzar comptant conflictes sense verificar durades completes ni la flexibilitat d’un esmorzar; les garanties de `proposeItinerarySolutions()` no s’aplicaven a aquest consell de coincidències.

**Correcció:** agrupació només visual a l’agenda mitjançant `canonicalPlanningFlights`, sobre la identitat conservadora compartida #207/#209. Un trajecte amb noms/seients i tots els bitllets, documents, progrés i accessos originals desplegables. No s’elimina ni s’actualitza cap fila. Identitat ambigua, número o horari diferent continua separat. S’hi preserva l’obertura del grup en refrescar, el focus a un bitllet i els avisos de conflicte visibles al grup. Londres manté el camí històric separat; no es crea cap motor específic per Riga/Eivissa.

La Catedral 27/12 10–11 vs 28/12 09:30 sense final mostra viabilitat pendent i cap data recomanada; explica durada, obertura i trajectes pendents i que l’esmorzar lliure és flexible. Amb durada completa, un solapament només amb una activitat flexible tampoc selecciona una data com a millor. Les reserves explícites continuen protegides. Comparació abans/després i confirmació atòmica existents intactes. Es manté la regressió museu/parc #208, amb proposta orientativa i confiança baixa quan falten dades.

**Validació:** suite local 912/912, build i paritat exacta; regressió ampliada Chromium/WebKit 390×844 sobre el build real: IB7848 en una targeta, dos noms/seients, quatre documents, dos accessos i progrés individual, refresc, vols diferents i PDF Catedral sense final. El mateix script conserva tot el flux museu/parc i confirmació/cancel·lació #208 i s’executa a la CI dels dos motors. Marcador de branca `pwa-iphone-flight-advice-210`, cache v50. Cap migració, Edge, dependència de l’app, canvi de producció, merge ni publicació. Eines temporals Playwright recuperades per a les proves locals.

**Relleu:** revisar PR i CI del commit final; només amb autorització publicar i comprovar físicament els bitllets reals i la Catedral a l’iPhone. Canvis locals aliens del checkout principal preservats. Tots els pendents del roadmap es mantenen.

---

## Issue #208 · Conciliació PDF i recomanacions — BRANCA, NO PUBLICAT (2/11/2026)

[PR #209](https://github.com/ebarlabe-art/freya-travel/pull/209), vinculada a la #208. Base verificada `main` `5dc3917` (PR #207 fusionada; la nota històrica inferior descriu l’estat anterior). Branca `codex/pdf-reconciliation-208`, checkout `/private/tmp/freya-import208`. No s’ha verificat el desplegament públic ni consultat dades remotes en aquesta tasca.

**Diagnòstic:** la projecció de l’agenda no propagava número/aeroports al motor RIG-04, que només comparava títol i hores. La #207 corregia les targetes de vols, però no aquest motor. S’hi connecta la identitat conservadora existent: mateix viatge, número normalitzat, sortida, ruta única i arribada coherent. El càlcul agrupa trajectes i evita també trams entre dos bitllets del mateix vol; les targetes, bitllets, passatgers, seients i documents originals continuen individuals. Una ruta ambigua o una franja diferent continua revisable. El PDF només usa números/IATA explícits, sense inventar aeroports a partir de noms de ciutat.

**Comparació i decisions:** classificació de visites noves, sense canvis, modificacions i coincidències ambigües; abans/després de nom, dates/hores, zona i contingut. Els conflictes reals segueixen separats al motor únic. Conservar o acceptar cada modificació només altera l’esborrany. Discrepància amb el diagnòstic inicial de la issue: RIG-03B ja té `commit_itinerary_reconciliation`, versions/CAS, actualització atòmica i idempotència; s’ha reutilitzat, no creat un segon writer. Reimportar una visita igual es conserva, les coincidències dubtoses no s’afegeixen silenciosament.

**Recomanacions:** prioritzen passejos/parcs flexibles, mateix dia i menor desplaçament horari; mantenen durades i activitats, respecten reserves/entrades/transports i tornen a avaluar tot el planning. Motiu, confiança baixa/mitjana, alternatives, editar/acceptar/ignorar i confirmació final separada. Durades incompletes provoquen recomanació de verificació, no una hora inventada. Si falten trajectes/obertures verificats, les franges són orientatives i la viabilitat continua pendent. No hi ha nou proveïdor ni crides IA; consentiment i represa d’esborranys existents preservats.

**Proves:** suite local 911/911, build/paritat; nou flux real de selecció PDF/consentiment/anàlisi/revisió/confirmació amb dades sintètiques i clics Chromium/WebKit 390×844. AY1020/AY1653, aeroports absents, vols diferents coincidents, rutes ambigües, zones, reimportació, abans/després, museu/parc, falta de dades, acceptació/edició/cancel·lació i cap escriptura abans de confirmar. CI executa la nova regressió als dos motors. Regressió #200 actualitzada per exigir identitat explícita, no igualtat de títol; selector de la prova flaix acotat per distingir les noves alternatives. Marcador de branca `pwa-pdf-reconciliation-208`, cache v49.

**Límits/relleu:** no és un optimitzador global ni una cerca d’horaris d’obertura; màxims i proveïdor de rutes existents. Les activitats existents no seleccionades per actualitzar es mantenen protegides; una recomanació no les reprograma per darrere. Londres conserva el camí històric separat, Eivissa el contracte genèric. Sense migracions, Edge, Freya Proves, dades de producció, merge ni desplegament. Canvis locals aliens preservats. Següent pas: revisar PR/CI al SHA final i autoritzar publicació abans de validar físicament Riga–Tallinn a l’iPhone. Els pendents A2/A3 del roadmap es mantenen.

---

## PR #207 · Vols amb aeroports incomplets (2/11/2026) — BRANCA, NO PUBLICAT

[PR #207](https://github.com/ebarlabe-art/freya-travel/pull/207), mateixa branca `fix/flight-identity-missing-airports-207`, checkout `/private/tmp/freya-flight207`, base `main` `70a8521`. La PR inicial només connectava el resolutor al mòdul de domini; `index.html` encara duplicava l’agrupador i el PDF multitrajecte sempre inseria files noves. Integració completada al render real i al desament real d’importació de reserves PDF; el formulari d’un vol identificable amb document reutilitza el mateix writer. No s’ha modificat el motor d’importació d’itineraris RIG.

Un trajecte visual pot agrupar bitllets individuals amb aeroports absents només quan el mateix viatge té una ruta completa única amb número i instant de sortida iguals. Números amb espais/guions i codis amb majúscules/espais normalitzats. Ambigüitat, altre viatge o altre instant no permeten inferència. La projecció no modifica les files originals.

El mateix document/trajecte/passatge reutilitza el seu bitllet; documents o passatgers diferents conserven files i vincles individuals. Identificadors deterministes i inserció amb `ignoreDuplicates` permeten reintentar una fallada parcial sense sobreescriure reserves ni duplicar files. Cada tram associa només els seus passatgers, no la unió de tots els noms del PDF. Es preserven documents originals, targetes d’embarcament i equipatge. Les discrepàncies en bitllets ja importats exigeixen revisió; no s’hi aplica una correcció silenciosa.

Proves: 904/904 tests locals, build/paritat; clics reals Chromium/WebKit 390×844 des del selector de PDF existent, lectura de l’Edge simulada amb contracte real, aplicació, retorn AY1020/AY1653, reimportació, fallada de vinculació i reintent, dues targetes i tots els documents/persones conservats. Dades sintètiques exclusivament. CI inclou aquest flux en tots dos motors. Marcador de branca `pwa-flight-identity-207`, cache v48; no acredita publicació.

Límits: no reconcilia ni elimina duplicats històrics de la BD; només agrupa la vista i evita repetir la mateixa importació. Documents diferents es conserven com a bitllets individuals. Les escriptures de vols/vincles/passagers no són una transacció nova: una fallada parcial queda visible i el reintent és estable. Sense hora/zona/número verificables no s’inventa identitat. Cap migració, Edge desplegada, producció consultada/modificada o Freya Proves. Següent pas: revisar CI al SHA final, autoritzar merge/publicació si escau i validar físicament els vols de retorn. Preservats els canvis locals aliens del checkout principal.

---

## P0 · Represa de la revisió de PDF (1/11/2026) — BRANCA, NO PUBLICADA

Branca `codex/import-draft-resume-20261101`, basada en la PR #200 fusionada. Quan una revisió no confirmada té proposta i conciliació carregades, «Pausa i desa» desa xifrades amb AES-GCM les dades de l'esborrany i, si cal, els bytes del PDF temporal en IndexedDB al **mateix dispositiu**. La clau no exportable és local. Caducitat: 24 h; 10 MB màxim de fitxer i 3 MB d'estat. No es creen documents remots ni es toca el planning. Al tornar a Itinerari es mostra «Reprèn la revisió del PDF» i en obrir es revalida la versió del planning per RLS abans de permetre confirmar. Si ha canviat, se'n descarten les decisions, no la lectura del PDF, per tornar a comparar. Les confirmacions RPC que ja estaven en curs conserven el contracte anterior de recuperació idempotent.

«Descarta la revisió» elimina la còpia del dispositiu; el tancament de sessió també neteja els esborranys de l'usuari. En completar una importació, s'esborra l'esborrany. La restauració no és entre dispositius, ni recupera retroactivament revisions tancades abans d'aquesta versió. No és un secret lligat a biometria ni un disc remot: cal protegir el dispositiu.

**Acceptació:** proves iPhone-sintètiques Chromium/WebKit, sincronització index/404, cap write fins confirmació, cap reimportació involuntària, importació a viatge buit sense regressió. No fusionar ni desplegar sense CI i revisió.

---

## Seguiment P0 · Riga: duplicat aparent del vol i revisió recuperable (1/11/2026) — BRANCA, NO PUBLICAT

Branca `codex/riga-conflict-review-20261101` basada en `main` després de les PR #197 i #199 fusionades. Canvi acotat, sense publicació ni modificació de dades reals.

- El motor RIG-04 no marca com a solapament dues projeccions de vols amb tipus, títol/trajecte, dia, fus, inici i final exactament iguals. No les elimina ni les fusiona: qualsevol altra combinació continua sotmesa al detector. Es preserven els conflictes verificats del museu i del parc, les reserves protegides i la confirmació explícita.
- A la vista d'importació del PDF, un botó permet tornar a les targetes flaix de coincidències ja decidides; només reinicia aquelles decisions del mateix esborrany, sense escriptures. Les decisions automàtiques exactes no es reobren. Aquest botó no permet recuperar una importació ja tancada ni substitueix la reimportació després de recarregar; la persistència temporal del PDF continuaria requerint un contracte propi de seguretat i caducitat.
- Les recomanacions eviten concatenar missatges de diagnòstic i mostren un motiu curt basat en el mateix conflicte verificat.
- Regressions afegides per vols idèntics/distints, reobertura sense modificar registres existents i clic tàctil dins de l'escenari Chromium/WebKit existent. Les proves i CI s'han de validar abans de fusionar.

**Següent acció:** revisar la PR i la CI; després, només amb autorització, publicar i comprovar al mateix iPhone/PWA l'avís BCN–RIX, el solapament del museu i la revisió de coincidències. No canviar hores ni reserves del viatge real automàticament.

---

## P0 · Conflictes horaris visibles #198 (1/11/2026) — BRANCA, NO PUBLICAT

Base `main` `e0814fa` (PR #197 fusionada). La usuària confirma validació física de les pantalles de coincidències a l’iPhone; no es modifica aquesta interfície. La secció #196 següent és el relleu històric, no l’estat actual.

[PR #199 en esborrany](https://github.com/ebarlabe-art/freya-travel/pull/199). Branca `codex/verified-conflicts-198`, checkout `/private/tmp/freya-import198`. Causa: RIG-04 ja detectava incompatibilitats, però la confirmació no exigia revisar-les; l’agenda podia deixar l’avís dins una fitxa. Adaptador petit sobre el motor existent: flaix automàtic de conflictes després de les coincidències, hores i explicació, primera proposta segura del motor i revisió explícita. «Ho he revisat; mantinc el conflicte» permet continuar sense bloqueig impossible, però el resum i la confirmació final indiquen que NO s’ha resolt. Canvis a hores/versions afectades invaliden la revisió. El guard s’executa abans i després de confirmar, abans de pujar documents o fer la RPC; reintents d’una operació ja confirmada conserven la idempotència. No hi ha desament en revisar o acceptar una proposta.

Planning general: resum automàtic, accés directe a les activitats i distintius visibles, sense obrir fitxes ni modificar dades. Es reutilitza `assessCombinedItinerary`; les incerteses de durada, ubicació, trajecte o obertura no es converteixen en alarmes verificades. Les dades incompletes continuen sent incompletes; no es garanteix viabilitat. Les pantalles de coincidències i la via ràpida de viatge buit es preserven.

Validació: 884 tests locals, build/paritat, clics Chromium/WebKit 390×844: bloqueig, revisió explícita, invalidació mentre la confirmació és oberta, resolució només a l’esborrany, cancel·lació, reserves protegides, agenda amb avisos i zero writes. Captures sintètiques a `docs/screenshots/verified-conflicts-198/`; no s’ha utilitzat el PDF real. Marcador de branca `pwa-verified-conflicts-198`, cache v47. Cap migració, Edge Function ni nova dependència; cap canvi remot o a Freya Proves.

**Següent acció:** revisar PR en esborrany, captures i CI; només amb autorització publicar i validar físicament el conflicte del museu. Després reprendre A2/A3 del roadmap canònic, sense ampliar aquest flux. Canvis locals aliens al checkout principal preservats.

---

## P0 · Pantalles flaix #196 (1/11/2026) — BRANCA, NO PUBLICAT

Base `main` `7dae9a552b4ffe4142985ee378c14d3625bc3d4a`: PR #195 fusionada (verificat a GitHub). La secció #194 següent conserva el relleu històric. La prova física comunicada a #196 continuava mostrant massa decisions i diagnòstics; no es dona aquella experiència per validada.

[PR #197 en esborrany](https://github.com/ebarlabe-art/freya-travel/pull/197). Branca `codex/import-flash-review-196`, checkout `/private/tmp/freya-import196`. Intervenció acotada al frontend: adaptador dels comparadors i del motor RIG-04 existents, sense motor nou, migracions, Edge ni crides addicionals d’IA. Només les coincidències requereixen targeta; les noves amb dades vàlides passen al planning. Dues alternatives, context dels dies, recomanació conservadora, ajornament i desfer. Les reserves protegides no es mouen. Les equivalències amb múltiples candidats exigeixen selecció explícita. Resum final amb les dues seccions demanades; incertesa i eines tècniques als detalls avançats. El writer atòmic i la confirmació final segueixen vigents.

Proves sintètiques: 879/879 tests, build i paritat correctes; set proves noves de domini; flux tàctil Chromium/WebKit 390×844 i WebKit iPad amb viatge buit, coincidències, falta d’evidència, reserva fixa, ajornament, desfer, conflicte confirmat i cancel·lació sense escriptures. Es conserven les regressions de planning, rutes i concurrència. Captures a `docs/screenshots/import-flash-196/`. Marcador de branca `pwa-import-flash-review-196`, cache v46; no acredita desplegament públic.

**Límits i relleu:** no equivalències universals ni dades inventades de durada/obertura. Sense evidència suficient no es recomana una data ni es garanteix viabilitat. La prova física amb el PDF real Riga/Tallinn continua pendent després d’una futura autorització de publicació. Revisar PR en esborrany, captures i CI. Si falla aquest últim intent acotat, aparcar la integració d’itineraris existents i reprendre A2/A3; no obrir una nova fase d’aquest flux. Cap dada de producció consultada/modificada; canvis locals aliens preservats.

---

## P0 · Flux únic d'importació PDF #194 (1/11/2026) — EN BRANCA

Base remota verificada: `main` `c48386bb35a9d793e84a4f7b30380b3061738d62`, PR #193 fusionada. Això actualitza l'estat històric «BRANCA, NO PUBLICAT» de la secció següent: aquella secció descriu la revisió anterior, no l'estat actual de GitHub. No s'ha verificat de nou el desplegament públic en aquesta tasca.

[PR #195 en esborrany](https://github.com/ebarlabe-art/freya-travel/pull/195). Branca `codex/unified-pdf-import-194`, checkout `/private/tmp/freya-import194`. Es reutilitzen els comparadors, RIG-03B i RIG-04: preparació automàtica després de l'extracció, lectura de versions/proteccions, decisions segures, anàlisi de conflictes i primer lot de trajectes; revisió centrada en excepcions. Noms compostos amb punts compartits es detecten conservadorament; només equivalències completes amb dades operatives iguals es conserven automàticament. Notes, hores, dies i candidats ambigus no es descarten. No s'ha consultat ni modificat cap itinerari real.

**Discrepància corregida:** l'Edge només admetia documents desats i el selector pujava el PDF abans d'analitzar-lo. Seguint el requisit estricte de #194, la branca afegeix una entrada temporal amb JWT/RLS, límit de 10 MB, validació de bytes i cap persistència prèvia. El document nou es conserva només després de confirmar; després s'utilitza el writer atòmic existent. L'entrada `document_id` tradicional segueix compatible. Cal desplegar aquesta Edge abans del frontend, només amb autorització futura.

Proves: 872/872 unitàries, build/paritat, flux tàctil Chromium/WebKit 390×844 i WebKit iPad; fixture 25 propostes/13 visites: 11 coincidències segures, 12 noves i 2 excepcions. PDF temporal amb cancel·lació sense cap escriptura i confirmació simulada amb una pujada/un document, rebuig de la primera RPC per canvi concurrent i nova confirmació sense duplicar el document. SQL sintètic amb RLS, atomicitat i idempotència; PWA cache v45 i arrencada offline. No són una reconstrucció del PDF real Riga/Tallinn. La CI s'ha de comprovar al SHA de la PR; validació física pendent després d'una publicació autoritzada.

Límits: àlies acotats, equivalències parcials revisables, horaris d'obertura sense font verificable i durades absents continuen pendents; primer lot de 20 trajectes, reintents explícits per evitar bucles/costos. El PDF temporal es perd si es tanca/recarrega abans de confirmar, tal com s'explica a la UI. Storage i la transacció SQL no són una única transacció: després de confirmar, una fallada pot deixar el document conservat sense activitats; no es declara èxit i la conciliació conserva la recuperació/idempotència existent. No s'elimina el document com a compensació.

Roadmap canònic v1.3: #194 és bloqueig temporal d'A2; després reprendre A2/A3, DURANT/offline i Records. Marcadors de branca: `pwa-unified-pdf-import-194`, cache v45. Cap migració, merge o desplegament executat. Següent acció: revisar la PR en esborrany i CI; només amb autorització desplegar `import-itinerary` mantenint JWT/secrets, publicar el frontend i fer la prova física de Riga/Tallinn sense guardar fins a revisar les excepcions.

---

## RIG-04 · Conciliació i viabilitat (29/10/2026) — BRANCA, NO PUBLICAT

Base `main` `674fd37` (PR #191), branca `codex/rig04-intelligent-planning`. [PR #193](https://github.com/ebarlabe-art/freya-travel/pull/193), mantinguda en esborrany després de la revisió funcional. Auditoria, pla executat, contractes i límits: [RIG-04](rig04-planning.md). Es reutilitzen comparador, decisions, writer atòmic, projecció del planning i motor de rutes. Novetats: identitats multilingües conservadores, planning combinat en memòria, solapaments/marges/pendents i propostes revisables d'hora, ordre o dia. Acceptar canvia només l'esborrany; el desament continua requerint confirmació explícita.

Edge `itinerary-route` ampliada amb entrada d'esborrany de només lectura, mateix JWT/RLS/proveïdor. **Cap migració nova, cap desplegament ni modificació de producció.** El marcador de branca és `pwa-itinerary-planning-rig04`, no una versió pública acreditada. Fonts d'obertura verificables encara no connectades; durades absents continuen pendents. Àlies acotats a sis llocs de Riga/Bolonya, no equivalència universal. Consultes de conciliació a peu; altres modes i trams interns de l'agenda es preserven.

Revisió funcional completada: pendents explícits de durada/ubicació/transport, cache amb verificació comuna, progressió de lots de més de 20 trams i detalls avançats plegats. 866/866 proves locals; flux real de botons des de la selecció del PDF sintètic fins a confirmació cancel·lada en Chromium/WebKit/iPad, sense escriptures. Proves sintètiques de domini/HTTP i flux tàctil Chromium/WebKit; el resultat definitiu de CI s'ha de llegir al SHA final de la PR. Següent pas: revisar codi, informe i límits; no fusionar ni desplegar sense autorització expressa. No s'ha fet servir Freya PROVES ni dades reals dels viatges.

---

## RIG-03B · Historial de migracions entre GitHub i Supabase (29/10/2026)

La migració de RIG-03B s'ha aplicat a Supabase públic amb `apply_migration`, que ha registrat la versió **20261029172805**. El fitxer de definicions original `20261029141108_itinerary_reconciliation_atomic.sql` segueix al repositori, ara **reaplicable** (`CREATE OR REPLACE FUNCTION`, `CREATE TABLE IF NOT EXISTS`) si el gestor de migracions el troba pendent. Perquè els dos historials mantinguin la mateixa versió registrada, `20261029172805_itinerary_reconciliation_atomic.sql` és un **checkpoint de contracte** que verifica l'existència de les RPC. Així, una base nova aplica les definicions al primer fitxer i verifica al segon; la producció, que ja té la versió del segon fitxer, pot aplicar el primer sense col·lisions ni canvis de dades. No hi ha dues migracions que recreïn funcions incompatibles.

Comprovació postaplicació: 13 activitats, 12 recordatoris, 0 comprovants escrits, RPC llegir/desar disponibles a authenticated, no disponibles a anon, implementació privilegiada al esquema privat amb RLS. Encara cal la validació web/iPhone després de fusionar la PR. Cap activitat de Riga no es modifica fins a la confirmació explícita de la usuària.

---

## RIG-03B · Precisió de l'hora i activitats condicionals (29/10/2026) — CORRECCIÓ A BRANCA

Revisió posterior al QA de la [PR #190](https://github.com/ebarlabe-art/freya-travel/pull/190): s'ha detectat que el PDF real conté «(orientatiu)», «(a confirmar)», «pendent de reserva» i activitats condicionals a la neu. No s'han de convertir en instants confirmats amb un recordatori fix.

A la mateixa branca `codex/rig03b-atomic-review`, sense desplegar, `domain/import-itinerary-reconciliation-ui.mjs` classifica per **evidència del títol/notes** les hores orientatives i les propostes opcionals; les que inclouen hora es converteixen a `timing_kind='approximate'`, amb dia i hora **locals** que es mostren al planning però no generen recordatoris `itinerary_exact`. Activitats opcionals com huskies o soft-luge tenen `is_optional=true`, mentre que una sortida només «orientativa» no es fa opcional per defecte. El SQL **ja no rebutja** les hores aproximades i les actualitzacions mai no fan passar `is_optional` de true a false silenciosament. La vista explica la condició d'horari aproximat. Els horaris confirmats continuen `exact`.

Proves afegides a `scripts/itinerary-reconciliation-ui.test.mjs`, `scripts/test-itinerary-reconciliation-db.mjs` i `scripts/check-itinerary-reconciliation-browser.mjs`: 27/12 08:30 orientatiu, 27/12 12:00 bobsleigh pendent de reserva i 30/12 10:30 huskies segons la neu; regressió de la confirmació real, UPDATE vs INSERT, avisos precisos desactivats i WebKit/Chromium. Procediment detallat a `docs/rig03b-reconciliation.md`. En temps de redacció, les noves proves CI s'han de verificar al SHA final; no donar per fet ni fusionar si falta alguna prova.

**Estat de publicació autoritzada (29/10):** el SQL de RIG-03B **ja s'ha aplicat a Supabase pública** amb versió registrada `20261029172805`; les RPC estan actives, amb `EXECUTE` per authenticated i sense accés anon. La PR #190 continua en esborrany fins que la CI definitiva passi i es fusioni. Les 13 activitats, els 12 recordatoris i els hotels/vols continuen intactes. No s'ha usat Freya PROVES.

---

## RIG-03B · Revisió i desament atòmic (29/10/2026) — IMPLEMENTAT A BRANCA, NO APLICAT

Continuació de la PR #189 (`d458c04d34fb3c93fca9fb559515ab2ac7006c8a`) segons les instruccions actualitzades de [#132](https://github.com/ebarlabe-art/freya-travel/issues/132#issuecomment-6496744730) i el [contracte de privilegis](https://github.com/ebarlabe-art/freya-travel/issues/132#issuecomment-6496780366). Branca `codex/rig03b-atomic-review`, [PR #190](https://github.com/ebarlabe-art/freya-travel/pull/190) en esborrany; la PR funcional inclou la base #189 perquè la CI existent s'activa sobre `main`. La implementació original era de branca; després d'autorització expressa, s'ha aplicat **només la migració de les RPC** a la base de dades pública, verificada sense desar cap activitat. La publicació web continua pendent de la fusió i CI. Cap ús de Freya PROVES.

- **UI:** reutilitza `planItineraryReconciliation` dins la revisió real del PDF. Decisions conservar/actualitzar/afegir/ignorar per candidata, target explícit, versions completes, retirada explícita de plans antics (cancel·lació sense esborrat), resum i confirmació. Manté el writer add-only existent per al flux sense conciliació.
- **SQL:** migració additiva `20261029141108_itinerary_reconciliation_atomic.sql`, escrita i provada localment; **aplicada a la base pública sota la versió `20261029172805` després d'autorització**. RPC públiques invoker amb implementació privada definer acotada, `search_path` buit, membres verificats i cap privilegi general nou sobre recordatoris. Bloqueja el viatge i totes les files manuals, valida IDs + `updated_at` del conjunt complet, comprova document/viatge, límits i fusos. Preserva identitat, autoria, progrés i notes dels plans actualitzats. Fotos, progrés o plans fixos impedeixen actualització/retirada. Sincronitza només els recordatoris manuals afectats en la mateixa transacció.
- **Recuperació:** comprovant idempotent i snapshots privats abans del canvi; una resposta perduda reenvia exactament la mateixa operació. El comprovant confirmat pendent queda a `sessionStorage`, separat per usuari/viatge, fins confirmar el resultat. Sobreviu una recàrrega de la mateixa pestanya; no és un arxiu permanent ni garanteix recuperació si Safari elimina tota la sessió. No desa silenciosament una revisió sense confirmació.
- **Evidència:** fixtures sintètics de 13 plans, 25 candidates i 12 avisos; proves PostgreSQL de permisos, rollback, idempotència, proteccions, dos membres simultanis i recuperació de retirada. Clics tàctils Chromium/WebKit a 390 × 844: decisions, bloqueig pendent, cancel·lació, offline, resposta incerta, recàrrega i conflicte. Inventari de proves i procediment: [RIG-03B](rig03b-reconciliation.md).
- **Límits:** el recompte de vincles representa els contractes actuals auditats: FK de fotos i plans fixos; una nova relació futura requereix ampliar la protecció. No hi ha RPC pública de rollback. Les visites retirades es conserven com a cancel·lades i no generen avisos actius. No es resolen coordenades ni es fan reserves automàtiques. La validació física de la PWA i qualsevol prova amb el viatge real queden pendents d'autorització.

**Relleu exacte:** revisar PR funcional i CI; validar la UI sintètica; només amb autorització aplicar la migració additiva abans del frontend. No cal desplegar cap Edge Function per RIG-03B. La fase següent és una revisió supervisada del PDF real, sense desament fins que la usuària confirmi el resum. La secció RIG-03A següent descriu la base històrica, no l'estat final de RIG-03B.

---

## RIG-03 · Conciliació segura de l'itinerari existent (29/10/2026) — BRANCA, NO PUBLICAT

**Petició després de #187/#188 (PDF 25 candidates, 13 plans provisionals, 12 avisos derivats):** des de l'app real, comparació d'una proposta PDF amb plans actuals per decidir explícitament **conservar, moure/actualitzar, afegir o retirar**. Un PDF d'un viatge existent no ha de duplicar monuments canviats de dia ni esborrar automàticament altres peces.

**Auditoria tècnica live (lectura):** `trip_itinerary_items` té identificadors UUID, `updated_at`, status i horaris amb constraints; `trip_photo_metadata` pot apuntar als plans; `trip_reminders` té 12 avisos `source_kind=itinerary_item` a Riga, sense FK a origen, i `sync_trip_reminders()` els regenera/inhabilita segons les fonts. `index.html` actual només fa `upsert` de noves files; `import-itinerary-review.mjs` dona matches orientatius, però no ofereix operació d'actualitzar/retirar. Cal operació transaccional segura per evitar dues escriptures parcials.

**Base preparada a branca `feat/riga-itinerary-reconcile-review-20261029`:** `domain/import-itinerary-reconciliation.mjs` és un contracte de *previsualització pur i immutable*: cada candidata comença com a «revisar», els elements antics queden preservats per defecte, l'usuari pot triar `add/update/skip`, els `retireExistingIds` han de ser explícits; no es permet actualitzar/retirar visites completades, fotografiades o amb vincles, repetir el target o afegir un monument amb possible duplicat. El contracte conserva `expected_existing` amb ID + `updated_at` per fer comprovació de concurrència en el backend. Tests a `scripts/riga-itinerary-reconciliation.test.mjs`. **No hi ha UI de desament ni SQL ni alteració de producció en aquesta branca.**

**Per completar, ideal per a Codex:** llegir `AGENTS.md`; connectar aquest planner a la previsualització mòbil existent, amb target IDs i versions reals del servidor; implementar un únic commit atòmic sota JWT/RLS (preferentment RPC SECURITY INVOKER), validar davant de canvis concurrents, protegir vols/allotjaments/activitats/fitxers i sincronitzar recordatoris del viatge sense reactivar fets; bloquejar planificacions incompletes o condicionals no reservades; provar reimport del mateix PDF, cancel·lació, doble clic, pèrdua de connexió i WebKit iPhone. Vegeu issue canònic #132 i la PR específica d'aquesta branca.

**Gate:** no fer merge, publicació, migració ni executar canvis sobre les 13 files reals sense CI i proves sobre dades sintètiques. L'operació d'usuari final ha de ser explícita i reversible tant com sigui possible.

---

## RIGA-PDF-01 · Importació real de Riga/Tallinn (29/10/2026) — EN BRANCA, NO PUBLICAT

**Evidència física:** la usuària importa el PDF «Riga_Tallinn_Itinerari_Nadal_2026_2027_Per_Importar_Freya.pdf» des de la PWA pública i obre la previsualització. Les fitxes mostren títols tallats («segons la reserva del») o la cadena literal `| Lloc: ...` dins del títol, amb avisos i línies sense convertir. A l'agenda antiga continuen els 13 plans manuals sense ubicacions (també la Catedral de Riga), i la pantalla de rutes indica que no té un lloc/adreça verificat. A 29/10 la base de producció consultada **només en lectura** continua amb 13 plans, 0 nous i 0 amb ubicació; no s'ha confirmat la importació.

**Causa observada:** `clockRows` de `domain/import-itinerary-text-extractor.mjs` no recompon els continuadors de cel·la textual després d'alguns salts de línia del PDF, i `makeCandidate` considera `| Lloc:` com a part del títol. Un model/transcriptor que lliura `| Lloc` ja enganxat al títol també requereix una normalització de seguretat en `domain/import-itinerary-proposal.mjs`. La comprovació de duplicats només detecta títols iguals o truncats amb dia/hora compatible; moure la catedral del 27 al 28 pot deixar la visita duplicada.

**Primera correcció acotada:** branca `fix/riga-pdf-import-structured-review-20261029`. Reuneix continuacions únicament quan hi ha una evidència local de línia/cel·la inacabada, separa `| Lloc:` del títol en extractor i normalitzador, manté evidència i avisos per revisar, i marca coincidències de monuments inequívocs reprogramats encara que canviïn de dia/horari. La revisió i el writer no fusionen ni trepitgen activitats existents: si hi ha potencial duplicat, es desmarca o es bloqueja el desament. Regressions sintètiques `scripts/riga-pdf-import-regression.test.mjs` sobre exemples textuals del PDF real. Paritat de `index.html`/`404.html`.

**Límits molt importants:** aquesta primera PR no fa substitució transaccional de les 13 activitats i els 12 recordatoris existents; cal una UX explícita d'actualitzar/substituir aprovada per la usuària abans d'eliminar res. La correcció del codi compartit del parser **requereix desplegar novament l'Edge Function `import-itinerary`** perquè el backend de producció la utilitzi; fusionar frontend no és equivalent a desplegar Edge. Les ubicacions ja desades com a «pendents» continuen requerint el tractament separat de #140; no escriure coordenades inventades. No utilitzar FREYA PROVES. `main` i producció queden intactes fins revisar CI, compatibilitat i autoritzar publicació.

**Propera acció:** CI de la PR i prova en un PDF sintètic i amb la PWA real; després dissenyar substitució explícita segura i desplegament Edge + frontend de forma coordinada. Incidències canòniques [#132](https://github.com/ebarlabe-art/freya-travel/issues/132) (PDF i coherència) i [#140](https://github.com/ebarlabe-art/freya-travel/issues/140) (ubicacions/rutes). No crear roadmap paral·lel.

---

## BOL-01 · Continuïtat de pantalla a iPhone/PWA (27/10/2026) — EN BRANCA, NO PUBLICAT

**Petició real (Bolonya):** anar a una altra app o bloquejar l'iPhone i tornar a Freya sense perdre el dia de l'itinerari, el document/targeta d'embarcament o l'editor d'àlbum. L'inici complet voluntari ha de continuar a Home, sense tancar sessió. Distinció important: iOS pot destruir una PWA en segon pla, i no hi ha una detecció fiable de «tancament voluntari» versus expulsió de memòria; aquest primer canvi **no** resol una arrencada nova després d'aquest cas.

**Diagnòstic de codi a main `c2467469`:** `onAuthStateChange` cridava `renderSession(next)` per tots els esdeveniments d'autenticació. `renderSession` ocultava la vista, cridava `refreshTrips` i `selectTrip`; aquests fan `clearTripScopedState`, inclòs `closeDocumentViewer`, i poden tornar al Home en lloc de respectar la vista viva. Un refresc de token del mateix compte no és una navegació.

**Correcció acotada:** branca `fix/bol01-live-screen-continuity-20261027`. Per un compte idèntic, sessió autenticada en viu i pantalla de viatge visible, `renderSession` actualitza només sessió/correu; no reseteja viatge, scroll, dia, visor de documents ni àlbum. Inicis en fred, logout, canvi de compte, recuperació de contrasenya i transició des de sessió offline continuen amb el camí anterior. Codi principal a `index.html` i còpia generada `404.html`; test nou `scripts/bol01-live-screen-continuity.test.mjs`.

**Límits i gate:** s'han preparat tests automàtics, però CI i proves físiques a iPhone encara s'han de verificar. Provar (1) itinerari/dia després de canviar d'app i bloquejar, (2) visor d'entrada/QR o targeta d'embarcament amb URL vigent i offline preparat, (3) editor d'àlbum i procés en curs, (4) token refresh/revalidació, (5) inici nou a Home i logout, (6) autorització canviada/sessió offline, (7) suspensió llarga o expulsió de memòria — classificar aquest últim com a subcas separat si persisteix. No s'han tocat dades de producció, migracions ni Edge; no fer merge ni desplegament sense validació i autorització.

**Següent acció:** revisar la PR i CI, validar amb iPhone/PWA real i decidir si cal una segona peça per a restauració després de destrucció del procés, sense confondre-la amb un tancament voluntari.

---

## Seguiment públic de guia cultural a iPhone (després de #178)

La PR #178 està **fusionada** a `main` `3068a21`; el seu text anterior en aquest inventari es conserva com a tall històric i ja no indica l’estat vigent. S’han verificat en lectura el mòdul públic i l’Edge v1. L’incident de Safari mostra cerca 200 i generació 503 (22/10, 16:43:50 UTC); el servidor antic no permet recuperar la fase ni el cos exacte. La UI perdia el JSON de `FunctionsHttpError` i deixava l’estat fora de la zona visible.

PR específica en esborrany [#179](https://github.com/ebarlabe-art/freya-travel/pull/179), branca `fix/cultural-guide-automatic-iphone`: preparació automàtica per identitat inequívoca, confirmació en ambigüitats, lectura abans de veu, estat/error sempre visibles, peticions limitades i diagnòstic per fase. Preserva revisió humana, cache/RLS/CAS i dades existents; no requereix migració. Proves sintètiques de l’activitat composta, HTTP 503 i xarxa amb client Functions real, més regressions, a Chromium i WebKit. [Diagnòstic, límits, proves i relleu](cultural-guide-iphone-followup.md). **Canvi només en branca/PR; no desplegat ni fusionat.** Sense FREYA PROVES ni escriptures remotes. Següent acció: revisar PR i validar físicament a iPhone abans d’autoritzar desplegament Edge → frontend.

## Relleu de la tasca #167 (22/10/2026)

Base actual d’implementació: `main` `aa30462`, que incorpora la projecció compartida Itinerari/Activitats de la **PR #177 fusionada**. El tall d’auditoria anterior que segueix es conserva com a evidència històrica; les seves referències a branques/PR pendents no descriuen aquest nou tall.

La PR independent [#178](https://github.com/ebarlabe-art/freya-travel/pull/178) continua en esborrany. La incidència CI `39805961858` s’ha identificat als logs com a descàrregues APT lentes del mirall Azure; correcció amb jobs Chromium/WebKit obligatoris independents, timeouts i diagnòstic documentada a `cultural-guide-167.md`.

La branca `feat/167-universal-cultural-guide` implementa la guia cultural per lloc identificat, edició i desament amb concurrència, consulta offline i audioguia amb el motor de Londres. Reutilitza la projecció #177, el carregador de mòduls, el cache per usuari/viatge i la navegació existent. La PR #169 s’ha revisat: se’n reutilitza l’enfocament TTS; no s’incorpora la narració de dies ni es fusiona la PR. El codi base conté **13** fitxes de Londres, tot i que la issue esmentava 12.

**Estat: codi i migració escrits en branca; desplegament i validació física pendents.** Cap migració aplicada, Edge desplegada, frontend publicat ni dada de producció modificada per aquesta tasca. Sense FREYA PROVES. La generació amb fonts reals i l’ús físic a iPhone encara no queden acreditats per les proves sintètiques. Detalls, resultats, límits, reconciliació amb #169 i instruccions de prova local a [cultural-guide-167.md](cultural-guide-167.md). La prioritat #167 prové de la petició explícita de l’usuari; no reordena el roadmap.

## 1. Com interpretar l'estat

- **IMPLEMENTADA:** hi ha codi del comportament indicat a la base auditada. No significa que tot el bloc estigui FET segons el roadmap.
- **PARCIAL:** existeix base/flux, però manca part del contracte o de la validació necessària per tancar-lo.
- **PENDENT:** requisit identificat sense flux complet localitzat a `main`. No pressuposa impossibilitat ni cancel·lació.
- **NO VERIFICADA:** manca la font o l'evidència per decidir. Una idea citada en una memòria anterior es conserva amb aquesta etiqueta.
- **Futur** és horitzó/prioritat, no una cinquena prova d'implementació.

Separem sempre **codi**, **proves executades**, **migració escrita**, **migració aplicada**, **Edge desplegada**, **frontend publicat** i **ús físic**. Els tests amb fixtures no acrediten ni el proveïdor real ni un iPhone. Una PR oberta tampoc acredita incorporació a `main`.

## 2. Fonts consultades i límits de recuperació

| Font accessible | Abast i traçabilitat |
| --- | --- |
| [AGENTS.md](../AGENTS.md), [inventari anterior](https://github.com/ebarlabe-art/freya-travel/blob/4846b3e4cdbdf1a65bb1233e0c5f8903f69ae0d9/docs/PROJECT-INVENTORY.md) | Contracte i decisions preservades per #174. L'inventari anterior és una font secundària, no prova d'accés a les converses que esmenta. |
| Roadmap v1.0, v1.1 i v1.2 a Git | `37fc806` (1/10), `44cf68c` (7/10), `e7d8b38` (8/10); comparació del mateix fitxer. TB-09 es tanca entre versions; s'afegeixen Records, importació/coherència PDF i gates offline. |
| Historial complet de Git disponible des de `da0b119` (29/7) | Revisats historial de documentació, commits de Londres, universalització, notificacions, Builder, Fotos i ALB; cerca de noms de roadmaps/auditories a totes les refs locals. Només es localitza el roadmap canònic com a document de roadmap versionat; no els presumptes MVP/V2/V3/V4 externs. |
| [README](../README.md), [PROJECT_STATUS](../PROJECT_STATUS.md), [HOME-01](home-01.md) | Història de Londres i beta Bolonya. Contenen fotografies antigues de l'estat; les instruccions de publicació i les PR pendents no són totes vigents. |
| [Baselines de dades](database/travel-data-production-baseline.md) i [push](database/push-subscriptions-production-baseline.md) | Contractes històrics anteriors a les migracions; no reaplicar-los ni suposar que totes les migracions locals estan aplicades. |
| [Fotos contextuals](contextual-photos-v1.md), docs TB-01/02/03/04/04.4/04.4.2/07, [vols](tb08-flight-offers.md), [A2](import-intelligent-a2.md) | Contractes i límits de persistència, navegació, pressupost, cerca i imports. Contrastats amb `index.html`, `domain/`, migracions i tests relacionats. |
| [ALB-01](travel-book-alb01.md), [ALB-02](travel-book-alb02.md), [ALB-03](travel-book-alb03.md), [ALB-04](travel-book-alb04.md), [runtime](travel-book-runtime-loading.md) | Preservació, model editorial, ingestió i editor. Les PR posteriors i el codi completen/superen alguns textos d'estat d'aquests documents. |
| [Rutes](P0B_ITINERARY_ROUTES.md), [punts ordenats](ordered-activity-points.txt), [revisió import](v27-import-review-followup.txt), docs v27, [bootstrap](PWA_BOOTSTRAP.md) | Distinció entre ubicació suggerida/confirmada, ruta real, estimació, compatibilitat i preparació/publicació. |
| GitHub: PR obertes i històriques fins a #174 | Consultes de totes les PR per franges de data (primeres anteriors al 2/10, 2/10 i les 100 més recents), més consulta independent `is:open`: **11 obertes abans d'aquesta auditoria**. Revisats títols/cossos i contrast de les famílies funcionals amb Git; discussions de #87/#89/#98/#169/#173/#174 retornades buides. No s'infereixen acords orals. |
| Issues [#116](https://github.com/ebarlabe-art/freya-travel/issues/116), [#118](https://github.com/ebarlabe-art/freya-travel/issues/118), [#125](https://github.com/ebarlabe-art/freya-travel/issues/125), #128/#132/#135/#140, [#166](https://github.com/ebarlabe-art/freya-travel/issues/166), [#167](https://github.com/ebarlabe-art/freya-travel/issues/167), [#168](https://github.com/ebarlabe-art/freya-travel/issues/168) | Evidència secundària d'ús i demandes de producte. Dates i recomptes són els reportats a cada tall, no lectures noves de viatges. |

**Fonts NO accessibles en aquesta sessió:** converses anteriors, fitxers de projecte «Problema d’accés a l’app.txt», «Bíblia original», roadmaps externs MVP/V2/V3/V4 i auditoria externa Londres/Eivissa. L'anterior inventari els donava per recuperats: es rectifica aquesta atribució. Es mantenen les idees citades com a memòria secundària, sense afirmar haver llegit aquells originals. Tampoc existeixen aquí les còpies privades a `/workspace/v27-production/backups` que esmenten els docs v27; la seva custòdia/recuperació no queda acreditada ara.

## 3. Verificacions d'aquesta auditoria

| Capa | Resultat verificat i límit |
| --- | --- |
| Codi | Base exacta indicada a dalt, checkout inicial net. Entrada real `index.html`; `404.html` generat. React històric no és prova del comportament actual. |
| Tests locals | **786/786 PASS** amb `node scripts/browser-runtime.mjs` i `npm test`. Un primer `npm test` sobre checkout sense preparar fallava per manca de `domain/import-proposal.js`; després de generar el runtime, cap fallada. És un requisit de preparació, no s'ha corregit codi ni afeblit tests. |
| Build local | **PASS** `npm ci --ignore-scripts --cache /tmp/freya-npm-cache` + `npm run build`; paritat `node scripts/app-entries.mjs` PASS. Primer intent d'instal·lació sense cache explícita fallava per permisos del directori npm de l'entorn; resolt usant `/tmp`. Artefactes i dependències versionades restaurats al seu estat inicial; exclosos de la PR. |
| CI base | [PR #174, run 39690376978](https://github.com/ebarlabe-art/freya-travel/actions/runs/39690376978): cinc jobs success (`a2-test-build`, `legacy-suite`, `alb02-contracts`, `alb03-contracts`, `shared-trip-contracts`). `legacy-suite` és informativa (`continue-on-error`): un workflow verd sol no bastaria; en aquest run el job també és success. |
| Frontend real | [Pages 39690391163](https://github.com/ebarlabe-art/freya-travel/actions/runs/39690391163) success per `4846b3e…`; deployment GitHub `7239326808`, estat success el 21/10 a les 23:00:35 UTC. GET públic a `https://ebarlabe-art.github.io/freya-travel/` retorna HTTP 200. Acredita publicació de frontend, no una sessió funcional autenticada. |
| Migracions/Edge/worker | S'ha revisat codi i declaracions històriques, **no** s'ha consultat catàleg remot ni inventari actual de funcions/worker. No es declara cap versió/aplicació actual verificada. No s'ha executat SQL remot, cap desplegament ni crida a IA/geocodificació/routing. |
| Navegador/SQL físics | No s'han repetit localment Playwright, SQL/concurrència, Deno/imatges ni proves a dispositiu. La CI i els informes històrics són evidència separada. Cap prova física nova d'iPhone/iPad, notificacions, offline, PDFs o col·laboració real. |

## 4. Inventari contrastat amb `main`

A la columna de proves, els fitxers `.test.mjs` formen part de les 786 proves locals; scripts de navegador/DB es citen com a cobertura existent o CI, no com a execució local nova. Per a totes les files, el frontend té l'evidència de §3; el backend i l'ús físic actuals queden sense reverificar llevat de la declaració històrica explícita.

| Funcionalitat / estat | Codi i fonts | Proves, límit i pendent | Ubicació / prioritat existent |
| --- | --- | --- | --- |
| Login/recuperació i continuïtat de sessió **IMPLEMENTADES** | `index.html`, commit `3d7988f`; roadmap B3 | `offline-v2-readonly.test.mjs`, `pwa-bootstrap.test.mjs`. Consulta amb token caducat, sortida voluntària i reconnexió amb el mateix compte acreditades físicament. | B3 P0 tancat, E |
| PWA, múltiples viatges, crear/compartir/unir-se **IMPLEMENTADA** | `create_trip_with_stops_v1`, `join_trip_v2`, `shareGenericTrip`; #124/#126/#133/#134 | `shared-trip.test.mjs`, `home-entry.test.mjs`; CI compartició/DB. No acreditar dos telèfons reals per això. | A3/B2/E |
| Home temporal, Ara/Següent i retorn **IMPLEMENTADA** | `index.html` (`renderTripsHome`, projecció Home i History API); #70/#103–105/#141 | `trip-home`, `home-entry`, `past-records-navigation`, `proposal-navigation`; cronologia local del viatge, viatges sense dates i origen de navegació. | B/E |
| Checklist universal **IMPLEMENTADA** | Migració `20260904151039_generic_trip_universal_checklist.sql`, `index.html` | `trip-home`/`offline-v2-readonly`; seccions i lectura offline existents. No equival a equipatge operatiu per segment. | ABANS/B3 |
| Documents privats i visor intern **IMPLEMENTADA**; PDF multipàgina iOS **PARCIAL** | `index.html` `showDocumentViewer`/iframe, #71; #109–112 encara obertes | Lectura local xifrada coberta per offline; no hi ha PDF.js multipàgina incorporat a `main`. No confondre importació de PDF multipàgina amb visor. | B3/E, risc d'ús real |
| Vols/allotjaments **IMPLEMENTADA** | `trip_flights`, `trip_accommodations`, documents, passatgers, zones horàries; #69 | `import-reservation`, `piece-status-ui`; contractes SQL a `supabase/tests/flight_travel_pack_rollback.sql` (no executats localment ara); boarding passes i etiquetes d'equipatge reutilitzables. Migració escrita ≠ aplicada. | ABANS/B |
| Activitats i transport local **IMPLEMENTADA** | `trip_activities`; transport conserva aquest registre canònic; #28–34 | `tb-build`, `import-proposal`, `piece-status-ui`; transport té origen/destí, hores i zones pròpies. Reserva/entrada opcionals, no defineixen què és visita. | A/B |
| Cotxe i aparcament **IMPLEMENTADA** | `trip_car_rentals`, contracte, fotos entrega/devolució; `travel_parking`, GPS/foto/reserva; #25/#26 i `a681a1d` | Cobertura pressupost/import/offline; aparcament té model històric d'un registre per viatge. RLS/estat actual i Realtime d'aparcament no acreditats aquí. | A/B |
| Estat comercial + Fet/Desfer compartit **IMPLEMENTADA** | #42, `index.html` (`normalizedTripProgress`), migració shared progress | `piece-status-ui`, `trip-progress`; no barrejar planning/reserved/confirmed/cancelled amb realitzat. | A/B |
| Itinerari agregat/manual **IMPLEMENTADA**; coherència completa entre mòduls **PARCIAL** | Projecció de fonts operatives + `trip_itinerary_items`; `domain/tb-build.mjs` consulta `trip_activities` | `trip-home`, `import-itinerary-write`, `tb-build`; A main auditat, import manual no passava automàticament a Activitats. Projecció de lectura implementada en branca #176, pendent de merge/validació (§8). | A2, pendent prioritari |
| Importar reserves PDF/imatge i reutilitzar document **IMPLEMENTADA** | `domain/import-proposal.mjs`, `import-text-extractor.mjs`, Edge `import-reservation`, UI A2.3/4; #53/#67/#69 | `import-proposal`, `import-text-extractor`, `import-reservation(-ui)`; proposta → revisar camps → formulari → desar. Servei real actual sense provar. | A2 P0/P1 |
| Importar itinerari PDF/foto **PARCIAL** | Proposta/revisió/write, Edge `import-itinerary`; #113–117/#129/#136–139/#149–151/#162 | `import-itinerary-*`; consentiment, evidències, selecció, dates/IANA, idempotència i conflictes existents. Issue #140 reporta 21/21 activitats desades però llocs buits; no s'ha repetit ni llegit el PDF privat. Falta acceptació completa lloc→ruta→Activitats. | A2 P0/P1 |
| Correu/reserva, Word/Excel **PENDENT** | Ampliacions explícites del roadmap A2 | No s'ha localitzat flux d'import equivalent als PDF/imatges. No marcar suport a correu pel simple fet d'extreure un camp email. | A2, quan aporti valor |
| Geografia/punts ordenats **PARCIAL** | `domain/itinerary-place-points*.mjs`, `index.html` (`itineraryAutoPlaceRows`), `itinerary-quick-place.mjs`; migració `20261020100255…`; #122/#145–148/#152–156/#171/#172 | Tests de punts, enrichment, candidats, lookup/RPC; primer/últim punt i trams interns reutilitzen coordenades exactes. Context ciutat/país, ambigüitat i falsos positius continuen essent criteris d'acceptació real; #172 no prova que tot quedi resolt. | A2/B, P0 reportat |
| Confirmar ubicació amb pocs clics **PARCIAL** | UI actual + PR #173 oberta (fase 1) | #173 té CI success; no és a `main`, no afegeix tot el rànquing contextual ni agrupament automàtic. Prova física pendent; menció a PROVES del cos antic queda superada per la restricció vigent. | A2/B |
| Rutes, modes, durades i sortida recomanada **PARCIAL** | `domain/itinerary-route*.mjs`, `itinerary-visit-advice.mjs`, Edge `itinerary-route`; #127/#156–158/#161/#162 | Tests route/visit-advice/UI; rutes amb font/qualitat, cotxe condicionat al lloguer, màxim de visita i leave-by. No és navegació live, ni transport públic amb horaris/esperes reals, ni garantia «surts en X» completa. | B1/B2, P1/P0 gate |
| Context de dia assistit **IMPLEMENTADA** | `trip_day_metadata`, Edge `itinerary-day-context`; #159/#161/#162 | `itinerary-day-context.test.mjs`; text manual protegit, proposta revisable, concurrència i dies només amb trajectes. #161 declara desplegament Edge v2, no reverificat ara. | A2/B; afegit posterior al roadmap |
| Notificacions universals **IMPLEMENTADA** segons codi i historial | `trip_reminders`, cues/worker push, `supabase/functions/send-itinerary-notifications`; commits `9339678`/`1df0e3c`/`0eee154`/`6216c22` | Roadmap i issues #116/#118/#132 indiquen reparació/desplegament i proves després d'Eivissa. Conservar-les: no reobrir tota la bateria; regressió dirigida si canvia aquest circuit. Lliurament actual no provat en aquesta sessió. | B2/E, no nou desenvolupament |
| Offline V1/V2 lectura i documents preparats **VALIDATS** | #46/#106/#108, snapshot per compte/viatge, vault xifrat, revocació UI i reentrada mateix compte | `offline-v1`, `offline-v2-readonly`. Validació física de B3 completada amb v113 per a consulta local i documents prèviament preparats. Fotos, àudios i cua d’escriptures queden fora d’aquesta validació. | B3 P0 tancat |
| Face ID/desbloqueig criptogràfic **PENDENT** | Estudi WebAuthn demanat a B3 | No hi ha implementació acreditada. Logout no equival a bloqueig criptogràfic: còpia i clau conservades per reentrada del mateix compte; hi ha control d'esborrament local de documents. | B3 P1 estudi |
| Participants **PARCIAL** | Membres, codi/share/join i RLS existents; #124/#126 | Tests shared-trip; manca experiència completa de retirar/gestionar accés i final de viatge. No inventar rols nous ni duplicar invitacions. | A3 P1 |
| Builder TB-01 a TB-05 **IMPLEMENTADA** | Brief estructurat, entrades, esborrany viu, propostes/rondes, handoff, llocs/fus i confirmació; docs TB i #54–68 | `trip-brief(-contract)`, `travel-builder`, `live-trip-brief`, `proposal-*`, `place-resolution`, `tb-confirmation`; Builder no és el viatge operatiu. | A, preservar |
| TB-06 pressupost viu i costos **IMPLEMENTADA** | `domain/tb-budget.mjs`, components autònoms/proposta, CAS/evidències; #20 | `tb-budget(-e2e)`, `tb-confirmation`; previst/confirmat/exclusions/moneda. No confondre pressupost amb despeses històriques o conversor de divises. | A, preservar |
| TB-07/08 cerca/build **IMPLEMENTADA**; hotels/cotxes live **PENDENT** | `domain/travel-search.mjs`, `tb-build.mjs`, Edge/providers; #24/#27 | Tests travel-search/tb-build/skyscanner; Skyscanner té adaptador real i antecedent d'integració, no petició real avui. Booking/Expedia/Kayak no acrediten cerca live; no fabricar resultats. | D després del nucli |
| TB-09 ajustos assistits **IMPLEMENTADA** (CLOSED al roadmap) | `index.html` (`tripReviewSuggestions`, `tripReviewAdjustmentFor`, porta d’aplicació); #48–51 | `tb09-*`; consentiment, whitelist temporal, versió/CAS, peces manuals flexibles, no reescriure reserves fixes. No reobrir el bloc perquè §7 encara el llisti primer. | A1 CLOSED |
| Fotos compartides/contextuals **IMPLEMENTADA** | `travel_documents`, context dia/activitat, editor i retorn; `030ab4e`/`273c52b`/`08f270a`, #81 | `photos-v2`, context/navigation; Londres té camí històric separat. Cua en memòria no és represa durable; galeria amb originals té límits de volum. | C/B/E |
| Records com a entrada dels passats **IMPLEMENTADA**; contingut complet **PARCIAL** | #103–105, `index.html`, galeria reutilitzada | `past-records-navigation`; diari/mapes futurs no esdevenen funcionals perquè hi hagi una entrada Records. | C |
| Travel Book / Crear àlbum **PARCIAL**, amb editor real | `domain/travel-book-*`, migracions ALB, Edge ingest, worker derivats, UI; #73–102 | Tests ALB/batch/editor/proposta; CI ALB02/03. Portada/proposta per dies, microtext, text sobre foto, estils, stickers i persistència/CAS existents; no és editor buit. #87 reporta HEIC físic ready. PDF, print-ready, impressió, compartir/publicar, mapes i cobertura narrativa completa encara no acreditats. | C1 P0 dins DESPRÉS |
| Diari veu/text/transcripció **PENDENT** | C2 i issue #166 | No s'ha localitzat flux de diari/gravació persistent ni `MediaRecorder` a l'app. TTS llegeix text, no grava. Pilot demanat per Bolonya no habilitat; transcripció condicionada a servei/cost/consentiment. | C2 P1 canònic; #166 sol·licita P0 pilot |
| Mapes del record **PENDENT** | C3; rutes operatives i links Maps ja existeixen | No es localitza mapa editorial diari/global de vivències reutilitzat per Records/Àlbum. No equival a obrir Maps. Sense rastreig GPS continu per defecte. | C3 P1 |
| Guia cultural/audioguia universal **PARCIAL** | Guia i TTS de Londres existents; issue #167 i PR #169 oberta | #169 té CI success, només narra títol/resum del dia; no crea fitxes culturals per lloc. A `main` continua `speakGuide()` específic. Sense prova física nova. | B/C, P1 segons #167 |
| Restaurants, favorits, pubs i records gastronòmics **PARCIAL** | `RESTAURANTS`, `foodState`, `saveRestaurantMemory`, Londres; issue #168 | Llista estàtica, filtres zona, Maps, favorit/nota local i foto a Documents existents. No recomanació universal per àpat/dia/pressupost. Clau local `freya-restaurants-v6.1` sense compte/viatge: revisar aïllament abans de generalitzar. | A/B/C, P1 segons #168 |
| Meteo del viatge/dia **IMPLEMENTADA**; meteo als records **NO VERIFICADA** | `weatherLocation`, `loadWeather`, `renderItineraryDayWeather`, Open-Meteo; commit `6defa88` | Ubicació derivada d'allotjament/vol/activitat/manual, dates i cache per viatge. No consulta real avui ni prova focal de proveïdor. No s'ha acreditat snapshot meteorològic editorial/històric. | B existent; C idea a contrastar |
| Despeses, tiquets i CSV **PARCIAL** | `travel_expenses`, `loadExpenses`, gràfic/sumaris, `exportExpenses`; baseline i README | UI llegat amb pagadors fixos i GBP/EUR; `GENERIC_ALLOWED_VIEWS` exclou `expensesView`. No és mòdul universal de repartiment/liquidació entre amigues. | A/B, generalització per definir |
| Monedes/divises **PARCIAL** | `tripDefaultCurrency`, select ISO i costos per moneda; sumaris GBP/EUR de despeses | Ja suporta moltes monedes en pressupost/cerca; no es localitza conversor/tipus de canvi live ni consolidació convertida. No reduir tot el suport monetari a Londres. | A/B, abast addicional per definir |
| Equipatge **PARCIAL** | Brief `baggage.per_traveler/shared` amb tipus, quantitat/pes/nota; flight travel pack i `baggage_tag` | `trip-brief-contract` i contracte SQL `flight_travel_pack_rollback.sql` (no executat localment ara); model per viatger ja existeix. No s'acredita seguiment operatiu/franquícia per segment ni checklist individual completa. | A, preservar; ampliació per definir |
| Roaming/eSIM **NO VERIFICADA** | Només idea a l'inventari anterior i paraula roaming a classificació checklist | No s'ha localitzat mòdul/servei ni font original accessible. No eliminar la idea ni declarar-la recuperada directament. | Sense prioritat acordada; encaix ABANS/B |
| IA de preferències, marketplace, pagaments/reserva automàtica, xarxa social **PENDENT (Futur)** | §6 del roadmap | No convertir adaptadors ni Brief en aprenentatge entre viatges. Automatització sense consentiment queda exclosa del nucli; escriptures offline amb cua també diferides. | Futur deliberat |
| Prepublicació completa **PARCIAL** | Fase E, CI i tests disponibles | No s'acrediten tots els fluxos CRUD/errors/accessibilitat/legal/monitoratge, ni dispositius i release candidate. «Build/CI verd» no tanca producte ni gates físics. | E P0 abans publicació |

## 5. Londres i Eivissa: què reutilitzar i què no equiparar

**Londres:** `experience_key='london-2026'` diferencia explícitament l'experiència. `freya-travel-v1.5/itinerary.html` conserva programa estàtic 6–11/8, identitats estables d'activitats, enllaços a entrades/Maps, progrés local i següent activitat. `index.html` conserva tauler, transport/vols històrics, guia amb fitxes culturals i veu catalana, restaurants amb favorits/records, despeses GBP/EUR/tiquets/CSV, checklist, documents, fotos, aparcament i meteo. [README](../README.md) documenta les versions 6.3–6.4.7; no és una llista completa del producte actual.

La ruta genèrica usa altres fonts i permisos: `GENERIC_ALLOWED_VIEWS` exclou restaurants/guia/despeses històrics; Travel Book, snapshots offline genèrics, Builder i peces operatives tenen exclusions explícites de Londres. No migrar-la ni donar per universal una funcionalitat només perquè hi funciona. La compatibilitat/importació de Londres al Travel Book és un pendent separat.

**Eivissa:** no s'ha localitzat un segon motor estàtic equivalent al de Londres. HOME-01 en registra dates 9–13/9 i ús del contracte genèric; aquestes dades són documentals, no una lectura de producció ara. L'historial 9–16/9 afegeix meteo/aparcament universals i completa reminders, delivery sync, múltiples subscripcions i deep links per viatge. Les issues indiquen proves de notificacions completades després d'Eivissa. No atribuir cada commit a una petició d'Eivissa sense font.

Eivissa també apareix a la prova física ALB-04 de lots de fotos: [#89](https://github.com/ebarlabe-art/freya-travel/pull/89) proposa acceptar la finalització tardana mentre el token segueixi vigent; continua oberta. [#98](https://github.com/ebarlabe-art/freya-travel/pull/98), ja fusionada, evita tempestes de reintents amb `PT409`, però **manté el rebuig d'un lease caducat**. Són correccions diferents. [#99](https://github.com/ebarlabe-art/freya-travel/pull/99) registra el hotfix CAS aplicat aleshores a producció. No eliminar aquests antecedents ni declarar vigent el runtime remot sense nova evidència.

## 6. PR obertes: estat al tall i tractament documental

Enllaços: `https://github.com/ebarlabe-art/freya-travel/pull/<número>`. No s'ha fusionat, tancat ni canviat cap d'aquestes PR.

| PR | Què existeix / límit | Acció següent, sense autorització implícita de merge |
| --- | --- | --- |
| [#173](https://github.com/ebarlabe-art/freya-travel/pull/173) | `5ca4716…`, confirmació d'ubicació fase 1; [CI 39687061283](https://github.com/ebarlabe-art/freya-travel/actions/runs/39687061283) success | Revisar diff contra main, gate iPhone i context real. Corregir la instrucció antiga de PROVES en un treball autoritzat; no seguir-la. |
| [#169](https://github.com/ebarlabe-art/freya-travel/pull/169) | `15682ca…`, narració de context; [CI 39578072673](https://github.com/ebarlabe-art/freya-travel/actions/runs/39578072673) success, cinc jobs success | Validar físicament i mantenir #167 pendent per fitxa cultural universal. La regla universal d'AGENTS d'aquesta branca no es dona per fusionada. |
| [#131](https://github.com/ebarlabe-art/freya-travel/pull/131) | Diagnòstic bootstrap v21 anterior a #133/#134, encara oberta | Comparar el delta residual; no portar un watchdog antic per defecte. |
| [#123](https://github.com/ebarlabe-art/freya-travel/pull/123) | Etiquetes explícites Lloc/Adreça/Ciutat després d'activitat, amb evidència | `main` ara extreu mencions de títol però no el mateix parser `EXPLICIT_PLACE` de la branca. Recuperar només el delta útil amb tests; Edge requereix desplegament separat. |
| [#107](https://github.com/ebarlabe-art/freya-travel/pull/107) | Draft A2.5–7 anterior al flux públic #113–117 | Comparació selectiva; no fusionar configuració/entorn antic ni tornar a considerar tot A2 pendent. |
| [#109](https://github.com/ebarlabe-art/freya-travel/pull/109) | Visor PDF.js multipàgina privat/offline, no incorporat a main | Recuperar requisit i revisar delta segur quan pertoqui; cap validació a PROVES. |
| [#110](https://github.com/ebarlabe-art/freya-travel/pull/110), [#111](https://github.com/ebarlabe-art/freya-travel/pull/111), [#112](https://github.com/ebarlabe-art/freya-travel/pull/112) | Branques històriques CI/staging, marcades DO NOT MERGE | Fonts històriques de PDF/consentiment; no destins ni instruccions operatives vigents. |
| [#101](https://github.com/ebarlabe-art/freya-travel/pull/101) | Test de drag de sticker encara obert; #100/#102 ja fusionades | Contrastar cobertura residual abans de duplicar el test. |
| [#89](https://github.com/ebarlabe-art/freya-travel/pull/89) | Fencing/finalització de lease tardà, semàntica diferent de #98 | Decisió pendent sobre semàntica i qualificació, no declarar substituïda automàticament. |

Altres famílies fusionades revisades: #1–24 cerca/build/vols/pressupost, #25–34 cotxe/transport/activitats, #35–46 arrencada/paquet/estats/offline, #47–53 roadmap/TB09/A2, #54–71 Builder/import/fiabilitat, #72–102 contracte/ALB, #103–108 Records/offline, #113–117 import públic, #121–126 llocs/compartició, #127–139 rutes/arrencada/dates, #141–162 agenda/import/punts/context, #170–174 manteniment i geografia/inventari. **#119/#120/#160/#163–165 i #84 estan tancades sense merge**; #162/#161 incorporen part del treball d'algunes candidates. No equiparar «closed» a «merged». #170 conté antecedent de manteniment Bolonya: no autoritza executar cap neteja real ara.

## 7. Discrepàncies i funcionalitats que no s'han de perdre

1. **Fonts sobreafirmades:** l'inventari #174 deia «fonts recuperades» per documents/converses no accessibles. Ara separades de les fonts llegides (§2); es preserva el seu contingut secundari, no una falsa recuperació.
2. **Roadmap endarrerit respecte del codi:** Travel Book/Crear àlbum encara figuren pendents, però ja tenen ALB02–05.5 i correccions. B1 ja té rutes/durades/sortida; A2 ja desa itineraris; A3 ja crea/comparteix/unió. Això no tanca les experiències completes.
3. **Ordre contradictori dins del mateix roadmap:** §7 encara inicia amb TB-09 mentre A1 i «Pròxim pas» el donen CLOSED i avancen A2. Aplicar el tancament explícit; no reiniciar TB-09.
4. **Decisió ALB recuperada:** AGENTS §15 diu que el motor inicial encara no està definit; ALB-04 el fixa **híbrid aprovat el 5/10**, i el codi declara base determinista + `alb05-warm-editorial-v1`. No és prova d'IA generativa remota: la capa creativa existent és codi editorial. Formats físics, permisos finals i print-ready segueixen pendents. Registrar la discrepància abans d'una futura revisió documental del contracte.
5. **Meteo i equipatge infravalorats:** hi ha meteo universal/dia des del 9/9 i model d'equipatge compartit/per viatger al Brief. Queden diferents de meteo als records i equipatge operatiu per segment. Roaming/eSIM només té rastre secundari.
6. **Restaurants/despeses oblidats en la generalització:** Londres ja té favorits, nota/foto gastronòmica, pubs, tiquets/gràfic/CSV; encara condicionats al llegat. #168 demana 2–4 recomanacions per àpat segons dia/zona/ritme/preferències/pressupost, noms/adreces verificables, motiu i enllaç; no inventar horaris/disponibilitat ni marcar reserva. TheFork/Tripadvisor són recerca d'integració, no adapters funcionals ni prioritat sobre el nucli.
7. **Guia cultural no equival a lectura del dia:** #167 demana fitxa escrita catalana per lloc verificat, fets vs suggeriments, text editable/reutilitzable a Travel Book i TTS amb controls. #169 només recupera el motor de veu per context ja desat; no tanca #167.
8. **Diari i mapes són contractes concrets:** #166 exigeix gravar/desar/reproduir després de reobrir, privacitat, autor/dia, errors, eliminació i transcripció editable condicionada. C3 exigeix mapa de vivències, sense tracking per defecte. No confondre amb TTS, galeria, context generat o Maps extern.
9. **Inspiració → agenda i activitats importades:** PROJECT_STATUS conserva la necessitat de portar visites desitjades/Builder cap a la mateixa agenda amb acceptació parcial. No crear segon planificador; el pendent d'Itinerari→Activitats és específic i segueix vigent (§8).
10. **Estats remots contradictoris per tall:** v27-real-validation diu publicació bloquejada; v27-production-release afegeix PASS amb bloquejos; després hi ha merges i frontend Pages success. PROJECT_STATUS encara diu #133 pendent, però ja és fusionada. README descriu publicació des de branca, mentre `.github/workflows/deploy.yml` desplega via Actions en push a main. Conservar els informes datats com a història; no copiar-ne l'estat com si fos d'avui ni afirmar resolt el backup/backend per un merge.
11. **Dates de fonts no coherents:** cos #162 descriu observacions del 23/24 d'octubre en un historial disponible al tall del 22. Es registra com a relat de la PR/cas de regressió, no prova que aquella sortida física ja s'hagi produït. #125 parla inicialment de viatge encara no creat; #140 reporta 21 activitats més endavant. No reintroduir dates ni recomptes a partir d'aquests informes.

## 8. Decisió preservada: Itinerari → Activitats

Data/font: inventari #174, 22/10; petició d'Eva registrada en observar Bolonya; implementació autoritzada per la tasca [#176](https://github.com/ebarlabe-art/freya-travel/issues/176). **IMPLEMENTADA EN BRANCA; pendent de revisió/merge i validació física.** Una visita, passejada o monument sense entrada també és una activitat. L'entrada, reserva, cost i documents són opcionals.

Contracte implementat: Activitats reutilitza `normalizedItineraryProjection`, inclou cada clau de font una sola vegada, i consulta activitats + plans manuals/importats sense copiar registres. Cada peça conserva la font canònica, ID, permisos, horari i editor; els plans tornen al planning original amb retorn a Activitats i Back/Forward acotat al compte/viatge/generació. La importació continua desant exclusivament a `trip_itinerary_items`; Build/reserves continuen amb el seu contracte de `trip_activities`. Àpats/trasllats explícits s'etiqueten només en presentació: el model manual existent no té tipus persistent, i no s'amaguen plans ambigus. Cap escriptura silenciosa ni migració.

Branca `fix/176-unified-itinerary-activities` sobre `main` `678d8d0` (#175 ja fusionada); [contracte i relleu](activities-itinerary-projection.md). 791 proves correctes, build/paritat/paquet correctes; navegador Chromium mòbil + tauleta amb Bolonya/Eivissa/Londres sintètics, edició/versionat, documents opcionals, retorn, reload, offline i fonts parcials. Regressions existents de càrrega/PWA i viatge compartit correctes. WebKit configurat a CI; execució local bloquejada per biblioteques del sistema absents. Safari/iPhone físic i validació amb dades reals pendents. Producció sense canvis; cap FREYA PROVES, desplegament ni merge. PR [#177](https://github.com/ebarlabe-art/freya-travel/pull/177) en esborrany; CI a consultar abans de reprendre.

## 9. Decisions i límits que segueixen vigents

- Una sola app pública. **No utilitzar FREYA PROVES**, ni com a destí de build desplegat ni per executar proves; les instruccions històriques de PR no ho reautoritzen.
- No tocar dades productives, reimportar viatges, aplicar migracions, desplegar funcions o fusionar per completar documentació.
- Reutilitzar Londres/Eivissa abans de crear equivalents; respectar contractes diferents fins a una migració validada.
- Consentiment abans d'escriptures operatives; no falsos «desat», no inferir confirmació de reserva d'una oferta/suggeriment.
- Una dada una sola vegada, fonts vinculades, cap sistema paral·lel; separar pressupost, despesa i exportació editorial.
- Veu de guia, àudio de diari i narrativa editorial són fluxos diferents, amb privacitat explícita.
- Àlbum editable després del PDF; múltiples edicions possibles; actius preservats, URLs signades temporals, derivats per volum; no incorporar reserves/notes privades automàticament.
- No reobrir notificacions d'Eivissa ni imports de Riga sense regressió concreta. No esborrar icones/cache/dades locals com a solució rutinària.
- Cap bloc es declara tancat amb proves fallides; informar els gates pendents. La CI legacy informativa exigeix mirar el resultat real del job.

## 10. Punt exacte de relleu i següents accions

**Fet ara:** auditoria #175 incorporada a `main`; #176 implementada en branca independent, amb projecció de lectura Itinerari→Activitats, 791 proves, build/paritat i comprovacions Chromium correctes (§8). Roadmap i AGENTS sense canvis. No s’han modificat dades remotes ni entorns, publicat o fusionat.

**On queda:** branca `fix/176-unified-itinerary-activities`, [PR #177](https://github.com/ebarlabe-art/freya-travel/pull/177) en esborrany contra `main`; codi, proves i [contracte](activities-itinerary-projection.md). Consultar PR i CI pel nom exacte de branca. La [PR documental #175](https://github.com/ebarlabe-art/freya-travel/pull/175) ja està fusionada; el comportament de #176 encara no.

**Com reprendre des de qualsevol conversa:** llegir AGENTS + aquest inventari + ROADMAP-CANONIC; actualitzar SHA de main, PR obertes i checks. Per a #176, partir del delta des de `678d8d0…`, sense repetir tota l'auditoria ni donar validesa actual a estats remots antics.

1. Preservar l’auditoria documental fusionada. Si apareixen els originals externs, reconciliar-los aquí amb font exacta i data; l'absència actual no cancel·la cap idea. Per completar recuperació externa cal accés real als originals, no reconstruir converses.
2. Seguir A2: revisar #173 i el delta de #123, ubicació contextual/falsos positius i flux PDF→llocs→rutes. Criteris: no duplicats, ambigüitat visible, hores/dates conservades i correcció simple. CI i validació focal iPhone pendents del treball funcional corresponent; cap PROVES.
3. Revisar la PR de `fix/176-unified-itinerary-activities` (#176), el contracte de §8, CI i validació física pendent. La implementació i proves són a la branca; no publicar ni fusionar sense validació.
4. Continuar A3/B/C segons el roadmap: gestió completa de participants, gates DURANT/offline, Records/Travel Book, diari i mapes. #166 sol·licita un pilot P0 i #167/#168 ampliacions P1: conservar demandes i resoldre explícitament la prioritat amb Product Owner si desplacen l'ordre canònic; no donar per aprovat un canvi només pel títol d'una issue.
5. Revisar #169 com a tall de narració, sense confondre'l amb #167; recuperar restaurants segons #168 i qualificar el pendent ALB de #89 sense repetir correccions #98/#99. No prioritzar proveïdors comercials davant el nucli.
6. En una futura revisió del mateix roadmap/contractes, reconciliar els estats obsolets de §7 (ALB híbrid, Records, offline, PDF, TB09, participants i logística), conservant historial/versionat. No crear un altre roadmap ni usar PROJECT_STATUS com una segona llista de prioritats.

**Bloquejos que romanen:** fonts externes no disponibles; backend/migracions/worker actuals sense reverificació; custòdia/restauració de backup no acreditada aquí; dispositiu físic i circuits autenticats no executats; contracte d'unificació i decisions finals de publicació/impressió encara pendents. Són límits d'evidència/decisió, no permís per intervenir producció.


### Relleu funcional #176 · 22/10/2026

L'auditoria documental anterior (#175) ja és a `main` `678d8d0`; el seu desplegament GitHub Pages consta correcte a Actions (run `39769771877`). Les 11 PR preexistents continuen separades; #173 i #169 no s'han incorporat a aquesta tasca. Aquest bloc i §8 són **documentació de la branca funcional**, no acrediten publicació del nou comportament. Codi: `index.html` (fallback generat), cache `sw.js` v40; proves: `activities-projection.test.mjs` i `check-activities-projection-browser.mjs`; CI: `pr-checks.yml`. Resultats i límits al contracte enllaçat a §8. Següent acció concreta: revisar la PR independent de #176, comprovar tots els jobs i validar amb Product Owner el retorn Activitats→planning i la consulta offline abans de plantejar desplegament/prova física autoritzada.


### #202 — Represa visible de propostes PDF desades (branca, pendent de publicar)

En entrar en un viatge genèric amb una proposta local desada, s’obre el revisor existent del planning i es recupera el contingut xifrat. Estat visible: «Proposta desada · Pendent de confirmar», encara no incorporada a l’itinerari. Els enllaços profunds explícits, la navegació posterior i els canvis de sessió/viatge no són interceptats. Els renders ordinaris no reobren la proposta després de desar-la. El títol del grup sense incidències passa a «Activitats sense conflictes detectats».

No canvien import-itinerary, l’esquema, la detecció/conciliació ni les regles de confirmació. Es mantenen el límit existent de 24 hores al mateix dispositiu, la comprovació del planning actual i la revisió dels conflictes abans de confirmar. Les decisions es recuperen si les dades d’origen continuen vigents; si han canviat, es conserva la revalidació existent.

Validació local: 27 comprovacions focalitzades PASS i paritat index/404 PASS. Build local bloquejat per dependència opcional absent @rollup/rollup-darwin-x64; sense reinstal·lar l’entorn. La prova de navegador existent s’amplia amb 8 activitats, conflicte pendent, recàrrega completa, conservació de decisions, zero reimportacions i zero escriptures operatives. PR #233: represa de 8 activitats i conflicte pendent PASS en Chromium i WebKit (CI 43774863549). La CI inicial acaba 6/7: el test de viatge compartit comprova el camp d’invitació abans que acabi el gestor asíncron; s’ajusta únicament l’espera del test a la finalització de l’operació, mantenint les mateixes assercions. Verificació del nou commit pendent. Cache PWA preparada com a v64; no desplegada. Següent pas: revisar CI i validar la represa a l’iPhone abans de tancar #202.


## P0 v87 — Persistència geogràfica i estabilitat

El contracte remot `invalidate_itinerary_place_points_v1` exigeix que `input` coincideixi exactament amb els quatre camps originals. La v86 afegia `geographic_evidence` a `input`, de manera que el trigger anul·lava el snapshot. L'evidència passa a metadades del snapshot, sense migració; el lector de rutes consulta també notes per detectar evidència obsoleta. La clau de l'automatisme és estable respecte d'`updated_at`, i les notificacions de Realtime es concilien al final del lot, sense perdre les notificacions posteriors. S'afegeixen regressions de contracte i d'escriptura rebutjada. Verificació SQL de lectura: format v86 incompatible, format v87 compatible amb l'empremta i restricció vigents. No s'han modificat dades reals.


## P0 v88 — Navegació de Londres i adreces bilingües reals

Londres històric (`freya-travel-v1.5/itinerary.html`) utilitza enllaços Maps explícits i no condiciona l'accés al mapa a una geocodificació prèvia. A l'agenda genèrica, la resposta real de Geoapify per Bergensesteenweg 39 i Rue des Grands Carmes 18 conté dues denominacions oficials del mateix carrer separades per guionet; la comparació literal del carrer complet impedia desar-les. Es valida l'àlies exacte, número, país i codi postal quan existeix, sense coincidència difusa. La discrepància postal de Rue Wiertz 60 i l'enllaç curt sense resultat continuen sense coordenades verificades; Maps conserva l'evidència original. S'elimina el subtítol enganyós de pendent amb punts ja resolts. Una recomanació de temps lliure no és una ubicació. S'afegeixen regressions amb els camps de les respostes reals i el patró de navegació de Londres, mantenint el bloqueig de bucles v87.


## P0 v89 — Navegació directa i ubicació ja desada

La v88 està publicada; les comprovacions reals de Brussel·les confirmen coordenades persistides per l'hotel, el dinar, el Parlamentarium i el sopar. La captura física evidencia que l'editor demana confirmar una coincidència que ja és al servidor. Es reutilitza el patró `Com arribar-hi` de Londres (Google Maps directions), es mostra l'estat desat a la targeta i s'amaguen coordenades/atribució en detalls. No hi ha text de trams interns en una activitat d'un sol punt. Una cerca idèntica amb una única identitat i coordenades coincidents no requereix tornar a seleccionar-la; resultats nous o ambigus continuen requerint decisió humana. Cap canvi en geocodificador, Edge Functions, migracions o dades reals. Proves pendents de CI i verificació física després de publicar amb autorització; trajectes B1/B1.1 encara pendents de validació real.


## P0 v90 — Vols múltiples: zona horària i feedback visible

Cas físic v89: lectura de 13 camps i dos trams correcta, botó d'aplicar sense resultat visible. Consulta de lectura remota: zero vols desats al viatge de Brussel·les; el cache del proveïdor retorna Barcelona a ES, VE i BR amb zones horàries diferents, fet que bloqueja el resolutor per nom. Es prioritzen codis IATA coneguts amb zona IANA explícita (incloent BCN i BRU) i es manté el resolutor verificat per altres codis; no es tria automàticament una ciutat ambigua. L'arribada amb hora però sense zona tampoc es descarta silenciosament. Estat/error al costat del botó i etiqueta de desament explícita per diversos trams. Es conserva el desament idempotent i la vinculació al document. Proves amb dos trams sintètics BCN/BRU, repetició sense duplicats i zona desconeguda sense escriptures. Cap document privat, migració, Edge Function ni dada real modificats. CI i validació física pendents; publicació subjecta a autorització.
