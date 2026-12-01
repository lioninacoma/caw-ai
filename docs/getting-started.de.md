[English](getting-started.md) · Deutsch

# Erste Schritte

Von null zu einem Regressionstest deiner eigenen App, in etwa zehn Minuten.

## Was du brauchst

- Node 22.4 oder neuer und Google Chrome (oder einen anderen Chromium-Browser), unter Windows oder Linux
- [Claude Code](https://claude.com/claude-code), angemeldet: Es nimmt den Test einmal auf; das Abspielen braucht keine KI
- Deine App, irgendwo erreichbar für caw, etwa dein Dev-Server

## Erst das Beispiel ausprobieren

Das Repository bringt [Errand](../examples/errand/README.md) mit, eine kleine Todo-App mit Anmeldung und einem aufgenommenen
Test. Er läuft sofort, ohne Agent und ohne Token:

```bash
git clone https://github.com/lioninacoma/caw-ai.git && cd caw-ai && npm ci
cd examples/errand && npm ci && cp caw/.env.example caw/.env
npm run dev                                   # http://localhost:4174, laufen lassen
npx caw run first-errand --env local          # in einem zweiten Terminal
```

Das README des Beispiels geht von dort weiter: ein Zustand, ein kaputter Schritt, ein Fehler bis zum belegten Fix, ein Test für
eine Änderung.

## Dein eigenes Projekt einrichten

In deinem Projekt, mit laufender App:

```bash
npm i -D caw-ai
npx caw init --url http://localhost:5173
npx caw doctor
```

`--url` ist die Adresse, unter der deine laufende App im Browser erreichbar ist, etwa `http://localhost:5173` bei einem
Vite-Dev-Server oder `http://localhost:3000`; nimm deine eigene. Ohne `--url` fragt `init` danach.

`init` öffnet die App in Chrome: Melde dich mit einem Testkonto an, geh auf die Seite, auf der Tests beginnen sollen, und klicke
**Fertig**. Dann fragt es nach den Rollennamen und schreibt `caw.config.json`, `caw/.env.example` mit den Variablen jeder Rolle,
`caw/caw.md` für die Notizen des Agenten und den MCP-Eintrag für deine Claude-Code-Session. Mit `--explore-only` schlägt es nur
Einstellungen vor. `doctor` listet, was noch fehlt.

Trag das Konto eines Testnutzers in `caw/.env` ein (es bleibt außerhalb von git), benannt nach der Rolle:

```bash
CAW_TESTER_USER=tester@example.com
CAW_TESTER_PASSWORD=...
```

## Dein erster Test

Beschreibe, was ein Nutzer tut und was danach stimmen soll, in `caw/tests/smoke.yaml`:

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

Nimm ihn einmal auf. Der Agent legt den Plan vor, du gibst ihn frei, er geht die Schritte im Fenster, und caw spielt die
Aufzeichnung ohne KI ab, bevor du sie übernimmst:

```bash
npx caw record smoke --env local
```

Von da an läuft der Test ohne KI, im Fenster oder ohne:

```bash
npx caw run smoke --env local
npx caw run smoke --env local --headless
```

Noch kein Testplan? `npx caw record smoke --env local` ohne Datei beginnt mit deiner Vorführung im Browser, oder du beschreibst
den Test im Chat; der Agent schlägt den Plan daraus vor.

## In die CI

Committe `caw.config.json`, `caw/tests` und `caw/recordings` und spiel sie in deiner Pipeline ab, mit dem Testnutzer als
Secrets:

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
