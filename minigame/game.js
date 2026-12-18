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
  if (deelnemers.length === 1) return toonUitslag(deelnemers[0]);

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
function toonUitslag(winnaar) {
  // Plaats 1 = winnaar; daarna de groepen in omgekeerde volgorde van afvallen.
  const groepen = [[winnaar], ...[...spel.afgevallen].reverse()];
  spel.uitslag = [];
  let plaats = 1;
  for (const groep of groepen) {
    const label = groep.length === 1 ? `${plaats}` : `${plaats}–${plaats + groep.length - 1}`;
    for (const v of groep) spel.uitslag.push({ plaats: label, vlag: VLAGGEN[v] });
    plaats += groep.length;
  }

  const lijst = $("ranglijst");
  lijst.replaceChildren(...spel.uitslag.map(({ plaats, vlag }) => {
    const li = document.createElement("li");
    const p = document.createElement("span");
    p.className = "plaats";
    p.textContent = plaats;
    const img = document.createElement("img");
    img.src = vlag.afbeelding;
    img.alt = "";
    const naam = document.createElement("span");
    naam.textContent = vlag.naam;
    li.append(p, img, naam);
    return li;
  }));

  $("uitslag-gemeente").textContent =
    spel.gemeente === NIET_BRABANT ? "Je woont niet in Brabant." : `Gemeente: ${spel.gemeente}`;
  wissel("uitslag-scherm");
}

// ---------- Schermen ----------
function wissel(id) {
  for (const s of document.querySelectorAll(".scherm")) s.hidden = s.id !== id;
}

$("gemeente-form").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!select.value) return;
  startSpel(select.value);
  wissel("spel-scherm");
});

$("opnieuw-knop").addEventListener("click", () => {
  select.value = "";
  startKnop.disabled = true;
  wissel("start-scherm");
});
