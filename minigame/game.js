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

const select = document.getElementById("gemeente");
const startKnop = document.getElementById("start-knop");
const form = document.getElementById("gemeente-form");

// Dropdown vullen
for (const naam of GEMEENTEN) {
  select.add(new Option(naam, naam));
}
const scheiding = new Option("──────────", "");
scheiding.disabled = true;
select.add(scheiding);
select.add(new Option("Ik woon niet in Brabant", NIET_BRABANT));

select.addEventListener("change", () => {
  startKnop.disabled = !select.value;
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const gemeente = select.value;
  if (!gemeente) return;

  document.getElementById("start-scherm").hidden = true;
  document.getElementById("spel-scherm").hidden = false;
  document.getElementById("welkom").textContent =
    gemeente === NIET_BRABANT
      ? "Welkom! Je woont niet in Brabant."
      : `Welkom, speler uit ${gemeente}!`;

  // TODO: minigame starten met de gekozen gemeente
});
