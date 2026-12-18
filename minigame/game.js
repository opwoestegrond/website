// Gemeenten in Noord-Brabant
const GEMEENTEN = [
  "Alphen-Chaam", "Altena", "Asten", "Baarle-Nassau", "Bergeijk",
  "Bergen op Zoom", "Bernheze", "Best", "Bladel", "Boekel", "Boxtel",
  "Breda", "Cranendonck", "Deurne", "Dongen", "Drimmelen", "Eersel",
  "Eindhoven", "Etten-Leur", "Geertruidenberg", "Geldrop-Mierlo",
  "Gemert-Bakel", "Gilze en Rijen", "Goirle", "Halderberge",
  "Heeze-Leende", "Helmond", "Heusden", "Hilvarenbeek", "Laarbeek",
  "Land van Cuijk", "Loon op Zand", "Maashorst", "Meierijstad",
  "Moerdijk", "Nuenen, Gerwen en Nederwetten", "Oirschot", "Oisterwijk",
  "Oosterhout", "Oss", "Reusel-De Mierden", "Roosendaal", "Rucphen",
  "'s-Hertogenbosch", "Sint-Michielsgestel", "Someren", "Son en Breugel",
  "Steenbergen", "Tilburg", "Valkenswaard", "Veldhoven", "Vught",
  "Waalre", "Waalwijk", "Woensdrecht", "Zundert",
];

const NIET_BRABANT = "niet-brabant";

const $ = (id) => document.getElementById(id);
const select = $("gemeente");
const startKnop = $("start-knop");
const keuzeKnoppen = [$("keuze-0"), $("keuze-1")];

// ---------- Dropdown vullen ----------
for (const naam of GEMEENTEN) select.add(new Option(naam, naam));
const scheiding = new Option("──────────", "");
scheiding.disabled = true;
select.add(scheiding);
select.add(new Option("Ik woon niet in Brabant", NIET_BRABANT));

select.addEventListener("change", () => { startKnop.disabled = !select.value; });

// ---------- Toernooi (afvalsysteem) ----------
// Elke ronde worden de overgebleven vlaggen willekeurig in tweetallen gezet.
// De winnaar van elk duel gaat door. Bij een oneven aantal krijgt één vlag
// een vrije doorgang. Vlaggen die in dezelfde ronde afvallen delen hun plaats.

let spel = null;

function schud(lijst) {
  const a = [...lijst];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Totaal aantal keuzes in een afvaltoernooi = aantal vlaggen - 1
function startSpel(gemeente) {
  spel = {
    gemeente,
    ronde: 0,
    totaalKeuzes: VLAGGEN.length - 1,
    gedaan: 0,
    afgevallen: [], // per ronde: lijst met vlag-indexen die in die ronde verloren
  };
  nieuweRonde([...VLAGGEN.keys()]);
}

function nieuweRonde(deelnemers) {
  if (deelnemers.length === 1) {
    toonUitslag(deelnemers[0]);
    return toonPopup();
  }

  spel.ronde++;
  const geschud = schud(deelnemers);
  spel.duels = [];
  spel.doorgaan = [];
  if (geschud.length % 2 === 1) spel.doorgaan.push(geschud.pop()); // vrije doorgang
  for (let i = 0; i < geschud.length; i += 2) spel.duels.push([geschud[i], geschud[i + 1]]);
  spel.duelNr = 0;
  spel.inRonde = deelnemers.length;
  spel.afgevallen.push([]);
  toonDuel();
}

function rondeNaam(deelnemers) {
  if (deelnemers === 2) return "Finale";
  if (deelnemers <= 4) return "Halve finale";
  if (deelnemers <= 8) return "Kwartfinale";
  return `Ronde ${spel.ronde}`;
}

function toonDuel() {
  const duel = spel.duels[spel.duelNr];
  $("ronde-info").textContent =
    `${rondeNaam(spel.inRonde)} · keuze ${spel.duelNr + 1} van ${spel.duels.length}`;
  $("voortgang-balk").style.width = `${(spel.gedaan / spel.totaalKeuzes) * 100}%`;

  duel.forEach((vlagIndex, i) => {
    const vlag = VLAGGEN[vlagIndex];
    const knop = keuzeKnoppen[i];
    knop.querySelector("img").src = vlag.afbeelding;
    knop.querySelector("span").textContent = vlag.naam;
    knop.setAttribute("aria-label",
      toonNamen.checked ? `Kies ${vlag.naam}` : `Kies de ${i === 0 ? "linker" : "rechter"}vlag`);
  });
}

function kies(i) {
  const duel = spel.duels[spel.duelNr];
  spel.doorgaan.push(duel[i]);
  spel.afgevallen[spel.afgevallen.length - 1].push(duel[1 - i]);
  spel.gedaan++;
  spel.duelNr++;
  if (spel.duelNr < spel.duels.length) {
    toonDuel();
  } else {
    nieuweRonde(spel.doorgaan);
  }
}

keuzeKnoppen.forEach((knop, i) => knop.addEventListener("click", () => kies(i)));

// Vinkje: gemeentenamen tonen of verbergen tijdens het spelen.
// De keuze wordt onthouden in de browser van de speler.
const toonNamen = $("toon-namen");
const NAMEN_SLEUTEL = "minigame-toon-namen";
try {
  const bewaard = localStorage.getItem(NAMEN_SLEUTEL);
  if (bewaard !== null) toonNamen.checked = bewaard === "ja";
} catch (e) { /* geen opslag beschikbaar: standaard aan */ }

function pasNamenToe() {
  document.querySelector(".duel").classList.toggle("zonder-namen", !toonNamen.checked);
  if (spel && spel.duels && spel.duelNr < spel.duels.length) toonDuel();
}
toonNamen.addEventListener("change", () => {
  try { localStorage.setItem(NAMEN_SLEUTEL, toonNamen.checked ? "ja" : "nee"); } catch (e) {}
  pasNamenToe();
});
pasNamenToe();

// Pijltjestoetsen: links = linkervlag, rechts = rechtervlag
document.addEventListener("keydown", (e) => {
  if ($("spel-scherm").hidden) return;
  if (e.key === "ArrowLeft") kies(0);
  if (e.key === "ArrowRight") kies(1);
});

// ---------- Uitslag ----------
// Na het spelen wordt de uitslag in de browser bewaard. Komt de speler terug,
// dan ziet die meteen zijn overzicht en kan het spel niet opnieuw worden gespeeld.
const GESPEELD_SLEUTEL = "minigame-vlaggen-gespeeld";

function toonUitslag(winnaar) {
  // Plaats 1 = winnaar; daarna de groepen in omgekeerde volgorde van afvallen.
  const groepen = [[winnaar], ...[...spel.afgevallen].reverse()];
  const uitslag = [];
  let plaats = 1;
  for (const groep of groepen) {
    const label = groep.length === 1 ? `${plaats}` : `${plaats}–${plaats + groep.length - 1}`;
    for (const v of groep) uitslag.push({ plaats: label, naam: VLAGGEN[v].naam });
    plaats += groep.length;
  }
  try {
    localStorage.setItem(GESPEELD_SLEUTEL, JSON.stringify({ gemeente: spel.gemeente, uitslag }));
  } catch (e) { /* geen opslag beschikbaar */ }
  verstuurStem({
    spelId: maakSpelId(),
    gemeente: spel.gemeente,
    namenGetoond: toonNamen.checked,
    uitslag,
  });
  tekenUitslag(spel.gemeente, uitslag);
  // Het uitslagscherm wordt pas getoond als de pop-up dicht is.
}

function tekenUitslag(gemeente, uitslag) {
  const perNaam = new Map(VLAGGEN.map((v) => [v.naam, v]));
  $("ranglijst").replaceChildren(...uitslag.map(({ plaats, naam }) => {
    const li = document.createElement("li");
    const p = document.createElement("span");
    p.className = "plaats";
    p.textContent = plaats;
    const img = document.createElement("img");
    img.src = perNaam.get(naam)?.afbeelding ?? "";
    img.alt = "";
    const n = document.createElement("span");
    n.textContent = naam;
    li.append(p, img, n);
    return li;
  }));
  $("uitslag-gemeente").textContent =
    gemeente === NIET_BRABANT ? "Je woont niet in Brabant." : `Je woont in de gemeente ${gemeente}.`;
}

// ---------- Schermen ----------
function wissel(id) {
  for (const s of document.querySelectorAll(".scherm")) s.hidden = s.id !== id;
  naarBoven();
}

// In een iframe: laat de pagina eromheen naar de bovenkant van de game scrollen.
// Los (niet ingesloten): scroll zelf naar boven.
function naarBoven() {
  if (window.self !== window.top) window.parent.postMessage({ type: "mooistevlag-boven" }, "*");
  else window.scrollTo(0, 0);
}

$("gemeente-form").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!select.value) return;
  startSpel(select.value);
  wissel("spel-scherm");
});

// Opnieuw beginnen (alleen tijdens het spel): terug naar de gemeentekeuze.
$("opnieuw-knop").addEventListener("click", () => {
  spel = null;
  select.value = "";
  startKnop.disabled = true;
  wissel("start-scherm");
  select.focus();
});

// Al gespeeld? Dan meteen het bewaarde overzicht tonen.
try {
  const bewaard = JSON.parse(localStorage.getItem(GESPEELD_SLEUTEL));
  if (bewaard && Array.isArray(bewaard.uitslag)) {
    tekenUitslag(bewaard.gemeente, bewaard.uitslag);
    $("al-gespeeld").hidden = false;
    wissel("uitslag-scherm");
  }
} catch (e) { /* niets bewaard of geen opslag: gewoon starten */ }

// ---------- Stemmen opslaan in Google Sheets ----------
// Vul hier de web-app-URL van het Google Apps Script in (zie google-sheets/stemmen.gs).
// Is deze leeg, dan wordt er niets verstuurd.
const STEMMEN_URL = "https://script.google.com/macros/s/AKfycbxNL18HHaU6ETqg4epMoxtA7x04j4ajeYFks8c-2OGRG_5EKWtO1YYRK3GidlTchQGqAA/exec";
const ONVERSTUURD_SLEUTEL = "minigame-stem-onverstuurd";

function maakSpelId() {
  if (window.crypto?.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

// Bewaart de stem eerst lokaal en verstuurt hem dan. Lukt versturen niet
// (bijvoorbeeld geen internet), dan volgt een nieuwe poging bij het volgende bezoek.
// Het spel-ID voorkomt dat een stem dubbel wordt geteld.
function verstuurStem(stem) {
  try { localStorage.setItem(ONVERSTUURD_SLEUTEL, JSON.stringify(stem)); } catch (e) {}
  if (!STEMMEN_URL) return;
  fetch(STEMMEN_URL, {
    method: "POST",
    mode: "no-cors", // Google stuurt geen CORS-kopregels; het antwoord lezen we niet
    keepalive: true,
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(stem),
  }).then(() => {
    try { localStorage.removeItem(ONVERSTUURD_SLEUTEL); } catch (e) {}
  }).catch(() => { /* later opnieuw proberen */ });
}

// Nog een onverstuurde stem van een eerder bezoek? Dan nu opnieuw proberen.
try {
  const onverstuurd = JSON.parse(localStorage.getItem(ONVERSTUURD_SLEUTEL));
  if (onverstuurd) verstuurStem(onverstuurd);
} catch (e) {}

// ---------- Pop-up: aanmelden voor de nieuwsbrief ----------
// Vul hier de link van het Mailchimp-aanmeldformulier in
// (Mailchimp > Audience > Signup forms > Embedded forms, de "action" van het formulier).
// Is deze leeg, dan wordt er niets naar Mailchimp gestuurd.
const MAILCHIMP_URL = "https://woestegrond.us22.list-manage.com/subscribe/post?u=bd931063b0ac359eaaa91d04a&id=91f3229433&f_id=009fe7e1f0";

const popup = $("aanmeld-popup");
const emailVeld = $("email");
const melding = $("aanmeld-melding");
const aanmeldKnop = $("aanmeld-knop");
const mailchimpLink = $("mailchimp-link");

function toonPopup() {
  melding.hidden = true;
  mailchimpLink.hidden = true;
  aanmeldKnop.hidden = false;
  emailVeld.value = "";
  aanmeldKnop.disabled = false;
  if (typeof popup.showModal === "function") { popup.showModal(); naarBoven(); }
  else naarOverzicht();
}

function naarOverzicht() {
  if (popup.open) popup.close();
  wissel("uitslag-scherm");
}

function toonMelding(tekst, soort) {
  melding.textContent = tekst;
  melding.className = `melding ${soort}`;
  melding.hidden = false;
}

// Mailchimp accepteert aanmeldingen vanaf een andere website via JSONP.
function meldAanBijMailchimp(email) {
  return new Promise((resolve, reject) => {
    const naam = `mc_${Date.now()}`;
    // Mailchimp-code bevat vaak "&amp;" in plaats van "&": dat zetten we recht.
    const url = new URL(MAILCHIMP_URL.replaceAll("&amp;", "&").replace("/post?", "/post-json?"));
    url.searchParams.set("EMAIL", email);
    url.searchParams.set("c", naam);
    const script = document.createElement("script");
    const klaar = () => { delete window[naam]; script.remove(); clearTimeout(timer); };
    const timer = setTimeout(() => { klaar(); reject(new Error("timeout")); }, 10000);
    window[naam] = (antwoord) => { klaar(); resolve(antwoord); };
    script.onerror = () => { klaar(); reject(new Error("netwerk")); };
    script.src = url.toString();
    document.body.append(script);
  });
}

// Aanmelden via de web-app. Geeft het antwoord terug, of null als het niet lukte.
async function meldAanViaWebApp(email) {
  if (!STEMMEN_URL) return null;
  try {
    const res = await fetch(STEMMEN_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ actie: "aanmelden", email }),
    });
    const antwoord = await res.json();
    return typeof antwoord.ok === "boolean" && (antwoord.ok || antwoord.reden) ? antwoord : null;
  } catch {
    return null;
  }
}

// Vertaal de foutmelding van Mailchimp naar een begrijpelijke zin.
function mailchimpFout(bericht = "") {
  const tekst = bericht.replace(/<[^>]*>/g, "").replace(/^\d+ - /, "").trim();
  console.warn("Mailchimp:", tekst);
  if (/too many|te veel/i.test(tekst))
    return "Je hebt je net al aangemeld. Kijk in je mailbox (ook bij spam) voor de bevestigingsmail.";
  if (/unsubscribed|compliance|permanently deleted|cannot be re-?imported|afgemeld/i.test(tekst))
    return "Dit mailadres is eerder afgemeld bij onze nieuwsbrief. Daardoor kunnen we je hier niet opnieuw aanmelden. Dat kan wel via woestegrond.org.";
  if (/email address|e-?mailadres|domain|fake|invalid|ongeldig/i.test(tekst))
    return "Mailchimp accepteert dit mailadres niet. Controleer het, of kies Overslaan.";
  return `Dat lukte niet${tekst ? ` (${tekst})` : ""}. Probeer het later nog eens, of kies Overslaan.`;
}

$("aanmeld-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = emailVeld.value.trim();
  if (!emailVeld.checkValidity() || !email) {
    toonMelding("Vul een geldig mailadres in, of kies Overslaan.", "fout");
    emailVeld.focus();
    return;
  }
  if (!MAILCHIMP_URL) {
    console.warn("MAILCHIMP_URL is nog niet ingevuld: het mailadres is niet verstuurd.");
    return naarOverzicht();
  }
  aanmeldKnop.disabled = true;
  toonMelding("Even geduld…", "");

  // Eerst via onze eigen web-app (Google Apps Script), die zonder captcha
  // aanmeldt bij Mailchimp. Lukt dat niet, dan de oude route hieronder.
  const viaWebApp = await meldAanViaWebApp(email);
  if (viaWebApp && viaWebApp.ok) {
    toonMelding(viaWebApp.status === "subscribed"
      ? "Je staat al op onze lijst. We houden je op de hoogte!"
      : "Gelukt! Je krijgt een mail om je aanmelding te bevestigen.", "gelukt");
    return setTimeout(naarOverzicht, 2500);
  }
  if (viaWebApp && (viaWebApp.reden === "ongeldig" || viaWebApp.reden === "afgemeld")) {
    toonMelding(viaWebApp.reden === "afgemeld"
      ? mailchimpFout("unsubscribed")
      : "Mailchimp accepteert dit mailadres niet. Controleer het, of kies Overslaan.", "fout");
    aanmeldKnop.disabled = false;
    return;
  }

  try {
    const antwoord = await meldAanBijMailchimp(email);
    const alIngeschreven = /already subscribed|al ingeschreven/i.test(antwoord.msg || "");
    if (antwoord.result === "success" || alIngeschreven) {
      toonMelding(alIngeschreven
        ? "Je staat al op onze lijst. We houden je op de hoogte!"
        : "Gelukt! Je krijgt een mail om je aanmelding te bevestigen.", "gelukt");
      setTimeout(naarOverzicht, 2500);
    } else if (/captcha/i.test(antwoord.msg || "")) {
      // Mailchimp wil eerst een 'ik ben geen robot'-controle. Die kan alleen op
      // het eigen formulier van Mailchimp: we sturen de speler daarheen, met
      // het mailadres al ingevuld.
      const formulier = new URL(MAILCHIMP_URL.replaceAll("&amp;", "&").replace("/post?", "?"));
      formulier.searchParams.set("EMAIL", email);
      mailchimpLink.href = formulier.toString();
      toonMelding("Bijna klaar! Rond je aanmelding af bij Mailchimp. Je mailadres staat daar al ingevuld.", "");
      aanmeldKnop.hidden = true;
      mailchimpLink.hidden = false;
    } else {
      toonMelding(mailchimpFout(antwoord.msg), "fout");
      aanmeldKnop.disabled = false;
    }
  } catch {
    toonMelding("Er ging iets mis met de verbinding. Probeer het nog eens, of kies Overslaan.", "fout");
    aanmeldKnop.disabled = false;
  }
});

$("overslaan-knop").addEventListener("click", naarOverzicht);
// Na de klik naar Mailchimp (nieuw tabblad) gaat de speler hier door naar het overzicht.
mailchimpLink.addEventListener("click", () => setTimeout(naarOverzicht, 500));
// Escape sluit de pop-up ook: dan gaat de speler naar het overzicht.
popup.addEventListener("cancel", (e) => { e.preventDefault(); naarOverzicht(); });

// --- Insluiten -------------------------------------------------------------
// Draait de game in een iframe, dan geven we de hoogte van de inhoud door aan
// de pagina eromheen. Die maakt de iframe dan precies zo hoog: geen schuifbalk.
if (window.self !== window.top) {
  let laatsteHoogte = 0;
  const meldHoogte = () => {
    let hoogte = document.documentElement.getBoundingClientRect().height;
    // Zorg dat ook een open pop-up er helemaal in past.
    if (popup.open) hoogte = Math.max(hoogte, popup.getBoundingClientRect().bottom + 16);
    hoogte = Math.ceil(hoogte);
    if (hoogte === laatsteHoogte) return;
    laatsteHoogte = hoogte;
    window.parent.postMessage({ type: "mooistevlag-hoogte", hoogte }, "*");
  };
  const waarnemer = new ResizeObserver(meldHoogte);
  waarnemer.observe(document.documentElement);
  waarnemer.observe(popup);
  window.addEventListener("load", meldHoogte);
}

// Past de speler het mailadres nog aan, dan eerst opnieuw op Aanmelden klikken.
emailVeld.addEventListener("input", () => {
  if (mailchimpLink.hidden) return;
  mailchimpLink.hidden = true;
  aanmeldKnop.hidden = false;
  melding.hidden = true;
});
