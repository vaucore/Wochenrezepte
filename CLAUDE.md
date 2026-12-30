# Hinweise für Claude

Dieses Repo ist die Rezeptsammlung von Nicola. Die Webseite liegt in `docs/`
und wird über GitHub Pages (Branch `main`, Ordner `/docs`) veröffentlicht.

## Wochenplan erstellen ("Planung für nächste Woche")

1. `docs/rezept-backlog.md` lesen. Format: `- Name | Saisons | Link`.
2. 5 Abendessen (Montag bis Freitag) wählen, sofern nicht anders gewünscht:
   - nur Rezepte, die zur Saison der Planwoche passen oder ganzjährig sind
     (Frühling = März-Mai, Sommer = Juni-Aug, Herbst = Sept-Nov, Winter = Dez-Feb),
   - möglichst verschiedene Kategorien, nicht zwei Pasta-Gerichte hintereinander,
   - Rezepte aus dem letzten Plan nicht wiederholen.
3. `docs/data/wochenplan.json` überschreiben (`von`/`bis` als JJJJ-MM-TT,
   `rezept` exakt wie im Backlog geschrieben, damit die Links gefunden werden).

## Neue Rezepte aus dem Internet

- 2-3 neue, vegetarische, saisonale Rezepte suchen, bevorzugt FOOBY (fooby.ch)
  oder Betty Bossi (bettybossi.ch), andere Quellen sind ok.
- Keine Rezepte vorschlagen, die schon im Backlog stehen.
- Link vor dem Eintragen prüfen. In `docs/data/neue-rezepte.json` eintragen.
- Bei der nächsten Runde: Rezepte, die Nicola aufnehmen möchte, mit Saison und
  Link in den Backlog übernehmen; alle anderen ersatzlos verwerfen.

## Regeln

- Alles vegetarisch. Poulet-Rezepte bedeuten Vegi-Poulet.
- Saisonale Zutaten (Spargel, Bärlauch, Wassermelone, Kürbis ...) nur in der Saison.

## Vorlieben

- Nicola mag keinen Rosenkohl: keine Rosenkohl-Rezepte vorschlagen.

## Webseite ändern

- Bei jeder Änderung an `docs/style.css` oder `docs/app.js` die Versionsnummer
  in `docs/index.html` erhöhen (`style.css?v=N`, `app.js?v=N`), sonst laden
  Browser alte Dateien aus dem Cache und die Seite bleibt leer.

## Automatisches Update

- Jeden Samstag um 7:41 (Zürich) erstellt Claude per geplanter Aufgabe den
  Wochenplan für die nächste Woche und 2-3 neue Rezepte und öffnet einen PR
  von einem `claude/`-Branch.
- Der Workflow `.github/workflows/auto-merge-rezeptdaten.yml` mergt solche PRs
  automatisch, wenn sie nur `docs/data/*.json` und `docs/rezept-backlog.md`
  ändern (von Nicola am 12.12.2026 so gewünscht). Daten-Updates deshalb nie mit
  Code-Änderungen im selben PR mischen.
