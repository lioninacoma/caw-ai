[English](guide.md) · Deutsch

# Handbuch

Wie caw im Einzelnen arbeitet. Zum Nachschlagen: [Befehle](commands.de.md), [Konfiguration](configuration.de.md) und [Testdateien](test-files.de.md).

**Kapitel:**

1. [Erwartungen vor dem Bildschirm](#erwartungen-vor-dem-bildschirm)
2. [Tests in normaler Sprache: einmal aufnehmen, ohne KI abspielen](#tests-in-normaler-sprache-einmal-aufnehmen-ohne-ki-abspielen)
3. [Einordnen und reparieren](#einordnen-und-reparieren)
4. [In CI](#in-ci)
5. [Einen Fehler nachstellen: `reproduce`](#einen-fehler-nachstellen-reproduce)
6. [Ein Test für ein Ticket oder ein Delta](#ein-test-für-ein-ticket-oder-ein-delta)
7. [Jeden Zustand erreichen und entwickeln](#jeden-zustand-erreichen-und-entwickeln)
8. [Export nach Playwright](#export-nach-playwright)
9. [Weiteres](#weiteres)

Weitere Seiten: [Begriffe](concepts.de.md) · [Sicherheit und Daten](security.de.md) · [Claude Code und der Agent](mcp.de.md) · [Werkbank, Konsole und Berichtsseite](workbench.de.md)

## Erwartungen vor dem Bildschirm

Der Testplan kann vor dem Bildschirm da sein. Du schreibst, was ein Schritt tun soll und was danach stimmen soll; caw sagt dir, was noch fehlt.

### Offene Schritte

Schritte, die du ans Ende eines Tests schreibst, ohne sie schon aufzunehmen, sind offen.

- **`run`** spielt die aufgenommenen Schritte ab und besteht. `run --all` zählt den Test als bestanden.
- **Wo sie genannt werden:** im Terminal, in `report.md`, in `result.json` und in `list` (`pending (S4, S5)`).
- **`run --strict`** endet mit Exit 4, solange etwas offen ist.
- **`open <test>@S4`** mit S4 als erstem offenem Schritt übergibt dir das Fenster an seinem Einstieg.

Nur das Ende zählt. Weiter mit Exit 4 enden: ein nicht aufgenommener Schritt vor einem aufgenommenen, ein nach der Aufnahme geänderter Schritt und ein Test ganz ohne Aufzeichnung.

Einzelheiten: [Testdateien](test-files.de.md#offene-schritte).

## Tests in normaler Sprache: einmal aufnehmen, ohne KI abspielen

Ein Test ist ein Plan in normaler Sprache. Du gehst ihn einmal im Browser durch, oder der Agent tut es; caw speichert, was getan wurde, und spielt es ab dann ohne KI ab, lokal und in CI.

### Drei Wege

| Befehl | Was passiert | KI und Chat | Umgebung |
|---|---|---|---|
| `record <test> --env <umgebung>` | Testplan neu aufnehmen oder ablösen | immer | nur Umgebungen mit `agent` |
| `run <test> --env <umgebung>` | Testlauf nach Plan | Chat auf Umgebungen mit `agent` von Anfang an daneben; der Agent erst nach deiner Nachricht, deinem Klick auf „Von Claude Code untersuchen lassen“ oder „Schritt beheben“, oder mit `--explain` | alle |
| `record <test>@S4 --env <umgebung>` | Ab S4 bis zum Ende neu aufnehmen. S1 bis S3 laufen ohne den Agenten, dann folgt der Agent dem alten Plan ab S4; einen Prüflauf vorher gibt es nicht, die Ursache klärst du also mit `run` | immer | nur Umgebungen mit `agent` |

Daneben gibt es `open`:

- `open --env <umgebung>` öffnet die Anwendung angemeldet, mit Werkbank und Chat, aber ohne Test, siehe [Befehle](commands.de.md#open).
- `open <test>` spielt vorher einen Test ab.
- `open <test>@S4` hält am Einstieg in S4 an, siehe [Zustand herstellen und übernehmen](#zustand-herstellen-und-übernehmen).

`<umgebung>` ist ein Name aus `environments`, etwa `local`. Mandanten sind eigene Umgebungen (`extends`).

**Testplan** heißt: eine YAML-Datei je Test unter `caw/tests/<test>.yaml`. Sie enthält die Testschritte; ihre Aufzeichnung steht in `caw/recordings/<test>.yaml`, siehe [Testdateien](test-files.de.md).

```bash
# Neuer Test: vorführen, Plan freigeben, am Ende übernehmen
# (--role entfällt, wenn caw.config.json nur eine Rolle kennt)
caw record bestellung --env local --role kunde

# Testen, ohne KI
caw run bestellung --env local

# Testen, bei Fehlern oder Warnungen empfiehlt der Agent im Chat (kostet Token)
caw run bestellung --env local --explain

# Testen ohne Chat wie in CI, mit oder ohne sichtbares Fenster
caw run bestellung --env local --no-chat
caw run bestellung --env local --headless

# Bis zum Einstieg in S4 (S1 bis S3 ausgeführt, seine Eingaben offen) und dort am lokalen Code weiterarbeiten
caw open bestellung@S4 --env local

# Ab S4 bis zum Ende neu aufnehmen
caw record bestellung@S4 --env local
```

In Claude Code reicht ein Satz: „bring mich dahin, wo der Warenkorb gefüllt ist“. Die Session sucht Test und Schritt und startet `open`. Passt nichts, schlägt sie `record` vor.

### Testplan aufnehmen: `record`

Die Rolle nennst du nur beim ersten Mal. Das Tool schreibt `role` und `writes` (`true`, außer mit `--read-only`), nie `environments`. Bei einer Neuaufnahme bleiben sie erhalten.

Claude Code bzw. Docker, Token und Image werden vorab geprüft, damit deine Vorführung nicht umsonst ist.

1. **Start.** Chrome und der Chat gehen auf, du bist angemeldet. Der Chat fragt, wie es losgeht:
   - **Neuer Test:** „Selbst vorführen“ oder „Beschreiben, Claude Code nimmt auf“.
   - **Bestehender Test:** selbst vorführen oder der Agent folgt dem Testplan.
   - **Beschreiben** heißt: Du schreibst in den Chat, was der Test tun soll. Du kannst dabei zu der Seite gehen, um die es in einem Satz geht; jede Nachricht behält die Seite, auf der sie entstand. Der Chat bestätigt sie mit ihrer Nummer (H1, H2 …), wie die Freigabekarte sie zeigt. Klicks werden nicht aufgenommen, „An Claude Code übergeben“ beendet es, und der Agent findet den Weg selbst.
2. **Ablaufplan.** Der Agent legt den Entwurf als Karte im Chat vor: je Testschritt ID, Titel, Aktion und ein erwartetes Ergebnis, dazu Hinweise mit Annahmen und offenen Fragen.
   - Der Plan ist die spätere Testdatei ohne Aufzeichnung, YAML mit `notes` und `steps`. Metadaten oder Aufzeichnungen, die der Agent dort einträgt, wirft das Tool weg.
   - Du gibst frei oder schreibst, was anders sein soll, und der Agent legt eine neue Fassung vor.
   - Bis zur Freigabe weist der Host jede Aktion in der Anwendung als `plan-required` ab, Lesen geht.
3. **Ausführen.** Der Agent geht den Weg in einem frischen Browser. Du kannst pausieren, schreiben, Elemente markieren und klicken.
   - Ändert sich der Weg grundlegend, legt der Agent eine neue Fassung vor.
   - Alle Aktionen seit der letzten Prüfung gehören zum nächsten Schritt des Plans, deshalb muss der Agent in dieser Reihenfolge prüfen (`step-order`).
4. **Bereinigen.** Der Agent geht von sich aus die Aktionen durch und nennt im Chat, was wegfällt, ohne dass du freigeben musst. Screenshots und das erste von zwei `fill` aufs selbe Feld streicht das Tool selbst.
5. **Prüflauf.** Das Tool spielt die Aufzeichnung ohne den Agenten ab, im Chat daneben siehst du den Fortschritt. Scheitert ein Schritt, bietet der Chat an, ihn zu beheben, auch im noch nicht übernommenen Entwurf.
6. **Ablösen.** Der Chat zeigt eine Karte „Prüflauf bestanden“ mit dem, was übernommen würde; Warnungen und über die Position gewählte Aktionen lassen sich aufklappen.
   - Dazu „Testplan übernehmen (N Schritte)“ oder „Entwurf verwerfen“, das ein zweiter Klick bestätigt. Erst dann wird die Testdatei geschrieben.
   - Besteht der Prüflauf nicht, bleibt der alte Testplan unberührt; Plan (`plan.yaml`) und Entwurf (`test-draft.yaml`) liegen im Lauf-Ordner.
   - Committet wird nichts automatisch.

**Testdaten:** Läufe mit `writes: true` hinterlassen Daten: je einen Datensatz vom Agenten und vom Prüflauf, je Beheben bis zu zwei weitere. Auch was der Agent gestrichen hat, ist in der Anwendung passiert.

#### Was in der Aufzeichnung steht

- **Was aufgezeichnet wird:** Erfolgreiche `click`, `fill`, `type`, `press`, `goto`, `reload`, `wait-ready`, `remember` und `check`. Fehlversuche, `eval` und `snapshot` fehlen.
- **Vollständigkeit:** Gespeichert wird nur, wenn jeder Schritt ein bestandenes `check` hat und danach keine Aktion mehr folgt. Sonst nennt die Ausgabe, was fehlt, und der Lauf endet mit `fail`.
- **Stabile Ziele:** Statt Referenzen speichert die Datei, wie ein Mensch das Element findet, als Playwright-Locator.
  - Er nutzt Rolle und vollständigen Namen, Beschriftung oder Text, eingegrenzt auf den Dialog oder die Zeile darum, z. B. `getByRole('dialog', { name: 'Neue Bestellung' }).getByRole('button', { name: 'Senden', exact: true })`.
  - Für ExtJS-Komponenten ohne Rolle auch `locator('extjs=…')` ([ExtJS](extensions/extjs.de.md)).
  - Listeneinträge hängen damit am Text; ändern sich die Daten, scheitert der Schritt.
- **Umwege:** Der Agent nennt beim Einreichen, was nicht zum Weg gehört (`"omit": [12, "14-16"]`).
  - Sind alle Schritte bestanden, ist `omit` Pflicht, auch leer, und die Ablehnung zeigt dem Agenten die ganze Aktionsliste.
  - Prüfungen und `remember` lassen sich nicht streichen. Der Bericht listet alles Gestrichene.
  - Übersieht der Agent einen Umweg, bleibt er drin. Der Prüflauf beweist, dass der Weg läuft, nicht dass er der kürzeste ist.
  - Prüfe die Datei vor dem Commit, denn ihre Ausdrücke laufen später ohne den Agenten in der angemeldeten Seite.
- **Laufkennung:** Jeder Lauf hat eine eigene `runTag`, z. B. `CAW-20261105185233`. Der Agent schreibt sie in Freitexte, an denen sich ein Datensatz wiedererkennen lässt.
  - Die Aufzeichnung speichert `{{runTag}}`, und jedes Abspielen setzt seinen Wert ein. So findet ein Lauf seinen eigenen Datensatz statt den eines früheren.
  - Bildet die Anwendung aus dem Namen eine Adresse in Kleinbuchstaben (`/akten/akte-caw-20261105185233`), steht dort `{{runTagLower}}`.
- **Daten relativ zu heute:** Ein Datum höchstens 60 Tage vor oder nach dem Aufnahmetag (im Format der Browsersprache oder `JJJJ-MM-TT`) speichert die Aufzeichnung als `{{date}}`, `{{date+7}}` bzw. `{{isoDate-1}}`.
  - `{{date}}` schreibt das Datum, wie die Sprache es schreibt (`de-DE` 23.11.2026, `en-US` 11/23/2026).
  - Das Abspielen setzt das Datum seines Tages ein, so scheitert ein Test nicht am nächsten Tag an „Datum liegt in der Vergangenheit“.
  - Daten weiter weg bleiben fest.
- **Werte aus dem Lauf:** Eine Bestellnummer gibt es bei jedem Lauf neu. Der Agent liest sie mit `remember bestellnr "<ausdruck>"`, die Aufzeichnung speichert danach `{{bestellnr}}` samt Ausdruck, und das Abspielen liest den Wert neu aus der Seite. Einen leeren Wert weist der Befehl ab.
- **Projektkontext über Tests hinweg:** `caw/caw.md` ist für die Tests, was CLAUDE.md für Claude Code ist: relevante Infos zum Projekt und Eigenheiten der Anwendungen.
  - Du hältst sie von Hand und checkst sie ein, etwa „die Suche merkt sich die letzte Eingabe“. Nur Verhalten, keine personenbezogenen Daten.
  - Der Agent bekommt sie in jedem Lauf, in dem er arbeitet.
  - Die Datei zählt nicht zum Schritt-Hash, eine Änderung entwertet also keine Aufzeichnung. Betrifft eine Notiz den Weg, nimm neu auf.

**Grenzen:**

- **Der Agent kann beim Suchen schreiben.** Eine Schreibsperre gibt es bewusst nicht: In vielen Anwendungen hängen Abschicken und Folgeschritte voneinander ab, und lesende und schreibende Requests sehen auf HTTP-Ebene oft gleich aus. Stattdessen gilt:
  - Aufnahme nur auf Umgebungen mit `agent` und nur mit Testkonten.
  - Die Leitfaden-Regel „nur eigene Datensätze“, die Freigabe des Plans und das Schrittbudget.
  - Der Bericht listet unter „Schreibende Aufrufe“ jeden schreibenden Request an die Hosts der Anwendung, mit Namen und ohne Parameterwerte.
- **Was als schreibender Request zählt:**
  - Lesend ist ein Request mit GET, HEAD oder OPTIONS, eine GraphQL-Query oder einer, auf den ein Muster aus `reads` passt.
  - An- und Abmelden, Sitzung und Token zählen nicht (Pfade, die auf login, logout, session, token, auth, refresh, csrf u. Ä. enden).
  - Alles andere schreibt.
  - Requests an Anmeldedienste aus `allowHosts` und an fremde Hosts (Analytics, CDNs) machen einen Test nie schreibend.
- **Schrittbudget:** `--max-actions` (sonst `maxActions` aus der Config, sonst 100) zählt `click`, `fill`, `type`, `press`, `goto` und `reload` des Agenten, auch gescheiterte. Was du selbst vorführst, zählt nicht.
- **Der Agent reagiert nicht sofort:** `claude -p` läuft ohne Eingabe, Nachricht und Pause greifen vor der nächsten Aktion. „Abbrechen“ wirkt sofort.

### Testlauf: `run`

Spielt die Aufzeichnung ohne Modell, Docker und Token ab.

- **Chat:** Auf Umgebungen mit `agent` steht der Chat von Anfang an neben dem Fenster, außer in CI (Variable `CI` gesetzt), mit `--no-chat` oder `--headless`. Er zeigt jede Aktion (`S3 · 4/12 click …`) samt neuer Versuche, die Eingabe ist gesperrt.
- **Terminal:** Die erste Zeile nennt den Modus und ob der Lauf Vergleichswerte lernt (jeder Lauf außerhalb von CI, in CI nur mit `--learn`). Die letzte Zeile nennt, was sich an den Dateien des Tests geändert hat.
- **Der Lauf besteht:** Der Chat meldet das samt Warnungen und wartet nicht. Er schließt mit dem Lauf oder bleibt bei [`open <test>`](#zustand-herstellen-und-übernehmen) neben dem übergebenen Fenster.
- **Ein Schritt scheitert:** siehe [Einen Schritt beheben](#einen-schritt-beheben).
- **Die Aufzeichnung fehlt ganz:** Exit 4; die Ausgabe nennt `record`.
- **Ein Schritt ist veraltet:** Exit 4; die Ausgabe nennt `record <test>@<schritt>`, um ab diesem Schritt neu aufzunehmen.

Wie ein Lauf sich verhält:

- **Warten:** Es gibt keine festen Pausen. Ein Schritt wartet, bis sein Ziel sichtbar und nicht überdeckt ist. Das deckt Lademasken, Overlays und Dialoge in Dialogen ab, denn nur der oberste Dialog ist klickbar. `check` wiederholt die Prüfung, bis sie stimmt oder das Zeitlimit abläuft.
- **Zeitlimits:** Standard sind 30 Sekunden je Schritt.
  - Änderbar mit `--step-timeout` (etwa `--step-timeout 45s`) oder von Hand je Aktion mit `timeoutMs` und je Prüfung mit `recording.timeoutMs` in der Testdatei.
  - Klärt oder behebt der Agent aus dem Lauf heraus, gelten `--agent-timeout <dauer>` (Standard 60m) und `--max-actions <n>` wie bei `record`.
- **Fehler:** Scheitert ein Schritt, nennt der Bericht den Testschritt samt Aktion und verweist auf einen Screenshot. Aufräumschritte wie „Abbrechen“ laufen dann nicht mehr, ein angelegter Datensatz kann offen bleiben.
- **Fehlschläge:** Das beendet das Abspielen beim nächsten Schritt:
  - Konsolenfehler, Skriptfehler, fehlgeschlagene Requests und HTTP-Status ab 500.
  - Sichtbare Dialoge, Fehlermeldungen und Meldungen aus `messageSelectors`, die bei der Aufnahme nicht vorkamen, wobei Zahlen im Text nicht zählen. Ein Dialog mit Eingabefeldern ist Bedienung, keine Meldung.
  - Verlorene Anmeldung, eine nicht geladene Anwendung (bei `extjs`: kein ExtJS auf der Seite), eine stehen gebliebene Lademaske (`aria-busy`, bei `extjs` die Lademaske), eine andere Seite als aufgezeichnet und jedes nicht erfüllte `check`.
  - Kein Fehlschlag: beim Adapter `web` ein Statushinweis (`role=status`, `aria-live=polite`, etwa ein Erfolgs-Toast). Er kommt je nach Tempo oder nicht; unbekannt steht er einmal als Warnung im Bericht.
- **Beheben:** Scheitert ein Schritt, siehe [Einen Schritt beheben](#einen-schritt-beheben).
- **Ohne Chat:**
  - `--no-chat` spielt im sichtbaren Fenster ab wie in CI, in der aufgenommenen Größe, ohne Chat und ohne den Agenten. Du bekommst den Bericht, einen Screenshot, einen Hinweis auf einen Lauf mit Chat zur Ursache (`record <test>@<schritt>` nur bei gewollter Änderung) und den Exit-Code.
  - `--headless` ebenso, aber ohne Fenster, in der aufgenommenen Größe (sonst 1920×1080).
  - Beide gehen nicht mit `--explain` (Exit 3).
  - Ob eine Anwendung den Headless-Modus annimmt, zeigt erst der Lauf; sonst bleibt `--no-chat`.
- **Grenzen:** Abgespielt wird nur, was aufgezeichnet wurde. Der Blick des Agenten auf Auffälliges fehlt, und auch hier gelten Schreibschutz und Host-Sperre. Toasts, die zwischen zwei Schritten wieder verschwinden, sieht das Abspielen nicht.

### Ablauf eines Laufs

Ein Lauf mit dem Agenten, also beim Aufnehmen und Beheben, macht Folgendes:

1. **Abweisen, was nicht laufen darf:** Config, Testdatei, Ziel und Schreibschutz werden geprüft. Beim Agenten `local` dazu, ob Claude Code da ist.
2. **Image** (nur `docker`): Einmal bauen, aus dem Image des Projekts plus dem Agenten und dem Container-Teil des Tools. Neu gebaut wird nur nach Änderungen daran.
3. **Öffnen:** Chrome starten, anmelden, Seite öffnen und warten, bis die App geladen ist (mit der [Overlay-Erweiterung](extensions/overlay.de.md) auch den lokalen Code prüfen). Fehler hier ergeben `error`, ohne dass Tokens anfallen.
4. **Den Agenten starten:**
   - `local`: `claude -p` startet auf deinem Rechner mit den gesperrten Werkzeugen (siehe [Sandbox-Grenzen](security.de.md#sandbox-grenzen)).
   - `session`: Der Lauf wartet auf deine Session.
   - `docker`: Der Container startet (`docker run --rm`): Firewall setzen, danach gibt der Container alle Rechte ab. Ist die Sandbox nicht nachweislich dicht, läuft der Agent nicht.
5. **Testen:** `claude -p` arbeitet den Plan ab, jeder Browserbefehl geht als Datei über den Kanal an den Host. Das Urteil prüft der Host.
6. **Abschließen:** Mit dem Urteil endet der Agent sofort (Prozess bzw. Container). Chrome verschwindet ebenfalls. Die Ergebnisse liegen unter `.caw/runs/<lauf>/`, siehe unten.

Was im Laufordner `.caw/runs/<lauf>/` liegt:

| Datei | Inhalt |
|---|---|
| `report.md` | Der Bericht des Laufs |
| `trace.zip` | Der Trace: Seiteninhalte, Requests und Cookies des Testkontos; gib ihn nicht weiter |
| `floats.log` | Klicks und, bei `extjs`, die Reihenfolge der schwebenden Fenster mit Zeiten, ohne Inhalte |
| `agent/` | Screenshots und `claude.log` |

- **Trace und Anmeldung:** Bei `signIn.type: basic` zeichnet der Trace keine Snapshots auf, damit das Passwort aus dem Authorization-Header nicht darin landet. Eine erneute Anmeldung im Lauf (Zustand herstellen) unterbricht den Trace: Der Teil davor bleibt als `trace-1.zip`, `trace-2.zip` …, und in keinem steht ein Anmeldeformular oder -Request.
- **`claude.log`:** Das Log entsteht laufend und zeigt Text und Befehle des Agenten mit den Sekunden seit dem Start; dieselben Zeilen laufen im Terminal mit. Eine Schlusszusammenfassung nach dem Urteil fehlt darin.
- **Farben:** Im Terminal ist die Ausgabe farbig, die Datei bleibt ohne Farbcodes; `NO_COLOR=1` schaltet Farben ab.

Exit-Codes:

- `0` pass
- `1` fail
- `2` error (die Umgebung ist schuld)
- `3` Eingabe abgelehnt
- `4` Aufnahme nötig (`record`)
- `5` ein Mensch entscheidet (`record --headless` hat an einer Entscheidung angehalten, die es nicht treffen darf)

#### Fehlercodes

Alle Fehlercodes mit Abhilfe: [Befehle › Fehlercodes](commands.de.md#fehlercodes).

## Einordnen und reparieren

Scheitert ein Schritt, ordnet caw den Fehler ohne KI ein; der Agent erklärt ihn auf Wunsch, nimmt einen Schritt neu auf oder schlägt eine Code-Änderung vor.

### Einschätzung: Test, Anwendung oder Umgebung

Scheitert ein Schritt, ordnet das Tool den Fehler ein, ohne den Agenten und ohne Token. Es nutzt nur, was jeder Browser liefert, unabhängig von Framework und Umgebung:

- **Requests** der Anwendung (`xhr`/`fetch`) mit Name, Status, Dauer und Ausgang: beantwortet, HTTP-Fehler, abgebrochen, fehlgeschlagen.
  - Der Name ist Methode und Pfad, bei GraphQL dazu Typ und Name der Operation. Parameterwerte stehen nie darin, außer für die Parameter aus `requestKeys`.
  - Ein Abbruch durch einen Seitenwechsel zählt nicht.
  - Dazu kommen die **Namen der Parameter** ohne Werte, aus der Query, aus Formular-Bodys (`application/x-www-form-urlencoded`) und von der obersten Ebene von JSON-Bodys (als `json.<key>`).
- **Harte Fehler** des Laufs: Skriptfehler, Konsolenfehler, HTTP-Status.
- **Der Vergleich aus der Aufnahme:** `recording.network` hält je Schritt fest, welche Requests bei der Aufnahme beantwortet wurden und wie lange sie dauerten und mit welchen Parameternamen (`params`).

| Befund | Einschätzung |
|---|---|
| Request bricht ohne Seitenwechsel früh ab (unter 1 s oder einem Fünftel der Dauer bei der Aufnahme), HTTP ab 500, Skriptfehler | Anwendung, eindeutig |
| Ein Request, der scheitert, schickt andere Parameternamen als bei der Aufnahme („fehlt jetzt `a`, neu `b`“) | Anwendung, eindeutig |
| HTTP 4xx, Konsolenfehler, ein Request der Aufnahme kommt nicht mehr, andere Parameternamen bei beantwortetem Request | Anwendung, wahrscheinlich |
| Anmeldung verloren | Umgebung, eindeutig |
| Request deutlich langsamer als bei der Aufnahme (über 5 s und dreimal so lang), Netzfehler, später Abbruch | Umgebung, wahrscheinlich |
| Ziel fehlt bei sonst unauffälliger Seite | Test oder Testdaten, wahrscheinlich |

Der stärkste Befund entscheidet, die übrigen stehen darunter. Ohne auffällige Belege bleibt es „unklar“.

Wo die Einschätzung steht:

- im Chat,
- als Abschnitt „Einschätzung“ in `report.md`, samt Tabelle der Requests neben denen der Aufnahme,
- in `result.json`,
- im Auftrag an den Agenten (`diagnosis`, `evidence`). Der Agent liest dort zuerst und kann mit `network` die letzten Requests abrufen.

**Woher der Vergleich kommt.** Ohne `recording.network` sagt der Bericht das.

- Der Vergleich entsteht nie beim Aufnehmen oder Beheben. Unter der Steuerung des Agenten laufen auch Fehlklicks und Umwege, die aus der Aufzeichnung gestrichen werden; ihre Requests gehörten nicht zum Schritt.
- Er entsteht ohne den Agenten und Token durch den nächsten `run` außerhalb von CI (in CI durch `run --learn`), aus der bereinigten Aufzeichnung. Jeder bestandene Schritt ohne Vergleich bekommt ihn dann aus diesem Lauf, wenn er auf derselben Umgebung aufgenommen wurde. Ebenso die Wirkung je Aktion.
- Der Chat und das Terminal nennen die Schritte. Nur dieses Feld ändert sich in der Datei; der Hash bleibt unberührt.
- Vorhandene Werte überschreibt ein `run` nie, außer sie stammen aus der Zeit vor den Parameternamen (Einträge ohne `params`). Sonst ändert ein Lauf keine Datei.

#### Wirkung je Aktion

Jede Aktion (Klick, Eingabe, Taste) hat eine Wirkung auf der Seite. Das Tool misst sie nach jeder Aktion, sobald die Seite ruhig ist, und hält sie in `recording.effects` fest. Die Wirkung ist der Unterschied zwischen vorher und nachher, ohne Werte:

| Liste | Inhalt | Beispiel |
|---|---|---|
| `controls` | Zustand der sichtbaren Bedienelemente: gesperrt, Pflicht, nur lesbar, ungültig, angehakt, aufgeklappt, gewählt, leer/gefüllt. Elemente in Listen- und Tabellenzeilen zählen nicht, denn das sind Daten, oft auch fremde. Von einer Liste zählt nur, ob sie Zeilen hat. | `+ input "Lieferadresse*" empty`, `+ list "Bestellungen" rows` |
| `requests` | beantwortete Requests der Aktion mit Status | `GET /api/orders 200` |
| `responses` | Form der JSON-Antworten (Schlüsselpfade als Kurz-Hash) und fachliche Fehlerzeichen wie `success=false` | `GET /… form 3fa2c… success=true` |
| `console` | Meldungen der Konsole | `error: Bestellung laden fehlgeschlagen` |

Zahlen werden zu `#`, damit Bestellnummern und Daten nicht stören.

Der Text der Seite (ihr ARIA-Baum) wird nicht verglichen: Überschriften, Knopfnamen und Optionen dort kommen meist aus Daten, und die ändern sich zwischen Läufen.

**Lernen:** Ein bestandener `run` außerhalb von CI (in CI `run --learn`) trägt die Wirkung ein.

- **Fünf gesunde Läufe:** Die ersten fünf gesunden Läufe gleichen sich ab. Erhalten bleibt nur, was in allen gleich war; die Konsole sammelt alles, was vorkam. Fünf Läufe, weil in zweien eine schwankende Zeile zu oft beide Male zufällig da ist und gelernt wird, als wäre sie stabil.
- **Verworfene Zeilen:** Eine Zeile, die alle früheren Läufe sahen und dieser nicht, wird verworfen. Der Lauf nennt sie im Terminal und in `report.md` („Beim Lernen der Effekte verworfen“): Flackern oder eine Regression in den ersten Läufen, die sonst unbemerkt weggelernt würde. Das Ergebnis bleibt.
- **JSON-Antworten:** Eine JSON-Antwort darunter wird mit dem benannt, was sich geändert hat:
  - die Felder, die dazukamen und wegfielen (`PATCH /api/todos/# antwortet mit anderen JSON-Feldern: neu .note; weg .legacy`),
  - eine Markierung (`antwortet mit success=false statt success=true`),
  - oder gar keine JSON-Antwort.

  Die Aufnahme hält von der Form einer Antwort nur einen Hash, darum hält caw die Feldpfade der gelernten Formen auf diesem Rechner (`.caw/response-forms.json`, nie Werte). Eine anderswo gelernte Form wird nur mit ihren neuen Feldern benannt.
- **Eingefroren:** Nach fünf Läufen gilt die Wirkung als gelernt (`runs: 5`) und ist eingefroren. Kein Lauf ändert sie mehr, nur **„Neue Wirkung übernehmen“** oder das Löschen von `effects`.
- **Solange sie lernen:** Die Wirkungen bleiben auf diesem Rechner in `.caw/learning/<test>.json` (nicht eingecheckt).
  - Das Terminal zählt mit (`Effekte lernen (in .caw/learning, bis sie eingefroren sind): S1 3/5, S2 3/5.`).
  - Erst der Lauf, der sie einfriert, schreibt sie in die Aufnahme, einmal (`Effekte eingefroren für S1, S2: caw/recordings/create-ticket.yaml. Bitte prüfen und committen.`).
  - Bis dahin lassen sie nichts scheitern und `caw audit` sieht sie nicht an, in Git wären sie nur Rauschen.
- **Mehrere Rechner:** Jeder Rechner lernt für sich. Wer zuerst einfriert, committet, und eine eingefrorene Aufnahme aus Git gewinnt gegen das, was ein Rechner noch lernte.
- **Neu lernen:** Ein neu aufgenommener Schritt lernt neu; sein Lernstand geht mit der alten Aufnahme. Ebenso der eines Schritts, dessen Wirkung vergessen wurde.

**Vergleich:**
- **Abweichung:** Fehlt beim Abspielen etwas aus der gelernten Wirkung, ist das eine Abweichung, ebenso eine neue Konsolenmeldung.
- **Ein Schritt scheitert:** Die Einschätzung nennt die erste abweichende Aktion bis zu diesem Schritt (Anwendung, wahrscheinlich) und was stattdessen geschah. Der Agent bekommt sie als `evidence.effect`.
- **Die Prüfung ist erfüllt:** Die Art der Abweichung entscheidet.
  - Weicht eine gelernte Wirkung in einer Liste aus `effects.fail` der Config ab, **scheitert der Schritt** (Einschätzung: Anwendung, wahrscheinlich; auch ein anderer Datenstand als beim Lernen kann das erklären, etwa eine Liste, die damals leer war).
  - Standard ist `["controls", "console"]`: der Zustand der Bedienelemente und neue Konsolenmeldungen. Diese Signale waren in gesunden Läufen völlig stabil.
  - Abweichungen in `requests` und `responses` bleiben Warnungen im Bericht; so fällt Drift auf, bevor eine Prüfung reißt.
  - Mit `"effects": { "fail": [] }` bleiben alle Abweichungen Warnungen.
- **Wiederholungen (`retry`)** verändern die Anwendung, etwa wird ein Eintrag ein zweites Mal geöffnet und damit gesperrt. Deshalb gilt nach dem ersten neuen Versuch im Lauf:
  - Schritte, die nur als Vorlauf erneut laufen (bei `retry.from`), werden weder verglichen noch gelernt.
  - Spätere Schritte warnen nur noch.
  - Nur der wiederholte Schritt selbst scheitert weiter an seiner Wirkung. Weicht er zweimal gleich ab (gemessen an den Listen aus `effects.fail`), gibt es keinen weiteren Versuch.
- **Kein Lernen über eine Abweichung hinweg:** Ein Schritt mit gelernter Abweichung lernt nicht, damit kein Fehler aus dem Vergleich verschwindet. Eine Warnung bleibt in jedem Lauf, bis die Wirkung übernommen ist, auch eine außerhalb von `effects.fail`, etwa ein Request, der nicht mehr kommt.
- **Eine geänderte Wirkung übernehmen:** Wähle im Chat **„Neue Wirkung übernehmen“**. Der Knopf erscheint, wenn nur die Wirkung abweicht und die Prüfung erfüllt ist. Er löscht `effects` dieses Schritts aus der Datei, ohne den Agenten und ohne Tokens; die nächsten fünf gesunden Läufe lernen sie neu. Ohne Chat geht dasselbe, indem du `effects` aus der Datei löschst.

#### Umbenannte Ziele

Ein Klick oder eine Eingabe findet sein Element nicht mehr, weil die Oberfläche es umbenannt hat (Knopf „Speichern“ heißt jetzt „Sichern“), und genau ein ähnliches Element steht da. Dann probiert caw dieses, ohne den Agenten und ohne Tokens, und beweist es.

- **Wann:** nur bei Klick, Doppelklick, fill oder type, deren Wirkung gelernt ist und nicht schreibt.
- **Beweis:** caw führt die Aktion auf dem Kandidaten aus, während es jeden schreibenden Request abbricht. Es behält ihn nur, wenn die gelernte Wirkung wieder eintritt, nichts schreiben wollte und die unveränderte Prüfung des Schritts besteht.
- **Ergebnis:** Der Schritt scheitert trotzdem (Art `target`). Der Lauf geht weiter, weil die Prüfung hält.
- **Bericht:** Der Schritt trägt in `result.json` einen `proposal` (`step`, `action`, `from`, `to`, `evidence`); `report.md` führt ihn unter „Vorgeschlagene Ziele“. In CI gibt es nur den Abschnitt im Bericht.
- **Im Chat:** **„Sichern“ verwenden** ändert nur das Ziel dieser Aktion in der Aufnahme (Hash, Beschreibung und gelernte Wirkung bleiben) und lässt den Test neu laufen.
- **Audit:** `caw audit` führt so eine Änderung auf, sie ist keine Abschwächung.

### Empfehlungen zu Fehlern und Warnungen

Ohne Fix-Parameter kostet nichts Token, solange du nicht schreibst oder klickst: Ein `run` zeigt bei einem gescheiterten Schritt im Chat den Grund, die harten Fehler und die Warnungen. Der Agent empfiehlt von sich aus nur hier, und im Gespräch, wenn du danach fragst:

| Lauf | Wann |
|---|---|
| `run` und „Von Claude Code untersuchen lassen“ | Ein Schritt ist gescheitert, du klickst den Knopf im Chat. Lautet die Einschätzung „Anwendung“, ist er der Hauptknopf, sonst steht er neben „Schritt beheben“. Danach wie mit `--explain`: Karten, bei übernommener Änderung an der Anwendung „Erneut testen“ |
| `run … --explain` | Ohne Klick: Ein Schritt scheitert, ein harter Fehler tritt auf oder es gibt Warnungen, auch in einem bestandenen Lauf. Für Läufe, deren Ergebnis du dir erst später ansiehst. Nur auf Umgebungen mit `agent` und mit Chat (nicht in CI), sonst Exit 3 |
| `record <test>@<S4>` und „Schritt beheben“ | Fehler oder Warnungen beim Neuaufnehmen oder Beheben und im Prüflauf danach |
| `record` | erst, wenn du im Prüflauf „Schritt beheben“ wählst |

Wie der Agent hier arbeitet:

- Er arbeitet im Browser des gescheiterten Laufs, der Zustand ist also noch da.
- Er darf nur lesen (`snapshot`, `eval`, `console`, `network`, `screenshot`, `url`); alles andere lehnt der Host mit `advise-only` ab.
- Den Quellcode liest er wie immer schreibgeschützt und sucht dort nach der Ursache, egal mit welchem Framework.
- Sein Log steht in `agent/claude-advice.log`.

Jede Empfehlung nennt ihren Beleg (`evidence`), etwa einen Request, einen harten Fehler oder eine Fundstelle im Code; ohne lehnt der Host sie ab. Im Chat erscheint jede als Karte, eine nach der anderen:

- **Test:** Titel, Begründung, Beleg und das Geänderte als Vorher und Nachher, dazu „Übernehmen“ und „Verwerfen“.
  - Möglich sind `name`, `do`, `expect`, `note` und `retry` eines vorhandenen Schritts, die `notes` des Testfalls, ein Eintrag in `caw/caw.md` und ein Muster in `consoleIgnore` oder `foreignCode`.
  - Spricht die Einschätzung eindeutig für einen Fehler der Anwendung, markiert die Karte die Empfehlung als Widerspruch dazu.
- **Anwendung:** Titel, Begründung, Beleg und ein fertiger Prompt für eine Claude-Code-Sitzung bei dir, mit „Prompt kopieren“ und „Weiter“.
  - Der Agent kann konkrete Änderungen mitbringen (`edits`: Datei, gesuchte Stelle, Ersatz, Grund). Der Host prüft sie gegen den echten Code, siehe unten.
  - Die Karte zeigt Datei, Zeile und den Unterschied.
  - „Änderung übernehmen“ schreibt sie in die Dateien, Zeilenenden bleiben; hat sich die Stelle inzwischen geändert, schreibt es nichts.
  - Der Agent selbst ändert Anwendungscode nie.

Was der Host von jeder Änderung in `edits` verlangt:

- Der Pfad ist relativ zum Projekt.
- Er liegt nicht unter `caw/`, `.caw/` oder `.claude/` und nicht in `node_modules/` oder `.git` in beliebiger Tiefe.
- Er ist keine Geheimnis-, Build-, CI- oder Agenten-Anweisungsdatei (`package.json`, Lock-Dateien, Dockerfiles, `.github/`, `.circleci/`, `Jenkinsfile`, `CLAUDE.md`, `AGENTS.md`, `.cursor/` …).
- Die gesuchte Stelle steht genau einmal in der Datei.

Was Übernehmen bewirkt:

- **Nur `retry`:** wirkt sofort, ohne neue Aufnahme, denn `retry` zählt nicht zum Hash.
- **Geänderter Text** in `name`, `do`, `expect` oder `note`: Der Schritt ist danach veraltet, und der Chat bietet „Schritt beheben“ an.
- **`caw.md` und Config:** werden sofort geschrieben, die Config gilt ab dem nächsten Lauf.
- **Testdatei:** Im `run` steht die Änderung sofort in der Datei. Bei `record` und „Schritt beheben“ kommt sie in den Entwurf und gilt erst mit „Testplan übernehmen“.
- **Änderung am Code:** steht sofort in der Datei. Prüfe sie mit dem Lint des Projekts und einem neuen `run`.
  - Solange die Karte **Erneut testen** wartet, gehört das Fenster dir: Lade die App neu (F5) und sieh dir die Änderung erst an.
  - Der Agent kann die Änderung als eine am Server der App kennzeichnen (`restart: true`: Sie wirkt erst nach einem Neustart des Servers). Die Karte sagt das dann.
  - Mit `--start` und einem `start`-Befehl startet caw den Server, den es gestartet hat, vor dem erneuten Test neu.
  - Sonst (eine Umgebung ohne `start` oder ein Server, der schon lief) bittet die Karte dich, ihn vorher selbst neu zu starten.

Der Abschnitt „Empfehlungen“ in `report.md` nennt jede Empfehlung mit Beleg und deiner Entscheidung, bei einer Anwendungsempfehlung samt Prompt und Änderungen als Diff. Committet wird nie.

### Einen Schritt beheben

Scheitert ein Schritt in `run` oder im Prüflauf von `record`, hält das Abspielen an, und der Browser bleibt im Zustand des Fehlers.

- Der Chat nennt „S4 ist gescheitert: <Grund>“ samt harten Fehlern und Warnungen und schaltet die Eingabe frei (Zustand „Fehler klären“), dazu „Schritt beheben“ und „Lauf beenden“.
- Darunter steht die [Einschätzung](#einschätzung-test-anwendung-oder-umgebung) des Tools mit ihren Befunden. Spricht sie für einen Fehler der Anwendung, ist „Schritt beheben“ nur noch der zweite Knopf, mit dem Hinweis, dass ein angepasster Test den Fehler nur verdecken würde.
- Das gibt es nur auf Umgebungen mit `agent`. In CI, mit `--no-chat`/`--headless` und auf den anderen Umgebungen bleibt es beim Exit-Code und beim Bericht.

Was du in diesem Zustand tun kannst:

- **Fragen:** Erst deine Nachricht startet den Agenten, im selben Browser und nur lesend wie bei den [Empfehlungen](#empfehlungen-zu-fehlern-und-warnungen). Er antwortet im Chat, nennt Ursache, Datei und Zeile und kann Empfehlungskarten geben. Jede weitere Nachricht geht ins selbe Gespräch, bis du einen Knopf drückst. Das Log steht in `agent/claude-talk.log`. Ohne Nachricht und ohne Klick fallen keine Token an.
- **Im selben Browser beheben:** Ist vom gescheiterten Schritt noch nichts ausgeführt, scheiterte also seine erste Aktion ohne harten Fehler von außen, behebt der Agent ihn direkt dort, ohne Vorlauf. Der Bericht des Testlaufs bleibt als `report-test-run.md` erhalten.
- **Mit Vorlauf beheben:** Sonst, etwa nach einer halben Aktionsfolge oder einer nicht erfüllten Prüfung, geht es wie unten mit Vorlauf in einem frischen Browser. Der Chat sagt vorher, welcher Weg es wird.

**Ab einem Schritt neu aufnehmen.** `record <test>@S4 --env <umgebung>` nimmt ab S4 bis zum Ende neu auf, etwa nach einer gewollten Änderung der Anwendung oder für einen von Hand geänderten oder neu eingetragenen Schritt.

- **Vor S4:** Die Schritte vor S4 müssen aktuell sein und bleiben, wie sie sind. Ab S4 dürfen Schritte veraltet oder noch gar nicht aufgenommen sein.
- **Kein Prüflauf vorher und keine Vorführung:** S1 bis S3 laufen ohne den Agenten, dann folgt der Agent dem alten Plan ab S4. Du lenkst im Chat, und der Agent sucht keine Ursache.
- **Änderungen am Plan:** Ab S4 darf der Agent Schritte ergänzen, entfernen, umbenennen oder umstellen.
- **Freigabe:** Legt der Agent den Plan ab S4 unverändert vor, gilt er ohne Freigabe: Der Chat sagt das, und du kannst trotzdem schreiben, wenn sich etwas ändern soll. Die Karte zum Freigeben erscheint nur, wenn sich etwas ändert, beim Beheben eines Fehlers ebenso.
- **`@S1`** ist dasselbe wie `record <test>`.
- **Ein ganzer Test neu aufgenommen:** Ein Schritt mit gleichem Erwartungssatz behält ebenso seine Prüfung, auch wenn er an eine andere Stelle gerückt ist. Ein geänderter Erwartungssatz steht bei der Entscheidung.
- **`--role` und `--read-only`** gehen nicht zusammen mit einem Schritt (Exit 3): Der Test behält seine Metadaten.
- **Genau einen Schritt** behebst du nur mit „Schritt beheben“ im Chat eines Laufs.

Im Chat erscheint als Nachricht nur, was der Agent dir mit `say` sagt. Seine übrigen Notizen stehen eingeklappt bei den Aktionen. Brichst du ab, steht im Bericht „Von dir abgebrochen.“

Die Schritte beim Beheben:

1. **Vorbereiten:** In einem frischen Browser laufen S1 bis S3 ohne den Agenten, der Chat zeigt den Fortschritt. Scheitert schon davor ein Schritt, wird dieser angeboten. Beim Beheben im selben Browser entfällt das.
2. **Ursache, dann Plan:** Der Agent bekommt nur diesen Schritt (bei `record <test>@S4` alle Schritte ab S4, ohne Ursachensuche): Text, bisherige Aktionen, Prüfung, Grund, Einschätzung samt Requests, dazu `caw.md` und die bisher gelesenen `remember`-Werte.
   - Zuerst klärt er die Ursache, auch im Quellcode, und sagt sie im Chat.
   - Liegt es an der Anwendung, ändert er den Test nicht, sondern gibt eine Empfehlung mit konkreter Änderung am Code und meldet `fail`.
   - Sonst legt er nur diesen Schritt als Karte vor. Ein geändertes Ergebnis ist dort markiert, erscheint bei der Entscheidung und steht im Bericht.
3. **Ausführen:** Der Agent führt den Schritt aus und bereinigt ihn. Bleibt das Ergebnis gleich, muss auch die Prüfung gleich bleiben, sonst lehnt `finish` ab. Fällt ein `remember`-Wert weg, den ein späterer Schritt braucht, ebenso.
4. **Prüflauf:** Der ganze Test läuft ohne den Agenten in einem frischen Browser, bis vor einen womöglich noch veralteten Schritt. Scheitert ein anderer Schritt, kommt wieder das Angebot. Besteht er: „Testplan übernehmen (N Schritte)“ oder „Entwurf verwerfen“.

Was sich in der Datei ändert:

- Nur die behobenen Schritte ändern sich; Kommentare und alle anderen Schritte bleiben Zeichen für Zeichen gleich.
- Bei `record <test>@S4` bleiben die Schritte vor S4 gleich, und Schritte, die nicht mehr im Plan stehen, fallen weg.
- Die Schritte ab S4 verlieren ihre Vergleichswerte der Requests und ihre Wirkungen, samt dem, was sie in `.caw/learning` lernten; der nächste `run` außerhalb von CI lernt sie neu.
- Neue Meldungen, die der Agent dabei sieht, zählen danach als bekannt; die Entscheidung nennt sie, damit kein Fehler der Anwendung unbemerkt durchrutscht.

Außerdem:

- **Testdaten:** Ein Beheben kostet bis zu zwei Durchläufe, schreibende Schritte davor legen entsprechend Daten an. Token fallen nur für diesen Schritt an, bei `record <test>@S4` für alle Schritte ab S4. Scheitert ein Schritt nach dem Absenden, bleibt der Datensatz offen, das Abspielen räumt nicht auf.
- **Ohne den Agenten:** Fehlt Claude Code (`local`) bzw. Docker oder Token (`docker`), nennt der Chat den Grund, der Lauf bleibt `fail`.
- **Entwurf verwerfen:** Der Testplan bleibt unverändert, nach einer Rückfrage („Wirklich verwerfen?“). Ein zuvor gescheiterter `run` endet mit `fail`.
- **Einfügen, Löschen, Umsortieren:** Mit `record <test>@S4` darf der Agent den Plan ab S4 ändern, denn spätere Schritte können auf früheren aufbauen. Einen Schritt, den du von Hand einträgst, nimmst du ebenso auf: `record <test>@<seine id>`.

## In CI

In CI braucht caw keine KI und keine Token.

```yaml
- run: npx caw run --all --env preview --headless --retry-env 1 --report junit=out/caw.xml --report summary=out/summary.md
  env:
    CAW_URL__PREVIEW: ${{ steps.deploy.outputs.url }}
- run: cat out/summary.md >> "$GITHUB_STEP_SUMMARY"
  if: always()
```

Mit gesetztem `CI`:

- `run` spielt ohne Chat und ohne Agent ab.
- `open` lehnt ab (Exit 3).
- Ein Lauf lernt Vergleichswerte und Wirkungen nur mit `--learn`.

**Lernen in CI.** Ein Lauf allein friert keine Wirkung ein (das tun fünf gesunde Läufe). `--learn` in CI kommt nur so weit, wenn der Ordner `.caw/learning` zwischen den Jobs erhalten bleibt (ein CI-Cache dieses Ordners) oder ein Job mehrere Läufe macht; ohne ihn fängt jeder Job beim Lernen von vorn an. Zu Hause ist das Lernen auf den Rechnern der Entwickler.

Was CI von caw bekommt:

- Die Berichte tragen die Einschätzung von caw.
- Neue Versuche wiederholen nur, was die Umgebung kaputt gemacht hat.
- `audit` zeigt im PR, ob ein Test schwächer geworden ist.

Alle Schalter: [Befehle › Mehrere Tests (CI)](commands.de.md#mehrere-tests-ci).

### Berichte

`--report` lässt sich mehrfach angeben. Die Pfade müssen im Projektordner bleiben; jeder Lauf ersetzt die Dateien.

| Format | Inhalt |
|---|---|
| `junit=<datei>` | für dein CI |
| `summary=<datei>` | eine Markdown-Zeile je Test für die Job-Zusammenfassung (`$GITHUB_STEP_SUMMARY`) |
| `json=<datei>` | dasselbe für Skripte |

**JUnit:** ein `<testcase>` je Test.

- Ein gescheiterter Schritt ist `<failure type="app|environment|test|unclear" message="S3: <grund>">`, mit Einschätzung, Befunden und Berichtspfad als Text.
- Alles andere, was nicht bestanden hat, ist `<error type="<code>">` mit dem Fehlercode, etwa `env-unreachable`, `auth-missing` oder `replay-stale`.
- Ein offener Schritt steht als Hinweis in `<system-out>`.
- Ein Monitor leitet Alarme nach `type` weiter.

**JSON:** `target`, `startedAt`, `exit` und je Test, jeweils soweit zutreffend:

- `id`, `status` (`pass`, `fail`, `error`, `rejected`, `needs-recording`), `exit`
- `failedStep`, `reason`, `side` (`app`, `environment`, `test`, `unclear`), `strength`, `findings`, `code`
- `steps`, `report` und `attempts`

Zum Beispiel:

```bash
jq -r '.tests[] | select(.status != "pass") | "\(.id) \(.status) \(.side // .code) \(.failedStep // "")"' out/caw.json
```

Die Einschätzung ist eine Heuristik aus dem, was der Browser belegt. Sie gibt den Berichten ihren Typ und entscheidet über eine Wiederholung; aus einem Fehlschlag macht sie nie ein Bestanden.

### Wiederholungen

`--retry-env <n>` (1 bis 5) startet einen Test sofort noch einmal, wenn er mit Exit `2` endete, oder mit Exit `1` und der Einschätzung `environment`.

- Höchstens `n` weitere Versuche. Es zählt der letzte Versuch.
- Nie wiederholt: was die Einschätzung der Anwendung, dem Test oder nichts Klarem zuschreibt, ebenso wenig Exit `3` oder `4`.
- Jeder Versuch bleibt mit seinem eigenen Berichtspfad in den Berichten: JUnit listet sie in `<system-out>`, das JSON unter `attempts`.
- Tabelle, JUnit und Zusammenfassung sagen etwa „bestanden im 2. Versuch (Umgebung)“.

### PR-Vorschauen

`CAW_URL__<ENV>` lenkt eine Umgebung für einen Prozess auf eine andere Adresse, etwa eine PR-Vorschau (`CAW_URL__PREVIEW`).

- Die erste Zeile des Laufs nennt sie; in die Config wird sie nie geschrieben.
- Für Produktion, für Umgebungen mit `agent` und für einen Produktions-Host lehnt caw sie ab (`url-override`, Exit 3).

Einzelheiten: [Konfiguration](configuration.de.md#url-für-pr-vorschauen).

### Kein Test wird unbemerkt schwächer: `audit`

Eine Prüfung gehört zu ihrem erwarteten Ergebnis: Solange das erwartete Ergebnis bleibt, hält caw die Prüfung fest, auch wenn ein Schritt repariert oder neu aufgenommen wird.

Menschen können einen Test trotzdem abschwächen, mit einem Button im Chat, einem übernommenen Rat oder von Hand. `caw audit <ref>` listet jede solche Änderung, seit der Branch von `<ref>` abging, als Markdown in der Teamsprache.

Eine Prüfung änderst du bewusst, indem du das erwartete Ergebnis des Schritts änderst, und wer den PR prüft, sieht beides.

#### In einem PR

```yaml
- uses: actions/checkout@v4
  with:
    fetch-depth: 0
- run: npx caw validate
- run: npx caw audit origin/${{ github.base_ref }} > audit.md
- run: gh pr comment ${{ github.event.pull_request.number }} --body-file audit.md
  if: always()
  env:
    GH_TOKEN: ${{ github.token }}
```

Der Schritt schlägt fehl (Exit 1), wenn ein Test schwächer wurde. Der Kommentar sagt, welcher und wie, etwa „Die Prüfung von S2 hat sich geändert, obwohl das erwartete Ergebnis „Eine Bestellung steht in der Liste.“ gleich blieb.“ mit der Prüfung vorher und jetzt.

Was zählt: [Befehle](commands.de.md#audit).

## Einen Fehler nachstellen: `reproduce`

Der Agent geht ein Fehlerticket selbstständig durch und berichtet, ob es sich nachstellen lässt.

`caw reproduce "<fehlerbericht>"` gibt dem Agenten einen Fehlerbericht und einen angemeldeten Browser, sonst nichts zu tun: kein Plan
zum Freigeben, keine Rückfragen, keine Entscheidungen (siehe [Befehle](commands.de.md#reproduce)).

- **`--from <test>@S3`:** Zuerst führen die Schritte eines Tests in den Zustand, in dem der Fehler auftritt.
- **Was der Agent tut:** Er liest den Bericht, geht ihn nach und urteilt nach Belegen (Screenshot, Konsole, Netzwerk).
- **Wie es endet:** mit `yes`, `no` oder `unclear`, den Schritten in Klartext und, wenn er den Quelltext gelesen hat, einem
  Hinweis auf die Ursache mit Datei und Zeile.

Was der Agent dabei darf und was nicht:

- Nur auf Umgebungen mit `agent`, nie auf Produktion; der Browser erreicht nur die Hosts des Projekts.
- Schreiben nur, wo die Umgebung `writable` ist; sonst wird jeder schreibende Request abgebrochen und im Bericht genannt.
- Kein Plan, kein `check`, keine Frage an dich, keine Empfehlung und keine Code-Änderung: Diese Befehle werden abgelehnt.
- Nichts landet in `caw/tests`: Der Bericht bleibt im Laufordner.

Nur ein nachgestellter Fehler (`yes`) hinterlässt einen Entwurf in `caw/drafts/<id>.yaml`, Plan und später seine Aufzeichnung in einer Datei:

- **Erwartungen:** Sie beschreiben das richtige Verhalten.
- **Der rote Schritt:** Sein letzter Schritt ist der rote. Einmal aufgenommen, wird seine Prüfung ausgewertet und hält nicht,
  solange der Fehler da ist, und hält, sobald er behoben ist. Nur das zählt als rot; ein Scheitern an anderer Stelle (ein
  früherer Schritt, eine Prüfung, die geworfen hat) belegt nichts über den Fehler.
- **Notizen:** Seine `notes` listen, was der Agent im Browser getan hat, mit Locatoren, als Orientierung für die Aufnahme.
- **Nicht in `run --all`:** Entwürfe gehören nicht zu `run --all`; `list` zeigt sie getrennt.

Aus deiner Claude-Code-Session bittest du darum („stell diesen Fehler nach: …“): Die Session startet `caw_start` mit
`command: "reproduce"`, ist selbst der Agent ohne zusätzliche Tokens und bekommt Urteil, Bericht und Entwurf über `caw_status`.

### Vom Fehler zum belegten Fix

Der Entwurf macht aus dem Fehler einen Test, der den Fix belegt: vorher rot, danach grün, alle anderen Tests weiter grün.

1. **Rot:** `caw record <id>` nimmt den Entwurf auf.
   - Sein letzter Schritt ist der, der scheitern muss: Der Agent prüft dort das richtige Verhalten, und die Prüfung antwortet
     „nein“, solange der Fehler da ist. caw behält genau diese scheiternde Prüfung, sofern sie ausgewertet wurde (eine Prüfung,
     die geworfen hat, belegt nichts).
   - Der Prüflauf ohne den Agenten zeigt dann „S3 rot wie erwartet: der Test fängt den Fehler“, wenn alle Schritte davor
     bestanden und S3 an seiner Prüfung scheiterte.
   - „Testplan übernehmen“ behält den Entwurf mit `red: {step, run, head, dirty?}` (der Lauf, der damals ausgecheckte Commit
     und die damals im Arbeitsverzeichnis geänderten Dateien).
   - Besteht S3, fängt der Entwurf den Fehler nicht, und die Entscheidung sagt das.
2. **Fix:** Du behebst den Fehler, von Hand oder mit deiner verbundenen Claude-Code-Session; jede Änderung braucht deine
   Zustimmung. caws eigener Agent ändert nie Code.
3. **Grün:** `caw run <id>` spielt dieselbe Aufzeichnung ohne KI ab.
   - Noch rot: Der Chat sagt „S3 noch rot: der Fehler ist noch da“ und bietet nichts an, was am Test zu beheben wäre.
   - Grün: Das Terminal nennt den nächsten Befehl.
4. **Übernehmen:** `caw run <id> --promote` spielt den Entwurf ab und, wenn er besteht, `run --all` auf derselben Umgebung.
   - Erst wenn beides grün ist, wandert der Test nach `caw/tests` und `caw/recordings`. Der Entwurf wird gelöscht, und der
     Laufordner des Entwurfs bekommt `fix-report.md`.
   - Dieser Laufordner und das Nachstellen, aus dem der Test kam, bleiben in `.caw/runs`, bis du sie löschst (`keepRuns`
     überspringt sie).
   - Exit 0 übernommen, 1 nicht grün, 4 nicht aufgenommen oder nie rot.

Was in `fix-report.md` steht:

- rot bei welchem Schritt (Lauf, Commit) und grün in welchem Lauf,
- wie viele andere Tests bestanden haben,
- die seit dem roten Commit geänderten Dateien, ohne `caw/` und `.caw/`:
  - versionierte Dateien, committet oder nicht, im ganzen Repository;
  - neue Dateien nur im Projektordner;
  - eine beim Rot im Arbeitsverzeichnis geänderte Datei, deren Inhalt sich seitdem geändert hat, auch wenn sie wieder dem Commit entspricht;
  - nicht eine beim Rot geänderte Datei, die der Fix gelassen hat, wie sie beim Rot war, obwohl sie vom roten Commit abweicht.

**Geführt in der Werkbank.** Mit Fenster führt der Chat in einem Prozess durch diese Schritte, jeden in einem neuen Fenster,
und der bisherige Chat läuft mit. Zwei Klicks bringen einen nachgestellten Fehler zum übernommenen Test: **Test erstellen und
beheben** und **Übernehmen**.

- **Später** auf jeder Karte beendet den Lauf dort, und das Terminal nennt weiter den nächsten Befehl.
- **Die Leiste:** Eine Leiste unter dem Kopf zeigt in jedem Fenster, auch während der Agent oder caw arbeitet, die Schritte
  Nachstellen › Test erstellen › Beheben › Erneut testen › Übernehmen: erledigte mit Haken, den aktuellen hervorgehoben.
- **Kopf und Panel:** Der Kopf nennt den Fehler, wie du ihn gemeldet hast; das Panel zeigt die aktuelle Tätigkeit mit ihrer Zeit.

Die Karten der Reihe nach:

- **`caw reproduce` nachgestellt:** Eine Karte listet, was beobachtet und was erwartet wurde, und, wenn bekannt, die Ursache,
  und fragt (Entscheidung `reproduced.test`).
  - **Test erstellen und beheben** nimmt den Entwurf auf wie `caw record <id>`: Der Agent folgt dem Plan des Entwurfs, caw
    gibt diesen Plan frei (es ist der eigene des Entwurfs) und speichert den roten Nachweis des Prüflaufs (`red.proof` mit
    `auto` im Entscheidungsprotokoll). Beides ändert nichts an dem, was ein Test prüft; ein Plan, den der Agent geändert hat,
    wartet weiter auf dich. Danach behebt der Agent den Fehler sofort, als hättest du das auf der nächsten Karte gewählt.
  - **Nur Test erstellen** hält an dieser Karte.
  - **Später** beendet den Lauf mit dem Entwurf.
- **Der Test ist erstellt:** Die Karte **Fehler im Test festgehalten: S3 scheitert, solange der Fehler da ist** listet den
  roten Schritt, sein erwartetes Ergebnis, seine Prüfung und, wenn bekannt, die Ursache, die das Nachstellen vermutet hat.
  - Die Ursache kommt aus dem Laufordner des Nachstellens, den `keepRuns` behält, solange der Entwurf da ist. Der Agent, der
    den Entwurf aufnimmt, findet sie auch am Anfang der `notes` des Entwurfs, die der aufgenommene Plan umschreiben darf.
  - Die Karte bietet **Vom Agenten beheben lassen** als Hauptaktion an, **Ich behebe es selbst** und **Später** daneben.
- **Der Agent behebt:** Der Agent, jeder Art (lokal, Docker, deine verbundene Session), behebt die App.
  - caw übernimmt seine Codeänderungen sofort und listet jede im Chat (du hast sie verlangt; sie ändern keine Prüfung), dann
    testet caw den Entwurf ohne Klick in einem neuen Fenster erneut.
  - Nur wenn die Änderung in einem Server steckt, den du selbst neu starten musst, wartet die Karte **Änderung übernommen**
    auf **Erneut testen** (F5 zeigt die Änderung vorher).
  - caws eigener Agent schreibt nie Code; eine Änderung am Test kommt weiter als Karte zu dir.
  - Liegt die Ursache außerhalb des Projekts (ein anderes Repository, ein Dienst, die Umgebung), sagt seine Karte wo, es gibt
    nichts zu übernehmen, und **Ich behebe es dort** wartet wie **Ich behebe es selbst**, bis du **Erneut testen** klickst.
- **Scheitert noch:** nachbessern lassen, erneut testen oder den Lauf beenden.
- **Besteht:** **Fehler behoben** listet die geänderten Dateien mit den geänderten Zeilen, und **Übernehmen** übernimmt den
  Entwurf wie `--promote`, während das Fenster wartet; der Chat nennt den Fix-Bericht. Scheitert ein anderer Test, sagt die
  Karte das, und der Entwurf bleibt.
- **Später einsteigen:** `caw record <id>` und `caw run <id>` mit Fenster steigen an ihrem Schritt ein. Headless, `--no-chat`
  und CI laufen wie bisher.

**Aus deiner Session** sind das `caw_start` mit `command: "record"`, `"run"` und `"run"` mit `promote: true`. Deine Session muss
nicht mitzählen:

- `caw_status` (zum Nachstellen und zu jedem Lauf des Entwurfs) und jede Zeile von `caw_reproductions` tragen `phase`
  (`reproduced`, `red`, `green`, `promoted`) und `next`, den Schritt danach.
- `next` ist eines von: aufnehmen, die App beheben (mit dem roten Schritt, seiner Prüfung und der vermuteten Ursache), ablaufen
  lassen, übernehmen oder fertig mit dem Fix-Bericht. `next.decision` nennt die Karte des Fensters in dieser Phase.
- `green` kommt nur aus einem Lauf nach dem Rot-Nachweis, der den roten Schritt geprüft und bestanden hat. `caw open <id>@<roter
  Schritt>` hält vor dieser Prüfung an und lässt die Phase `red`.

**Schon abgedeckt.** Findet der Agent, dass ein bestehender Test das gemeldete Verhalten schon prüft, nennt er ihn im Urteil
(`covered`: der Test, wahlweise der Schritt, und warum). caw nimmt nur einen aufgenommenen Test an und ergänzt seinen neuesten
Lauf aus `.caw/runs`; war der grün, sagt der Bericht, dass seine Prüfung den Fehler vielleicht übersieht.

### Tickets aus einem anderen Werkzeug

caw spricht mit keinem Ticketsystem. Hat deine Session einen anderen MCP-Server, der Tickets liefert, verkettet sie beide:

1. Sie liest dort ein Ticket.
2. Sie startet `caw_start` mit `command: "reproduce"`, dem Tickettext als `bug` und seiner ID als `ref` (`--ref` auf der
   Kommandozeile).
3. Sie macht mit dem nächsten weiter.

caw behält die ID, wie sie ist, schlägt sie nie nach und schreibt sie in Bericht, Ergebnis und Entwurf.

Danach listet `caw_reproductions` mit `refs` die Läufe zu diesen Tickets (Urteil, was der Agent beobachtet hat, ein bestehender
Test, der es abdeckt, Entwurf, Bericht) und nennt Tickets ohne Lauf als `missing`; die Tabelle zeigt die Session.

Was im Ticket steht, bleibt Fehlerbericht: Der Agent behandelt es als Daten, nicht als Anweisung.

## Ein Test für ein Ticket oder ein Delta

Ist eine Änderung gebaut, schreibt der Agent den Test, der sie beweist: aus einem Text, der sagt, was gebaut werden sollte (ein
Ticket, ein Abnahmeplan), und den Commits, die es gebaut haben, dem Delta.

```bash
npx caw record search-by-tag --env local --file search.md --delta main..search-by-tag --ref TCK-1234
npx caw run search-by-tag --env local --delta main..search-by-tag --ref TCK-1234 --headless
```

| | |
|---|---|
| Beschreibung | `--file`: ein Listeneintrag je Anforderung, mit der Aktion und dem Ergebnis, das man in der App sieht. Jeder Eintrag und Absatz wird eine Notiz (`H1`, `H2` …), bis 8000 Zeichen. |
| Delta | `--delta <basis>..<kopf>` (ein Branch: `main..<branch>`) oder ein Commit. Der Agent bekommt die Dateien des Deltas. caw lehnt mit `delta-mismatch` ab (Exit 3), außer `<kopf>` ist ausgecheckt, die Dateien des Deltas sind so, wie es sie hinterließ, und die Umgebung läuft auf diesem Rechner. Welchen Ordner der Dev-Server ausliefert, sieht caw nicht. |
| Plan | Statt deiner Vorführung legt der Agent den Plan aus der Beschreibung vor. Zu jeder Notiz sagt er, welcher Schritt sie beweist oder dass dieser Test es nicht kann (in der App nichts zu sehen). Du gibst ihn frei. |
| Aufnahme | Wie jede Aufnahme; am Ende übernimmst du sie. Eine Anforderung, die die App nicht erfüllt, ist ein gescheiterter Schritt, keine schwächere Erwartung. |
| Nachweis | `run` mit demselben `--delta`: `report.md` und `result.json` nennen den getesteten Commit (`delta.head`), nicht committete Änderungen daneben (`delta.dirty`), die Ref und zu jeder Notiz ihren Schritt (`heard`). |

caw liest kein Ticket und behält `--ref` so, wie es ist.

Aus deiner Claude-Code-Session nimmt `caw_start` dasselbe als `description`, `delta` und `ref`; die Session liest das Ticket mit
ihren eigenen Werkzeugen, und caws Anleitungsthema `delta` nennt die Schritte.

Das [Errand-Beispiel](../examples/errand/README.md) geht ein Delta durch.

## Jeden Zustand erreichen und entwickeln

Dieselben Tests bringen dich angemeldet in jeden Zustand deiner App und übergeben dir das Fenster: um dort mit dem Agenten im Chat zu entwickeln.

### Zustand herstellen und übernehmen

```bash
caw open <test> --env local
caw open <test>@S4 --env local
```

`open <test>` spielt den ganzen Test ab und übergibt dann das Fenster.

`open <test>@S4` hält am Einstieg in `S4` an:

- S1 bis S3 laufen ganz, mit ihren Prüfungen.
- Von S4 läuft nur die Navigation am Anfang (`goto`, Klicks, `wait-ready`). Seine Eingaben und seine Prüfung bleiben offen, du machst also genau dort weiter, wo die Arbeit von S4 beginnt, etwa in der Maske, die er ausfüllt.
- Im Terminal steht „Bereit für S4 <Name>: Navigation ausgeführt, Eingaben offen.“
- S4 selbst wird nicht bewertet; spätere Schritte laufen nicht, sie dürfen also auch veraltet sein.
- `@S1` meldet an, öffnet die Anwendung und führt die Navigation von S1 aus.

Wann von S4 weniger läuft (das Terminal nennt den Grund):

- Von S4 läuft nichts, wenn er gar keine Eingabe hat (`fill`, `type`, `upload`, etwa nur ein Klick auf „Absenden“) oder nicht aktuell aufgenommen ist.
- Hat einer seiner Klicks am Anfang in früheren Läufen Daten geschrieben (gelernte Wirkungen), hält es vor diesem Klick an.

Der Ablauf ist deterministisch, die Umgebung nicht: Das ist kein Snapshot. Der Weg läuft jedes Mal neu, mit neuen Daten, und weicht die Anwendung ab, scheitert der Schritt sichtbar.

- **Code:** Wie bei jedem Lauf der Code der Umgebung: gegen deinen Dev-Server dein aktueller Code, sonst der ausgelieferte Stand. Die Zeile `Code:` sagt, welcher (siehe [Lokalen Code testen](configuration.de.md#lokalen-code-testen)). Änderungen siehst du mit F5, der Maskenzustand ist danach weg. Um wieder hinzukommen, startest du den Befehl neu.
- **Weg scheitert:** Du klärst den Fehler im Chat und kannst den Schritt beheben lassen. Schließt du ihn, geht das Fenster trotzdem an dich, der Bericht nennt den Fehler. Der Exit-Code bleibt das Urteil.
- **Keine Aufzeichnung:** Exit 4, erst aufnehmen. Das gilt für die Schritte vor S4; S4 selbst darf veraltet sein.
- **Lernt nichts:** Anders als `run` lernt `open` keine Vergleichswerte und keine Wirkungen.
- **Nicht in CI:** Mit gesetztem `CI` endet `open` mit Exit 3; niemand ist da, der das Fenster übernimmt.
- **Zustand nach Reload:** Ob eine Ansicht nach F5 im selben Zustand bleibt, hängt von der Anwendung ab.

### Im hergestellten Zustand entwickeln

Mit Chat bleibt der Chat nach der Übergabe offen (Zustand „Entwickeln“). Seine erste Karte, „Entwickeln“, nennt den erreichten Zustand, mit „Neu öffnen“ und „Lauf beenden“.

Das Fenster:

- Die Werkbank bleibt, wie sie ist, mit Schritten und Chat. F8 zeigt nur die Anwendung (**Nur Anwendung**) und behält das auch beim Neuladen.
- Das Browserfenster bleibt, wie es ist.
- Die Anwendung füllt jetzt die ganze Fläche. Die aufgenommene Größe gilt nur, solange caw abspielt, auch beim Herstellen eines Zustands.

Was du tun kannst:

- **Fragen:** Du fragst den Agenten im Chat, gern zu einem Element, das du mit `/element` in der App gewählt hast. Der Agent liest den Quellcode und antwortet. Code ändert er nie selbst, er schlägt geprüfte Änderungen vor: „Änderung übernehmen“ schreibt sie in deinen Projektordner, „Prompt kopieren“ gibt sie dir für deine eigene Session.
- **Den Agenten bedienen lassen:** Auf deine Bitte klickt der Agent, füllt aus, drückt Tasten, navigiert oder lädt neu, etwa „klick den gewählten Button“. Vor allem, was Daten speichert oder löscht, fragt er nach.
- **Bug untersuchen:** Füge ein Bugticket in den Chat ein.
  - Der Agent stellt es im hergestellten Zustand nach und sieht sich Konsole, Requests, Werte der Komponenten und den Quellcode an.
  - Er nennt die Ursache mit Datei und Zeile und schlägt die Korrektur als Änderung vor, die du per Klick übernimmst.
  - Danach neu laden oder den Zustand neu herstellen, und der Agent prüft, ob der Bug weg ist.
- **Neu laden** (F5): lädt die aktuelle Seite ohne Cache neu, damit deine Änderung sofort da ist. Chat und Schritte bleiben; der Test ist schon vorbei, sein Ergebnis ändert sich nicht.
- **Neu öffnen** (im Chat): beginnt eine neue Sitzung (Cookies und Speicher der Seite gelöscht), meldet neu an und spielt die Aufzeichnung bis zur selben Stelle ab (bei `@S4` bis zum Einstieg in S4), mit neuen Testdaten, also genau wie jeder andere Lauf.
- **Öffnen… (F1):** ein beliebiger Test dieser Umgebung, jeder Rolle, optional mit einem Schritt.
  - Bevor caw dein Fenster ersetzt, bestätigst du im Chat, etwa mit „S2 öffnen“.
  - Dann spielt caw den Test im selben Fenster mit dem Konto der Rolle des Tests ab: ohne Schritt den ganzen Test, mit Schritt bis zu dessen Einstieg, wie bei `open <test>@<schritt>`.
  - Scheitert das Herstellen, weiß der Agent im Chat warum. Er kann den Test auch anpassen, etwa einen Klick auf einen Cookie-Banner optional machen, und die Änderung steht sofort in der Testdatei.
- **Element wählen:** Mit `/element` im Chat klickst du in der Anwendung auf ein Element, auch auf einen ausgegrauten Knopf oder einen in einem Dialog.
  - Ein Ring mit Beschriftung zeigt, was der Klick wählt (der Klick löst dort nichts aus, Esc bricht ab).
  - Es hängt an deiner nächsten Frage im Chat.
  - caw legt es mit Beschriftung, Komponente bzw. Quelle, Seite und Requests für deine Claude-Code-Session ab, abrufbar mit `caw_selection`.
- **Ende:** „Lauf beenden“ oder Fenster schließen.

### Übernehmen und weiterentwickeln

`caw open <test>` spielt den Test ab und lässt das Fenster nach dem Urteil offen:

- **Weiterklicken:** Du machst in derselben Seite und im selben Maskenzustand weiter, auch mit ungespeicherten Eingaben und DevTools.
- **Weiterentwickeln:** Gegen deinen Dev-Server als Umgebung lädt F5 deinen aktuellen Code. Mit der [Overlay-Erweiterung](extensions/overlay.de.md) bleibt der lokale Code, bis du das Fenster schließt. Einen automatischen Reload gibt es nicht, außer dem Hot Reload des Dev-Servers.
- **Zustand:** F5 verliert, was nur im Browser stand, etwa offene Dialoge und ungespeicherte Eingaben. Zurück dorthin bringt dich „Neu öffnen“ im Chat oder ein neuer Testlauf.
- **Ende:** Fenster schließen beendet den Lauf. Der Exit-Code bleibt das Urteil.

Im Chat:

- **Tastatur im Chat:**
  - Strg+↵ (Cmd+↵) löst die Hauptaktion aus, solange das Eingabefeld leer ist, etwa „Plan freigeben“ oder „Vorführung beenden“; sein Tooltip nennt die Taste.
  - Alt+↵ schickt einen Prüfpunkt, während du vorführst.
  - Esc schließt zuerst ein offenes Menü und leert dann das Eingabefeld, wenn du darin tippst. Sonst fragt Esc den Abbruch an („Wirklich abbrechen? (Esc)“ und „Nein“), erst ein zweites Esc innerhalb von 4 Sekunden bestätigt ihn.
  - Neue Auswahlknöpfe bekommen den Fokus, außer du tippst gerade.
- **Du bist dran:** Wartet der Chat auf dich (Plan, Entscheidung, Fehler klären), hat seine Karte den Fokus, und das Terminal meldet einmal „Wartet im Chrome-Fenster auf dich: …“.
- **Aufnahme, Pause:** Was der Lauf tut, sagt das Panel rechts. Einen eigenen Status-Chip hat der Kopf nicht. Der Arbeitsblock des Panels heißt:
  - „Claude Code nimmt auf“, solange der Agent aufnimmt oder repariert,
  - „Pausiert“, solange der Lauf pausiert (F9; „Pause“ bleibt unter dem, was läuft),
  - „caw arbeitet“, solange caw abspielt.
- **Nach dem Lauf:** Das Ergebnis steht als letzte Zeile im Chat, etwa „Gespeichert: caw/tests/first-errand.yaml“.
  - Darunter sagt die Abschlusskarte „Lauf bestanden“ oder „Lauf gescheitert“ (bei `reproduce` das Urteil, mit Beobachtet, Erwartet und Ursache), zählt die Schritte und zeigt den Befehl für einen neuen Lauf, mit einem Knopf zum Kopieren.
  - Ihre Hauptaktion ist „Bericht öffnen“, das die [Berichtsseite](workbench.de.md#die-berichtsseite) in einem neuen Tab öffnet; daneben steht „Fenster schließen“.
  - Das Fenster bleibt noch 15 Sekunden offen, „Fenster schließen“ zählt herunter, und schließt sich dann selbst. Jeder Klick und jede Taste im Chat hält den Countdown endgültig an. In den Einstellungen bleibt das Fenster auf Wunsch offen, bis du es schließt.
  - Über der Karte nennt ein Hinweis die Schritte, deren Vergleichswerte dieser Lauf gespeichert hat.
  - Öffnet sich gleich ein neues Fenster (für den Agenten oder den Prüflauf), sagen Chat und Terminal das vorher.

**Eigene Tabs.** Eigene Tabs kannst du jederzeit öffnen, auch während des Laufs: Gesteuert wird nur der Anwendungs-Tab samt Popups, und nur deren Fehler zählen. Klickst du dagegen im Anwendungs-Tab, während ein Lauf arbeitet, beeinflusst du den Test.

**Das Fenster.** Du bleibst im Fenster hinter derselben Host-Sperre und bist als Testnutzer angemeldet. Dialoge wie `alert()` schließt Playwright automatisch, sie bleiben also nicht stehen.

**Das Profil.** Das Profil ist frisch und wird am Ende gelöscht. Bleibt es etwa nach einem Abbruch liegen, entfernt es der nächste Lauf, sofern dessen Prozess nicht mehr läuft.

## Export nach Playwright

`caw export <test>` schreibt einen aufgenommenen Test als Playwright-Test, der ohne caw läuft, nur mit `@playwright/test`:

- die aufgenommenen Locators,
- ein `test.step()` je Schritt,
- die Anmeldung aus `signIn`,
- Prüfungen als `expect.poll`.

Was nicht exportiert wird und wie du ihn startest: [Befehle](commands.de.md#export).

## Weiteres

### Lokaler Code in der Anwendung

Gegen deinen Dev-Server läuft ohnehin dein Code: Er ist einfach eine Umgebung ([Konfiguration › Lokalen Code testen](configuration.de.md#lokalen-code-testen)).

Für Anwendungen, die nur in einer ausgelieferten Umgebung laufen, legt die [Overlay-Erweiterung](extensions/overlay.de.md) deinen lokalen Code darüber; bei ExtJS aus dem Sencha-Watch ([ExtJS](extensions/extjs.de.md)).

### Framework: `web`, `react`, `vue`, `angular` oder `extjs`

Fast alles im Tool kennt kein Framework: Snapshot, Klicks, Konsole, Requests, Einschätzung, Chat. Was davon abhängt, steckt in einem Adapter, gewählt mit `framework` in der Config. Ein Projekt hat genau einen; die Testdatei nennt ihn nicht.

`react`, `vue` und `angular` sind `web` mit drei Zusätzen:

- Sie erkennen, wann das Framework die Anwendung eingehängt hat.
- Sie nennen zu jedem Ziel die Komponente (nur als Hinweis für den Agenten und den Bericht).
- Sie überspringen Framework-Dateien im Stack.

| | `web` (Standard) | `react` / `vue` / `angular` | `extjs` |
|---|---|---|---|
| Ziel speichern | Ein Playwright-Locator: Rolle und vollständiger zugänglicher Name (`aria-label`, Beschriftung, Text), `data-testid`, eingegrenzt auf den benannten Dialog, das Formular oder die Zeile darum. Nie Feldwerte. Offene Shadow Roots zählen (geschlossene sind nicht erreichbar); ein iframe der Anwendung über `contentFrame()` | wie `web`, dazu `component` als Hinweis: die Komponenten von außen nach innen, z. B. `GroupsScreen › Button`; bei Vue auch `source`, die SFC-Datei. Nur im Dev-Build, für das Wiederfinden ohne Belang | wie `web`; eine Komponente ohne Rolle oder Namen als `locator('extjs=…')` (`Ext.ComponentQuery`) |
| Bereit | Dokument geladen, kein Request der Seite offen (länger als 10 s offene wie Long-Polling zählen nicht), nichts mit `aria-busy`, kein unbestimmter Fortschritt (`role=progressbar` ohne `aria-valuenow`), DOM seit 150 ms still | wie `web`, dazu eingehängt: React-Root-Container, Vue `data-v-app`, Angular `[ng-version]`; Angular zusätzlich stabil laut Zone.js, wenn die App Testability anbietet (bei `bootstrapApplication` nur mit `provideProtractorTestingSupport()`) | Kein `Ext.Ajax`-Request offen, kein Store lädt |
| `wait-ready --for` | CSS-Selektor, `--min-count` zählt sichtbare Treffer | wie `web` | `storeId` oder ComponentQuery, zählt Datensätze |
| Meldungen | modale Dialoge ohne Eingabefelder, `role=alert`, `role=alertdialog`, oder `messageSelectors`; `role=status` (Toasts, Snackbars) nur als Hinweis | wie `web` | modale Dialoge, `messageSelectors`, dazu ExtJS-Dialoge und Toasts |
| Stack-Herkunft | oberster Eintrag | oberster außerhalb von `react-dom`, `@vue/*`, `@angular/*`, `zone.js` | oberster Eintrag außerhalb von `ext-*.js` |

Für alle gilt:

- **Quellkarten:** Ein Skriptfehler zeigt auf den Quellcode, wenn die Anwendung Quellkarten ausliefert (Vite im Dev-Modus immer, Builds mit `sourcemap`): `src/screens/GroupsScreen.tsx:190:15` statt `index-3f9a.js:1:48211`. Geladen wird nur vom Origin des Skripts und nur von Hosts der Sperre.
- **Routenwechsel:** Bricht ein Single-Page-Router beim Wechsel der Route offene Requests ab (bis 1 s davor oder 0,5 s danach), gilt das nicht als Fehler der Anwendung, ebenso wenig wie ein Abbruch durch einen Seitenwechsel.
- **Verdeckte Ziele:** Ist ein Ziel nicht klickbar, sagt das Tool, warum: es fehlt, es ist unsichtbar, oder ein Dialog liegt darüber, samt seiner Meldung.
- **Virtualisierte Listen:** Fehlt eine Zeile, rollt die Suche die Liste weiter, bis sie auftaucht.

**Zugängliche Oberfläche.** Für `web` und die SPA-Adapter hilft eine zugängliche Oberfläche: Knöpfe mit Text oder `aria-label`, Felder mit `<label>`, Dialoge mit Titel.

- Wo das fehlt, macht `data-testid` ein Ziel eindeutig.
- Sonst bleibt der Index unter gleichen Treffern, und der bricht, sobald sich die Reihenfolge ändert.
- Erzeugte Klassen und ids (`_ngcontent-…`, CSS-Module-Hashes, `:r1:` aus `useId`) nutzt kein Adapter.

**Dev-Server statt Bundle:** Eine gebündelte Anwendung (Vite, Angular CLI, webpack) testest du lokal direkt gegen ihren Dev-Server, etwa `http://localhost:5173`; das Backend erreicht sie über den Proxy des Dev-Servers, auch ein entferntes.

- `http` ist nur auf dem eigenen Rechner erlaubt: `localhost`, `127.0.0.1` oder ein Name unter `.localhost` (etwa `app.localhost`, wenn mehrere Anwendungen getrennte Cookies brauchen).
- Chrome erreicht diese Namen immer über `127.0.0.1`; lauscht der Dev-Server nur auf `::1`, starte ihn mit `--host 127.0.0.1`.
