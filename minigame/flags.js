// Lijst met vlaggen voor het toernooi.
// Elke vlag heeft een naam en een afbeelding (pad naar een bestand in deze map).
// TIJDELIJK: voorbeeldvlaggen, worden vervangen door de echte bestanden.
const VLAGGEN = (() => {
  const kleuren = [
    ["#c8102e", "#ffffff", "#1d4f91"], ["#2f6b3a", "#f2c200", "#c8102e"],
    ["#000000", "#d4001a", "#f2c200"], ["#1d4f91", "#ffffff", "#1d4f91"],
    ["#f28c28", "#ffffff", "#2f6b3a"], ["#6a1b9a", "#f2c200", "#6a1b9a"],
    ["#00838f", "#ffffff", "#c8102e"], ["#5d4037", "#ffe0b2", "#2e7d32"],
    ["#ad1457", "#ffffff", "#ad1457"], ["#37474f", "#ffeb3b", "#37474f"],
  ];
  return kleuren.map(([a, b, c], i) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200">` +
      `<rect width="300" height="67" fill="${a}"/><rect y="67" width="300" height="66" fill="${b}"/>` +
      `<rect y="133" width="300" height="67" fill="${c}"/></svg>`;
    return { naam: `Voorbeeldvlag ${i + 1}`, afbeelding: "data:image/svg+xml," + encodeURIComponent(svg) };
  });
})();
