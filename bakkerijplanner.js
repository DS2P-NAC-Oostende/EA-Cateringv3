// =============================================================
// Bakkerijplanner - aanmelding bij het tools-menu
// -------------------------------------------------------------
// De planner zelf staat in bakkerijplanner.html (een losse pagina met
// alles erin, ook offline te gebruiken). Dit bestand zet alleen een regel
// in het tools-menu die naar die pagina gaat.
// =============================================================
(function () {
    "use strict";
    if (!window.TOOLS || typeof window.TOOLS.voegToe !== "function") return;
    window.TOOLS.voegToe({
        id: "bakkerijplanner",
        orde: 20,
        label: { nl: "Bakkerijplanner", fr: "Planning boulangerie", en: "Bakery planner" },
        icoon: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 4v16"/>',
        open: () => { window.location.href = "bakkerijplanner.html"; }
    });
})();
