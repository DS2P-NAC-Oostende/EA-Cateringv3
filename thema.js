// =============================================================
// Sneeuw - TIJDELIJK kerstthema (tot ca. 6 januari)
// -------------------------------------------------------------
// LEERMODUS - hoe werkt dit?
// Maakt een paar tientallen sneeuwvlokjes die langzaam naar beneden
// vallen. Ze liggen boven de achtergrond maar onder de knoppen en
// tekst, en vangen geen klikken op. Staat "minder beweging" aan op
// het toestel, dan valt er geen sneeuw.
// Na 6 januari: de regel <script src="kerst.js"> uit index.html halen
// en kerst.js verwijderen.
// =============================================================
(function () {
    "use strict";
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const AANTAL = 45;
    const laag = document.createElement("div");
    laag.className = "kerst-sneeuw";
    laag.setAttribute("aria-hidden", "true");
    document.body.appendChild(laag);

    for (let i = 0; i < AANTAL; i++) {
        const vlok = document.createElement("span");
        const grootte = 4 + Math.random() * 6;           // 4 tot 10 px
        vlok.style.left = (Math.random() * 100) + "%";
        vlok.style.width = vlok.style.height = grootte + "px";
        vlok.style.opacity = (0.5 + Math.random() * 0.5).toFixed(2);
        vlok.style.animationDuration = (9 + Math.random() * 12) + "s";   // traag vallen
        vlok.style.animationDelay = (-Math.random() * 20) + "s";         // niet allemaal tegelijk
        vlok.style.setProperty("--zwaai", ((Math.random() * 2 - 1) * 40).toFixed(0) + "px");
        laag.appendChild(vlok);
    }
})();
