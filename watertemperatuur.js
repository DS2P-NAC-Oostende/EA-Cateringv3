// =============================================================
// Watertemperatuur-tool - EA Catering v3
// -------------------------------------------------------------
// LEERMODUS - wat doet dit bestand?
// Rekent uit hoe warm (of koud) het water voor het deeg moet zijn, zodat
// het deeg de gewenste temperatuur krijgt. De formule komt uit het
// bakkerijboek:
//
//   TW = 2 x TD - 2 x W - TB
//   TW = watertemperatuur, TD = gewenste deegtemperatuur,
//   W  = wrijvingstemperatuur (opwarming door het draaien, standaard 8 °C),
//   TB = bloemtemperatuur.
//
// Voorbeeld uit het boek: deeg 25 °C, bloem 20 °C, wrijving 8 °C
//   2 x 25 - 2 x 8 - 20 = 14 °C.
//
// De tool meldt zich aan bij het tools-menu (tools.js) en gebruikt de
// opmaak van de omrekentool (omrekenen.css).
// =============================================================
(function () {
    "use strict";
    const OPSLAG = "eac-v3-wt-";
    const TEKST = {
        nl: { label: "Watertemperatuur", titel: "Watertemperatuur deeg", sluit: "Sluiten",
              deeg: "Gewenste deegtemperatuur (°C)", bloem: "Bloemtemperatuur (°C)", wrijving: "Wrijvingstemperatuur (°C)",
              uitkomst: "Water moet zijn", formule: "Formule: TW = 2 × TD − 2 × W − TB",
              noot: "De wrijvingstemperatuur is de opwarming door het draaien van het deeg; het boek rekent met 8 °C. Meet de bloemtemperatuur vlak voor het kneden.",
              vul: "Vul alle drie de temperaturen in.",
              ijs: "Onder 0 °C kan niet: gebruik ijswater of ijs en/of een koudere bloem.",
              koud: "Erg koud water: gebruik ijswater of ijs.", heet: "Boven 40 °C doodt het water de gist: gebruik koeler water." },
        fr: { label: "Température de l'eau", titel: "Température de l'eau", sluit: "Fermer",
              deeg: "Température de pâte souhaitée (°C)", bloem: "Température de la farine (°C)", wrijving: "Température de friction (°C)",
              uitkomst: "L'eau doit être à", formule: "Formule : TE = 2 × TP − 2 × F − TF",
              noot: "La température de friction est l'échauffement dû au pétrissage ; le livre compte 8 °C. Mesurez la farine juste avant de pétrir.",
              vul: "Indiquez les trois températures.",
              ijs: "Sous 0 °C impossible : utilisez de l'eau glacée ou de la glace, ou une farine plus froide.",
              koud: "Eau très froide : utilisez de l'eau glacée ou de la glace.", heet: "Au-dessus de 40 °C l'eau tue la levure : utilisez de l'eau plus fraîche." },
        en: { label: "Water temperature", titel: "Dough water temperature", sluit: "Close",
              deeg: "Desired dough temperature (°C)", bloem: "Flour temperature (°C)", wrijving: "Friction temperature (°C)",
              uitkomst: "Water should be", formule: "Formula: TW = 2 × TD − 2 × F − TF",
              noot: "Friction temperature is the warming caused by mixing; the book uses 8 °C. Measure the flour just before mixing.",
              vul: "Enter all three temperatures.",
              ijs: "Below 0 °C is not possible: use ice water or ice and/or colder flour.",
              koud: "Very cold water: use ice water or ice.", heet: "Above 40 °C the water kills the yeast: use cooler water." }
    };
    const taalNu = () => { let t = "nl"; try { t = localStorage.getItem("nac-lang") || "nl"; } catch (e) {} return TEKST[t] ? t : "nl"; };
    const T = () => TEKST[taalNu()];
    const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const getalUit = (id) => parseFloat(String(document.getElementById(id).value).replace(/\s/g, "").replace(",", "."));

    const overlay = document.createElement("div");
    overlay.className = "om-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "wtTitel");
    overlay.innerHTML = `
    <div class="om-paneel">
        <div class="om-kop">
            <h2 id="wtTitel"></h2>
            <button type="button" class="om-sluit" id="wtSluit"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
        </div>
        <div class="om-blok">
            <label class="om-label" for="wtDeeg" id="wtLabDeeg"></label>
            <input class="om-getal" id="wtDeeg" type="text" inputmode="decimal" autocomplete="off" value="25">
            <label class="om-label" for="wtBloem" id="wtLabBloem"></label>
            <input class="om-getal" id="wtBloem" type="text" inputmode="decimal" autocomplete="off" value="20">
            <label class="om-label" for="wtWrijving" id="wtLabWrijving"></label>
            <input class="om-getal" id="wtWrijving" type="text" inputmode="decimal" autocomplete="off" value="8">
            <div class="om-uitkomst" id="wtUit"></div>
            <div class="om-noot" id="wtNoot"></div>
        </div>
    </div>`;
    document.body.appendChild(overlay);
    const $ = (id) => document.getElementById(id);

    function reken() {
        const t = T();
        const td = getalUit("wtDeeg"), tb = getalUit("wtBloem"), w = getalUit("wtWrijving");
        if (![td, tb, w].every(isFinite)) { $("wtUit").innerHTML = `<p class="om-vraag">${esc(t.vul)}</p>`; return; }
        const tw = 2 * td - 2 * w - tb;
        const r = Math.round(tw * 10) / 10;
        const tekst = r.toLocaleString(taalNu() === "en" ? "en-GB" : "nl-BE", { maximumFractionDigits: 1 });
        const waarsch = r < 0 ? t.ijs : (r < 4 ? t.koud : (r > 40 ? t.heet : ""));
        $("wtUit").innerHTML =
            `<div class="om-regel om-hoofd"><span class="om-regel-naam">${esc(t.uitkomst)}</span><span class="om-regel-waarde">${tekst} °C</span></div>` +
            `<div class="om-regel"><span class="om-regel-naam">${esc(t.formule)}</span><span class="om-regel-waarde"></span></div>` +
            (waarsch ? `<p class="om-vraag">${esc(waarsch)}</p>` : "");
        try { localStorage.setItem(OPSLAG + "w", $("wtWrijving").value); } catch (e) {}
    }
    function zetTeksten() {
        const t = T();
        $("wtTitel").textContent = t.titel;
        $("wtSluit").setAttribute("aria-label", t.sluit);
        $("wtLabDeeg").textContent = t.deeg;
        $("wtLabBloem").textContent = t.bloem;
        $("wtLabWrijving").textContent = t.wrijving;
        $("wtNoot").textContent = t.noot;
        reken();
    }
    let open = false;
    function openPaneel() {
        open = true; overlay.hidden = false;
        document.body.classList.add("om-open");
        requestAnimationFrame(() => overlay.classList.add("open"));
        zetTeksten();
        setTimeout(() => $("wtBloem").focus({ preventScroll: true }), 150);
    }
    function sluit() {
        open = false; overlay.classList.remove("open"); document.body.classList.remove("om-open");
        setTimeout(() => { if (!open) overlay.hidden = true; }, 220);
    }
    overlay.hidden = true;
    $("wtSluit").addEventListener("click", sluit);
    overlay.addEventListener("click", (e) => { if (e.target === overlay) sluit(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && open) sluit(); });
    ["wtDeeg", "wtBloem", "wtWrijving"].forEach((id) => { $(id).addEventListener("input", reken); $(id).addEventListener("change", reken); });
    document.querySelectorAll(".lang-btn").forEach((b) => b.addEventListener("click", () => setTimeout(() => { if (open) zetTeksten(); }, 0)));
    try { const w = localStorage.getItem(OPSLAG + "w"); if (w) $("wtWrijving").value = w; } catch (e) {}

    if (window.TOOLS && typeof window.TOOLS.voegToe === "function") {
        window.TOOLS.voegToe({
            id: "watertemperatuur", orde: 20,
            label: { nl: TEKST.nl.label, fr: TEKST.fr.label, en: TEKST.en.label },
            icoon: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
            open: openPaneel
        });
    }
})();
