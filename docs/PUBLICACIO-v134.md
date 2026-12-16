# v134 · Control de publicació

PR [#335](https://github.com/ebarlabe-art/freya-travel/pull/335) · 16/12/2026 · Branca `feat/account-v134`. Importació local i 8/8 acceptats per la Product Owner a `5fcc1d1`. Aquesta revisió no canvia el client. No s’ha aplicat cap migració. La cartera sensible continua desactivada.

## Resultats i límits

- Comprovació de catàlegs i recomptes agregats de metadades, sense recuperar noms, rutes individuals, URL ni contingut. Bucket privat i RLS actiu a totes dues taules. Sis fitxes Personal, cap categoria desconeguda, cap ruta repetida, cap objecte sense fitxa. Una ruta especial encaixa amb el contracte de vol. Dues fitxes Foto sense objecte coincident. Incidència prèvia, no recuperar ni esborrar automàticament. Les fitxes continuen admeses. No s’ha comprovat que els fitxers es puguin obrir.
- [Personal](../supabase/pending/20261217020000_personal_v134.sql) · El filtre de classificació executat com a SELECT sense crear objectes ha donat 14/14 resultats esperats amb [casos sintètics](../supabase/tests/v134_personal_contract.sql). Sobre els recomptes actuals separa les sis fitxes i no exclou cap altra fitxa. La llista positiva cobreix comprovants, vols, fotos antigues i contextuals. Captura rutes sospitoses i objectes històrics sense fitxa, amb excepció de l’aparcament vinculat. Les polítiques restrictives comproven les versions anterior i nova. La llista privada sobreviu a una baixa en cascada. No infereix titulars. Si una foto entra en quarantena la transacció s’atura per revisar la RPC privilegiada.
- [Foto del compte](../supabase/pending/20261217010000_account_photo_v134.sql) · Proposta independent. RLS obligatori, clau del titular vinculada a Auth, comprovació d’identitat abans i després del canvi, CRUD autenticat i revocació explícita de permisos directes innecessaris. Sense relació amb el viatge ni el bucket. Tres proves de contracte SQL correctes. Falta validar les dues propostes efectivament. No hi ha branca Supabase de proves disponible ni autorització per aplicar-les.
- Chromium mòbil simulat a 390 px, PDF sintètic de dues pàgines amb dos passatgers del mateix vol, repetit com a PDF format només per imatges. Ambdós donen un únic resum BT684 BCN–RIX, sense noms ni localitzador, sense original compartible ni peticions externes. No s’han creat bitllets individuals ni escrit reserves. No extrapolar a vols diferents dins d’una compra. Revisar els trams manualment.

## Condicions que RLS no cobreix

1. Una etiqueta ordinària pot ocultar contingut privat. Cap patró de nom certifica el contingut. Davant d’un indici addicional, aturar i incorporar la ruta a quarantena amb revisió autoritzada. No inspeccionar l’original. Si hi ha àlies no canònics, resoldre l’associació per metadades abans de donar accés a la ruta canònica. La captura d’orfes és històrica. Les pujades noves creen l’objecte abans de la fitxa. Revisar agregats de càrregues interrompudes abans de publicar.
2. Una URL ja signada pot continuar funcionant. Inventariar emissors, determinar la vigència màxima efectiva i esperar-la des del tall dels emissors antics. El visor usa 300 s i hi ha signatures de fotos de 3.600 s. No prendre aquests temps com a límit dels enllaços emesos directament des de l’API. Si no es pot acotar, demanar a Supabase invalidació confirmada abans d’obrir la beta. No rotar claus ni canviar objectes sense aprovació.
3. RLS no retira les descàrregues, captures, IndexedDB, instantànies antigues, còpies de seguretat ni memòria cau HTTP. La PWA filtra la llista restaurada i el service worker només gestiona el mateix origen. Un dispositiu antic desconnectat pot conservar còpies. Inventariar dispositius afectats, sincronitzar només canvis operatius pendents i acordar amb els titulars una retirada selectiva o neteja verificada abans de reobrir l’accés. No esborrar dades locals sense autorització. No prometre revocació de còpies externes.
4. No hi ha vistes públiques llegibles detectades sobre les fitxes. S’han identificat nou RPC amb SECURITY DEFINER accessibles a usuaris autenticats que referencien la taula. Les d’enllaç poden revelar l’existència d’un identificador. Verificar que no permetin enllaçar fitxes protegides ni exposar-les indirectament. Si n’hi ha alguna, exigir el mateix filtre dins la RPC abans de l’enllaç. `finalize_trip_photo` pot retornar metadades en un reintent. Revisar també service_role, administradors, Realtime, còpies del Travel Book i processos de signatura. No usar claus privilegiades per demostrar RLS. L’autorització d’un viatge mai concedeix accés a Personal.

## Prova efectiva pendent amb dades exclusivament sintètiques

Només després d’autorització, en el projecte permès, amb quatre comptes nous de prova i un viatge sintètic identificat i aïllat. A és propietari, B participant, C participant que puja els fitxers i D extern. Confirmar les identitats amb Auth, sessions separades i clau pública. No reutilitzar cap ID ni URL real. Si no es pot preparar un cas històric sintètic de manera privada abans de la captura, aturar i sol·licitar una finestra controlada. Cap dada sensible ni tan sols simulada als fitxers, només marcadors aleatoris.

1. Abans del tall, preparar fitxes i objectes sintètics de Personal, àlies antic, ruta irregular, objecte orfe, Entrada, Vol i Foto. Conservar les identitats en memòria i obtenir un enllaç temporal sintètic per comprovar-ne l’expiració. Aturar pujades, cues, RPC d’escriptura i signatures. Repetir només els recomptes de control. Si apareixen coincidències noves, aturar. Mantenir l’accés restringit fins a l’acceptació.
2. Després d’aplicar Personal, executar el SELECT de contracte, que ha de retornar zero files. Per a A, B, C i D, provar la matriu següent. Un error de xarxa, un JWT caducat o una sessió sense identificar no acrediten denegació.

| Operació amb SDK i JWT de cada rol | Resultat obligatori |
|---|---|
| `travel_documents` per ID, llista i Realtime | Cap fitxa protegida ni fragment de metadades |
| UPDATE de categoria o ruta, DELETE, INSERT amb ruta protegida i nova classificació Personal | Cap fila afectada, també en reintents. Verificar l’estat original per recompte administratiu sintètic |
| Storage `list`, `download`, `createSignedUrl` i signatura múltiple | Cap objecte en llista, bytes o URL utilitzable, inclòs l’orfe |
| `upload` amb substitució, `update`, `copy`, `move` en ambdós sentits i `remove` | Cap canvi d’origen o destí, cap còpia. Contrastar el marcador sintètic i els recomptes |
| RPC de documents, foto i enllaços des d’una reserva sintètica | Cap exposició, signatura ni nou vincle a la quarantena |
| Controls positius de document, aparcament i foto | A, B i C mantenen els drets previs, inclosa pujada i lectura amb els permisos vigents. D sense accés. Baixa només de còpies sintètiques autoritzades |

3. Després d’aplicar la foto del compte, cadascú crea, consulta, actualitza per upsert i elimina la seva miniatura sintètica. Amb la foto d’A present i després absent, B, C i D intenten consultar, inserir, substituir i eliminar la d’A. Provar també canviar owner_id d’una fila pròpia a un altre compte sense foto. Cap lectura creuada ni escriptura aliena. Confirmar el valor anterior des del titular, provar l’anònim i canviar de sessió al mateix navegador. No registrar JPEG, tokens ni URL.

## iPhone de l’Eva

Quan hi hagi una via privada autoritzada per a la compilació exacta i un viatge sintètic, sense usar producció per a la prova, obrir Safari i després la PWA. No utilitzar documentació real.

1. Importar Aran i revisar 17 propostes, quatre dies, deu hores literals i quatre opcions desmarcades. Cancel·lar i comprovar que no hi ha cap canvi.
2. Provar el PDF sintètic de dos passatgers en text i escanejat. Revisar vol i ruta. Comprovar que no es comparteix l’original. Provar un PDF mixt sintètic amb el marcador Passport i comprovar el rebuig.
3. Confirmar una proposta sintètica, recarregar i revisar que hi ha un sol resum i cap duplicat. Canviar de compte al mateix dispositiu i comprovar l’aïllament de la foto. Si manca la via segura, deixar la prova pendent.

## Ordre de publicació

1. Resoldre el control dels enllaços anteriors, còpies locals i accessos privilegiats. Acordar finestra restringida, comprovants sintètics, pla de recuperació i autoritzacions explícites de l’Eva. No reobrir polítiques permissives si falla la prova.
2. Preparar les mostres i fer el tall. Aplicar només Personal amb autorització. Verificar API, Storage, RPC, Realtime, vigència de signatures i controls positius. Aturar davant qualsevol fuga o regressió.
3. Amb autorització separada, aplicar foto i verificar l’aïllament complet. Retirar només les mostres autoritzades, sense modificar els originals.
4. Completar la prova d’iPhone per la via segura i revisar els controls de la PR sobre el darrer commit. Mantenir la cartera desactivada.
5. Obtenir autorització expressa de fusió i desplegament abans de fusionar si Pages es dispara amb main. Fusionar #335, seguir la publicació de Pages i verificar versió, paritat index/404, actualització de la PWA i bloqueig remot sense dades reals. Obrir la beta només després de l’acceptació.
