# Importació local · opció A · PR #335

16/12/2026 · Implementació en branca. No s’ha publicat ni s’han aplicat permisos. La cartera sensible continua desactivada.

## Circuit disponible

- PDF.js reconstrueix files per coordenades. Les fotos i les pàgines amb menys de 12 caràcters útils passen per Tesseract.js local amb el model anglès. Recursos del mateix origen carregats a demanda, aproximadament 1,6 MiB per al PDF i 6,9 MiB addicionals per a l’OCR abans de compressió HTTP. Cap servei contractat ni cost per crida. El consum de CPU, dades i memòria varia segons el dispositiu.
- Es rebutgen indicis de dades identificatives o mèdiques. La detecció pot fallar. No s’utilitza per permetre compartir cap PDF o imatge original. Les dues funcions remotes d’importació i l’accés pel client continuen bloquejats. Ni el text ni el fitxer són entrades de la IA.
- Els extractors locals alimenten la revisió existent. Les propostes poden contenir títols i llocs del text local. Cal revisar-los abans de confirmar perquè les activitats acceptades i els camps desats seran visibles al viatge. Els esborranys nous xifrats conserven la revisió sense el fitxer. El comprovant de reintent omet fragments d’evidència.
- En aplicar una reserva o confirmar l’itinerari es genera un PDF nou amb jsPDF. Inclou el tipus de reserva i, si escau, vol i ruta, o les dates i hores de les files afegides i actualitzades. No reutilitza pàgines ni incorpora text lliure. La identitat es deriva amb SHA-256 del viatge, tipus, bytes d’origen i projecció del resum. Els reintents reutilitzen la fila. Si la vinculació falla, el resum ja pot estar a Documents. Un fitxer ja desat conserva el seu ID i no es torna a pujar.
- L’original només és elegible per a un comprovant UTF-8 de vol de tres línies exactes, amb data vàlida i ruta coneguda pel catàleg local. Exemple sintètic a continuació. Es mostra íntegrament amb una casella desmarcada per compartir-lo amb tots els membres. La còpia conserva els bytes i rep un nom neutre. Es requereixen permisos de creació de documents i Storage. Validar l’admissió de text/plain abans de publicar. Cap consentiment habilita PDF, fotos, formats mixtos, contingut afegit o enviaments a IA.

    Flight: BT684
    Route: BCN-RIX
    Date: 2027-01-03

## Prioritat de seguretat

[SQL de quarantena pendent](../supabase/pending/20261217020000_personal_v134.sql). Una transacció captura les rutes de Personal en una taula privada i aplica polítiques restrictives a les files i al bucket privat. La ruta queda bloquejada encara que una altra fila la referenciï o una baixa en cascada elimini la fitxa. Cap titular assignat. Cap trasllat ni supressió. No habilitar la cartera ni donar per corregits els permisos fins a la verificació efectiva.

Abans d’autoritzar l’aplicació, revisar categories antigues, objectes sense fitxa, rutes no canòniques, còpies, URL signades encara vàlides, memòries cau antigues i accessos amb service_role o funcions privilegiades que poden eludir RLS. En dades sintètiques provar membre, propietari del viatge, autor de la pujada i extern. Denegar lectura, llistat, signatura, canvi de categoria, actualització, substitució, moviment i baixa per a Personal. Comprovar documents normals i fotos com a controls positius. La recuperació requereix acreditar el titular per una via separada.

## Validació i límits

Chromium mòbil a 320 px amb el PDF original d’Aran, 17/17 títols i dates, quatre dies, deu hores literals i quatre opcions excloses per defecte. OCR d’un PNG sintètic, rebuig de PDF mixt i cap petició externa durant la lectura. El replay de Brussel·les cobreix reintent, cancel·lació i un únic desament de 17 activitats. Els replays de revisió mantenen les seves respostes de referència. No demostren paritat del lector per a tots els formats, especialment bitllets múltiples, escanejos girats i taules amb capes de text parcials. Pendent validació en dispositiu físic amb mostres representatives i permisos sintètics. El filtre de text no certifica l’absència de dades sensibles.

---

# Estudi previ · abans de la implementació


## Resultat

És viable obtenir propostes locals útils. Encara no s’ha demostrat la paritat amb els casos complexos ni la seguretat del desament. Recomanem **cap crida a IA en la importació**, fins i tot per als camps estructurats. Una data vàlida pot ser la de naixement d’un passaport i una seqüència que sembla un vol pot pertànyer a un document sanitari. Una expressió regular, la confiança de l’OCR o una casella de consentiment no acrediten la procedència.

### Prova local sense xarxa

Prova exploratòria fora de l’aplicació, sense afegir dependències. Poppler (`pdftotext` normal, `-layout` i `-raw`), PNG sintètics a 160 ppp i Tesseract local en anglès amb segmentació 6. Els resultats passen pels extractors de domini i, per a itineraris, per `createItineraryReview`. No equival a executar OCR en un iPhone.

| Mostra | Resultat abans del filtre de privacitat |
|---|---|
| Vol sintètic BT684, PDF i PNG | Tipus i número correctes. També proposa localitzador i companyia lliure. Descartar tots dos en la projecció segura. No extreu origen ni destinació. |
| Tres visites amb hora, PDF i PNG | 3/3 amb hora en un dia |
| Brussel·les, pàgines de text de la prova del repositori | 17 propostes amb hora, dos dies, mateix recompte que la transcripció anotada. Sense prova de l’OCR del PDF original. |
| Aran, PDF de regressió del repositori | Sense disposició, cap candidata. Amb disposició o ordre brut, 10 propostes amb hora i dos dies. Referència anotada manualment, 17 propostes, 10 amb hora, quatre dies. Igualar el recompte d’hores no demostra associacions correctes. |

105 proves existents superades amb `node --test scripts/{personal-account,import-text-extractor,import-proposal,import-reservation,import-itinerary-pdf,import-itinerary-brussels,aran-pdf-import,aran-continuous-table,riga-pdf-import-regression,import-itinerary-write,import-itinerary-review-ui}.test.mjs`. Aquestes proves cobreixen el contracte actual. Els replays amb transcripció preparada no certifiquen la futura lectura local.

## Circuit proposat

1. Rebutjar qualsevol font de cartera o categoria Personal abans de descarregar-la. No oferir documents històrics dubtosos. Per als fitxers nous, treballar en memòria en un worker aïllat, sense xarxa, telemetria, URL externs ni persistència. Validar format, dimensions, pàgines i volum descomprimit. Destruir estat i worker en cancel·lar, canviar de titular o sortir. Detectar possibles documents d’identitat, sanitaris o mixtos localment i excloure el conjunt dubtós. L’absència d’indicis no és una garantia.
2. PDF amb text, avaluar PDF.js empaquetat localment per conservar coordenades, columnes, capçaleres i pàgines. Per imatges o escanejos, avaluar Tesseract.js/WASM amb recursos i llengües autoallotjats. Una pàgina cada vegada, sense CDN ni descàrrega segons el contingut. Rebutjar fitxers xifrats, ambigus, il·legibles o massa grans. Sense fallback al núvol.
3. Reutilitzar `extractImportProposalFromText`, `extractItineraryProposalFromPages` i el tractament de blocs d’`itineraryPdfTranscriptToProposal`. Reconstruir en local les files hora–activitat amb geometria. Exigir context operatiu inequívoc, dates dins del viatge, calendari real, hores vàlides i relacions coherents. Conservar explícitament hores aproximades, alternatives i dades absents. Si hi ha dubte, ometre el camp o aturar la proposta. No deduir un horari exacte.
4. Construir un objecte nou per llista positiva, sense copiar l’objecte de l’extractor. Només tipus tancats, dates i hores justificades, codis contrastats amb catàlegs locals i identificadors de lloc verificats. Derivar títols dels catàlegs o demanar-los manualment. Mai arrossegar OCR, nom de fitxer, metadades, fragments d’evidència, noms de persones, localitzadors, números documentals, codis de barres, dades sanitàries, notes o adreces lliures. No fabricar evidència per satisfer un validador. Si no es pot aportar l’evidència exigida, mantenir el camp fora de la proposta.
5. Mostrar la revisió local amb omissions explícites. Impedir que l’original o els candidats bruts entrin als esborranys, `sessionStorage`, registres, mapes, resolució de llocs, guia cultural, context del dia o altres crides externes. Mantenir separada la procedència dels camps i impedir reenviaments posteriors a IA. Si la procedència es perd en desar, bloquejar aquesta sortida fins a resoldre el contracte. La confirmació humana només autoritza desar els valors operatius admesos.
6. Reutilitzar normalització, revisió, detecció de duplicats, conflictes, substitucions, confirmació, cancel·lació i reintents idempotents. Canviar només la font d’entrada un cop superats els controls.

## Decisió sobre el desament

La reserva nova es vinculava primer al fitxer pujat. L’itinerari puja l’original en confirmar. El contracte actual de `commit_itinerary_reconciliation` exigeix un `p_document_id` existent del viatge i la identitat estable depèn d’aquesta referència. No serveix inventar un UUID ni desactivar la comprovació.

- **A · Recomanada per al pilot.** Per a fitxers nous, crear des de zero un resum operatiu amb el `jsPDF` existent, sense reutilitzar pàgines, metadades, adjunts, OCR ni imatges. Marcar-lo com a resum generat, mai com a comprovant original. Mostrar exactament què es compartirà i demanar confirmació. Reutilitzar el mateix ID en reintents i reconciliar les noves versions. Preveure recuperació si el resum es desa i la reconciliació falla. Pot evitar canvis SQL per a la vinculació. Cal aprovar el canvi de significat, validar la procedència posterior i conservar els originals ja vinculats sense duplicar-los.
- **B · Origen local sense document compartit.** Si no es vol un resum compartit, proposar una font d’importació persistent pròpia amb identitat estable, RLS i historial de revisió. Requereix revisar l’RPC, els vincles i la idempotència abans de preparar SQL.
- **C · Si no s’aprova cap opció.** Mantenir la PR sense publicar. L’entrada manual només és una contingència. Separar el perfil no resol el risc dels importadors antics.

## Permisos històrics de Personal

Consulta de catàlegs i configuració de Supabase, sense consultar files documentals, llistar objectes ni crear URL. RLS activa i bucket `trip-documents` privat. Les polítiques permissives de `travel_documents` autoritzen SELECT, UPDATE i DELETE per pertinença al viatge. INSERT també comprova l’autor. A `storage.objects`, el primer directori identifica el viatge i hi ha diverses polítiques permissives per membres. Cap excepció específica per a Personal. Els privilegis del rol autenticat inclouen les quatre operacions. Això indica exposició potencial, sense evidència d’accessos efectius ni del nombre de documents.

Ocultar la categoria al client no revoca drets. No assumir que qui puja el fitxer és el titular. Abans de publicar, proposar una restricció coordinada de files i objectes que denegui per defecte els casos sense titular acreditat, eviti reclassificació o substitució i cobreixi llistat, descàrrega i signatura. Afegir una altra política permissiva no neutralitza les existents. Revisar també URL ja signades, versions antigues i còpies offline. Qualsevol actuació sobre documents històrics necessita autorització separada.

## Cost i condicions d’acceptació

Cap cost per crida d’IA ni servei nou en la via local. Costos possibles de desenvolupament, revisió de llicències, manteniment de dependències, descàrrega i allotjament dels recursos OCR, CPU, bateria, memòria i emmagatzematge de resums. Mesurar abans d’aprovar dependències.

- Provar en Chromium, WebKit i iPhone/PWA els cinc idiomes, PDF natiu, taules, escanejos, fotos girades i borroses, documents mixtos, canvi d’any, Aran, Riga, Brussel·les, transports i vols amb diversos passatgers. Comparar camp a camp amb les referències, inclosos dies sense hora i alternatives. No modificar els llindars ni els replays.
- Amb marcadors sintètics únics en text, imatge, QR, EXIF i noms neutres, verificar zero sortides de dades no admeses a xarxa, proveïdors, cachés, esborranys i errors, també en reobrir, canviar de compte i consultar funcions posteriors. Provar els dos handlers sense substituir la protecció de producció.
- Verificar revisió, cancel·lació sense escriptures, doble clic, tall de xarxa, reintent, actualització, desfer i conservació dels enllaços. Validar permisos amb titular, membre, propietari diferent i extern sobre casos sintètics autoritzats, tant per API com per Storage. Cap migració ni prova sobre dades reals en aquest estudi.
