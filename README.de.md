[English](README.md) · Deutsch

# caw-ai

[![CI](https://github.com/lioninacoma/caw-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/lioninacoma/caw-ai/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/caw-ai)](https://www.npmjs.com/package/caw-ai)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

> `caw` · *Context-Aware Web Testing*
>
> **Webtests in normaler Sprache: einmal vom Agenten aufgenommen, ohne KI abgespielt.**
>
> caw sagt dir, ob ein Fehlschlag am Test, an der App oder an der Umgebung liegt, führt einen Fehlerbericht bis zum belegten
> Fix und schreibt den Test zur Änderung eines Tickets.

<a href="docs/media/record.mp4"><img src="docs/media/record-video.webp" width="100%" alt="Ein Test im Chat beschrieben, der Plan freigegeben, einmal vom Agenten aufgenommen, ohne KI abgespielt und als Playwright-Test exportiert"></a>

- **Tests, um die du bittest.** Sag deiner Claude-Code-Session, was getestet werden soll. Sie schreibt den Plan in normaler
  Sprache, nimmt ihn einmal in deinem Browser auf, während du zusiehst und eingreifen kannst, und danach spielt Playwright ihn
  ab, lokal und in CI, deterministisch und ohne Token. Du liest den Test; schreiben musst du ihn nicht.
- **Fehlschläge mit einer Seite.** caw beurteilt einen gescheiterten Schritt als Test, App, Umgebung oder unklar, aus Requests,
  Konsole und den gelernten Wirkungen, ohne KI. Solange eine Erwartung bleibt, darf kein Agent ihre Prüfung abschwächen.
- **Vom Fehlerbericht zum Regressionstest.** Der Agent stellt einen Bericht in deiner App nach; der geführte Fix nimmt einen
  Test auf, der am Fehler scheitert, lässt ihn beheben, testet erneut und behält den Test bei „Übernehmen“ mit einem
  Fix-Bericht. Im Fenster oder ganz aus deiner Claude-Code-Session.

## Schnellstart

Node 22.4+, Chrome und [Claude Code](https://claude.com/claude-code). Bei laufender App:

```bash
npm i -D caw-ai
npx caw init --url http://localhost:5173              # sieht sich die App an, schreibt caw.config.json
claude mcp add caw --scope project -- npx caw-ai mcp  # caws Werkzeuge für deine Claude-Code-Session
```

Dann bitte deine Session: *„Nimm einen Test auf: ein Todo für morgen anlegen, es über die Suche finden und abhaken.“* Die
Werkbank geht auf, Claude Code schlägt die Schritte vor, du gibst sie frei, und es nimmt sie in der App auf. Danach läuft der
Test ohne KI: `npx caw run <test> --env local`, oder bitte deine Session, ihn laufen zu lassen.

> **Ohne eigene App ausprobieren:** [`examples/errand`](examples/errand) ist eine kleine Todo-App mit Anmeldung und einem
> aufgenommenen Test, der sofort läuft. [Erste Schritte](docs/getting-started.de.md) geht beides in zehn Minuten durch.

## Planen und aufnehmen

Meist bittest du deine Claude-Code-Session um einen Test, in einem Satz oder mit einem Ticket. Sie schreibt den Plan, die
Werkbank zeigt ihn, und nach deiner Freigabe geht Claude Code ihn in der App. Während der Aufnahme kannst du anhalten und im
Chat der Werkbank Hinweise schreiben oder mit `/element` auf ein Element zeigen; es liest sie vor seiner nächsten Aktion. caw
spielt den Weg ohne KI ab, bevor du ihn übernimmst. Ohne Session öffnet `npx caw record <test>` die Werkbank: Beschreib den
Test in ihrem Chat oder zeig den Weg selbst.

Gespeichert wird der Plan in normaler Sprache, lesbar und änderbar, aber nichts, was du schreiben musst:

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

Schritte, die du schreibst, bevor es den Bildschirm gibt, bleiben offen: Läufe spielen den Rest und nennen sie, bis du sie
aufnimmst. Details: [Handbuch](docs/guide.de.md#tests-in-normaler-sprache-einmal-aufnehmen-ohne-ki-abspielen),
[Testdateien](docs/test-files.de.md).

## Test, App oder Umgebung, ohne KI

Bricht ein Schritt, nennt caw die wahrscheinliche Seite, aus den Requests und der Konsole, die es gesehen hat, und den
Wirkungen, die es über fünf gesunde Läufe gelernt hat. Zeigt der Befund auf deine App, steht „Von Claude Code
untersuchen lassen“ vorn: Der Agent nennt die Ursache in deinem Code und bietet die Änderung an, die du übernimmst oder lässt. Einen
umbenannten Knopf belegt caw ohne KI und bietet ihn als neues Ziel an.

<img src="docs/media/triage.webp" width="100%" alt="Ein Schritt scheitert mit HTTP 500; caw schätzt ohne KI einen Fehler der App ein und bietet an, den Agenten die Ursache finden zu lassen">

`caw audit origin/main` listet jede Änderung, die einen Test schwächt, für einen Pull Request. Details:
[Einordnen und reparieren](docs/guide.de.md#einordnen-und-reparieren), [Begriffe](docs/concepts.de.md#wie-caw-einen-schritt-beurteilt).

## Vom Fehlerbericht zum belegten Fix

```bash
npx caw reproduce "Searching for home finds nothing although todos are tagged #home." --env local
```

Der Agent meldet sich als Testrolle an, geht den Bericht durch und sagt, ob der Fehler echt ist, mit dem, was er beobachtet hat,
gegen das Erwartete und einem Hinweis auf die Ursache. Im Fenster führt eine Leiste weiter: Nachstellen › Test erstellen ›
Beheben › Erneut testen › Übernehmen. Der Test scheitert, solange der Fehler da ist, besteht mit dem Fix und wird erst zum
Regressionstest, wenn auch alle anderen Tests bestehen.

<a href="docs/media/reproduce.mp4"><img src="docs/media/reproduce-video.webp" width="100%" alt="caw reproduce: ein Fehlerbericht im Errand-Beispiel mit Ursache nachgestellt, ein Test, der am Fehler scheitert, die Behebung, derselbe Test grün, als Regressionstest übernommen; danach dasselbe aus einer Claude-Code-Session"></a>

Details: [Einen Fehler nachstellen](docs/guide.de.md#einen-fehler-nachstellen-reproduce).

## Ein Test für ein Ticket oder eine Änderung

```bash
npx caw record search-by-tag --env local --file search.md --delta main..search-by-tag --ref TCK-1234
```

Aus einer Beschreibung dessen, was gebaut werden sollte, und den Commits, die es gebaut haben, legt der Agent den Plan vor, du
gibst ihn frei, und der Bericht nennt den getesteten Commit und den Schritt, der jede Anforderung belegt. caw liest kein
Ticket; `--ref` bleibt, wie es ist. Details: [Handbuch](docs/guide.de.md#ein-test-für-ein-ticket-oder-ein-delta).

## Alles aus deiner Claude-Code-Session

Außer Aufnehmen bitte deine Session zum Beispiel: „Stell nach: Die Suche nach home findet nichts, obwohl Todos #home haben, und behebe
es“ oder „Schreib einen Test für TCK-1234 aus main..search-by-tag“. Die Session stellt den Fehler nach, nimmt den Test rot auf,
behebt den Code, testet erneut und übernimmt den Test, ohne Fenster und ohne Handgriffe. Wo eine Entscheidung ändert, was ein
Test prüft (den Test übernehmen, eine Prüfung ändern), fragt Claude Code dich in einem Formular, das nur du bestätigen kannst.
Details: [Claude Code und der Agent](docs/mcp.de.md#aus-deiner-claude-code-session).

## Jeder Zustand deiner App

`caw open first-errand@S3` meldet sich mit der Rolle des Tests an, spielt bis zum Einstieg in S3 ab und übergibt dir das
Fenster. F1 öffnet jeden Test an jedem Schritt. Wähl mit `/element` ein Element und frag danach: Der Agent antwortet mit Datei
und Zeile.

<img src="docs/media/develop.webp" width="100%" alt="Ein Element in der App ist gewählt; der Agent erklärt im Chat, warum „Add todo“ gesperrt ist, mit Datei und Zeile">

Details: [Jeden Zustand erreichen und entwickeln](docs/guide.de.md#jeden-zustand-erreichen-und-entwickeln).

## In CI

```yaml
- run: npx caw validate
- run: npx caw run --all --env staging --headless --retry-env 1 --report junit=out/caw.xml
```

Abspielen schickt nichts an eine KI. JUnit ordnet einen Fehlschlag nach caws Einschätzung ein, `--retry-env` wiederholt einen
Test nur, solange die Umgebung schuld ist, und die Testnutzer kommen aus Secrets, benannt nach der Rolle (`CAW_TESTER_USER`,
`CAW_TESTER_PASSWORD`). Exit-Codes: `0` bestanden, `1` gescheitert, `2` Umgebungsfehler, `3` ungültige Eingabe, `4` Aufnahme
nötig, `5` ein Mensch entscheidet. Details: [In CI](docs/guide.de.md#in-ci), [Befehle](docs/commands.de.md).

## Verglichen mit Playwright

caw läuft auf Playwright und speichert Playwright-Locators. Es ergänzt, was generierter Testcode nicht bietet: einen Plan, den
jeder lesen kann, Prüfungen, die ein Agent behalten muss, eine Seite für jeden Fehlschlag ohne KI, einen Rahmen für den
Agenten und Zustände zum Öffnen. Für Cross-Browser-Läufe, Sharding, gemockte Netzwerke oder eine große Suite, die Entwickler im
Code pflegen, nimm Playwright direkt. `caw export <test>` schreibt einen aufgenommenen Test als Playwright-Test, der ohne caw
läuft ([Export](docs/commands.de.md#export)).

## Voraussetzungen und Kosten

- Node 22.4+ und Google Chrome (oder ein anderer Chromium-Browser) unter Windows oder Linux (macOS ungetestet)
- [Claude Code](https://claude.com/claude-code) zum Aufnehmen, Nachstellen und Beheben; Docker nur für `--agent docker`
- Einfache Web-Apps, React, Vue, Angular, Next.js, Nuxt und serverseitig gerenderte Seiten; Erweiterungen für
  [ExtJS](docs/extensions/extjs.de.md) und [lokalen Code auf einem ausgelieferten Portal](docs/extensions/overlay.de.md)

caw ruft Claude nicht selbst auf: Es startet dein Claude Code, arbeitet als Werkzeug in deiner eigenen Session (`--attach`) oder
gibt deinen `ANTHROPIC_API_KEY` in einen Container. Token fallen nur beim Aufnehmen, Nachstellen, Beheben oder bei Fragen im
Chat an, über dein Konto abgerechnet; `agent.model` und `agent.maxBudgetUsd` begrenzen sie. Welche Bedingungen von Anthropic
gelten, hängt von deinem Konto ab: Pro- und Max-Pläne sind für die private Nutzung; für Firmenprojekte und CI nimm einen Team-
oder Enterprise-Plan oder einen API-Schlüssel.

## Sicherheit und Daten in Kürze

- caws Agent bedient den Browser nur über feste Befehle; lokal darf er das Projekt lesen, aber nicht schreiben, keine Befehle
  ausführen und nicht ins Web. Der Browser erreicht nur deine Umgebungen, solange ein Agent handeln kann.
- Testkonten bleiben in deiner `caw/.env`; caw meldet sich selbst an und maskiert das Passwort in allem, was der Agent bekommt.
- Produktion ist nur lesend. Abspielen schickt nichts an eine KI, und caw hat keine Telemetrie.

Was der Agent an Anthropic schickt, wo die Sandbox endet und wo Laufdaten bleiben: [Sicherheit und Daten](docs/security.de.md).

## Dokumentation

- [Erste Schritte](docs/getting-started.de.md): vom Beispiel zu einem Test deiner eigenen App in CI
- [Begriffe](docs/concepts.de.md): die Wörter, die caw benutzt, und wie es einen Schritt beurteilt
- [Handbuch](docs/guide.de.md): jede Funktion im Einzelnen
- [Befehle](docs/commands.de.md), [Konfiguration](docs/configuration.de.md), [Testdateien](docs/test-files.de.md): zum Nachschlagen
- [Claude Code und der Agent](docs/mcp.de.md): MCP-Werkzeuge, deine eigene Session als Agent
- [Werkbank](docs/workbench.de.md): Fenster, Chat, Tasten, Konsolenausgabe, Berichtsseite
- [Sicherheit und Daten](docs/security.de.md), [CHANGELOG](CHANGELOG.md)

## Mitmachen und Lizenz

Issues und Pull Requests sind willkommen, siehe [CONTRIBUTING.md](CONTRIBUTING.md). MIT, siehe [LICENSE](LICENSE); Schriften
und Grafiken: [NOTICE.md](NOTICE.md). Claude und Claude Code sind Marken von Anthropic, PBC. caw ist nicht mit Anthropic
verbunden und wird nicht von Anthropic unterstützt.
