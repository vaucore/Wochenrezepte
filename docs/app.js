"use strict";

const TAGE = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag"];
const SAISONS = ["Frühling", "Sommer", "Herbst", "Winter"];

// Fehlt ein Element (z. B. weil der Browser noch eine alte index.html im Cache hat),
// wird in ein unsichtbares Ersatz-Element geschrieben, statt die ganze Seite abzubrechen.
const $ = (sel) => document.querySelector(sel) || document.createElement("div");

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function saisonVon(datum) {
  const m = datum.getMonth(); // 0 = Januar
  if (m >= 2 && m <= 4) return "Frühling";
  if (m >= 5 && m <= 7) return "Sommer";
  if (m >= 8 && m <= 10) return "Herbst";
  return "Winter";
}

// Montag der kommenden Woche: am Wochenende der nächste Montag, sonst der Montag dieser Woche.
function planMontag(heute) {
  const d = new Date(heute.getFullYear(), heute.getMonth(), heute.getDate());
  const wt = d.getDay(); // 0 = Sonntag
  const diff = wt === 0 ? 1 : wt === 6 ? 2 : 1 - wt;
  d.setDate(d.getDate() + diff);
  return d;
}

function isoWoche(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const tag = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - tag);
  const jahrStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return { jahr: t.getUTCFullYear(), woche: Math.ceil(((t - jahrStart) / 86400000 + 1) / 7) };
}

function datumKurz(d) {
  return d.toLocaleDateString("de-CH", { day: "numeric", month: "long" });
}

function parseDatum(s) {
  const [j, m, t] = s.split("-").map(Number);
  return new Date(j, m - 1, t);
}

// Kleiner Zufallsgenerator mit Startwert, damit der Vorschlag pro Woche gleich bleibt.
function zufall(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- Backlog lesen -------------------------------------------------------

function parseBacklog(md) {
  const rezepte = [];
  let kategorie = null;
  let inCode = false;
  for (const zeile of md.split(/\r?\n/)) {
    if (zeile.trim().startsWith("```")) { inCode = !inCode; continue; }
    if (inCode) continue;
    const h = zeile.match(/^##\s+(.+)/);
    if (h) {
      kategorie = /^hinweise/i.test(h[1].trim()) ? null : h[1].trim();
      continue;
    }
    const li = zeile.match(/^\s*[-*]\s+(.+)/);
    if (!li || !kategorie) continue;
    const teile = li[1].split("|").map((t) => t.trim());
    const name = teile[0];
    let saisons = (teile[1] || "")
      .split(",")
      .map((s) => s.trim())
      .filter((s) => SAISONS.includes(s));
    const url = teile.slice(1).find((t) => /^https?:\/\//.test(t)) || "";
    rezepte.push({ name, kategorie, saisons, ganzjaehrig: saisons.length === 0, url });
  }
  return rezepte;
}

function passtZuSaison(r, saison) {
  return r.ganzjaehrig || r.saisons.includes(saison);
}

const EMOJIS = [
  [/kürbis/i, "🎃"], [/pilz/i, "🍄"], [/spargel/i, "🌱"], [/bärlauch/i, "🌿"],
  [/raclette|käsewähe|käsespätzli/i, "🧀"], [/pizza|flammkuchen/i, "🍕"],
  [/melone/i, "🍉"], [/salat/i, "🥗"], [/curry|daal/i, "🍛"],
  [/risotto|reis|paella/i, "🍚"], [/wähe|quiche|tarte/i, "🥧"],
  [/lasagne|cannelloni|auflauf|überbacken/i, "🫕"],
  [/spaghetti|pasta|teigwaren|nudeln/i, "🍝"], [/spätzli|schupfnudel/i, "🥘"],
  [/eintopf|schmortopf/i, "🍲"], [/polenta/i, "🌽"], [/aubergine/i, "🍆"],
  [/paprika|fajitas/i, "🫑"], [/rösti|kartoffel/i, "🥔"],
  [/ei\b|omelette|shakshuka|spiegelei/i, "🍳"], [/toast|sandwich|fotzelschnitte/i, "🥪"],
  [/wrap/i, "🌯"], [/teigtaschen/i, "🥟"], [/tofu/i, "🥢"], [/burrata|mozzarella|feta|halloumi/i, "🧀"],
  [/randen/i, "🍠"], [/gnocchi/i, "🥕"],
];
function emojiFuer(name) {
  for (const [re, e] of EMOJIS) if (re.test(name)) return e;
  return "🍽️";
}

const SAISON_EMOJI = { "Frühling": "🌸", "Sommer": "☀️", "Herbst": "🍂", "Winter": "❄️" };
const SAISON_TEXT = {
  "Frühling": "Spargel, Bärlauch und erstes Grün.",
  "Sommer": "Tomaten, Melonen und laue Abende.",
  "Herbst": "Kürbis, Pilze und Marroni.",
  "Winter": "Wärmendes aus Ofen und Topf.",
};
const SAISON_DEKO = {
  "Frühling": ["🌸", "🌱", "🌿", "🥕", "🌷"],
  "Sommer": ["☀️", "🍉", "🍅", "🌽", "🫑"],
  "Herbst": ["🍂", "🎃", "🍄", "🌰", "🍎"],
  "Winter": ["❄️", "🎃", "🧀", "🍲", "❄️"],
};

function saisonText(r) {
  return r.ganzjaehrig ? "ganzjährig" : r.saisons.map((s) => SAISON_EMOJI[s] + " " + s).join("  ");
}

function linksHtml(r) {
  if (r.url) return `<a href="${esc(r.url)}" target="_blank" rel="noopener">Zum Rezept →</a>`;
  const q = encodeURIComponent(r.name.replace(/\(.*?\)/g, "").trim());
  return `<a href="https://duckduckgo.com/?q=site%3Afooby.ch+${q}" target="_blank" rel="noopener">FOOBY</a>` +
         `<a href="https://duckduckgo.com/?q=site%3Abettybossi.ch+${q}" target="_blank" rel="noopener">Betty Bossi</a>`;
}

// --- Wochenplan ----------------------------------------------------------

function autoPlan(rezepte, saison, seed, ausschliessen = new Set()) {
  const rnd = zufall(seed);
  // Saisonale Rezepte kommen doppelt in den Topf, damit sie öfter gewählt werden.
  const topf = [];
  for (const r of rezepte) {
    if (!passtZuSaison(r, saison) || ausschliessen.has(r.name.toLowerCase())) continue;
    topf.push(r);
    if (!r.ganzjaehrig) topf.push(r);
  }
  const gewaehlt = [];
  const proKategorie = new Map();
  for (let versuche = 0; gewaehlt.length < TAGE.length && versuche < 2000 && topf.length; versuche++) {
    const r = topf[Math.floor(rnd() * topf.length)];
    if (gewaehlt.includes(r)) continue;
    const locker = versuche > 1000; // falls die Regeln nicht erfüllbar sind
    const vorher = gewaehlt[gewaehlt.length - 1];
    // Höchstens zwei Gerichte pro Kategorie und nie zweimal dieselbe Kategorie hintereinander.
    if (!locker && ((proKategorie.get(r.kategorie) || 0) >= 2 || (vorher && vorher.kategorie === r.kategorie))) continue;
    gewaehlt.push(r);
    proKategorie.set(r.kategorie, (proKategorie.get(r.kategorie) || 0) + 1);
  }
  return gewaehlt.map((r, i) => ({ tag: TAGE[i], rezept: r.name }));
}

function zeigePlan(tage, rezepte, von) {
  const nachName = new Map(rezepte.map((r) => [r.name.toLowerCase(), r]));
  $("#plan").innerHTML = tage.map((t, i) => {
    const r = nachName.get(t.rezept.toLowerCase()) || { name: t.rezept, url: t.url || "" };
    let datum = "";
    if (von) {
      const d = new Date(von); d.setDate(von.getDate() + i);
      datum = `<span class="datum">${d.getDate()}.${d.getMonth() + 1}.</span>`;
    }
    const notiz = t.notiz ? `<span class="notiz">${esc(t.notiz)}</span>` : "";
    return `<li class="tag-karte" style="animation-delay:${i * 60}ms">
      <span class="tag">${esc(t.tag)}${datum}</span>
      <span class="emoji" aria-hidden="true">${emojiFuer(t.rezept)}</span>
      <h3>${esc(t.rezept)}</h3>${notiz}
      <span class="links">${linksHtml(r)}</span>
    </li>`;
  }).join("");
}

// --- Neue Rezepte --------------------------------------------------------

function zeigeNeue(daten) {
  const box = $("#neue-rezepte");
  if (!daten || !daten.rezepte || !daten.rezepte.length) {
    box.innerHTML = `<p class="leer">Gerade keine neuen Vorschläge.</p>`;
    return;
  }
  if (daten.stand) $("#neu-stand").textContent = "Stand " + datumKurz(parseDatum(daten.stand));
  box.innerHTML = daten.rezepte.map((r) => `
    <article class="neu-karte">
      <span class="badge-neu">Neu</span>
      <div class="kopf">
        <span class="emoji" aria-hidden="true">${emojiFuer(r.titel)}</span>
        <span class="quelle">${esc(r.quelle || "Internet")}</span>
      </div>
      <div class="koerper">
        <h3>${esc(r.titel)}</h3>
        <div class="meta">
          ${r.zeit ? `<span>⏱️ ${esc(r.zeit)}</span>` : ""}
          ${r.saisons ? `<span>${r.saisons.map((s) => (SAISON_EMOJI[s] || "") + " " + esc(s)).join(" ")}</span>` : ""}
        </div>
        <p>${esc(r.beschreibung || "")}</p>
        <a class="mehr" href="${esc(r.url)}" target="_blank" rel="noopener">Zum Rezept →</a>
      </div>
    </article>`).join("");
}

// --- Alle Rezepte --------------------------------------------------------

const KAT_EMOJI = [[/pasta|reis/i, "🍝"], [/ofen|pizza/i, "🥧"], [/kartoffel|pfanne/i, "🥔"], [/salat/i, "🥗"], [/wrap|schnell/i, "🌯"]];
function katEmoji(k) {
  for (const [re, e] of KAT_EMOJI) if (re.test(k)) return e;
  return "🍽️";
}

const filter = { saison: "", kategorie: "" };

function chips(container, werte, key, beschriftung, rezepte) {
  const el = $(container);
  el.innerHTML = [["", "Alle"], ...werte.map((w) => [w, beschriftung(w)])]
    .map(([w, label]) => `<button type="button" class="chip" data-wert="${esc(w)}" aria-pressed="${filter[key] === w}">${esc(label)}</button>`)
    .join("");
  el.addEventListener("click", (e) => {
    const b = e.target.closest(".chip");
    if (!b) return;
    filter[key] = b.dataset.wert;
    el.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", c === b));
    zeigeAlle(rezepte);
  });
}

function zeigeAlle(rezepte) {
  const suche = $("#suche").value.trim().toLowerCase();
  const treffer = rezepte.filter((r) =>
    (!suche || r.name.toLowerCase().includes(suche)) &&
    (!filter.saison || passtZuSaison(r, filter.saison)) &&
    (!filter.kategorie || r.kategorie === filter.kategorie));

  $("#anzahl").textContent = `${treffer.length} von ${rezepte.length} Rezepten`;
  const gruppen = new Map();
  for (const r of treffer) {
    if (!gruppen.has(r.kategorie)) gruppen.set(r.kategorie, []);
    gruppen.get(r.kategorie).push(r);
  }
  $("#rezepte").innerHTML = gruppen.size === 0
    ? `<p class="leer">Nichts gefunden. Vielleicht ein neues Rezept für die Sammlung?</p>`
    : [...gruppen].map(([k, liste]) => `
      <div class="kategorie">
        <h3><span aria-hidden="true">${katEmoji(k)}</span> ${esc(k)} <span class="zahl">${liste.length}</span></h3>
        <div class="rezept-grid">${liste.map((r) => `
          <div class="rezept">
            <span class="emoji" aria-hidden="true">${emojiFuer(r.name)}</span>
            <span class="name">${esc(r.name)}</span>
            <span class="saisons">${saisonText(r)}</span>
            <span class="links">${linksHtml(r)}</span>
          </div>`).join("")}
        </div>
      </div>`).join("");
}

// --- Start ---------------------------------------------------------------

async function laden(pfad) {
  try {
    const res = await fetch(pfad, { cache: "no-cache" });
    if (!res.ok) return null;
    return pfad.endsWith(".json") ? res.json() : res.text();
  } catch {
    return null;
  }
}

function hero(saison, woche, anzahl) {
  document.body.dataset.saison = saison;
  $("#hero-kicker").textContent = `${SAISON_EMOJI[saison]} ${saison} · KW ${woche}` + (anzahl ? ` · ${anzahl} Rezepte` : "");
  $("#hero-lead").textContent = `Unsere vegetarischen Lieblingsrezepte. Jetzt in Saison: ${SAISON_TEXT[saison]}`;
  const deko = SAISON_DEKO[saison];
  const pos = [[78, 12, 4.5, -12], [88, 55, 3.2, 10], [66, 62, 2.6, 18], [92, 8, 2.4, 20], [58, 18, 2.2, -8]];
  $("#hero-deko").innerHTML = pos.map(([x, y, s, r], i) =>
    `<span style="left:${x}%;top:${y}%;--s:${s}rem;--r:${r}deg">${deko[i % deko.length]}</span>`).join("");
}

async function start() {
  const [md, plan, neue] = await Promise.all([
    laden("rezept-backlog.md"),
    laden("data/wochenplan.json"),
    laden("data/neue-rezepte.json"),
  ]);
  const rezepte = md ? parseBacklog(md) : [];

  const heute = new Date();
  const montag = planMontag(heute);
  const freitag = new Date(montag); freitag.setDate(montag.getDate() + 4);
  const saison = saisonVon(montag);
  const { jahr, woche } = isoWoche(montag);
  hero(saison, woche, rezepte.length);

  const geplantGueltig = plan && plan.tage && plan.bis && parseDatum(plan.bis) >= new Date(heute.getFullYear(), heute.getMonth(), heute.getDate());

  function zeigeGeplant() {
    const von = parseDatum(plan.von), bis = parseDatum(plan.bis);
    $("#plan-info").textContent = `Geplant für ${datumKurz(von)} bis ${datumKurz(bis)}.` + (plan.notiz ? " " + plan.notiz : "");
    zeigePlan(plan.tage, rezepte, von);
    $("#zurueck").hidden = true;
  }
  function zeigeAuto(seed, gemischt) {
    $("#plan-info").textContent = gemischt
      ? `Neu gemischt aus allen Rezepten, die gerade in die Saison passen.`
      : `Saisonaler Vorschlag für ${datumKurz(montag)} bis ${datumKurz(freitag)}. Er wechselt jede Woche.`;
    // Beim Mischen die Gerichte aus dem geplanten Menü weglassen, damit echte Alternativen kommen.
    const ohne = gemischt && geplantGueltig ? new Set(plan.tage.map((t) => t.rezept.toLowerCase())) : new Set();
    zeigePlan(autoPlan(rezepte, saison, seed, ohne), rezepte, gemischt ? null : montag);
    $("#zurueck").hidden = !geplantGueltig;
  }

  if (geplantGueltig) zeigeGeplant(); else zeigeAuto(jahr * 100 + woche, false);
  $("#mischen").addEventListener("click", () => zeigeAuto(Math.floor(Math.random() * 1e9), true));
  $("#zurueck").addEventListener("click", zeigeGeplant);

  zeigeNeue(neue);

  chips("#chips-saison", SAISONS, "saison", (s) => SAISON_EMOJI[s] + " " + s, rezepte);
  chips("#chips-kategorie", [...new Set(rezepte.map((r) => r.kategorie))], "kategorie", (k) => katEmoji(k) + " " + k, rezepte);
  $("#suche").addEventListener("input", () => zeigeAlle(rezepte));
  if (!md) $("#rezepte").innerHTML = `<p class="leer">Backlog konnte nicht geladen werden.</p>`;
  else zeigeAlle(rezepte);
}

start();
