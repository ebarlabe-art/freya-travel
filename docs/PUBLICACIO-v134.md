# v134 · Control de publicació

PR [#335](https://github.com/ebarlabe-art/freya-travel/pull/335) · 16/12/2026 · Branca `feat/account-v134`. Importació local i 8/8 acceptats per la Product Owner a `5fcc1d1`. Aquesta revisió no canvia el client. No s’ha aplicat cap migració. La cartera sensible continua desactivada.

## Resultats i límits

- Comprovació de catàlegs i recomptes agregats de metadades, sense recuperar noms, rutes individuals, URL ni contingut. Bucket privat i RLS actiu a totes dues taules. Sis fitxes Personal, cap categoria desconeguda, cap ruta repetida, cap objecte sense fitxa. Una ruta especial encaixa amb el contracte de vol. Dues fitxes Foto sense objecte coincident. Incidència prèvia, no recuperar ni esborrar automàticament. Les fitxes continuen admeses. No s’ha comprovat que els fitxers es puguin obrir.
- [Personal](../supabase/pending/20261217020000_personal_v134.sql) · El filtre de classificació executat com a SELECT sense crear objectes ha donat 14/14 resultats esperats amb [casos sintètics](../supabase/tests/v134_personal_contract.sql). Sobre els recomptes actuals separa les sis fitxes i no exclou cap altra fitxa. La llista positiva cobreix comprovants, vols, fotos antigues i contextuals. Captura rutes sospitoses i objectes històrics sense fitxa, amb excepció de l’aparcament vinculat. Les polítiques restrictives comproven les versions anterior i nova. La llista privada sobreviu a una baixa en cascada. No infereix titulars. Si una foto entra en quarantena la transacció s’atura per revisar la RPC privilegiada.
- [Foto del compte](../supabase/pending/20261217010000_account_photo_v134.sql) · Proposta independent. RLS obligatori, clau del titular vinculada a Auth, comprovació d’identitat abans i després del canvi, CRUD autenticat i revocació explícita de permisos directes innecessaris. Sense relació amb el viatge ni el bucket. Tres proves de contracte SQL correctes. Falta validar les dues propostes efectivament. No hi ha branca Supabase de proves disponible ni autorització per aplicar-les.
- Chromium mòbil simulat a 390 px, PDF sintètic de dues pàgines amb dos passatgers del mateix vol, repetit com a PDF format només per imatges. Ambdós donen un únic resum BT684 BCN–RIX, sense noms ni localitzador, sense original compartible ni peticions externes. No s’han creat bitllets individuals ni escrit reserves. No extrapolar a vols diferents dins d’una compra. Revisar els trams manualment.

## Decisió abans de la primera migració

Es pot autoritzar **només Personal**, dins una finestra restringida i amb les condicions d’entrada de més avall. La retenció de còpies antigues no s’ha de confondre amb els permisos que imposarà el servidor. Mantenir la beta tancada. Ni la foto del compte ni la cartera formen part d’aquesta autorització.

### Nou RPC revisades al catàleg desplegat

L’anàlisi de les definicions, sense invocar-les, confirma que set funcions SECURITY DEFINER validen la pertinença al viatge però accepten referències de Personal. Això permet referenciar una fitxa o revelar-ne l’ID. No hem trobat cap retorn de bytes ni signatura d’URL per aquestes funcions.

| RPC | Via observada i protecció proposada |
|---|---|
| `sync_trip_accommodation_voucher`, `sync_trip_activity_document`, `sync_trip_flight_document` | Accepten qualsevol document del viatge. Comprovar ID esperat i nou abans de modificar el vincle. |
| `sync_trip_flight_documents` | Accepta una llista mixta. Verificar les dues llistes i rebutjar el conjunt abans d’escriure. |
| `set_trip_flight_document_link` | Comprovar el document tant en vincular com en desvincular. |
| `confirm_trip_component_v1` | Verificar les dues evidències abans del retorn per reintent o confirmació. |
| `set_trip_component_cost_v1` | El reintent retorna el cost actual encara que l’evidència hagi canviat. Validar l’entrada, la fila abans de substituir-la i els dos retorns. |
| `finalize_trip_photo` | No retorna Personal com a Foto. Pot crear una fitxa sobre una ruta òrfena de foto i retornar metadades sense aplicar RLS. Comprovar la ruta calculada i la classificació abans de llegir o inserir. |
| `set_trip_photo_context` | Exigeix Foto del viatge i retorna només el context. Sense canvi. Es manté l’aturada de la migració si una foto existent queda en quarantena. |

La proposta de Personal incorpora el canvi de les vuit funcions a la mateixa transacció. Les comprovacions s’executen dins les RPC, després del permís de membre. L’auxiliar és privat. Les signatures, els permisos i la resta de la lògica es conserven. SELECT de catàleg sobre el codi desplegat amb 8/8 empremtes coincidents, una posició principal per funció i els tres punts de control addicionals de costos. Aquest recompte no és una prova d’execució. Qualsevol discrepància atura la transacció. No es netegen vincles antics. Una referència protegida pot requerir resolució autoritzada abans de poder tornar a editar aquell vincle.

### Tall i vigència dels enllaços

A `82e18f5` hi ha nou crides de signatura a index.html. Visor de documents i tiquets de despeses 300 s, lots de fotos offline 1.800 s, fotos, reserva i foto d’aparcament i variants del Travel Book 3.600 s. Màxim de l’aplicació **60 minuts**. El visor històric de dist usa 300 s. El màxim de l’aplicació no limita signatures directes via SDK, altres clients o administradors.

Els sis objectes Personal tenen `max-age=3600` segons recompte agregat de metadades. [Smart CDN](https://supabase.com/docs/guides/storage/cdn/smart-cdn) pot servir una còpia després de l’expiració. Per als circuits coneguts, reservar **dues hores des de T0** si la memòria cau efectiva està limitada a una hora. Un últim accés vàlid pot omplir la cau just abans de caducar el token. No és una garantia universal.

1. Preparar les mostres sintètiques i una URL sintètica prèvia. Tancar l’accés d’usuaris durant la intervenció, aturar cues, emissors i tasques privilegiades. Una pantalla de manteniment no impedeix signar directament per API. Identificar els custodis de service_role i administradors, limitar-los als operadors necessaris i verificar que no hi ha processos que tornin a signar. No registrar secrets, tokens ni rutes.
2. Amb autorització, aplicar Personal. Fixar T0 en UTC quan el control sintètic confirmi la denegació de signatures noves i l’últim emissor privilegiat s’hagi aturat, el que passi més tard. Si apareix una nova emissió, aturar i reiniciar el còmput. Si hi ha signatures més llargues, esperar fins a l’última expiració més el TTL efectiu.
3. Si no es poden acotar les signatures externes o el TTL, obtenir de [suport de Supabase](https://supabase.com/docs/guides/storage/serving/downloads) confirmació de revocació i invalidació o expiració de la cau abans de reobrir. No rotar claus ni eliminar fitxers. La consulta a suport requereix permís. Comprovar només l’URL sintètica exacta, amb i sense cau de navegador, sense paràmetres nous. Exigir denegació i verificar en paral·lel un recurs ordinari vàlid. Això no acredita altres tokens desconeguts.

### Còpies i privilegis

- **Corregible**. Amb cada titular, sincronitzar abans del tall només canvis operatius pendents, tancar les sessions antigues i revisar separadament Safari i la PWA. Retirar amb permís les còpies antigues de l’origen, IndexedDB, instantànies, Cache Storage i memòria cau HTTP. Verificar sense connexió i després amb un altre compte sintètic. No fer una neteja global automàtica. Controlar administradors, processos amb bypass de RLS i restauracions de còpies. Si es restaura una còpia anterior, restablir la quarantena abans de permetre accessos.
- **No revocable retroactivament**. Fitxers descarregats o exportats, captures, còpies externes i dispositius desconnectats. Documentar la limitació amb els titulars. Un nom ordinari no certifica el contingut. Qualsevol sospita requereix revisió autoritzada sense obrir l’original.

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

### Controls de fallada i recuperació

Abans de començar cal una finestra d’accés restringit efectiva, quatre comptes sintètics i el viatge de prova, les definicions prèvies de les vuit RPC disponibles en custòdia segura, operadors identificats i via de recuperació acordada. Si falta algun requisit, no iniciar. Cap entorn nou.

Amb A, B i C provar cada RPC amb referència protegida, normal i aliena al viatge. Provar també un lot mixt, un reintent de confirmació, un cost amb evidència actual protegida i la ruta òrfena sintètica de foto. Verificar que no es produeixin canvis parcials, que els documents normals continuïn funcionant segons el rol i que D no hi tingui accés. Per a la novena RPC comprovar que rebutja Personal i conserva el context de Foto. No s’ha d’identificar un titular per l’autoria de la pujada.

Si falla el bloqueig, l’empremta o qualsevol instrucció abans de COMMIT, fer ROLLBACK, confirmar l’estat anterior i mantenir el tall. Si es perd la resposta, verificar primer polítiques, llista privada i funcions al catàleg. No repetir a cegues. Si falla després del COMMIT, mantenir la quarantena i l’accés restringit, aturar emissors i operacions afectades. Preparar una correcció mínima amb nova autorització i repetir els casos afectats. No desfer les polítiques ni reinstal·lar RPC que eludeixin el filtre. Si falla la foto, conservar Personal intacta i aturar només la fase de foto i la publicació.

## iPhone de l’Eva

Quan hi hagi una via privada autoritzada per a la compilació exacta i un viatge sintètic, sense usar producció per a la prova, obrir Safari i després la PWA. No utilitzar documentació real.

1. Importar Aran i revisar 17 propostes, quatre dies, deu hores literals i quatre opcions desmarcades. Cancel·lar i comprovar que no hi ha cap canvi.
2. Provar el PDF sintètic de dos passatgers en text i escanejat. Revisar vol i ruta. Comprovar que no es comparteix l’original. Provar un PDF mixt sintètic amb el marcador Passport i comprovar el rebuig.
3. Confirmar una proposta sintètica, recarregar i revisar que hi ha un sol resum i cap duplicat. Canviar de compte al mateix dispositiu i comprovar l’aïllament de la foto. Si manca la via segura, deixar la prova pendent.

## Ordre de publicació

1. Preparar el control dels enllaços anteriors, còpies locals i accessos privilegiats. Acordar finestra restringida, comprovants sintètics, pla de recuperació i autoritzacions explícites de l’Eva. No reobrir polítiques permissives si falla la prova.
2. Preparar les mostres i fer el tall. Aplicar només Personal amb autorització. Fixar T0, verificar API, Storage, RPC, Realtime, còpies i controls positius. Completar el control d’expiració o revocació abans de reobrir. Aturar davant qualsevol fuga o regressió.
3. Amb autorització separada, aplicar foto i verificar l’aïllament complet. Retirar només les mostres autoritzades, sense modificar els originals.
4. Completar la prova d’iPhone per la via segura i revisar els controls de la PR sobre el darrer commit. Mantenir la cartera desactivada.
5. Obtenir autorització expressa de fusió i desplegament abans de fusionar si Pages es dispara amb main. Fusionar #335, seguir la publicació de Pages i verificar versió, paritat index/404, actualització de la PWA i bloqueig remot sense dades reals. Obrir la beta només després de l’acceptació.
