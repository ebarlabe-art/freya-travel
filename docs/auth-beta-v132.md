# Vola Vola · Correu de la beta externa

Proposta per a l’Eva, 14 de desembre de 2026. La PR només canvia el client i prepara dues plantilles. No activa cap servei, plantilla o configuració de producció.

## Proposta SMTP

Recomano començar amb **Resend Free** com a proveïdor SMTP de Supabase Auth. El servei per defecte de Supabase restringeix els destinataris i no garanteix el lliurament a participants externs. Amb un domini verificat i els registres de lliurament de Resend es poden distingir els missatges lliurats, ajornats i rebutjats.

| Concepte | Previsió per a la beta |
| --- | --- |
| Pla gratuït | 0 USD al mes, fins a 3.000 missatges al mes i 100 al dia |
| 20 participants | Un registre, un reenviament i una recuperació per persona sumarien 60 missatges |
| Domini | Sense cost addicional si ja tenim domini amb accés DNS. Si en cal un de nou, pressupostar-ne el registre i la renovació per separat |
| Si se supera el límit | Espaiar les altes. Abans d’ampliar el pla, revisar amb l’Eva el consum i la tarifa vigent |

Imports i quotes orientatius. La xarxa de treball no ha permès consultar la [tarifa de Resend](https://resend.com/pricing). Verificar-la abans de contractar. El límit de Supabase és independent. La [guia de SMTP](https://supabase.com/docs/guides/auth/auth-smtp) indica un límit inicial de 30 missatges per hora amb SMTP propi. Comprovar el valor efectiu al tauler i començar amb grups petits, per exemple 10 altes per hora, reservant marge per a recuperacions. El minut d’espera del client evita repeticions accidentals i no garanteix que la quota del servidor s’hagi restablert.

## Només després de l’autorització

1. Confirmar un subdomini propi per a correu transaccional. Cal accés DNS. GitHub Pages no dona control sobre el DNS de github.io. Validar SPF i DKIM amb els registres indicats pel proveïdor, configurar DMARC i revisar rebots i queixes.
2. Crear una clau d’enviament limitada al domini. A Supabase Auth, configurar [SMTP de Resend](https://resend.com/docs/send-with-smtp) amb `smtp.resend.com`, port 587 amb STARTTLS, usuari `resend` i la clau com a contrasenya. Remitent «Vola Vola» amb una adreça del domini verificat. La clau només va al camp secret de Supabase. Desactivar el seguiment de clics i la reescriptura dels enllaços.
3. Mantenir **Confirm email activat**. Comprovar la URL del lloc i la llista de redireccions autoritzades, sense comodins.

   - Confirmació i retorn a l’app — `https://ebarlabe-art.github.io/freya-travel/`
   - Recuperació — `https://ebarlabe-art.github.io/freya-travel/?view=password-recovery`

4. Conservar una còpia dels valors i plantilles anteriors per poder revertir els canvis. A [Email Templates de Supabase](https://supabase.com/docs/guides/auth/auth-email-templates), assignar [confirmation.html](../supabase/templates/confirmation.html) a **Confirm signup** i [recovery.html](../supabase/templates/recovery.html) a **Reset password**. Assumptes proposats «Vola Vola · Confirma el correu» i «Vola Vola · Canvia la contrasenya». Els cossos trien l’idioma a partir de `.Data.language` del registre, amb català per defecte per als comptes antics. Aquesta dada només determina el text. Els botons utilitzen l’URL de verificació de Supabase sense modificar-la.
5. Validar amb bústies de prova autoritzades abans d’obrir la beta. Confirmar que no es pot entrar sense verificar el correu, comprovar la recepció i el remitent, obrir el correu des del mòbil i tornar a l’app. Provar la recuperació i un enllaç reutilitzat amb una sessió ja oberta. Comprovar que els filtres de la bústia no consumeixen l’enllaç abans que l’obri la persona. No compartir URL amb tokens ni incloure-les en captures.

En una PWA instal·lada, el correu pot obrir el navegador en una sessió separada. Després de confirmar, es pot tornar a la icona de Vola Vola i iniciar sessió. No es transfereixen tokens manualment entre contextos.
