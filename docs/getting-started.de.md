[English](getting-started.md) · Deutsch

# Erste Schritte

Von null zu einem Regressionstest deiner eigenen App, in etwa zehn Minuten.

Am Ende hast du:

- caw in deinem Projekt eingerichtet
- einen aufgenommenen Test, der ohne KI abspielt
- denselben Test in der CI

## Was du brauchst

- Node 22.4 oder neuer und Google Chrome (oder einen anderen Chromium-Browser), unter Windows oder Linux
- [Claude Code](https://claude.com/claude-code), angemeldet: Es nimmt den Test einmal auf; das Abspielen braucht keine KI
- Deine App, irgendwo erreichbar für caw, etwa dein Dev-Server

## Erst das Beispiel ausprobieren

Optional. Das Repository bringt [Errand](../examples/errand/README.md) mit, eine kleine Todo-App mit Anmeldung und einem
aufgenommenen Test. Er läuft sofort, ohne Agent und ohne Token:

```bash
git clone https://github.com/lioninacoma/caw-ai.git && cd caw-ai && npm ci
cd examples/errand && npm ci && cp caw/.env.example caw/.env
npm run dev                                   # http://localhost:4174, laufen lassen
npx caw run first-errand --env local          # in einem zweiten Terminal
```

Das README des Beispiels geht von dort weiter: ein Zustand, ein kaputter Schritt, ein Fehler bis zum belegten Fix, ein
Test für eine Änderung.

## Dein eigenes Projekt einrichten

Führ das in deinem Projekt aus, mit laufender App.

### 1. caw installieren und `init` starten

```bash
npm i -D caw-ai
npx caw init --url http://localhost:5173
```

`--url` ist die Adresse, unter der deine laufende App im Browser erreichbar ist, etwa `http://localhost:5173` bei einem
Vite-Dev-Server oder `http://localhost:3000`; nimm deine eigene. Ohne `--url` fragt `init` danach.

### 2. caw zeigen, wo Tests beginnen

`init` öffnet die App in Chrome:

1. Melde dich mit einem Testkonto an.
2. Geh auf die Seite, auf der Tests beginnen sollen.
3. Klick **Fertig**.

Dann fragt `init` nach den Rollennamen und schreibt:

| Datei | Inhalt |
|---|---|
| `caw.config.json` | die Konfiguration |
| `caw/.env.example` | die Variablen jeder Rolle |
| `caw/caw.md` | Notizen für den Agenten |
| `.mcp.json` | der MCP-Eintrag für deine Claude-Code-Session |

Mit `--explore-only` schlägt `init` nur Einstellungen vor.

### 3. Einen Testnutzer eintragen

Trag das Konto eines Testnutzers in `caw/.env` ein, benannt nach der Rolle. Die Datei bleibt außerhalb von git:

```bash
CAW_TESTER_USER=tester@example.com
CAW_TESTER_PASSWORD=...
```

### 4. Die Einrichtung prüfen

```bash
npx caw doctor
```

`doctor` listet, was noch fehlt.

### Von Claude Code einrichten lassen

Eine Claude-Code-Session im Projekt kann die Schritte 1 und 4 in ihrer Shell ausführen. Schreib, mit deiner eigenen
Adresse:

> Richte caw ein: Installier caw-ai als Dev-Dependency, führ `npx caw init --url http://localhost:5173 --login` aus,
> danach `npx caw doctor`.

Ohne Terminal stellt `init` keine Fragen, also muss der Befehl sagen, ob die App eine Anmeldung hat:

| Flag | Wann | Das Fenster |
|---|---|---|
| `--login` | die App hat eine Anmeldung | du meldest dich an, gehst auf die Startseite und klickst **Fertig** |
| `--no-login` | keine Anmeldung | du gehst auf die Startseite und klickst **Fertig** |
| `--yes` | keine Anmeldung, Start an der angegebenen Adresse | nichts zu klicken |

Die Rolle heißt dann `tester`; `npx caw role add <rolle>` fügt weitere hinzu.

Was bei dir bleibt:

1. **Das Fenster** (Schritt 2), außer `init` lief mit `--yes`.
2. **Der Testnutzer** (Schritt 3): Du trägst ihn von Hand in `caw/.env` ein. caw weist die Session an, Passwörter und
   `caw/.env` weder zu erfragen noch zu lesen oder zu schreiben.
3. **Ein Neustart von `claude`** im Projekt. Eine Session liest `.mcp.json` beim Start, also hat erst eine neue die
   Werkzeuge von caw; beim ersten Mal fragt sie, ob sie caw benutzen soll.

Mit den Werkzeugen von caw kann die Session weitermachen: `caw_doctor` zum Prüfen, `caw_role` für weitere Rollen,
`caw_config` für weitere Einstellungen. `caw_config` lehnt Befehle (`start`, `reset` …) und Umgebungs-Schalter
(`production`, `agent`, `writable` …) ab; die ändert die Session in `caw.config.json` erst nach deinem Ja
([Claude Code und der Agent](mcp.de.md#aus-deiner-claude-code-session)).

## Dein erster Test

### 1. Claude Code bitten

Starte `claude` im Projekt. Beim ersten Mal fragt es, ob es caw benutzen soll: sag ja. Dann sag, was der Test belegen
soll:

> Nimm mit caw einen Test auf: „Dashboard“ in der Navigation öffnen; das Dashboard ist zu sehen.

### 2. Den Plan freigeben

Ein Fenster mit deiner App und einem Chat geht auf. Der Chat zeigt den Plan: je Schritt, was zu tun ist und was danach
stimmen soll.

1. Klick **Plan freigeben** oder schreib, was sich ändern soll.
2. Sieh zu, wie Claude Code die Schritte im Fenster geht. Mit **Pause** schreibst du einen Hinweis; mit `/element`
   markierst du ein Element in der App.

### 3. Die Aufnahme übernehmen

caw spielt die Aufzeichnung ohne KI ab. Besteht dieser Prüflauf, klick **Testplan übernehmen**.

Jetzt hast du zwei Dateien:

| Datei | Inhalt |
|---|---|
| `caw/tests/<test>.yaml` | der Testplan in einfacher Sprache |
| `caw/recordings/<test>.yaml` | wie die Schritte ausgeführt wurden |

### 4. Abspielen

Von da an läuft der Test ohne KI, im Fenster oder ohne:

```bash
npx caw run smoke --env local
npx caw run smoke --env local --headless
```

Setz den Namen deines Tests an die Stelle von `smoke`; `npx caw list` zeigt ihn.

## Aus dem Terminal

Du kannst den Plan auch selbst schreiben und ohne eigene Claude-Code-Session aufnehmen. Beschreibe, was ein Nutzer tut
und was danach stimmen soll, in `caw/tests/smoke.yaml`:

```yaml
id: smoke
role: tester
writes: false
steps:
  - id: S1
    name: Dashboard öffnen
    do: Öffne "Dashboard" in der Navigation.
    expect: Das Dashboard ist zu sehen.
```

Nimm ihn einmal auf:

```bash
npx caw record smoke --env local
```

Der Agent legt den Plan vor, du gibst ihn frei, er geht die Schritte im Fenster, und caw spielt die Aufzeichnung ohne
KI ab, bevor du sie übernimmst.

Noch kein Testplan? `npx caw record smoke --env local` ohne Datei beginnt mit deiner Vorführung im Browser, oder du
beschreibst den Test im Chat; der Agent schlägt den Plan daraus vor.

## In die CI

Committe `caw.config.json`, `caw/tests` und `caw/recordings`. Spiel sie dann in deiner Pipeline ab, mit dem Testnutzer
als Secrets:

```yaml
- run: npx caw validate
- run: npx caw run --all --env staging --headless --report junit=out/caw.xml
  env:
    CAW_TESTER_USER: ${{ secrets.CAW_TESTER_USER }}
    CAW_TESTER_PASSWORD: ${{ secrets.CAW_TESTER_PASSWORD }}
```

## Wie es weitergeht

- [Begriffe](concepts.de.md): die Wörter, die caw benutzt, und wie es einen Schritt beurteilt
- [Handbuch](guide.de.md): jede Funktion im Einzelnen
- [Befehle](commands.de.md) und [Konfiguration](configuration.de.md) zum Nachschlagen
- [Claude Code und der Agent](mcp.de.md): caw aus deiner eigenen Claude-Code-Session steuern
- [Sicherheit und Daten](security.de.md): was der Agent erreicht und was deinen Rechner verlässt
