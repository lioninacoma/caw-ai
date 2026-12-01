[English](security.md) · Deutsch

# Sicherheit und Daten

Testkonten bleiben in deiner `caw/.env`, Produktion wird nur gelesen, und der Agent erreicht die Anwendung nur über den Browser und feste Befehle.

## Wo der Agent läuft

Der Agent von caw bedient den Browser nur über feste Befehle, nie auf Produktion. Wo er läuft:

| Agent | Wie er läuft | Was er darf |
|---|---|---|
| `local` (Standard) | Claude Code auf deinem Rechner | das Projekt lesen (`Read`, `Grep`, `Glob`) und das caw-Werkzeug; keine Shell, kein Schreiben, kein Web; `caw/.env` und Schlüsseldateien gesperrt |
| `docker` (`--agent docker`) | Claude Code in einem Container, nur mit API-Key | das Projekt nur lesend, `.env`-Dateien ausgeblendet; die Firewall lässt nur die Anthropic-API durch |
| `--attach` | deine eigene Claude-Code-Session | die Rechte deiner Session; caw ergänzt die Browser-Befehle. Sie darf den Code der App ändern, wenn du im Chat darum bittest |

Was in jedem Fall gilt:

- **Der Browser erreicht nur deine Hosts:** Solange ein Agent im Fenster handeln kann (record, reproduce, ein Lauf mit Chat,
  `open`), erreicht der Browser nur deine Umgebungen, `allowHosts` und `thirdPartyHosts`. Alles andere wird gesperrt und im
  Lauf genannt.
- **Testkonten bleiben bei dir:** Du trägst sie selbst in `caw/.env` (oder CI-Secrets) ein. caw meldet sich an, fragt nie
  danach und schreibt sie nie. Das Passwort wird in allem, was der Agent bekommt, maskiert.
- **Produktion wird nur gelesen:** Ein Lauf auf Produktion sendet keine schreibenden Requests, und Produktions-Hosts sind von
  jeder anderen Umgebung aus unerreichbar. Grenzen: Nachrichten über einen WebSocket und Produktion, die per IP-Adresse erreicht
  wird, sind nicht gesperrt ([Sandbox-Grenzen](#sandbox-grenzen)).

Unterstützte Anmeldung: Anmeldeformulare, Einmalcodes, Schritte bei einem Identitätsanbieter (etwa Keycloak), HTTP Basic,
gespeicherte Sitzungen.

Was die Maske kann und was nicht: [Daten und Datenschutz](#daten-und-datenschutz).

## Sandbox-Grenzen

Die Grenzen je Agent, danach die des Browsers, die für jeden Agenten gelten.

#### Lokal (Agent `local`)

- **Werkzeuge:** Claude Code startet mit `--tools Read,Grep,Glob`, `--permission-mode dontAsk` und `--strict-mcp-config`.
  - Keine Shell, kein Schreiben, kein Web; nur das caw-Tool als MCP-Server.
  - Hooks sind abgeschaltet.
  - `--tools` legt die Liste fest, eigene Einstellungen schalten keine weiteren Werkzeuge frei.
- **Reichweite:** Freigegeben ist nur `Read(./**)`, `Grep(./**)` und `Glob(./**)`, also der Projektordner.
  - Alles andere lehnt `dontAsk` ab, auch `~/.ssh` oder die Anmeldung von Claude Code.
  - Deine eigenen und die Claude-Code-Einstellungen des Projekts werden nicht geladen (`--setting-sources ""`), ihre `allow`-Regeln erweitern das also nicht.
  - Aus `~/.claude/settings.json` kommen nur die Verbindungseinstellungen mit (`env`, `apiKeyHelper`, `model`, AWS-Helfer).
  - Screenshots im Agent-Ordner unter `.caw/` kann der Agent lokal nicht ansehen.
- **Dateien:** `.env*`, `.git`, `.claude`, `.worktrees`, `.caw`, `caw/.auth` sowie typische Schlüsseldateien (`.npmrc`, `*.pem`, `id_rsa*` …) sind per `permissions.deny` gesperrt. Das ist eine Sperre von Claude Code, kein Dateisystem-Schutz wie im Container: Wer stärkere Garantien braucht, nimmt `docker`.
- **Netz:** Der Agent selbst hat kein Web-Werkzeug. Die Anwendung erreicht er nur über den Browser mit dessen Sperre.

#### Session (Agent `session`)

Es gelten die Rechte deiner eigenen Claude-Code-Session. caw gibt ihr nur die Befehle für den Browser dazu.

#### Container (Agent `docker`)

- **Dateien:** Der Projektordner ist read-only eingebunden, im Container immer unter dem Linux-Pfad (`C:\x` als `/mnt/c/x`).
  - Beschreibbar sind nur der Agent-Ordner des Laufs und das Innere des Containers.
  - `.git`, `.claude`, `.worktrees`, `.caw` und alle `.env`-Dateien sind ausgeblendet, auch `caw/.env`.
  - Andere Geheimnisse im Projektordner sieht der Agent.
- **Netz:** Default deny für IPv4 und IPv6. Erlaubt sind Loopback und HTTPS zur Anthropic-API.
  - Die Adressen der API löst die Firewall beim Start auf und trägt sie in `/etc/hosts` ein.
  - Danach ist auch DNS gesperrt, samt Dockers eingebautem Resolver, damit sich keine Daten in DNS-Namen hinaustragen lassen.
  - Ändern sich die Adressen der API während eines Laufs, hilft ein neuer Lauf.
  - Die Anwendung ist aus dem Container nicht erreichbar.
- **Rechte:** Der Container startet nur für die Firewall als root und läuft danach als Sandbox-Benutzer (`sandboxUser`) ohne Capabilities, mit `no-new-privileges`. Es gibt keine veröffentlichten Ports und keinen Docker-Socket.
- **Token:** Es kommt zur Laufzeit als Umgebungsvariable und liegt nicht im Image.

#### Chrome (auf dem Host, außerhalb der Docker-Firewall)

- **Steuerung:** Der Agent bekommt nie CDP. Es gibt nur die festen Befehle aus `caw agent --help`, als Dateien im Agent-Ordner. Navigation per `goto` geht nur zu erlaubten Hosts.
- **Netz:** Die Docker-Firewall deckt nur den Container des Agenten ab, nicht dieses Chrome.
  - **Navigation:** Seiten navigieren nur zu den Hosts aus `environments` und `allowHosts` (eine Request-Route; eine Weiterleitung auf einen anderen Host lässt die Aktion ebenfalls scheitern).
  - **Solange ein Agent im Fenster handeln kann** (record, ein Lauf mit Chat, `open`): Jeder Request geht nur an diese Hosts und `thirdPartyHosts`: fetch, XHR, WebSockets, Beacons, iframes, Skripte und Weiterleitungen.
  - **Namensauflösung:** Jeden anderen Namen kann Chrome nicht einmal auflösen (`--host-resolver-rules` mit `MAP * ~NOTFOUND` und einer Ausnahme je erlaubtem Host). Das stoppt auch DNS-Abfragen und Verbindungen, die keine Route sieht.
  - **Gesperrte Hosts werden genannt:** Eine Request-Route und eine WebSocket-Route brechen die Requests vorher ab und nennen jeden gesperrten Host als Warnung im Lauf, mit dem Schlüssel, der ihn freigibt.
  - **Sonst** dürfen Unterressourcen und iframes jeden Host erreichen und stehen im Bericht als fremde Hosts.
  - **Produktion:** Produktions-Hosts anderer Umgebungen sind in jedem Lauf für jeden Request-Typ nicht auflösbar, auch mit Punkt am Ende.
  - **Dazu:** `--no-proxy-server`, damit die Resolver-Regeln greifen, und eine WebRTC-Sperre.
- **Sandbox:** Chrome läuft immer in seiner eigenen Sandbox. Wo sie nicht starten kann (Linux als root, manche Container), hält caw mit `browser-sandbox` an; `browser.noSandbox: true` schaltet sie bewusst ab (unsicher).
- **Werkbank:** Das Dokument des obersten Fensters beantwortet das Tool selbst, unter der Adresse der Anwendung.
  - Die Anwendung teilt sich damit den Origin mit der Werkbank und kann deren Seite verändern.
  - Entscheidungen fallen nur im Chat, und dessen Dokument erreicht die Anwendung nicht (eigener, opaker Origin).
  - Die Anwendung kann die Sandbox des Chat-iframes entfernen oder ihn neu laden; dann schreibt das Tool den Chat nicht hinein und der Lauf endet mit `chat-tampered`.
  - Von den Dokumenten der Anwendung verlieren nur die des Anwendungs-iframes selbst `X-Frame-Options` und `frame-ancestors`. Den Anwendungsrahmen kennt das Tool an seiner Identität, nicht an seinem Namen.
  - Ein POST ins oberste Fenster schickt das Tool einmal über den Browser-Kontext (gleiche Cookies, gleiche Host-Sperre) ab.
- **Grenze der Sperre:** Sie kennt Hostnamen, keine Ports oder Adressen.
  - Andere Dienste auf einem erlaubten Host sind aus der Seite erreichbar.
  - Ein Produktions-Host, der über seine IP-Adresse (oder einen anderen Namen für dieselbe Adresse) erreicht wird, ist nicht gesperrt.
- **Einsicht:** `eval` läuft in der angemeldeten Seite. Der Agent sieht und kann also alles, was der Testnutzer in der Anwendung sieht und kann. Deshalb nur Testkonten mit wenig Rechten verwenden.
- **Backend:** Die Sperre endet am Host der Anwendung. Requests über einen Proxy der Anwendung gehen durch, und wohin er weiterleitet, entscheidet der Server. Die eigentliche Grenze sind die Rechte des Testkontos.
- **`writes: false`:**
  - Ein neuer Test ist schreibend, außer `record … --read-only`.
  - Schreibt ein lesender Test bei der Aufnahme doch, wird er beim Übernehmen schreibend.
  - Das Tool prüft das Feld vor dem Start gegen `environments.<umgebung>.writable`.
  - Im Lauf verhindert nur die Anweisung des Leitfadens das Schreiben; technisch blockiert ist es nicht.
  - Auf `production`-Umgebungen sind schreibende Requests an jeden Host gesperrt, Formular-Posts ins oberste Fenster eingeschlossen. Nachrichten über einen offenen WebSocket sind es nicht, denn auch lesende Apps schicken welche.
- **Firmenrichtlinien:** Eine zentral erzwungene Chrome-Richtlinie (z. B. ein Proxy) kann die Sperre aushebeln. Prüfe das auf dem Rechner, auf dem die Tests laufen (`chrome://policy`).

**Urteil:** Bericht und `result.json` schreibt nur der Host, außerhalb des Agent-Ordners. Als Screenshot zählt nur, was der Host selbst aufgenommen hat.

## Daten und Datenschutz

**Wenn der Agent läuft** (`record`, `reproduce`, der Chat, `--explain`), sendet Claude Code an Anthropic, womit der Agent arbeitet:

- Seiteninhalte (Accessibility-Snapshots, `eval`-Ergebnisse, Screenshots),
- Zusammenfassungen von Konsole und Netzwerk,
- den Projektcode, den es liest,
- deine Hinweise in `caw.md`,
- deine Chatnachrichten.

Dein Claude-Code-Konto und seine Bedingungen gelten.

**Maskiert oder gesperrt:**

- **Maskiert:** caw meldet sich selbst an. Das Passwort der Rolle, Einmalcodes und mit `secret: true` markierte Werte werden
  in allem, was der Agent bekommt (auch Fehlermeldungen, URLs und Dialogtexte), durch `••••` ersetzt.
- **Grenze der Maske:** Sie verhindert, dass ein Wert versehentlich beim Agenten landet. Ein absichtlich fehlgeleiteter Agent
  kann einen Wert in der Seite mit `eval` umformen (zerlegen, kodieren) und so an der Maske vorbei lesen.
- **Gesperrte Dateien:** `caw/.env`, `.env*`, `caw/.auth` und typische Schlüsseldateien sind für den Agenten gesperrt
  (Deny-Regeln von Claude Code lokal, im Docker-Container ausgeblendet).
- **Nicht gesperrt:** andere Geheimnisse in Projektdateien, die der Agent lesen darf. Der Agent sieht außerdem alles, was der
  Testnutzer in der App sieht.

Nimm deshalb Testkonten und Testdaten. Details: [Sandbox-Grenzen](#sandbox-grenzen).

**Wiedergaben** (`run` ohne Chat, CI) senden nichts an eine KI.

**Keine Telemetrie:** caw meldet nirgendwohin etwas. Sein eigener Netzwerkverkehr geht an:

- deine Umgebungen und `allowHosts`,
- das, was die Seiten der App selbst laden (Skripte, Schriften, Analytics),
- Paket-Downloads beim Bau des Docker-Images.

In der Docker-Sandbox erreicht Claude Code nur die Anthropic-API (`CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1`).

**Der Browser liegt außerhalb dieser Firewall:** Chrome läuft auf deinem Rechner.

- **Solange ein Agent im Fenster handeln kann** (record, reproduce, ein Lauf mit Chat, `open`): Jeder Request seiner Seiten
  geht nur an deine Umgebungen, `allowHosts` und `thirdPartyHosts`. Alles andere wird abgebrochen und im Lauf genannt, damit
  eine Seite, die der Agent steuert, nicht weitergeben kann, was sie sieht.
- **Ohne Agent** (Wiedergaben, CI): Seiten laden von jedem Host außer Produktion.

Details: [Sandbox-Grenzen](#sandbox-grenzen).

**Laufdaten** bleiben auf deinem Rechner in `.caw/runs/<lauf>/`: Bericht, `result.json`, Screenshots, die Logs des Agenten und
`trace.zip`.

- Der Trace enthält Seiteninhalte und Netzwerkdaten samt Cookies. Lade ihn und Laufordner nicht öffentlich hoch.
- `init` trägt `.caw/` in `.gitignore` ein.
