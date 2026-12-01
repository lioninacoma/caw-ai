[English](concepts.md) · Deutsch

# Begriffe

Die Wörter, die caw benutzt, die Regeln, nach denen es jeden Schritt beurteilt, was caw nicht ist, und häufige Fragen.

## Glossar

| Begriff | Bedeutung |
|---|---|
| Testplan | Ein Test in normaler Sprache, `caw/tests/<test>.yaml`: seine Schritte, die Rolle und ob er Daten schreibt. Deiner. |
| Schritt | Eine Sache, die ein Nutzer tut (`do`), und das eine Ergebnis, das danach stimmen soll (`expect`), mit einer `id` wie `S3` und einem `name`. |
| Prüfung | Der Ausdruck, der das erwartete Ergebnis eines Schritts auf der Seite belegt. Eine je Schritt, in der Aufzeichnung. |
| Aufzeichnung | Wie der Agent den Plan gegangen ist, `caw/recordings/<test>.yaml`: je Schritt seine Aktionen als Playwright-Locators und seine Prüfung. |
| Lauf | Eine Wiedergabe der Aufzeichnung, ohne KI. Sein Urteil ist der Exit-Code, sein Bericht liegt in `.caw/runs/<lauf>/`. |
| Regressionstest | Ein aufgezeichneter Test in `caw/tests`, lokal und in CI abgespielt. |
| Offener Schritt | Ein Schritt am Ende eines Tests, der geschrieben, aber noch nicht aufgenommen ist. Läufe spielen den Rest und nennen ihn. |
| Wirkung | Was eine Aktion ändert: Bedienelemente, beantwortete Requests, die Form von JSON-Antworten, Konsolenmeldungen. Über fünf gesunde Läufe gelernt, dann eingefroren. |
| Vergleichswert | Die Requests eines Schritts: Namen, Dauern, Parameternamen. Vom ersten gesunden Lauf gelernt. |
| Einschätzung | Wer an einem gescheiterten Schritt wahrscheinlich schuld ist: `app`, `environment`, `test` oder `unclear`. Ohne KI. |
| Entwurf | Ein Test, den der Agent aus einem Fehlerbericht geschrieben hat, in `caw/drafts`. Er wird zum Regressionstest, sobald er mit dem Fehler rot und mit dem Fix grün war. |
| Rot-Beleg | Der Lauf, in dem ein Entwurf an seinem letzten Schritt scheiterte, solange der Fehler da war (`red` im Entwurf). |
| Übernehmen | Verschiebt einen grünen Entwurf nach `caw/tests`, nachdem auch die anderen Tests bestanden haben, mit einem Fix-Bericht. |
| Delta | Die getesteten Commits, `<basis>..<kopf>` oder ein Commit, genannt im Bericht eines Tests, der für sie geschrieben wurde. |
| Umgebung | Eine Installation deiner App in `caw.config.json`: lokaler Dev-Server, Staging, Produktion. Sie sagt, ob der Agent dort arbeiten und ob Tests schreiben dürfen. |
| Rolle | Die Rolle eines Testnutzers. Sein Konto kommt aus `caw/.env` oder CI-Secrets, nie von caw. |
| Agent | Die KI, die aufnimmt, nachstellt und behebt: Claude Code, von caw gestartet oder deine eigene Session. |
| Werkbank | Das Browserfenster eines Laufs: die App, links die Schritte, rechts der Chat. |
| Zustand | Jeder Schritt jedes Tests als Ort zum Öffnen: die Schritte davor erledigt, seine Eingaben offen. |

## Wie caw einen Schritt beurteilt

Ein Test ist eine Liste von Schritten in normaler Sprache. Jeder Schritt sagt, was zu tun ist und was danach stimmen soll.

caw beurteilt jeden Schritt nach denselben Regeln, ohne KI, in jedem Lauf.

### Ein Schritt und sein Hash

Ein Schritt hat eine `id`, einen `name`, was zu tun ist (`do`), ein erwartetes Ergebnis (`expect`) und wahlweise einen Hinweis (`note`). Seine Aufzeichnung hält einen Hash des Schritts.

- **Im Hash:** `name`, `do`, `expect` und `note`. Änderst du eines davon, ist dieser Schritt veraltet: `run` hört mit Exit 4 auf und nennt `caw record <test>@<schritt>`.
- **Außerhalb des Hashs:** alles andere: `retry`, die `notes` des Tests, `role`, `writes`, `environments`, `start` und `caw/caw.md`. Sie zu ändern macht nie einen Schritt veraltet.

Einzelheiten: [Testdateien](test-files.de.md#was-eine-aufzeichnung-ungültig-macht).

### Eine Erwartung, eine Prüfung

Jeder Schritt hat ein erwartetes Ergebnis, und seine Aufzeichnung hat eine Prüfung dafür: einen Ausdruck, der am Ende des Schritts auf der Seite stimmen muss.

- Gespeichert wird eine Aufzeichnung nur, wenn jeder Schritt eine bestandene Prüfung hat und danach keine Aktion mehr folgt.
- Auch andere Befunde können einen Schritt scheitern lassen: harte Fehler, gelernte Wirkungen. Keiner davon macht aus einer gescheiterten Prüfung ein Bestehen.

Die Regel für Prüfungen: **Solange das erwartete Ergebnis eines Schritts gleich bleibt, bleibt auch seine Prüfung gleich.**

Die Regel gilt,

- wenn ein Schritt behoben wird,
- wenn ein Test ab einem Schritt neu aufgenommen wird,
- wenn ein ganzer Test neu aufgenommen wird, auch wenn der Schritt an eine andere Stelle gerückt ist.

Was daraus folgt:

- Bringt ein Agent für ein unverändertes erwartetes Ergebnis eine neue Prüfung, wird sein Abschluss abgelehnt.
- Nur `name`, `do` oder `note` umzuformulieren behält die Prüfung.
- Um eine Prüfung bewusst zu ändern, änderst du das erwartete Ergebnis: Die Entscheidung zeigt es, und [`caw audit`](guide.de.md#kein-test-wird-unbemerkt-schwächer-audit) listet es.

### Wer was ändern darf

| Wer | Was | Wie |
|---|---|---|
| Du | Den Testplan: Schritte mit `name`, `do`, `expect`, `note` und `retry`, die `notes` des Tests, `role`, `writes` und `environments`. | Von Hand in `caw/tests`, oder indem du einen Plan freigibst, eine Aufzeichnung übernimmst, eine Empfehlung annimmst oder auf „Neue Wirkung übernehmen“ oder „… verwenden“ klickst |
| Der Agent | Die Aufzeichnung des freigegebenen Plans: je Schritt seine Aktionen und eine Prüfung. Er schlägt Pläne und Empfehlungen vor; du entscheidest. | Nur über die festen Befehle von caw. Eine neue Prüfung für ein unverändertes erwartetes Ergebnis wird abgelehnt |
| caw | Was es aus gesunden Läufen lernt: Vergleichswerte der Requests und Wirkungen je Aktion. Dazu der Hash, Laufkennung und Daten als Platzhalter und der Rot-Beleg eines Entwurfs. | Ohne KI, in der Aufzeichnungsdatei. Gelerntes überschreibt nie deinen Plan |

### Wirkungen und Vergleichswerte

caw lernt zweierlei aus gesunden Läufen:

- **Wirkung, je Aktion:** Nach jeder Aktion misst caw den Zustand der Bedienelemente, die beantworteten Requests, die Form der JSON-Antworten und Konsolenmeldungen.
- **Vergleichswert, je Schritt:** die Requests des Schritts mit Name, Dauer und Parameternamen, nie Werte.

So werden Wirkungen gelernt:

1. caw lernt sie über die ersten fünf gesunden Läufe und behält nur, was in allen gleich war.
2. Dann friert es sie ein: Kein Lauf ändert sie mehr.
3. Danach ändert sie nur noch „Neue Wirkung übernehmen“ oder das Löschen von `effects`.

Wo gelernt wird:

- Nur auf der Umgebung, auf der der Test aufgenommen wurde (`recordedOn`).
- Nur in Läufen außerhalb von CI; in CI nur mit `--learn`.
- Verglichen wird auf jeder Umgebung.

Einzelheiten: [Wirkung je Aktion](guide.de.md#wirkung-je-aktion).

### Die Einschätzung: Anwendung, Umgebung, Test oder unklar

Scheitert ein Schritt, nennt caw die Seite, die wahrscheinlich schuld ist. Es nutzt, was der Browser gesehen hat: die Requests gegen die Vergleichswerte, harte Fehler, eine verlorene Anmeldung, abweichende Wirkungen.

| Seite | Bedeutung |
|---|---|
| `app` | Die Anwendung |
| `environment` | Ein langsamer oder fehlender Server, eine verlorene Anmeldung |
| `test` | Ein fehlendes Ziel auf einer sonst unauffälligen Seite |
| `unclear` | Kein auffälliger Befund |

Die Einschätzung ist eine Heuristik:

- Sie gibt den Berichten ihren Typ und entscheidet über einen neuen Versuch mit `--retry-env`.
- Aus einem Scheitern macht sie nie ein Bestehen.
- Ein gescheiterter Schritt endet mit Exit 1, was die Einschätzung auch sagt.

Einzelheiten: [Einschätzung](guide.de.md#einschätzung-test-anwendung-oder-umgebung).

### Wenn sich die Oberfläche ändert

- **Gewollte Änderung, gleiche Erwartung**, etwa ein umbenannter Knopf: Behebe den Schritt („Schritt beheben“ im Chat oder `caw record <test>@S3`).
  - Die Prüfung bleibt, wie sie ist; der Agent sucht nur den neuen Weg.
  - Für ein umbenanntes Ziel schlägt caw das neue vielleicht schon mit Beleg vor („… verwenden“, [Umbenannte Ziele](guide.de.md#umbenannte-ziele)).
  - Eine geänderte Wirkung übernimmst du mit „Neue Wirkung übernehmen“.
- **Gewollte Änderung des Verhaltens:** Ändere das `expect` des Schritts selbst. Der Schritt ist dann veraltet, der Agent nimmt eine neue Prüfung dafür auf, und `caw audit` listet die Änderung.
- **Die Einschätzung zeigt auf die Anwendung:** Kläre die Ursache, bevor du etwas änderst. Ein angepasster Test würde den Fehler nur verdecken. Deshalb ist „Von Claude Code untersuchen lassen“ dann der Hauptknopf, und „Schritt beheben“ steht an zweiter Stelle, mit diesem Hinweis.

## Was caw nicht ist

- Ein autonomer Agent für exploratives Testen: Der Agent folgt deinem Plan oder deinem Fehlerticket.
- Eine Playwright-IDE: Du schreibst keine Locators und keinen Code (`caw export` ist der Ausweg).
- Ein Dienst für visuelle Tests: caw vergleicht keine Screenshots und keine Stile.
- Ein Werkzeug für API-, Last- oder Sicherheitstests: Schritte prüfen, was ein Nutzer im Browser sieht und tut.
- Ein Cross-Browser-Grid: nur Chromium.
- Ein Framework für Netzwerk-Mocks: Tests laufen gegen das echte Backend.
- Parallel: Tests laufen nacheinander.
- Ein Ticketsystem-Client: caw hält eine Ticket-ID fest, schlägt sie aber nie nach.

Andere KI-Anbieter werden nicht unterstützt: Aufnehmen, Nachstellen, Beheben und der Chat brauchen Claude Code; Wiedergaben
brauchen keine KI.

## FAQ

**Kostet jeder Lauf Tokens?**
Nein.

- Aufnehmen, Nachstellen und der Chat verbrauchen Claude-Tokens, abgerechnet über dein Claude-Code-Konto.
- Wiedergaben verbrauchen keine, lokal und in CI.
- Bevor der Agent startet, fragt der Chat einmal je Lauf (nicht, wenn deine eigene Claude-Code-Sitzung der Agent ist). Den Hinweis kannst du abschalten.
- Das Lauflog zeigt die Kosten, die Claude Code meldet.

**Sieht der Agent meine Passwörter?**
Nicht aus Versehen.

- caw meldet sich selbst an, bevor der Agent startet, und nimmt während einer neuen Anmeldung keine Befehle an.
- Der Agent, den caw startet, kann `caw/.env` nicht lesen (eine verbundene Session hat ihre eigenen Rechte) und bedient den Browser nur über feste Befehle.
- Das Passwort wird in allem, was der Agent bekommt, maskiert.

Gegen einen absichtlich fehlgeleiteten Agenten ist die Maske kein Schutz: Mit `eval` kann er einen Wert in der Seite umformen.
Nimm deshalb Testkonten: Der Agent handelt als dieser Nutzer.

**Kann `reproduce` etwas kaputt machen?**
Nur wo du den Agenten schreiben lässt.

- Auf einer Umgebung ohne `writable` wird jeder schreibende Request gesperrt.
- Produktion ist nie erlaubt.
- Der Agent ändert weder Code noch Tests.
- Der Testentwurf kommt erst nach `caw/tests`, wenn du ihn übernimmst, vorher rot und danach grün.

**Was passiert, wenn sich die Oberfläche ändert?**
Der Schritt scheitert, und der Chat sagt dir, warum.

- War die Änderung gewollt, nimmt „Schritt beheben“ diesen Schritt neu auf; der Rest des Tests bleibt, wie er ist.
- Wurde nur ein Knopf umbenannt, schlägt caw das neue Ziel mit Beleg vor.

**Meine App meldet über SSO an.**
Zwei Wege:

- Lass caw das Formular des Identitätsanbieters mit `signIn.steps` füllen (`init --explore-only` schlägt sie vor).
- Oder melde dich einmal von Hand mit `caw role login` an und lass caw die gespeicherte Sitzung nutzen.

**Meine App hat keine Anmeldung.**
Lass `signIn` und `roles` in der Config weg. `init` macht das für dich, wenn es kein Anmeldeformular findet.

**Ist das Playwright?**
Es steuert mit Playwright dein installiertes Chrome, und Aufnahmen speichern Playwright-Locators. Du schreibst keinen
Playwright-Code; `caw export` macht aus einem Test einen, wenn du aussteigen willst.
