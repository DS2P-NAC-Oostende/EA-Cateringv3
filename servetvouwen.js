// =============================================================
// Servetvouwen - aanmelding bij het tools-menu
// -------------------------------------------------------------
// De bibliotheek zelf staat in servetvouwen.html, de vouwen in
// servetvouwen-data.js. Dit bestand zet alleen een regel in het
// tools-menu die naar die pagina gaat (zelfde opzet als bakkerijplanner.js).
// =============================================================
(function () {
    "use strict";
    if (!window.TOOLS || typeof window.TOOLS.voegToe !== "function") return;
    window.TOOLS.voegToe({
        id: "servetvouwen",
        orde: 25,
        label: { nl: "Servetvouwen", fr: "Pliage de serviettes", en: "Napkin folding" },
        icoon: '<path d="M12 21 L4 8 M12 21 L9 5 M12 21 L15 5 M12 21 L20 8"/>',
        open: () => { window.location.href = "servetvouwen.html"; }
    });
})();
