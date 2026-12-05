# Wochenrezepte

Unsere vegetarische Rezeptsammlung mit saisonalem Wochenplan.

**Webseite:** https://vaucore.github.io/Wochenrezepte/

## Aufbau

| Datei | Inhalt |
|---|---|
| [`docs/rezept-backlog.md`](docs/rezept-backlog.md) | Alle Rezepte (die Webseite liest diese Datei direkt) |
| [`docs/data/wochenplan.json`](docs/data/wochenplan.json) | Der aktuell geplante Wochenplan |
| [`docs/data/neue-rezepte.json`](docs/data/neue-rezepte.json) | 2-3 neue Rezepte aus dem Internet zum Ausprobieren |
| `docs/index.html`, `app.js`, `style.css` | Die Webseite (ohne Build, reines HTML/JS) |

Die Seite hat drei Abschnitte:

1. **Wochenplan**: der geplante Plan aus `wochenplan.json`. Ist er abgelaufen,
   zeigt die Seite automatisch einen saisonalen Vorschlag aus dem Backlog, der
   jede Woche wechselt. Mit «Neu mischen» gibt es sofort einen anderen.
2. **Neu entdecken**: neue Rezepte aus dem Internet. Was gefällt, kommt in den
   Backlog, der Rest wird bei der nächsten Runde verworfen.
3. **Alle Rezepte**: der ganze Backlog mit Suche und Filter nach Saison und
   Kategorie.

## Rezept ergänzen

In `docs/rezept-backlog.md` unter der passenden Überschrift eine Zeile einfügen:

```
- Rezeptname | Herbst, Winter | https://fooby.ch/de/rezepte/...
```

Saisons und Link sind optional. Das geht direkt auf GitHub mit dem Stift-Symbol.

## Lokal ansehen

```
cd docs && python3 -m http.server
```

Dann http://localhost:8000 öffnen.
