"use strict";

const TAGE = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag"];
const SAISONS = ["Frühling", "Sommer", "Herbst", "Winter"];

const $ = (sel) => document.querySelector(sel);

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

function linksHtml(r) {
  if (r.url) return `<a href="${esc(r.url)}" target="_blank" rel="noopener">Rezept</a>`;
  const q = encodeURIComponent(r.name.replace(/\(.*?\)/g, "").trim());
  return `<a href="https://duckduckgo.com/?q=site%3Afooby.ch+${q}" target="_blank" rel="noopener">FOOBY</a>` +
         `<a href="https://duckduckgo.com/?q=site%3Abettybossi.ch+${q}" target="_blank" rel="noopener">Betty Bossi</a>`;
}

// --- Wochenplan ----------------------------------------------------------

function autoPlan(rezepte, saison, seed) {
  const rnd = zufall(seed);
  // Saisonale Rezepte kommen doppelt in den Topf, damit sie öfter gewählt werden.
  const topf = [];
  for (const r of rezepte) {
    if (!passtZuSaison(r, saison)) continue;
    topf.push(r);
    if (!r.ganzjaehrig) topf.push(r);
  }
  const gewaehlt = [];
  const kategorien = new Set();
  let versuche = 0;
  while (gewaehlt.length < TAGE.length && versuche < 500 && topf.length) {
    versuche++;
    const r = topf[Math.floor(rnd() * topf.length)];
    if (gewaehlt.includes(r)) continue;
    // Möglichst jede Kategorie nur einmal pro Woche.
    if (kategorien.has(r.kategorie) && versuche < 200) continue;
    gewaehlt.push(r);
    kategorien.add(r.kategorie);
  }
  return gewaehlt.map((r, i) => ({ tag: TAGE[i], rezept: r.name }));
}

function zeigePlan(tage, rezepte) {
  const nachName = new Map(rezepte.map((r) => [r.name.toLowerCase(), r]));
  $("#plan").innerHTML = tage.map((t) => {
    const r = nachName.get(t.rezept.toLowerCase()) || { name: t.rezept, url: t.url || "" };
    const notiz = t.notiz ? `<span class="notiz">${esc(t.notiz)}</span>` : "";
    return `<li><span class="tag">${esc(t.tag)}</span><span><strong>${esc(t.rezept)}</strong>${notiz}` +
           `<span class="notiz">${linksHtml(r).replace(/<\/a><a/g, "</a> · <a")}</span></span></li>`;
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
    <article class="card">
      <h3>${esc(r.titel)}</h3>
      <span class="meta">${esc(r.quelle || "")}${r.zeit ? " · " + esc(r.zeit) : ""}${r.saisons ? " · " + esc(r.saisons.join(", ")) : ""}</span>
      <p>${esc(r.beschreibung || "")}</p>
      <a class="mehr" href="${esc(r.url)}" target="_blank" rel="noopener">Zum Rezept</a>
    </article>`).join("");
}

// --- Alle Rezepte --------------------------------------------------------

function zeigeAlle(rezepte) {
  const suche = $("#suche").value.trim().toLowerCase();
  const saison = $("#filter-saison").value;
  const kat = $("#filter-kategorie").value;
  const treffer = rezepte.filter((r) =>
    (!suche || r.name.toLowerCase().includes(suche)) &&
    (!saison || passtZuSaison(r, saison)) &&
    (!kat || r.kategorie === kat));

  $("#anzahl").textContent = `${treffer.length} von ${rezepte.length}`;
  const gruppen = new Map();
  for (const r of treffer) {
    if (!gruppen.has(r.kategorie)) gruppen.set(r.kategorie, []);
    gruppen.get(r.kategorie).push(r);
  }
  $("#rezepte").innerHTML = gruppen.size === 0
    ? `<p class="leer">Nichts gefunden.</p>`
    : [...gruppen].map(([k, liste]) => `
      <h3>${esc(k)}</h3>
      <ul class="rezeptliste">${liste.map((r) => `
        <li>
          <span>${esc(r.name)} <span class="saisons">${r.ganzjaehrig ? "ganzjährig" : esc(r.saisons.join(", "))}</span></span>
          <span class="links">${linksHtml(r)}</span>
        </li>`).join("")}
      </ul>`).join("");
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
  $("#saison-badge").textContent = saison;

  const geplantGueltig = plan && plan.tage && plan.bis && parseDatum(plan.bis) >= new Date(heute.getFullYear(), heute.getMonth(), heute.getDate());

  function zeigeGeplant() {
    const von = parseDatum(plan.von), bis = parseDatum(plan.bis);
    $("#plan-info").textContent = `Geplant für ${datumKurz(von)} bis ${datumKurz(bis)}.` + (plan.notiz ? " " + plan.notiz : "");
    zeigePlan(plan.tage, rezepte);
    $("#zurueck").hidden = true;
  }
  function zeigeAuto(seed, gemischt) {
    $("#plan-info").textContent = gemischt
      ? `Neu gemischter ${saison}-Vorschlag aus dem Backlog.`
      : `Automatischer ${saison}-Vorschlag für ${datumKurz(montag)} bis ${datumKurz(freitag)} (KW ${woche}).`;
    zeigePlan(autoPlan(rezepte, saison, seed), rezepte);
    $("#zurueck").hidden = !geplantGueltig;
  }

  if (geplantGueltig) zeigeGeplant(); else zeigeAuto(jahr * 100 + woche, false);
  $("#mischen").addEventListener("click", () => zeigeAuto(Math.floor(Math.random() * 1e9), true));
  $("#zurueck").addEventListener("click", zeigeGeplant);

  zeigeNeue(neue);

  const katSelect = $("#filter-kategorie");
  for (const k of [...new Set(rezepte.map((r) => r.kategorie))]) {
    katSelect.insertAdjacentHTML("beforeend", `<option>${esc(k)}</option>`);
  }
  for (const id of ["#suche", "#filter-saison", "#filter-kategorie"]) {
    $(id).addEventListener("input", () => zeigeAlle(rezepte));
  }
  if (!md) $("#rezepte").innerHTML = `<p class="leer">Backlog konnte nicht geladen werden.</p>`;
  else zeigeAlle(rezepte);
}

start();
