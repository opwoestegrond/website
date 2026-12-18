/**
 * Mooiste Vlag van Brabant: stemmen opslaan in deze Google Sheet.
 *
 * Installeren (eenmalig):
 *  1. Open de spreadsheet > Extensies > Apps Script.
 *  2. Vervang alle code door deze code en sla op.
 *  3. Kies bovenaan de functie "instellen" en klik op Uitvoeren (geef toestemming).
 *  4. Implementeren > Nieuwe implementatie > type "Web-app",
 *     Uitvoeren als: "Ik", Wie heeft toegang: "Iedereen". Kopieer de web-app-URL.
 *
 * Aanmelden voor de nieuwsbrief (Mailchimp) loopt ook via deze web-app:
 *  5. Maak in Mailchimp een API-sleutel: profielfoto > Profile > Extras >
 *     API keys > Create A Key. Kopieer de sleutel (eindigt op "-us22").
 *  6. Hier in Apps Script: tandwiel (Projectinstellingen) > Scripteigenschappen >
 *     Scripteigenschap toevoegen. Eigenschap: MAILCHIMP_SLEUTEL, waarde: de sleutel.
 *  7. Kies bovenaan de functie "testMailchimp" en klik op Uitvoeren (geef de
 *     gevraagde toestemming). In het logboek zie je of de sleutel werkt.
 *  8. Implementeren > Implementaties beheren > potloodje > Versie: "Nieuwe
 *     versie" > Implementeren. De web-app-URL blijft hetzelfde.
 *  De sleutel staat zo alleen bij Google, nooit in de game zelf.
 *
 * Elk uitgespeeld spel wordt een regel op het tabblad "Stemmen". Het tabblad
 * "Uitslag" rekent per vlag uit hoe vaak hij op 1 eindigde en wat zijn
 * gemiddelde plaats is.
 */

const VLAGGEN = [
  "Alphen-Chaam",
  "Altena",
  "Asten",
  "Baarle-Nassau",
  "Bergeijk",
  "Bergen op Zoom",
  "Bernheze",
  "Best",
  "Bladel",
  "Boekel",
  "Boxtel",
  "Breda",
  "Cranendonck",
  "Deurne",
  "Dongen",
  "Drimmelen",
  "Eersel",
  "Eindhoven",
  "Etten-Leur",
  "Geertruidenberg",
  "Geldrop-Mierlo",
  "Gemert-Bakel",
  "Gilze en Rijen",
  "Goirle",
  "Halderberge",
  "Heeze-Leende",
  "Helmond",
  "Heusden",
  "Hilvarenbeek",
  "Laarbeek",
  "Land van Cuijk",
  "Loon op Zand",
  "Maashorst",
  "Meierijstad",
  "Moerdijk",
  "Nuenen, Gerwen en Nederwetten",
  "Oirschot",
  "Oisterwijk",
  "Oosterhout",
  "Oss",
  "Reusel-De Mierden",
  "Roosendaal",
  "Rucphen",
  "'s-Hertogenbosch",
  "Sint-Michielsgestel",
  "Someren",
  "Son en Breugel",
  "Steenbergen",
  "Tilburg",
  "Valkenswaard",
  "Veldhoven",
  "Vught",
  "Waalre",
  "Waalwijk",
  "Woensdrecht",
  "Zundert"
];
const NIET_BRABANT = "niet-brabant";
const TABBLAD_STEMMEN = "Stemmen";
const TABBLAD_UITSLAG = "Uitslag";
const MAILCHIMP_LIJST = "91f3229433"; // Audience-ID uit de aanmeldlink
const MAILCHIMP_TAG = "Mooiste Vlag van Brabant";
const VASTE_KOLOMMEN = ["Tijdstip", "Spel-ID", "Woonplaats", "Namen getoond", "Winnaar"];

/** Eenmalig uitvoeren: maakt de tabbladen met kopregels en formules. */
function instellen() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const stemmen = ss.getSheetByName(TABBLAD_STEMMEN) || ss.insertSheet(TABBLAD_STEMMEN);
  const kop = VASTE_KOLOMMEN.concat(VLAGGEN).map(celTekst);
  if (stemmen.getMaxColumns() < kop.length) {
    stemmen.insertColumnsAfter(stemmen.getMaxColumns(), kop.length - stemmen.getMaxColumns());
  }
  stemmen.getRange(1, 1, 1, kop.length).setValues([kop]).setFontWeight("bold");
  const laatsteKolom = kolomLetter(kop.length);
  stemmen.setFrozenRows(1);

  const uitslag = ss.getSheetByName(TABBLAD_UITSLAG) || ss.insertSheet(TABBLAD_UITSLAG);
  uitslag.clear();
  uitslag.getRange(1, 1, 1, 4)
    .setValues([["Vlag", "Keer op plaats 1", "Gemiddelde plaats (lager = mooier)", "Aantal stemmen"]])
    .setFontWeight("bold");
  const regels = VLAGGEN.map((naam, i) => {
    const r = i + 2;
    const kolom = `INDEX(${TABBLAD_STEMMEN}!$A$2:$${laatsteKolom},0,` +
      `MATCH($A${r},${TABBLAD_STEMMEN}!$A$1:$${laatsteKolom}$1,0))`;
    return [
      celTekst(naam),
      `=COUNTIF(${kolom},1)`,
      `=IFERROR(ROUND(AVERAGE(${kolom}),2),"")`,
      `=COUNT(${kolom})`,
    ];
  });
  uitslag.getRange(2, 1, regels.length, 4).setValues(regels);
  uitslag.setFrozenRows(1);
  uitslag.autoResizeColumns(1, 4);
}

/** De minigame stuurt hier na elk uitgespeeld spel de uitslag naartoe. */
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.actie === "aanmelden") return antwoord(aanmelden(data.email));
    const fout = controleer(data);
    if (fout) return antwoord({ ok: false, fout: fout });

    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      const blad = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TABBLAD_STEMMEN);
      if (!blad) return antwoord({ ok: false, fout: "Voer eerst de functie instellen uit." });

      // Dubbele inzending (zelfde spel-ID) negeren.
      const laatste = blad.getLastRow();
      if (laatste > 1) {
        const ids = blad.getRange(2, 2, laatste - 1, 1).getValues().map((r) => r[0]);
        if (ids.indexOf(data.spelId) !== -1) return antwoord({ ok: true, dubbel: true });
      }

      const plaatsen = {};
      data.uitslag.forEach((r) => { plaatsen[r.naam] = gemiddeldePlaats(r.plaats); });
      const regel = [
        new Date(),
        data.spelId,
        data.gemeente === NIET_BRABANT ? "Niet in Brabant" : celTekst(data.gemeente),
        data.namenGetoond ? "ja" : "nee",
        celTekst(data.uitslag[0].naam),
      ].concat(VLAGGEN.map((v) => plaatsen[v]));
      blad.appendRow(regel);
    } finally {
      lock.releaseLock();
    }
    return antwoord({ ok: true });
  } catch (err) {
    return antwoord({ ok: false, fout: String(err) });
  }
}

/** Om te testen of de web-app werkt: open de URL in je browser. */
function doGet() {
  return antwoord({ ok: true, bericht: "De stemmen-app werkt." });
}

/** Controleert of een inzending klopt; geeft een foutmelding of null. */
function controleer(data) {
  if (!data || typeof data !== "object") return "Geen gegevens";
  if (typeof data.spelId !== "string" || !/^[a-z0-9-]{8,64}$/i.test(data.spelId)) return "Ongeldig spel-ID";
  if (data.gemeente !== NIET_BRABANT && VLAGGEN.indexOf(data.gemeente) === -1) return "Onbekende woonplaats";
  if (!Array.isArray(data.uitslag) || data.uitslag.length !== VLAGGEN.length) return "Uitslag onvolledig";
  const gezien = {};
  for (const r of data.uitslag) {
    if (!r || VLAGGEN.indexOf(r.naam) === -1 || gezien[r.naam]) return "Ongeldige vlag in uitslag";
    gezien[r.naam] = true;
    if (gemiddeldePlaats(r.plaats) === null) return "Ongeldige plaats";
  }
  if (gemiddeldePlaats(data.uitslag[0].plaats) !== 1) return "Winnaar staat niet op 1";
  return null;
}

/** "1" -> 1, "3–4" -> 3,5 (gedeelde plaatsen krijgen het midden). */
function gemiddeldePlaats(label) {
  const m = String(label).match(/^(\d+)(?:[–-](\d+))?$/);
  if (!m) return null;
  const van = Number(m[1]);
  const tot = m[2] ? Number(m[2]) : van;
  if (van < 1 || tot < van || tot > VLAGGEN.length) return null;
  return (van + tot) / 2;
}

/** Sheets verbergt een apostrof aan het begin ('s-Hertogenbosch): dubbel zetten. */
function celTekst(tekst) {
  return String(tekst).charAt(0) === "'" ? "'" + tekst : tekst;
}

/** 1 -> A, 27 -> AA, 61 -> BI */
function kolomLetter(n) {
  let letters = "";
  while (n > 0) {
    const r = (n - 1) % 26;
    letters = String.fromCharCode(65 + r) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
}

function antwoord(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/**
 * Meldt een mailadres aan bij Mailchimp, met bevestigingsmail (status "pending").
 * Iemand die al op de lijst staat, blijft gewoon staan. Iemand die zich ooit
 * heeft afgemeld, melden we niet opnieuw aan (dat mag ook niet van Mailchimp).
 */
function aanmelden(email) {
  email = String(email || "").trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, reden: "ongeldig" };

  const sleutel = PropertiesService.getScriptProperties().getProperty("MAILCHIMP_SLEUTEL");
  if (!sleutel) return { ok: false, reden: "geen-sleutel" };

  // Hetzelfde adres niet vaker dan eens per 10 minuten naar Mailchimp sturen.
  const cache = CacheService.getScriptCache();
  const hash = md5(email);
  if (cache.get("mc-" + hash)) return { ok: true, status: "pending" };

  const basis = "https://" + sleutel.split("-").pop() + ".api.mailchimp.com/3.0/lists/" +
    MAILCHIMP_LIJST + "/members/" + hash;
  const opties = (methode, inhoud) => ({
    method: methode,
    contentType: "application/json",
    headers: { Authorization: "Basic " + Utilities.base64Encode("woestegrond:" + sleutel) },
    payload: JSON.stringify(inhoud),
    muteHttpExceptions: true,
  });

  const res = UrlFetchApp.fetch(basis, opties("put", { email_address: email, status_if_new: "pending" }));
  const body = JSON.parse(res.getContentText() || "{}");
  if (res.getResponseCode() >= 400) {
    const tekst = (body.title || "") + " " + (body.detail || "");
    if (/compliance|forgotten|unsubscribe/i.test(tekst)) return { ok: false, reden: "afgemeld" };
    if (res.getResponseCode() === 400 && /invalid resource|fake|looks/i.test(tekst)) return { ok: false, reden: "ongeldig" };
    console.error("Mailchimp: " + res.getResponseCode() + " " + tekst);
    return { ok: false, reden: "fout" };
  }
  if (body.status === "unsubscribed" || body.status === "cleaned") return { ok: false, reden: "afgemeld" };

  UrlFetchApp.fetch(basis + "/tags", opties("post", { tags: [{ name: MAILCHIMP_TAG, status: "active" }] }));
  cache.put("mc-" + hash, "1", 600);
  return { ok: true, status: body.status }; // "pending" of "subscribed"
}

function md5(tekst) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, tekst, Utilities.Charset.UTF_8)
    .map((b) => ("0" + (b & 0xff).toString(16)).slice(-2)).join("");
}

/**
 * Controleer de Mailchimp-koppeling: kies deze functie bovenaan en klik op
 * Uitvoeren. Er wordt niemand aangemeld; je ziet in het logboek of de sleutel
 * werkt en hoe je lijst heet.
 */
function testMailchimp() {
  const sleutel = PropertiesService.getScriptProperties().getProperty("MAILCHIMP_SLEUTEL");
  if (!sleutel) return console.log("Nog geen scripteigenschap MAILCHIMP_SLEUTEL ingesteld.");
  const res = UrlFetchApp.fetch(
    "https://" + sleutel.split("-").pop() + ".api.mailchimp.com/3.0/lists/" + MAILCHIMP_LIJST + "?fields=name,stats.member_count",
    { headers: { Authorization: "Basic " + Utilities.base64Encode("woestegrond:" + sleutel) }, muteHttpExceptions: true });
  const body = JSON.parse(res.getContentText() || "{}");
  if (res.getResponseCode() === 200) console.log("Het werkt! Lijst: " + body.name + " (" + body.stats.member_count + " leden).");
  else console.log("Dat lukte niet: " + res.getResponseCode() + " " + (body.title || "") + " " + (body.detail || ""));
}
