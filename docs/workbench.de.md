[English](workbench.md) · Deutsch

# Werkbank, Konsole und Berichtsseite

Was du siehst und drückst, wenn ein Lauf ein Fenster hat, und was er im Terminal ausgibt.

## Die Werkbank

Mit Chat läuft alles auf einer Seite: oben der Kopf, links die Schritte, in der Mitte die Anwendung und rechts das Panel mit dem Chat.

**Mit Chat immer die Werkbank.** Ohne Chat (`--no-chat`, CI, `--headless`) läuft die Anwendung allein im eigenen Fenster.

### Aufbau

**Oben (der Kopf)**

- **Schritte**, links, blendet die Schritte ein oder aus (F4). Daran steht der Stand: ✓ 2/2 alle bestanden, ✗ 2/4 einer gescheitert, ● 2/3 einer läuft.
- Dann das caw-Logo, `/ Projekt / Test` und ein Badge mit dem, was der Lauf tut („Claude Code nimmt auf“, „Prüflauf“, „Entwickeln“). Der ganze Satz („Claude Code nimmt morning-errand auf“) steht im Tooltip.
- Der Test steht nur einmal da: Ohne Modus gibt es kein Badge, auch nicht, solange das Panel sagt, was läuft.
- Rechts die Fakten in Mono und das Menü ⋯. Die Fakten: Umgebung und Rolle nur, wenn das Projekt mehrere hat, eine Produktionsumgebung immer, dein lokaler Build nur unter einem Overlay.
- Einen eigenen Status hat der Kopf nicht: Was geschieht, sagt nur das Panel rechts.

In der geführten Fehlerbehebung stehen weder Test noch Badge da. Der Kopf nennt den Fehler, wie er gemeldet wurde, eine Leiste darunter die fünf Schritte: erledigte mit Haken, den aktuellen hervorgehoben. Schmaler als 800 px ist nur der aktuelle benannt.

**Links (die Schritte, wenn eingeblendet)**

- Eine schmale Liste der Schritte mit Zeichen, ID und Name.
- Ein Klick auf einen Schritt klappt seine Aktionen und seine Prüfung auf; ein gescheiterter ist aufgeklappt.
- Die Schritte sind ausgeblendet, bis du sie einblendest. Ein gescheiterter Schritt blendet sie ein, wenn du nicht selbst gewählt hast (F4 oder **Schritte**, gemerkt in `prefs.json`).
- Nach der Übergabe bietet ein Schritt, der sich öffnen lässt, „Öffnen bis S3“ an, wenn du auf ihn zeigst (wie F1).

**Mitte (die Anwendung)**

- Die Anwendung in einem iframe, darüber ihre Adresse. Auf einer Produktions- oder nur lesenden Umgebung trägt die Adresse ein Badge.
- Darunter die Zähler, etwa „12 Requests · 1 Konsole“. Ein Klick darauf (oder F2, F3) öffnet eine Schublade mit Requests (Name, Ausgang, Dauer) und Konsole (Fehler und Warnungen); ihre Reiter tragen dann die Zähler.
- Bei einem Konsolenfehler geht die Schublade von selbst auf. Esc oder × schließt sie.

**Rechts (das Panel)**

Siehe [Der Chat](#der-chat).

**Menü ⋯** (auch Strg+K)

Jede Funktion mit ihrer Taste, in zwei Gruppen:

| Gruppe | Einträge |
|---|---|
| Lauf | Pause (F9), Anwendung neu laden (F5), Lauf abbrechen (Esc) und nach der Übergabe Öffnen… (F1) |
| Ansicht | Requests (F2), Konsole (F3), Schritte ausblenden (F4), Chat ausblenden (F6), Nur Anwendung (F8) |
| Darunter | Animationen aus (F10), Einstellungen (Strg+,), Tastenkürzel (?) |

Die Pfeiltasten bewegen, Enter wählt, Esc schließt. Die Tasten wirken auch, wenn der Fokus im Chat liegt.

### Einklappen, schmales Fenster und Nur Anwendung

- **Einklappen:** › in der oberen rechten Ecke des Panels oder F6 klappt es zu einer schmalen Leiste ein; ‹ auf der Leiste klappt es wieder auf. Braucht es dich, klappt es von selbst auf. F4 blendet die Schritte ein oder aus.
- **Schmales Fenster:** Unter 1000 px nimmt die Anwendung die volle Breite, das Panel steht darunter und die Schritte, wenn eingeblendet, darüber. Wartet der Chat auf dich (eine Karte, der Plan, die Abschlusskarte), steht er vor der Anwendung; F6 klappt ihn zu einer Leiste ein.
- **Nur Anwendung:** F8 zeigt nur die Anwendung, mit einer Zeile darüber und „Zurück zur Werkbank“ (F8).
  - **Chat** in dieser Zeile (Strg+J, auch mit dem Fokus in der Anwendung) blendet denselben Chat schwebend unten rechts über der Anwendung ein, 380 × 520. Esc, Strg+J oder × blenden ihn wieder aus.
  - Ein Punkt an Chat sagt, dass der Agent geschrieben hat, während er ausgeblendet war.
  - Eine Entscheidung oder das Laufende blendet den Chat von selbst ein, damit der Countdown zum Schließen nie ungesehen abläuft.
  - Die Zeile nennt auch, wer antwortet, wenn deine Session verbunden ist („Claude Code verbunden · k7f2“).
  - Das Fenster merkt sich die Wahl, bis es schließt; ein neuer Lauf beginnt mit ausgeblendetem Chat.

### Neu laden

F5 lädt nach der Übergabe die aktuelle Seite ohne Cache neu; Chat und Schritte bleiben. Dasselbe tun Strg+R (in der Anwendung und im Chat), ⋯ → Anwendung neu laden und `/reload` im Chat.

- **Solange der Test läuft,** ist das gesperrt und der Menüeintrag ausgegraut, auch während „Neu öffnen“ oder F1 einen Zustand herstellt. Ein Neuladen würde den Zustand für die folgenden Schritte verfälschen.
- **Die ganze Werkbank neu laden** über den Browser: caw baut sie wieder auf. Lief gerade der Test, bricht er ohne Ergebnis ab.

### Gleicher Origin wie die Anwendung

Die Werkbank liegt unter der Adresse der Anwendung selbst, auf ihrem Origin. Viele Anwendungen greifen auf das oberste Fenster zu (`top.Ext`, `parent.config`, `top.location.href`), weil sie sich im Portal dafür halten. In der Werkbank geht das genauso:

- **Gleicher Origin:** Der Browser blockt solche Zugriffe nicht.
- **Globale Namen:** Die Werkbank reicht globale Namen der Anwendung durch, die sie selbst nicht hat. `top.Ext` ist also das `Ext` der Anwendung.
- **Adresse:** Die Adresse der Werkbank folgt der Anwendung, `top.location.href` stimmt.
- **Navigation:** Lenkt die Anwendung das oberste Fenster um (`top.location = …`, Formular mit `target="_top"`, auch per POST), landet die Seite in der Anwendung, und die Werkbank bleibt. Ein laufender Test geht weiter; nur dein Neuladen (F5, Knopf des Browsers) macht ihn ungültig.

**Wie sie ausgeliefert wird:** Ausgeliefert wird die Werkbank vom Tool. Abgefangen wird nur das Dokument des obersten Fensters, kein anderer Request. Damit sich die Anwendung einbetten lässt, entfernt der Testbrowser bei den Dokumenten ihrer Hosts `X-Frame-Options` und `frame-ancestors` aus der CSP, nur in diesem Browser.

**Der Chat ist abgeschottet:**

- Der Chat liegt in einem abgeschotteten iframe mit eigenem Origin (`sandbox` ohne `allow-same-origin`). Die Anwendung erreicht weder sein DOM noch kann sie dort als Mensch entscheiden.
- Weil sie den Origin der Werkbank teilt, kann die Anwendung die Sandbox des iframes entfernen oder ihn neu laden. Das Tool schreibt den Chat nur in ein Dokument mit opakem Origin und prüft das in einem Skript, das die Seite nicht anfassen kann.
- Wurde der Chat-Rahmen neu geladen oder hat er seine Sandbox verloren, endet der Lauf mit `chat-tampered`.
- Meldungen von Werkbank und Chat zählen nie als Fehler der Anwendung.

### Grenzen

- iframes innerhalb der Anwendung, deren Host nicht freigeschaltet ist, bleiben leer.
- Was eine Seite nur oben im Fenster tut (`window.top`-Prüfungen, Frame-Busting per Skript), kann im iframe anders laufen. Solche Prüfungen gehören in der Testumgebung abgeschaltet.
- Die Werkbank liefert caw selbst aus, deshalb hält Chrome sie für eine öffentliche Seite, und seine Prüfung auf private Netze (Local Network Access) würde die Anwendung im Intranet oder auf diesem Rechner sperren. Der Testbrowser erteilt diese Berechtigung nur dem Origin der Anwendung.

## Einstellungen

Strg+, (oder ⋯ → Einstellungen, `/settings` im Chat) macht aus der Werkbank ihre Einstellungsseite. Esc oder „Zurück zum Lauf“ führt zurück.

Die Seite gehört dir, gilt für jedes Projekt und nennt die `prefs.json`, in die sie speichert. Sie ändert nur, wie die Werkbank aussieht; alles andere zeigt sie nur lesend.

- **Allgemein:**
  - Erscheinungsbild: System, Hell oder Dunkel, sofort in Werkbank und Chat. System folgt deinem Betriebssystem, bis du Hell oder Dunkel wählst.
  - Animationen (F10).
  - Die Sprache mit ihrer Herkunft (`CAW_LANG`, `prefs.json`, `caw.config.json` oder das System), nur lesend.
  - Aufteilung: ob die Schritte (F4) eingeblendet sind und das Panel (F6) offen ist, wenn ein Lauf beginnt, und ob sich das Fenster nach einem Lauf von selbst schließt.
- **Agent:**
  - „Fragen, bevor Claude Code Token verbraucht“, nur lesend. „Nicht mehr fragen“ im Hinweis schaltet es aus; `tokenNotice` aus `prefs.json` zu entfernen bringt ihn zurück.
  - Die Werkbank kann es nicht ändern, weil sie ihren Ursprung mit der getesteten Anwendung teilt.
  - Mit einem Agenten der Agent dieses Laufs (aus `--agent` oder der Config).
- **Notizen für Claude Code:** deine eigene `caw.md` und die `caw/caw.md` des Projekts, jede mit Pfad und Zahl der Zeilen, nie mit ihrem Inhalt. „Pfad kopieren“ kopiert deinen.
- **Tastatur:** die Tasten unten.
- **Dieser Lauf**, nur lesend: Projekt, Umgebung mit ihren Schaltern (Agent erlaubt, beschreibbar, Produktion), Rolle, Code und Version.

**Hell und dunkel:** Werkbank, Chat, Berichtsseite und die Karte „caw explore“ folgen deinem System, solange du keinen Modus festlegst. Die Wahl steht als `mode` in `prefs.json` (`system`, `light` oder `dark`).

## Tastatur

| Taste | Was sie tut |
|---|---|
| F1 | Öffnen… einen Test oder Schritt (nach der Übergabe) |
| F2, F3 | Requests, Konsole |
| F4, F6 | Schritte ein- oder ausblenden, Panel ein- oder ausklappen |
| F5 | Die Anwendung ohne Cache neu laden (nach der Übergabe) |
| F8 | Nur Anwendung und zurück |
| Strg+J | In Nur Anwendung: Chat über der Anwendung ein- oder ausblenden |
| F9 | Den Agenten anhalten oder weitermachen lassen |
| F10 | Animationen aus oder an |
| Esc | Schließt das offene Menü, den Dialog, die Einstellungen oder die Schublade, bricht das Wählen eines Elements ab; sonst fragt es den Abbruch des Laufs an, ein zweites Esc innerhalb von 4 Sekunden bestätigt |
| Strg+K | Das Menü ⋯ |
| Strg+, | Einstellungen |
| ? | Tastenkürzel (nicht beim Tippen) |
| Strg+↵ | Chat: die Hauptaktion, solange das Eingabefeld leer ist (Cmd+↵ auf dem Mac) |
| Alt+↵ | Chat: schickt deinen Text als Prüfpunkt, während du vorführst |
| / | Chat: die Befehle, am Anfang des Eingabefelds |

F11 und F12 bleiben bei Chrome.

### DevTools-Konsole

Die DevTools-Konsole beginnt in der Werkbank, nicht in der App. Rechtsklick → Untersuchen in der App stellt sie auf den App-Frame.

In der Werkbank und im App-Frame hält `caw` Werkzeuge bereit (`caw.help()` listet sie):

| | |
|---|---|
| `caw.app` | Das Fenster der App: `caw.app.fetch('/api/…')`, `caw.app.document.title` |
| `caw.info` | Projekt, Test, laufender Schritt, Modus, Lauf-Ordner, Umgebung, URL, Rolle, Framework, Version. Nur Namen, nie Passwörter |
| `caw.requests()`, `caw.console()` | Die Listen hinter den Zählern in der Fußzeile |
| `caw.locator(el)` | Der Locator, den caw für ein Element aufnehmen würde, etwa `await caw.locator($0)` nach Untersuchen |
| `caw.ready()` | Die Bereit-Prüfung des Frameworks und die offenen Requests, jetzt |

Die App teilt ihren Ursprung mit der Werkbank und kann `caw` ebenfalls lesen; deshalb steht darin nichts Geheimes, und nichts davon ändert den Lauf.

## Der Chat

In der Werkbank rechts, auch in einem Testlauf ohne den Agenten.

### Das Panel

Das Panel zeigt nur, was jetzt zählt:

- die Karte, die auf dich wartet, oder
- während caw oder der Agent arbeitet, einen ruhigen Block mit dem, was läuft, einer kurzen Angabe und den letzten Zeilen (die Aktionen des Agenten, die Hinweise von caw), mit **Abbrechen**.

In der geführten Fehlerbehebung ist der Block nur die aktuelle Tätigkeit mit ihrer Zeit und ein Knopf, daneben stehen nur Warnungen; den Rest sagt die Leiste unter dem Kopf.

Das Eingabefeld darunter heißt „Frage an Claude Code“, solange er arbeitet „Hinweis an Claude Code“.

Die Zeit für den Menschen zählt zum Limit des Agenten, darum ist der Standard hier 60 Minuten (`--agent-timeout 60m`).

### Verlauf

Alles andere steht im **Verlauf**, einem Knopf unten mit den Zahlen („3 erledigt · 18 Einträge“). Er öffnet sich über dem Panel; Esc schließt ihn.

- **Beantwortete Karten:** je eine Zeile mit deiner Antwort und wer sie gab („✓ Plan freigeben · von caw · Ablaufplan · 2 Schritte“). Ein Klick auf die Zeile zeigt die Karte.
- **Der Rest, der Reihe nach:** das Log des Agenten (Text als Nachricht, Befehle als aufklappbare Aktionen), Hinweise von caw, Vergleichswerte und geänderte Dateien.
- **Über Fenster hinweg:** Der Verlauf wandert über die Fenster von Vorführung, Agent und Prüflauf mit. Ein neues Fenster spielt die früheren nicht ins Panel ein; der Verlauf führt sie unter „Fenster 1“, „Fenster 2“.
- **Mitschrift:** Die ganze Mitschrift, mit jedem Knopf, den du gedrückt hast, liegt als `chat.log` im Lauf-Ordner.

Das Fenster ist die einzige Quelle für Anweisungen; die Seite der Anwendung erreicht den Chat nicht.

### Im Chat arbeiten

- **Dein Kontext auf der Freigabekarte:** Jede Nachricht, die du beim Vorführen oder Beschreiben geschrieben hast, steht mit einer Markierung (✎) auf der Karte, zusammen mit dem, was der Agent daraus gemacht hat: Hinweis eines Schritts, seine Wiederholung, Notizen des Tests oder „nur für diese Aufnahme“. Der Agent muss jede davon zuordnen; ein Plan, der eine auslässt, wird abgelehnt.
- **Vorführen:**
  - Mitgeschnitten werden Klicks, Doppelklicks, Feldänderungen, aus `caw/fixtures` gewählte Dateien und die Tasten Enter, Tab, Escape und die Pfeiltasten. Pfeile werden in einer nativen Auswahlliste nicht mitgeschnitten; ihre Wahl kommt als Feldänderung an.
  - Eine Nachricht gibt dem Agenten Kontext an dieser Stelle des Wegs.
  - Alt+↵ (oder `/checkpoint` vor dem Text) schickt sie stattdessen als Prüfpunkt: einen künftigen Schritt mit Screenshot an dieser Stelle. Tippe dafür zuerst, was zu sehen sein soll.
  - „Vorführung beenden“, die Hauptaktion im Panel, beendet die Vorführung. Solange sie läuft, steht der Chip REC im Kopf und jede mitgeschnittene Aktion im Panel.
  - Passwortfelder verlassen die Seite nie. Alle anderen Eingaben gehen an den Agenten und landen in der Aufzeichnung, führe also nur Testdaten vor.
- **Nachricht schreiben:** Der Agent liest sie vor der nächsten Aktion, denn solange lehnt das Tool jeden Browserbefehl ab. Denkt der Agent gerade, dauert das etwas.
- **Pause:**
  - Solange der Agent arbeitet, steht „Pause“ (F9) über dem Eingabefeld neben „Abbrechen“, beide an derselben Stelle, solange der Lauf geht (auch `/pause`).
  - Der Agent hält vor der nächsten Aktion an, das Panel zeigt es. Danach kannst du schreiben und in der Anwendung klicken, bis du „Weiter“ drückst.
  - Deine Klicks kommen in den Test, darum erst klicken, wenn „Pausiert“ dasteht.
- **Hauptaktion:** Das, was als Nächstes zu tun ist („Fertig“, „Plan freigeben“, „Vorführung beenden“, „An Claude Code übergeben“, „Weiter“), steht in voller Breite im Panel. Strg+↵ löst es aus, solange das Feld leer ist. Tasten stehen in den Tooltips, im Menü ⋯, bei den `/`-Befehlen und in der Tastentabelle.
- **Befehle:** `/` am Anfang des Eingabefelds öffnet die Befehle, jeden mit seiner Taste:
  - `/element`, `/checkpoint`, `/pause`, `/open`, `/requests`, `/console`, `/reload`, `/app`, `/settings`, `/keys`, `/cancel`.
  - Pfeiltasten und Enter wählen, Tab ergänzt, Esc schließt. Ein Befehl, der gerade nicht geht, ist ausgegraut.
  - `/open`, `/requests`, `/console`, `/app`, `/settings` und `/keys` öffnen diese Ansicht in der Werkbank, wie ihre Tasten.
- **Karten:** Plan, Rückfrage, Empfehlung (bei einer Code-Änderung mit dem Unterschied), Fehler, Entscheidung und der Hinweis auf Token kommen als Karten.
  - Jede Karte zeigt Titel, Fakten und Knöpfe, keine Erklärung: genau eine Hauptaktion, eine weitere Wahl daneben, mehr hinter „Mehr“.
  - Auf der Karte, nachdem ein Fehler im Test festgehalten ist, ist der Agent die Hauptaktion; selbst machen und **Später** stehen daneben.
  - Im Gespräch (nach einem Fehler, beim Entwickeln) bleiben die Wahlmöglichkeiten stehen, während du schreibst: eine Zeile kleiner Knöpfe rechts über dem Eingabefeld.
- **Element markieren:** In Vorführung, Plan, Pause, Rückfrage, beim Fehler klären und beim Entwickeln wählt `/element` oder das Fadenkreuz neben dem Senden-Knopf das Element, auf das du dich beziehst.
  - Wie beim Element-Picker von Chrome ist es das Element unter dem Mauszeiger; Text oder ein Icon in einem Knopf, Link oder Feld wählt das ganze Bedienelement. Bereiche und Hüllen werden nie gewählt.
  - Ein Ring mit Beschriftung (Rolle und Name, etwa `button "Add todo" in dialog "New todo"`) zeigt, was ein Klick wählen würde. Ein Band oben in der Anwendung sagt, dass der Klick dort nichts auslöst und Esc abbricht, auch mit dem Fokus im Chat.
  - Der Klick kommt nicht in die Aufzeichnung.
  - Das Element erscheint als Chip über dem Eingabefeld (× entfernt es) und hängt an deiner nächsten Nachricht; der Agent bekommt seine Beschreibung.
- **Rückfragen:** Der Agent fragt per `ask-operator`. Deine Antwort oder „Fertig“ gibt den Lauf frei.
- **Schritt zurück:** Eine Rückspultaste gibt es nicht. Sag dem Agenten, was falsch war: Er geht zum passenden Zustand und streicht den Umweg mit `omit`. Abgeschicktes bleibt in der Anwendung, dann hilft nur ein neuer Lauf.
- **Abbrechen:** Esc (oder `/cancel`, ⋯ → Lauf abbrechen) fragt „Lauf abbrechen?“ (daneben „Nein“). Ein zweites Esc oder ein Klick darauf innerhalb von 4 Sekunden bestätigt und beendet alles sofort mit `error`. Den Chat zu schließen wirkt genauso; ohne ihn gibt es weder Freigabe noch Entscheidung.

## Konsolenausgabe

Im Terminal liest sich ein Lauf wie die Werkbank (hier ein englischer Lauf):

1. der Kopf mit der Version, der Modus fett und was caw gerade tut,
2. die Linie „Run“ mit einer Zeile je Schritt und seiner Dauer, der Grund unter einem gescheiterten Schritt,
3. die Zusammenfassung, der Bericht und was als Nächstes zu tun ist.

```
● caw · Context-Aware Web Testing · <version>
Replay without Claude Code · first-errand on local as user · team language en
Code: dev server localhost:4874, your current version
Mode: no window and no chat (--headless); learns: no.

    ›  1/19 click button "New todo" +0.0s
    …

Run ────────────────────────────────────────────────
  ✓ S1  Add a todo     4.0s
  ✓ S2  Find it        1.5s
  ✕ S3  Tick it off   32.1s
      └ Not met after 30 s: …
  ○ S4  Plan it      not reached

Failed. 2 of 4 steps passed. · 39.9s
report  .caw/runs/<run>/report.md
next    S3 failed. Find the cause: caw run first-errand --env local in the terminal, …
        Up to the entry of the step: caw open first-errand@S3 --env local
```

- **Zeichen:** ✓ bestanden, ✕ gescheitert, ! Warnung und ○ nicht erreicht.
- **Start:** Solange Chrome öffnet oder die Aufnahme startet, sagt es eine Zeile, die dem Folgenden Platz macht.
- **Pfad des Berichts:** ein Link auf die Datei, wo das Terminal Links kann.
- **Dateien und Pipes:** schlichte Zeilen mit `[caw]` davor, mit `Report:` vor dem Pfad des Berichts.
- **Farben:** `NO_COLOR` schaltet die Farben ab, `FORCE_COLOR` erzwingt sie.

## Die Berichtsseite

„Bericht öffnen“ auf der Abschlusskarte öffnet `report.md` als Seite in einem neuen Tab desselben Browsers, in deinem hellen oder dunklen Modus.

Von oben nach unten:

- Logo, „Bericht“ und der Pfad;
- der Titel mit einem Badge (bestanden, gescheitert, Fehler oder das Urteil einer Nachstellung) und die Zeilen darunter;
- Kacheln für bestanden, fehlgeschlagen, nicht erreicht und schreibende Aufrufe;
- die Schritte mit ihren Badges.

Harte Fehler und Warnungen sind Listen mit Symbolen, schreibende Aufrufe stehen in Mono, und Screenshots, auf die der Bericht verweist, erscheinen als Vorschaubilder. Nur lesende Läufe, Gründe und Hinweise sind Banner.

Die Seite zeigt nur, was in `report.md` steht; die Datei selbst bleibt unverändert.
