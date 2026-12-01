[English](README.md) · Deutsch

# caw-ai

[![CI](https://github.com/lioninacoma/caw-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/lioninacoma/caw-ai/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/caw-ai)](https://www.npmjs.com/package/caw-ai)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

> `caw` · *Context-Aware Web Testing*
>
> **Bitte Claude Code in einfachen Worten um einen Webtest. Es nimmt ihn einmal auf; caw spielt ihn ohne KI ab.**

<a href="docs/media/record.mp4"><img src="docs/media/record-video.webp" width="100%" alt="Ein Test in einer Claude-Code-Session erbeten, der Plan in der Werkbank freigegeben, in einer Pause ein Hinweis gegeben, einmal aufgenommen, ohne KI abgespielt und als Playwright-Test exportiert"></a>

## So funktioniert es

1. **Du bittest.** Sag in deiner Claude-Code-Session in einem Satz, was der Test belegen soll.
2. **Claude Code plant.** Es sieht sich deine App an und schreibt die Schritte: was zu tun ist und was danach zu sehen
   sein soll.
3. **Du gibst frei.** Ein Fenster mit deiner App und einem Chat geht auf; der Chat zeigt den Plan. Klick
   **Plan freigeben** oder bitte um Änderungen.
4. **Claude Code nimmt auf.** Es führt die Schritte mit den festen Befehlen von caw im Browser aus. caw speichert jede
   Aktion als Playwright-Locator und jede Erwartung als Prüfung.
5. **caw prüft die Aufnahme.** Ein Prüflauf spielt sie ohne Claude Code ab. Besteht er, übernimmst du sie, und der Test
   liegt in `caw/tests`.
6. **`caw run` spielt sie ab.** Playwright wiederholt die gespeicherten Aktionen und Prüfungen, lokal und in CI, ohne KI.

Token fallen nur an, während Claude Code plant und aufnimmt, nicht beim Abspielen.

## Loslegen

Du brauchst Node 22.4+, Chrome und [Claude Code](https://claude.com/claude-code). Starte zuerst deine App.

### 1. caw installieren und auf deine App zeigen

```bash
npm i -D caw-ai
npx caw init --url http://localhost:5173
```

`--url` ist die Adresse, unter der deine laufende App im Browser erreichbar ist, etwa `http://localhost:5173` bei einem
Vite-Dev-Server oder `http://localhost:3000`. Ohne `--url` fragt `init` danach.

caw öffnet deine App in Chrome:

1. Geh auf die Seite, auf der Tests beginnen sollen.
2. Klick **Fertig**.

caw schreibt `caw.config.json` und meldet sich in diesem Projekt bei Claude Code an.

Hat deine App eine Anmeldung? Siehe [Erste Schritte](docs/getting-started.de.md).

Eine Claude-Code-Session kann beide Befehle für dich ausführen. Das Fenster, der Testnutzer und ein Neustart von
`claude` bleiben bei dir: [Von Claude Code einrichten lassen](docs/getting-started.de.md#von-claude-code-einrichten-lassen).

### 2. Claude Code um einen Test bitten

Starte `claude` im Projekt. Beim ersten Mal fragt es, ob es caw benutzen soll: sag ja. Dann schreib:

> Nimm mit caw einen Test auf: ein Todo für morgen anlegen, es über die Suche finden und abhaken.

### 3. Den Plan freigeben und zusehen

Ein Fenster mit deiner App und einem Chat geht auf. Claude Code zeigt seinen Plan: was es tun wird und was es danach
erwartet.

1. Klick **Plan freigeben**. Claude Code klickt sich jetzt durch deine App.
2. Am Ende klickst du **Testplan übernehmen**.

Während Claude Code arbeitet, kannst du eingreifen:

- **Anhalten und einen Hinweis geben:** Drück **Pause** und schreib etwa *„Das Tag ist #home, nicht home.“* Claude Code
  liest es vor seiner nächsten Aktion.
- **Ein Element markieren:** Tipp `/element` im Chat und klick das Element in deiner App an. Es hängt an deiner nächsten
  Nachricht.

### 4. Den Test ohne KI laufen lassen

```bash
npx caw run --all --env local
```

Oder bitte Claude Code, ihn laufen zu lassen. Derselbe Befehl läuft in CI ([unten](#in-ci)).

> **Keine App zur Hand?** [`examples/errand`](examples/errand) ist eine kleine Todo-App mit einem Test, der sofort läuft.
> [Erste Schritte](docs/getting-started.de.md) führt dich in zehn Minuten hindurch.

## Worum du Claude Code bitten kannst

| Du schreibst | Was passiert |
| --- | --- |
| *„Nimm einen Test auf: anmelden und ein Todo für morgen anlegen.“* | Plan, dein OK, eine Aufnahme (wie oben). |
| *„Lass morning-errand laufen.“* | Ohne KI abgespielt; du bekommst bestanden oder gescheitert je Schritt. |
| *„Warum ist morning-errand gescheitert?“* | caw hat schon gesagt, ob Test, App oder Umgebung schuld ist, mit den Belegen. |
| *„Stell nach: Die Suche nach ‚home‘ findet nichts. Dann behebe es.“* | Fehler gezeigt, ein Test, der daran scheitert, die Behebung, der Test grün, nach deinem OK als Regressionstest behalten. |
| *„Schreib einen Test für TCK-1234 aus main..feature.“* | Ein Test für genau das, was die Änderung des Tickets tut. |
| *„Öffne first-errand bei Schritt S3.“* | Deine App in diesem Zustand, angemeldet, zum Ansehen oder um nach einem Element zu fragen. |

Wo eine Antwort ändert, was ein Test prüft, fragt Claude Code dich in einem Formular, das nur du bestätigen kannst.

## Wenn ein Test scheitert

caw nennt ohne KI die wahrscheinliche Ursache, aus den Requests und Konsolenmeldungen, die es gesehen hat:

- **Test:** zum Beispiel fehlt ein Ziel auf einer sonst unauffälligen Seite.
- **App:** zum Beispiel HTTP 500 oder ein Skriptfehler.
- **Umgebung:** zum Beispiel ein langsamer oder fehlender Server oder eine verlorene Anmeldung.

<img src="docs/media/triage.webp" width="100%" alt="Ein Schritt scheitert mit HTTP 500; caw schätzt ohne KI einen Fehler der App ein und bietet an, Claude Code die Ursache finden zu lassen">

Was du dann tun kannst:

- **Es liegt an deiner App:** Ein Klick lässt Claude Code die Ursache in deinem Code finden und die Behebung anbieten.
- **Ein Knopf wurde umbenannt:** caw findet ihn und bietet ihn als neues Ziel an, auch ohne KI.

Solange die Erwartung eines Schritts gleich bleibt, darf kein Agent seine Prüfung abschwächen
([wie caw einen Schritt beurteilt](docs/concepts.de.md#wie-caw-einen-schritt-beurteilt)).

## Vom Fehlerbericht zum belegten Fix

Sag Claude Code, was kaputt ist. Du bekommst eine Behebung und einen Test, der sie belegt:

1. **Nachstellen:** Claude Code probiert den Bericht in deiner App aus und zeigt, was passiert ist.
2. **Test erstellen:** ein Test, der am Fehler scheitert.
3. **Beheben:** Claude Code ändert deinen Code (oder du).
4. **Erneut testen:** derselbe Test besteht jetzt.
5. **Übernehmen:** mit deinem OK bleibt er als Regressionstest, mit einem kurzen Bericht zur Behebung.

<a href="docs/media/reproduce.mp4"><img src="docs/media/reproduce-video.webp" width="100%" alt="Ein Fehlerbericht im Errand-Beispiel mit Ursache nachgestellt, ein Test, der am Fehler scheitert, die Behebung, derselbe Test grün, als Regressionstest behalten; danach dasselbe aus einer Claude-Code-Session"></a>

## So sieht ein Test aus

Claude Code schreibt ihn. Du kannst ihn lesen, im Pull Request prüfen und ändern:

```yaml
# caw/tests/first-errand.yaml
id: first-errand
role: user
writes: true
steps:
  - id: S1
    name: Add a todo
    do: Add the todo "Feed the raven {{runTag}}" with the tag "#home".
    expect: A confirmation shows the number of the new todo, and it is at the top of the list.
```

## In CI

```yaml
- run: npx caw run --all --env staging --headless --report junit=out/caw.xml
```

- Abspielen schickt nichts an eine KI.
- Die Testnutzer kommen aus Secrets (`CAW_TESTER_USER`, `CAW_TESTER_PASSWORD`).

| Exit-Code | Bedeutung |
| --- | --- |
| `0` | bestanden |
| `1` | gescheitert |
| `2` | Umgebungsfehler |
| `3` | ungültige Eingabe |
| `4` | muss aufgenommen werden |
| `5` | ein Mensch entscheidet |

Details: [In CI](docs/guide.de.md#in-ci).

## Gut zu wissen

- **Ohne Claude Code in deiner Session:** `npx caw record <test> --env local` öffnet dasselbe Fenster. Beschreib den
  Test in seinem Chat oder zeig den Weg selbst.
- **Playwright drin:** caw spielt mit Playwright ab. `npx caw export <test>` macht aus einem Test einen normalen
  Playwright-Test. Für mehrere Browser oder große, von Hand geschriebene Suiten nimm Playwright direkt.
- **Läuft mit** normalen Web-Apps, React, Vue, Angular, Next.js, Nuxt und serverseitig gerenderten Seiten, unter Windows
  und Linux.
- **Kosten:** Token nur, während Claude Code aufnimmt, nachstellt oder behebt, über dein eigenes Claude-Konto.
- **Pläne:** Pro- und Max-Pläne sind für den persönlichen Gebrauch. Für Firmenprojekte und CI nimm einen Team- oder
  Enterprise-Plan oder einen API-Schlüssel.
- **Deine Daten:** Passwörter bleiben in `caw/.env` und sind für Claude Code maskiert. Produktion ist nur lesend. Keine
  Telemetrie. Details: [Sicherheit und Daten](docs/security.de.md).

## Dokumentation

| Seite | Was sie behandelt |
| --- | --- |
| [Erste Schritte](docs/getting-started.de.md) | Dein Projekt einrichten und einen ersten Test aufnehmen, Schritt für Schritt |
| [Begriffe](docs/concepts.de.md) | Die Wörter, die caw benutzt, und wie es einen Schritt beurteilt |
| [Handbuch](docs/guide.de.md) | Jede Funktion im Einzelnen |
| [Befehle](docs/commands.de.md) · [Konfiguration](docs/configuration.de.md) · [Testdateien](docs/test-files.de.md) | Zum Nachschlagen |
| [Claude Code und der Agent](docs/mcp.de.md) | Wo der Agent läuft, und die Werkzeuge von caw in deiner Session |
| [Werkbank](docs/workbench.de.md) | Das Fenster, der Chat und die Tasten |
| [Sicherheit und Daten](docs/security.de.md) | Was der Agent erreicht und was deinen Rechner verlässt |
| [CHANGELOG](CHANGELOG.md) | Was sich in jeder Version geändert hat |

## Mitmachen und Lizenz

- Issues und Pull Requests sind willkommen, siehe [CONTRIBUTING.md](CONTRIBUTING.md).
- MIT, siehe [LICENSE](LICENSE); Schriften und Grafiken: [NOTICE.md](NOTICE.md).
- Claude und Claude Code sind Marken von Anthropic, PBC. caw ist nicht mit Anthropic verbunden und wird nicht von
  Anthropic unterstützt.
