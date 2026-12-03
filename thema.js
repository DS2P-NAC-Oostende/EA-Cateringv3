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
    var laag = null;

    function maakSneeuw() {
        if (laag) return;
        if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const AANTAL = 45;
        laag = document.createElement("div");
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
    }
    function haalSneeuwWeg() {
        if (laag && laag.parentNode) laag.parentNode.removeChild(laag);
        laag = null;
    }

    // Thema aan/uit: onthouden in localStorage ("nac-thema" = "uit")
    function staatUit() {
        try { return localStorage.getItem("nac-thema") === "uit"; } catch (e) { return false; }
    }
    function pas(uit) {
        var css = document.getElementById("themaCss");
        if (css) css.disabled = uit;
        document.documentElement.classList.toggle("thema-uit", uit);
        // Sneeuw alleen op pagina's die thema.css laden (de index); op de andere pagina's niet
        if (css) { if (uit) haalSneeuwWeg(); else maakSneeuw(); }
        // Logo: bij thema uit het gewone embleem, bij thema aan het kerstembleem
        document.querySelectorAll(".merk-logo, .footer-logo").forEach(function (img) {
            img.setAttribute("src", uit ? "nac-logo-normaal.png" : "nac-logo.png");
        });
        var b = document.getElementById("themaBtn");
        if (b) { b.setAttribute("aria-pressed", uit ? "false" : "true"); b.classList.toggle("active", !uit); }
    }
    window.nacThemaWissel = function () {
        var uit = !staatUit();
        try { localStorage.setItem("nac-thema", uit ? "uit" : "aan"); } catch (e) {}
        pas(uit);
    };
    pas(staatUit());
    var b = document.getElementById("themaBtn");
    if (b) b.addEventListener("click", window.nacThemaWissel);
})();
