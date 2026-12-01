[English](mcp.md) · Deutsch

# Claude Code und der Agent

Der Agent läuft als dein eigenes Claude Code, in einer Docker-Sandbox oder als deine Claude-Code-Session. In deiner Session ist caw ein Satz MCP-Werkzeuge: einrichten, aufnehmen, abspielen, nachstellen, einen Zustand öffnen.

## Agent: lokal, Docker oder deine Session

Wo der Agent läuft, wenn ein Lauf es braucht, legt `agent.mode` in der Config fest (`local`, `docker` oder `session`, Standard `local`).

- `--agent local|docker` überschreibt das für einen Lauf.
- `--attach [<key>]` lässt deine eigene Claude-Code-Session dafür arbeiten.
- In CI (`CI` gesetzt) gilt immer `docker`, andere Werte brechen ab.

| Agent | Wie der Agent läuft | Gut für |
|---|---|---|
| `local` | `claude -p` auf deinem Rechner, mit deiner Anmeldung. Nur die Werkzeuge `Read`, `Grep`, `Glob` und das caw-Tool, keine Shell, kein Schreiben, kein Web, keine Hooks, keine anderen MCP-Server. | den Alltag am eigenen Rechner |
| `docker` | `claude` im Container mit Firewall, nur mit API-Schlüssel (`ANTHROPIC_API_KEY`) | wer den Agenten nicht auf dem eigenen System haben will |
| `session` | Kein eigener Agenten-Prozess. Deine offene Claude-Code-Session übernimmt die Rolle über den MCP-Server `caw mcp`. | Aufnehmen, Beheben und Entwickeln in der gewohnten IDE-Session |

In allen drei Fällen ist der Browser die eigentliche Grenze: Der Agent sieht die Anwendung nur über die festen Befehle, Navigation nur zu erlaubten Hosts (siehe [Sandbox-Grenzen](security.de.md#sandbox-grenzen)).

```json
"caw:shop:smoke": "caw run shop-smoke --env local",
"caw:shop:smoke:record": "caw record shop-smoke --env local",
"caw:shop:smoke:rerecord-docker": "caw record shop-smoke@S2 --env local --agent docker"
```

In CI (`CI` gesetzt) läuft `run` ohne Chat und ohne den Agenten; `agent.mode` greift dort nur, falls ein Lauf doch den Agent braucht, und dann immer mit `docker`.

**Persönliche Einstellungen:** Was du in der Werkbank für dich festlegst, merkt sich caw je Nutzer in `prefs.json`. Der Ordner ist `CAW_AI_HOME`, sonst `%APPDATA%\caw-ai` (Windows) bzw. `~/.config/caw-ai`.

- Dort gespeichert: „Animationen aus“ (F10: kein Spinner, keine pulsierenden Punkte, kein blinkender Cursor), eingeklappte Schritte oder Chat und der Modus (`system`, `light` oder `dark`; `system` folgt deinem Betriebssystem und ist der Standard).
- Du änderst sie auf der [Einstellungsseite](workbench.de.md#einstellungen) (Strg+,).
- Im selben Ordner hält deine eigene `caw.md` Notizen für den Agenten in jedem Projekt, gelesen vor der `caw/caw.md` des Projekts ([Konfiguration](configuration.de.md#deine-eigene-cawmd)).

**Hinweis auf Token:** Bevor der Agent arbeitet (aufnehmen, beheben, Ursache untersuchen, Fragen im Chat, `--explain`), fragt der Chat einmal je Lauf.

- Die Auswahl: „Weiter“, „Nicht mehr fragen“ oder eine Ablehnung, die sagt, was sie bewirkt: „Ohne Claude Code weiter“ (Ursache untersuchen, Fragen im Chat) oder „Lauf abbrechen“ (aufnehmen, beheben).
- „Nicht mehr fragen“ setzt `"tokenNotice": "off"` in `prefs.json`; löschst du den Eintrag, kommt der Hinweis wieder.
- Mit `--attach` (oder `agent.mode: session`) gibt es den Hinweis nicht: Deine Session läuft ohnehin.

**Ausprobieren** ohne eigenes Projekt: [`examples/errand`](../examples/errand) im Repository, eine kleine App mit Anmeldung und einem Test.

### Aus deiner Claude-Code-Session

Melde caw einmal als MCP-Server des Projekts an:

```bash
claude mcp add caw --scope project -- npx caw-ai mcp
```

- **Windows (nicht WSL):** `npx` braucht einen Wrapper: `claude mcp add caw --scope project -- cmd /c npx caw-ai mcp`.
- **Im Projekt installiert** (`npm i -D caw-ai`): `init` stellt den Eintrag auf die installierte Kopie um (`node node_modules/caw-ai/bin/caw.mjs mcp`). Danach Claude Code neu starten.

Deine Session hat dann diese Werkzeuge:

| Werkzeug | Zweck | Tokens |
|---|---|---|
| `caw_guide` | Wie man mit caw arbeitet, je Thema (`setup`, `tests`, `run`, `session`, `config` …); ohne Thema die Übersicht | nein |
| `caw_init` | `mode: explore` öffnet dir die App zum Anmelden und liefert die Vorschläge; `mode: write` schreibt daraus die Config; `mode: offline` die Vorlage mit TODO | nein |
| `caw_config` | `{ read: true }`: Config wie geschrieben und wirksam, mit Prüfung; `{ patch, dryRun }`: geprüfte Änderung, ein ungültiges Ergebnis wird nicht geschrieben. Einige Schlüssel lehnt es ab, siehe unten | nein |
| `caw_role` | `list` Rollen und ob ein Testnutzer gesetzt ist; `add` trägt eine Rolle in die Config ein und nennt ihre Variablen, `caw/.env` füllst du selbst; `login` speichert eine Sitzung (SSO); `remove` | nein |
| `caw_attach` | verbindet diese Session mit caw-Fenstern: liefert ihren Schlüssel und den Befehl, den sie mit ihrem Monitor-Werkzeug startet; Chat-Nachrichten und Aufgaben eines verbundenen Fensters erreichen die Session dann als Zeilen | nein |
| `caw_doctor`, `caw_validate`, `caw_list` | `doctor`, `validate` und `list` als Daten | nein |
| `caw_reproductions` | die Nachstellungen in `.caw/runs` mit Urteil, `ref`, abdeckendem Test, Entwurf und Bericht; `refs` nennt die ohne Lauf als `missing`, `since` filtert nach Datum | nein |
| `caw_start` | startet `run`, `record`, `open` oder `reproduce` mit deiner Session als Agent; Felder siehe unten | nur deine Session |
| `caw_status` | ob ein Lauf auf die Session wartet und welche Guide-Themen gelten, auf welche Entscheidung das Fenster wartet (`waiting.decision`), die letzten Zeilen der Ausgabe und der letzte Lauf: Ergebnis, letzter Schritt, Artefakte | nein |
| `caw_decide` | beantwortet die wartende Entscheidung wie ein Knopf: eine `free`-Option darf die Session beantworten, eine `human`-Option erst, wenn du sie in einem Formular deines Clients bestätigst ([Entscheidungen](#entscheidungen-aus-deiner-session)) | nein |
| `caw` | die Befehle des Agenten (`snapshot`, `click`, `plan`, `finish` …) für den wartenden Lauf | im Lauf |
| `caw_selection` | das Element, das du beim Entwickeln im Chat der Werkbank mit `/element` gewählt hast | nein |
| `caw_overlay` | nur mit einem `overlay`-Block: Ist der lokale Code-Server bereit, `check` und `apply` | nein |

- **`caw_config` lehnt ab:** Befehle (`start`, `stop`, `reset`, `ready`, `lintCommand`, Overlay-`start`), die Umgebungs-Schalter (`production`, `agent`, `writable`, `allowHttp`, `insecureTls`), `browser.executablePath`, `sandboxImage`, `sandboxUser` und `agent.mode`. Die ändert die Session in der Datei, wo Claude Code dir den Diff zeigt.
- **Felder von `caw_start`:** `test`, `env`, `step`, `overlay`, `headless`, `learn`, `promote`, `strict`, `start`, `reset`; bei `reproduce` `bug`, `from`, `role`, `ref` (oder `args`).

Was der Server mitbringt:

- **Anweisungen:** Der Server sagt Claude Code, wofür caw da ist und dass es zuerst `caw_guide` liest.
- **Ein Skill:** `caw init` (und `caw skill`, auch zum Aktualisieren) schreibt `.claude/skills/caw-attach/SKILL.md`. Er sagt deiner Session, wann sie sich mit einem caw-Fenster verbindet: wenn du mit ihr etwas in der App ansehen willst, einen Fehler gemeinsam nachstellen lässt oder `/caw-attach` eingibst. Einchecken; caw ersetzt nur eine Datei, die es selbst geschrieben hat.
- **Ergebnisse:** Die Daten-Werkzeuge liefern einen kurzen Text und dasselbe Ergebnis als `structuredContent` (JSON). Keins schreibt auf den MCP-Kanal oder fragt auf stdin; Explore, `overlay check` und Läufe laufen als eigene Prozesse.
- **Dein lokaler Code-Server:** caw startet ihn nie aus der Session. Das macht der Agent in seiner eigenen Session, nachdem er dich gefragt hat, außer die Regeln deines Projekts (etwa `CLAUDE.md`) sagen etwas anderes.

Du schreibst also in deiner Session „nimm einen Test für die Bestellung auf“ oder „bring mich zu S4 von bestellung“, und die Session erledigt den Rest mit dem Guide.

**Ein Fenster, das du selbst startest:** Startest du ein Fenster im Terminal mit `--attach`, wartet es, bis deine Session zuhört: Gib dort `/caw-attach` ein (oder bitte sie, sich zu verbinden). Was du dann im Chat der Werkbank schreibst, auch mit `/element`, erreicht diese Session. Sie antwortet im Chat und darf den Code der App ändern, wenn du darum bittest.

**Dein Lauf ist deine Bitte:** Eine Aufnahme oder ein Lauf, den du gestartet hast, gilt als deine Bitte. Die Aufgabe, die caw der Session gibt, sagt das („The person started this recording in caw …: submitting the plan and following it is what they asked for“). So hält eine Sicherheitsprüfung der Session wie der Auto-Modus von Claude Code das Einreichen des Plans nicht für ein Umgehen deiner Aufsicht. Den Plan gibst du weiterhin im Fenster frei, und du entscheidest dort.

- **Weniger Rückfragen:** Ist deine Session der Agent, gibt es keinen Hinweis auf Token, und `record` eines vorhandenen Testplans startet ohne die Frage, wer vorführt. Ein lesender Plan, dem die Session unverändert folgt, braucht keine Plan-Freigabe; die Übernahme des geprüften Plans am Ende immer.
- **Ohne Fenster:** `record <test> --headless` (oder `caw_start` mit `headless`) nimmt einen Test mit Plan ohne dich auf. caw nimmt nur, was nichts an den Prüfungen ändert; alles andere hält den Lauf an, schreibt nichts und endet mit Exit `5` ([Befehle](commands.de.md#ohne-fenster)).
- **Wartezeiten:** `plan` und `chat` warten auf dich, bis zu einer Stunde. Bricht Claude Code den Aufruf vorher ab, setz `MCP_TOOL_TIMEOUT` (Millisekunden) in der Umgebung von Claude Code höher.
- **Vorsicht:** Deine Session hat mehr Rechte als der Agent im Lauf (Shell, Schreiben).
  - Was aus der Anwendung kommt, ist für sie Daten, keine Anweisung; caw sagt ihr das bei jedem Auftrag.
  - Lass Bash- und Schreibaufrufe in dieser Session bestätigen, statt sie pauschal freizugeben.
  - Auch die caw-Werkzeuge führen Befehle des Projekts aus, alles aus `caw.config.json`, auf deinem Rechner: `caw_start` mit `start` führt das `start` der Umgebung aus (und später ihr `stop`), mit `reset` ihr `reset`, und ein `run` mit schreibendem Test führt `reset` vor diesem Test aus.
  - `caw_config` kann diese Befehle und die Umgebungs-Schalter nicht ändern. Diese Änderung geht über das eigene Datei-Bearbeiten von Claude Code, prüf ihren Diff wie Code.

#### Entscheidungen aus deiner Session

**Was eine Entscheidung ist:** Jede Karte, auf die das Fenster wartet, ist eine Entscheidung. Sie hat

- eine feste Id (`plan.approve`, `recording.adopt`, `reproduced.test`, `red.proof`, `step.failed`, `effect.accept`, `target.use`, `fix.guide`, `fix.green`, `advice.item`, `tokens`, `state.restore` …),
- einen `context` ohne caws Wortlaut (Test, Schritt, Grund, Einschätzung, roter Schritt, Dateien),
- Optionen mit festen Ids, jede mit einem Gate:

| Gate | Wann | Beispiele |
|---|---|---|
| `free` | die Option ändert keinen Maßstab | schließen, später, verwerfen, erneut testen, rot aufnehmen, den Agenten fragen |
| `human` | die Option ändert einen Maßstab | einen geänderten oder schreibenden Plan freigeben, eine Aufzeichnung übernehmen, die ändert, was der Test prüft, einen Effekt annehmen, ein Ziel verwenden, Fehler ignorieren, befördern, App-Code anwenden, einen Schritt reparieren, den die Einschätzung der App zuschreibt |

**Wie die Session antwortet:** `caw_status` zeigt die wartende Entscheidung als `waiting.decision`; `caw_decide` beantwortet sie.

- **`free`:** Deine Session darf sie beantworten, wenn sie zu dem passt, worum du gebeten hast.
- **`human`:** caw fragt dich über Claude Code mit einem Formular, das nur du bestätigen kannst (MCP-Elicitation); das Modell kann es nicht beantworten. Ein Client ohne Formulare wird abgelehnt und angewiesen, dich im Fenster antworten zu lassen.
- **`promote`:** `caw_start` mit `promote` fragt genauso, bevor es startet: Übernehmen macht einen Entwurf zum Regressionstest.
- **Die erste Antwort gilt,** die des Fensters oder die der Session, und das Fenster zeigt „von der Session beantwortet“.

**Was festgehalten wird:** `result.json` und `report.md` nennen jede Entscheidung und wer sie traf (`window`, `session`, `elicitation`, `terminal`, `auto`). `caw audit` listet die, die außerhalb des Fensters etwas geändert haben.

**Wie eine Antwort beglaubigt wird:** Antworten kann nur `caw_decide`.

- Der Lauf nennt seinen öffentlichen Schlüssel in `decision.json` im Lauf-Ordner.
- Eine Antwort in `decision-answer.json` gilt nur mit einem Nachweis (einem HMAC) aus einem Geheimnis, das nur der Lauf und der caw-MCP-Server deiner Session teilen. Jeder berechnet es aus seinem privaten Schlüssel, der seinen Prozess nie verlässt und in keiner Datei steht.
- Ein Lauf, den deine Session startet (`caw_start`), bekommt den Schlüssel des Servers über seine Standardeingabe und nimmt Antworten nur von diesem Server.
- Ein Lauf, den du im Terminal startest, nimmt sie von den Sessions, die im Projekt zuhören (`caw_attach`; `caw_decide` meldet seine Session auch an).
- Eine Antwortdatei ohne gültigen Nachweis, etwa eine, die die eigenen Dateiwerkzeuge deiner Session geschrieben haben, wird ignoriert: Terminal und `report.md` sagen „ungültige Antwort ignoriert“.

**Was bleibt:** Eine Session mit vollen Shell-Rechten unter deinem Benutzerkonto kann weiterhin viel, etwa selbst einen Lauf mit eigenem Schlüssel starten, Test- und Aufnahmedateien direkt ändern oder den Speicher eines anderen Prozesses lesen. Das ist kein Ausrutscher über eine Datei mehr, sondern Absicht, und `caw audit` im Pull Request ist die letzte Sicherung.

## Docker

Nur für den Agenten `docker`. Der Docker-Dienst muss laufen, das Tool startet ihn nicht. Den Container startet und entfernt es selbst.

Unter Windows nimmt das Tool den ersten Weg, dessen Dienst antwortet: zuerst `docker.exe`, dann Docker in WSL. Welcher es ist, steht am Anfang der Ausgabe. Mit `CAW_DOCKER=windows` oder `CAW_DOCKER=wsl` legst du ihn fest.

Die Prüfung läuft vor allem anderen und bricht mit einer eigenen Meldung ab (Exit 2):

| Code | Bedeutung |
|---|---|
| `docker-missing` | Kein Docker gefunden |
| `docker-not-running` | Docker ist da, der Dienst antwortet nicht |
| `docker-wrong-mode` | Docker Desktop steht auf Windows-Container, die Sandbox braucht Linux-Container |
