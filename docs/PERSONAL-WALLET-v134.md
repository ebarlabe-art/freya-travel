# Cartera personal · proposta pendent de decisió

La v134 només mostra el catàleg i exemples sintètics. Cap formulari de document, fitxer, taula, clau ni procés de recuperació actiu. No s’importen documents de viatges. El perfil d’Auth i la foto de perfil queden fora de la cartera. No s’hi ha de desar documentació.

## Decisions que requereixen aprovació

1. Recomanem xifratge al dispositiu abans de qualsevol pujada. Una clau aleatòria per document xifra camps i còpies amb AES-GCM de 256 bits, nonce únic per operació i context autenticat amb titular, document, versió i fragment. Una clau mestra aleatòria embolcalla les claus de document. Cal una biblioteca auditada, proves de rotació, integritat, XSS i revisió independent. El xifratge en repòs del proveïdor no és xifratge d’extrem a extrem.
2. Recuperació proposada amb codi aleatori d’alta entropia custodiat per la persona i verificat abans d’activar la cartera. El servidor només conserva claus embolcallades. Un dispositiu nou exigeix autenticació recent i el codi o transferència des d’un dispositiu desbloquejat. Canviar la contrasenya o recuperar el correu no desxifra la cartera. Perdre el codi i tots els dispositius implica perdre el contingut. Alternativa amb custòdia de recuperació per un tercer, més fàcil de recuperar però amb accés potencial del custodi, descartada fins a decisió expressa.
3. Sense compartició. Una fase posterior requeriria consentiment per document, destinatari i durada, revocació i rotació. Revocar no esborra còpies ja obtingudes. Cap autorització habilitarà IA.

## Contracte exigible abans d’activar

- RLS en cada operació amb titular igual a auth.uid(), inclosa la comprovació d’escriptura. Sense trip_id ni polítiques de membres. Bucket privat exclusiu, identificadors aleatoris, objectes xifrats i descàrrega autenticada sense URL pública. Sense drets de llistat transversal. No usar claus privilegiades al client.
- Índex, tipus, números, titular, dates, imatges, còpies i avisos privats es processen localment després de desbloquejar. Només últims quatre caràcters visibles i revelació temporal amb autenticació recent. Sense dades sensibles en notificacions, URL, estat d’historial, logs, telemetria, analítiques, errors, cachés HTTP o del service worker, exportacions, àlbum ni IA.
- En suspendre, tancar sessió o canviar de compte, bloqueig immediat, revocació d’URL de memòria, invalidació d’operacions pendents i retirada de contingut i claus de memòria. No es pot garantir l’esborrat físic de memòria JavaScript.
- Eliminació confirmada i idempotent de totes les còpies, índexs i claus embolcallades amb registre de baixa opac per evitar ressuscitar dades en sincronitzar. Cal definir la retenció de backups i la purga en dispositius desconnectats abans de prometre esborrat irreversible.
- Offline desactivat. Només viable amb claus vinculades al dispositiu protegides per verificació local, còpies xifrades separades per titular i caducitat curta. Verificar disponibilitat i resistència en Safari/PWA i Android. Si no hi ha garanties, només lectura en línia desbloquejada. El gestor offline de viatges no és una cartera.
- Comprovació determinista per data civil, sense inferir normes frontereres. Caducitat anterior a la sortida, durant el viatge inclòs el dia de tornada, posterior o desconeguda. Cap resultat acredita l’entrada a un país.
- Proves prèvies obligatòries amb dos comptes del mateix viatge, inclòs el propietari, i un extern. Provar CRUD, llistat, accés directe per identificador, objectes, claus, revocació, recuperació, compte canviat durant una descàrrega, restauració de còpies i absència de trànsit a IA. La prova de la interfície sense persistència no substitueix la verificació de RLS.

## Documents històrics

La categoria antiga Personal pertanyia al circuit compartit. No migrar ni copiar aquests objectes automàticament. Abans de publicar cal revisar permisos de les files i objectes històrics i definir amb la titular una retirada segura. Ocultar-los a la interfície no revoca drets previs.
