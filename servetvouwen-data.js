// =============================================================
// Servetvouwen - de vouwen, hun stappen en tekeningen
// -------------------------------------------------------------
// LEERMODUS - wat staat hier?
//   window.SERVETVOUWEN is de lijst met vouwen. Elke vouw heeft:
//   - id        kort, kleine letters (komt in het adres: servetvouwen.html#id)
//   - niveau    "basis" of "gevorderd";  minuten: een getal
//   - video     YouTube-link van jullie eigen opname, of "" als er nog geen is.
//               Vul je hier een link in, dan verschijnt er vanzelf een videoknop.
//   - teksten   via t("Nederlands", "Français", "English")
//   - stappen   titel, tekst en een tekening (beeld)
//   - resultaat de tekening van het eindresultaat
//
// HOE EEN STAPTEKENING WERKT (vak van 240 x 180, x naar rechts, y naar onder)
//   basis:   de delen die blijven liggen       [["stof", "x,y x,y ..."], ...]
//   flappen: de delen die je omvouwt           [{ van: "...", naar: "..." }]
//            van  = waar het deel nu ligt
//            naar = waar het na het vouwen ligt (zelfde aantal punten!)
//            De pagina laat het deel van "van" naar "naar" klappen, kleurt het
//            goud zodra het om is, en toont "naar" vooraf als gestippeld vak.
//            t: [begin, eind] als deel van de animatie (0 tot 1), voor
//            twee vouwen na elkaar in één stap.
//   lijnen:  vouwlijnen [[x1,y1,x2,y2]];  pijlen: [[x1,y1,x2,y2,bocht]]
//   om:      true = symbool "omdraaien";  nrs: [[x,y,nummer]]
//   onder / boven: extra tekening onder of boven de rest
// =============================================================

(function () {
    "use strict";

    const t = (nl, fr, en) => ({ nl, fr, en });
    const DUUR = 5;                                   // seconden per animatie (zelfde als de pagina)
    window.SV_DUUR = DUUR;

    // ---------- Hulpjes voor animaties binnen extra tekeningen ----------
    // Laat iets binnenschuiven en verschijnen tijdens de vouwbeweging.
    const inSchuiven = (inhoud, dx, dy, a, b) => {
        a = a === undefined ? 0.2 : a; b = b === undefined ? 0.55 : b;
        return `<g>${inhoud}` +
            `<animateTransform attributeName="transform" type="translate" values="${dx} ${dy};${dx} ${dy};0 0;0 0" keyTimes="0;${a};${b};1" dur="${DUUR}s" repeatCount="indefinite"/>` +
            `<animate attributeName="opacity" values="0;0;1;1" keyTimes="0;${a};${b};1" dur="${DUUR}s" repeatCount="indefinite"/></g>`;
    };

    // ---------- Bouwstenen voor de eindresultaten ----------
    const schaduw = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="rgba(11,21,48,.18)" filter="url(#sv-zacht)"/>`;
    const bordZij = () => schaduw(120, 156, 98, 14) +
        `<ellipse cx="120" cy="150" rx="98" ry="20" fill="url(#sv-g-bord)" class="sv-rand-zacht"/>` +
        `<ellipse cx="120" cy="148" rx="66" ry="12" fill="none" class="sv-bord-lijn"/>`;
    const bordTop = (cx, cy, r) => schaduw(cx + 3, cy + 5, r, r * 0.95) +
        `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#sv-g-bord)" class="sv-rand-zacht"/>` +
        `<circle cx="${cx}" cy="${cy}" r="${(r * 0.68).toFixed(1)}" fill="none" class="sv-bord-lijn"/>`;
    const vork = (x, y, l, hoek) => `<g transform="translate(${x} ${y}) rotate(${hoek || 0})">` +
        `<path d="M-5 -16v14M-1.7 -16v14M1.7 -16v14M5 -16v14" class="sv-tanden"/>` +
        `<path d="M-6.2 -3 h12.4 v5 q0 9 -4 12 h-4.4 q-4 -3 -4 -12z" fill="url(#sv-g-metaal)" class="sv-rand-dun"/>` +
        `<rect x="-3" y="13" width="6" height="${l - 13}" rx="3" fill="url(#sv-g-metaal)" class="sv-rand-dun"/></g>`;
    const mes = (x, y, l, hoek) => `<g transform="translate(${x} ${y}) rotate(${hoek || 0})">` +
        `<path d="M-3 ${l * 0.48} V2 Q-3 -2 1 -2 Q5 2 4.5 14 L3.5 ${l * 0.48} Z" fill="url(#sv-g-metaal)" class="sv-rand-dun"/>` +
        `<rect x="-3.8" y="${l * 0.48}" width="7.6" height="${l * 0.52}" rx="3.5" fill="#3a465f" class="sv-rand-dun"/></g>`;
    // Groeiende vorm (voor blaadjes en pluimen). Zonder animatie staat hij meteen in de eindvorm.
    const groei = (van, naar, a, b, extra) =>
        `<path d="${naar}" ${extra || ""}><animate attributeName="d" values="${van};${van};${naar};${naar}" keyTimes="0;${a};${b};1" dur="${DUUR}s" repeatCount="indefinite"/></path>`;
    // Blaadje van de waterlelie, gedraaid rond het midden (120,90)
    const blad = (hoek, a, b, klein) => `<g transform="rotate(${hoek} 120 90)">` + (klein
        ? groei("M112 70 Q120 66 128 70 Z", "M104 72 Q120 24 136 72 Z", a, b, 'fill="#ead9b0" class="sv-rand"')
        : groei("M106 58 Q120 54 134 58 Z", "M96 60 Q120 0 144 60 Z", a, b, 'fill="#ead9b0" class="sv-rand"')) + `</g>`;
    // Pluim van de paradijsvogel: groeit vanuit het lijf omhoog
    const pluim = (px, py, a, b) => groei(`M86 98 L${92} 96 L98 100 Z`, `M86 100 Q${px - 6} ${py + 30} ${px} ${py} Q${px + 10} ${py + 34} 100 102 Z`, a, b, 'fill="#ead9b0" class="sv-rand"');
    const svg = (...delen) => `<svg viewBox="0 0 240 180" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${delen.join("")}</svg>`;

    // ---------- Stappen die bij meerdere vouwen terugkomen ----------
    const DUBBEL_OMHOOG = {
        titel: t("Dubbel vouwen", "Plier en deux", "Fold in half"),
        tekst: t("Leg het servet plat neer, mooie kant onder. Vouw de onderrand omhoog tot op de bovenrand.",
            "Posez la serviette à plat, beau côté dessous. Amenez le bord du bas sur le bord du haut.",
            "Lay the napkin flat, good side down. Fold the bottom edge up onto the top edge."),
        beeld: {
            basis: [["stof", "50,20 190,20 190,90 50,90"]],
            flappen: [{ van: "50,90 190,90 190,160 50,160", naar: "50,90 190,90 190,20 50,20" }],
            lijnen: [[50, 90, 190, 90]], pijlen: [[205, 150, 205, 30, -18]]
        }
    };
    const DUBBEL_OMLAAG = {
        titel: t("Dubbel vouwen", "Plier en deux", "Fold in half"),
        tekst: t("Leg het servet plat neer, mooie kant onder. Vouw de bovenrand naar beneden tot op de onderrand. De gesloten vouw ligt nu boven.",
            "Posez la serviette à plat, beau côté dessous. Amenez le bord du haut sur le bord du bas. Le pli fermé est en haut.",
            "Lay the napkin flat, good side down. Fold the top edge down onto the bottom edge. The closed fold is now at the top."),
        beeld: {
            basis: [["stof", "50,90 190,90 190,160 50,160"]],
            flappen: [{ van: "50,20 190,20 190,90 50,90", naar: "50,160 190,160 190,90 50,90" }],
            lijnen: [[50, 90, 190, 90]], pijlen: [[205, 30, 205, 150, 18]]
        }
    };
    const NOG_DUBBEL = {
        titel: t("Nog eens dubbel", "Encore en deux", "Fold in half again"),
        tekst: t("Vouw de linkerhelft naar rechts, rand op rand. Je hebt nu een vierkant van een kwart, met vier losse hoeken rechtsboven.",
            "Rabattez la moitié gauche vers la droite, bord sur bord. Vous avez un carré quatre fois plus petit, avec les coins libres en haut à droite.",
            "Fold the left half over to the right, edge on edge. You now have a quarter-size square, with the loose corners at the top right."),
        beeld: {
            basis: [["stof", "120,55 190,55 190,125 120,125"]],
            flappen: [{ van: "50,55 120,55 120,125 50,125", naar: "190,55 120,55 120,125 190,125" }],
            lijnen: [[120, 55, 120, 125]], pijlen: [[62, 40, 178, 40, -22]]
        }
    };
    const RUIT_DRIEHOEK = {
        titel: t("Driehoek vouwen", "Plier en triangle", "Fold a triangle"),
        tekst: t("Leg het servet als ruit, met een punt naar je toe. Vouw die onderste punt omhoog tot op de bovenste punt. De vouw ligt nu onderaan, de punt wijst omhoog.",
            "Posez la serviette en losange, une pointe vers vous. Relevez cette pointe jusque sur la pointe du haut. Le pli est en bas, la pointe vers le haut.",
            "Lay the napkin as a diamond, one point towards you. Fold that bottom point up onto the top point. The fold is now at the bottom, the point faces up."),
        beeld: {
            basis: [["stof", "45,90 120,15 195,90"]],
            flappen: [{ van: "45,90 120,165 195,90", naar: "45,90 120,15 195,90" }],
            lijnen: [[45, 90, 195, 90]], pijlen: [[216, 150, 216, 36, -14]]
        }
    };

    // ---------- De vouwen ----------
    window.SERVETVOUWEN = [
        {
            id: "rechthoek", niveau: "basis", minuten: 1, video: "",
            naam: t("Klassieke rechthoek", "Rectangle classique", "Classic oblong"),
            kort: t("De snelste vouw voor dagelijks gebruik: plat naast het bord, met de vork erop.",
                "Le pliage le plus rapide au quotidien : à plat à côté de l'assiette, fourchette dessus.",
                "The quickest everyday fold: flat beside the plate, with the fork on top."),
            benodigd: t("Elk servet, stof of papier", "Toute serviette, tissu ou papier", "Any napkin, cloth or paper"),
            stappen: [
                DUBBEL_OMHOOG,
                NOG_DUBBEL,
                {
                    titel: t("In drieën vouwen", "Plier en trois", "Fold in thirds"),
                    tekst: t("Draai het vierkant zo dat de losse hoeken boven liggen. Vouw eerst de linkerkant een derde naar binnen (1), daarna de rechterkant er overheen (2).",
                        "Tournez le carré, coins libres en haut. Rabattez d'abord le côté gauche d'un tiers (1), puis le côté droit par-dessus (2).",
                        "Turn the square so the loose corners are at the top. First fold the left third in (1), then the right third over it (2)."),
                    beeld: {
                        basis: [["stof", "108.3,55 131.7,55 131.7,125 108.3,125"]],
                        flappen: [
                            { van: "85,55 108.3,55 108.3,125 85,125", naar: "131.7,55 108.3,55 108.3,125 131.7,125", t: [0.12, 0.38] },
                            { van: "131.7,55 155,55 155,125 131.7,125", naar: "108.3,55 131.7,55 131.7,125 108.3,125", t: [0.5, 0.76] }
                        ],
                        lijnen: [[108.3, 55, 108.3, 125], [131.7, 55, 131.7, 125]],
                        pijlen: [[90, 42, 126, 42, -12], [150, 140, 114, 140, -12]], nrs: [[78, 42, 1], [162, 140, 2]]
                    }
                },
                {
                    titel: t("Klaarleggen", "Dresser", "Set the table"),
                    tekst: t("Leg de strook links van het bord, met de open rand naar het bord toe. Leg de vork erop, het mes rechts van het bord.",
                        "Posez la bande à gauche de l'assiette, côté ouvert vers l'assiette. Fourchette dessus, couteau à droite de l'assiette.",
                        "Place the strip to the left of the plate, open edge towards the plate. Fork on top, knife to the right of the plate."),
                    beeld: null
                }
            ],
            tip: t("Strijk elke vouw met de hand glad; scherpe vouwen ogen meteen verzorgd.",
                "Lissez chaque pli à la main : des plis nets font tout de suite soigné.",
                "Smooth every fold by hand; crisp folds look neat straight away."),
            resultaat: svg(bordTop(150, 90, 56), schaduw(64, 95, 26, 64),
                `<rect x="38" y="26" width="48" height="128" rx="2" fill="url(#sv-g-stof)" class="sv-rand"/>`,
                `<path d="M54 26 V154 M70 26 V154" class="sv-plooi"/>`,
                vork(62, 50, 96, 0), mes(222, 40, 104, 0))
        },
        {
            id: "driehoek", niveau: "basis", minuten: 1, video: "",
            naam: t("Driehoek", "Triangle", "Triangle"),
            kort: t("Eenvoudig en strak op het bord. Ideaal als je veel tafels snel moet dekken.",
                "Simple et net sur l'assiette. Idéal pour dresser beaucoup de tables vite.",
                "Simple and tidy on the plate. Ideal when you need to set many tables quickly."),
            benodigd: t("Vierkant servet, stof of papier", "Serviette carrée, tissu ou papier", "Square napkin, cloth or paper"),
            stappen: [
                {
                    titel: t("Diagonaal vouwen", "Plier en diagonale", "Fold diagonally"),
                    tekst: t("Leg het servet plat, mooie kant onder. Vouw de hoek linksonder schuin omhoog tot op de hoek rechtsboven.",
                        "Serviette à plat, beau côté dessous. Amenez le coin en bas à gauche en biais sur le coin en haut à droite.",
                        "Napkin flat, good side down. Fold the bottom-left corner diagonally up onto the top-right corner."),
                    beeld: {
                        basis: [["stof", "50,20 190,20 190,160"]],
                        flappen: [{ van: "50,20 50,160 190,160", naar: "50,20 190,20 190,160" }],
                        lijnen: [[50, 20, 190, 160]], pijlen: [[40, 168, 200, 12, 30]]
                    }
                },
                {
                    titel: t("Punt op punt", "Pointe sur pointe", "Point to point"),
                    tekst: t("Vouw de driehoek nog eens dubbel: breng de punt linksboven naar de punt rechtsonder.",
                        "Pliez encore le triangle en deux : amenez la pointe en haut à gauche sur la pointe en bas à droite.",
                        "Fold the triangle in half again: bring the top-left point down to the bottom-right point."),
                    beeld: {
                        basis: [["stof", "190,20 120,90 190,160"]],
                        flappen: [{ van: "50,20 190,20 120,90", naar: "190,160 190,20 120,90" }],
                        lijnen: [[190, 20, 120, 90]], pijlen: [[44, 34, 176, 166, -34]]
                    }
                },
                {
                    titel: t("Op het bord leggen", "Poser sur l'assiette", "Place on the plate"),
                    tekst: t("Leg de driehoek midden op het bord. De lange zijde wijst naar de gast, de punt van de gast af.",
                        "Posez le triangle au centre de l'assiette. Le grand côté vers l'invité, la pointe à l'opposé.",
                        "Place the triangle in the centre of the plate. Long side towards the guest, point away."),
                    beeld: null
                }
            ],
            tip: t("Leg alle driehoeken dezelfde kant op; aan een lange tafel valt dat direct op.",
                "Orientez tous les triangles dans le même sens ; sur une longue table, cela se voit tout de suite.",
                "Point all triangles the same way; on a long table it shows immediately."),
            resultaat: svg(bordTop(120, 88, 80), schaduw(122, 104, 56, 22),
                `<polygon points="62,124 178,124 120,52" fill="url(#sv-g-stof)" class="sv-rand"/>`,
                `<polygon points="120,52 120,124 178,124" fill="url(#sv-g-stof2)" class="sv-rand"/>`,
                `<path d="M74 118 L120 62" class="sv-plooi"/>`)
        },
        {
            id: "bestekrol", niveau: "basis", minuten: 2, video: "",
            naam: t("Bestekrol", "Rouleau à couverts", "Cutlery roll"),
            kort: t("Mes en vork opgerold in het servet. Handig voor buffet, terras en grote groepen.",
                "Couteau et fourchette roulés dans la serviette. Pratique pour buffet, terrasse et grands groupes.",
                "Knife and fork rolled up in the napkin. Handy for buffets, terraces and large groups."),
            benodigd: t("Servet van minstens 40 × 40 cm, mes en vork", "Serviette d'au moins 40 × 40 cm, couteau et fourchette", "Napkin of at least 40 × 40 cm, knife and fork"),
            stappen: [
                {
                    titel: t("Onderste punt omhoog", "Relever la pointe du bas", "Fold the bottom point up"),
                    tekst: t("Leg het servet als ruit, met een punt naar je toe. Vouw die punt ongeveer een kwart omhoog.",
                        "Posez la serviette en losange, une pointe vers vous. Relevez cette pointe d'environ un quart.",
                        "Lay the napkin as a diamond, one point towards you. Fold that point up by about a quarter."),
                    beeld: {
                        basis: [["stof", "120,15 195,90 160,125 80,125 45,90"]],
                        flappen: [{ van: "80,125 160,125 120,165", naar: "80,125 160,125 120,85" }],
                        lijnen: [[80, 125, 160, 125]], pijlen: [[178, 160, 150, 100, 14]]
                    }
                },
                {
                    titel: t("Bestek neerleggen", "Poser les couverts", "Lay the cutlery"),
                    tekst: t("Leg mes en vork samen net rechts van het midden, met de handvatten op de omgevouwen rand.",
                        "Posez couteau et fourchette ensemble juste à droite du milieu, manches sur le bord replié.",
                        "Lay the knife and fork together just right of the middle, handles on the folded edge."),
                    beeld: {
                        basis: [["stof", "120,15 195,90 160,125 80,125 45,90"], ["stof", "80,125 160,125 120,85"]],
                        flappen: [],
                        boven: inSchuiven(vork(112, 50, 78, 0) + mes(128, 44, 86, 0), 0, -40)
                    }
                },
                {
                    titel: t("Linkerkant over het bestek", "Côté gauche sur les couverts", "Left side over the cutlery"),
                    tekst: t("Vouw de linkerpunt strak over het bestek heen, tot net voorbij het mes.",
                        "Rabattez la pointe gauche bien serrée par-dessus les couverts, jusqu'un peu après le couteau.",
                        "Fold the left point tightly over the cutlery, to just past the knife."),
                    beeld: {
                        basis: [["stof", "100,35 120,15 195,90 160,125 100,125"], ["stof", "100,125 160,125 120,85 100,105"]],
                        onder: "",
                        flappen: [{ van: "100,35 45,90 80,125 100,125", naar: "100,35 155,90 120,125 100,125" }],
                        boven: "",
                        extra: vork(112, 50, 78, 0) + mes(128, 44, 86, 0),
                        lijnen: [[100, 35, 100, 125]], pijlen: [[40, 70, 150, 70, -26]]
                    }
                },
                {
                    titel: t("Strak oprollen", "Rouler serré", "Roll up tightly"),
                    tekst: t("Rol het servet met het bestek erin strak op naar rechts, helemaal tot aan de punt.",
                        "Roulez la serviette avec les couverts bien serrée vers la droite, jusqu'à la pointe.",
                        "Roll the napkin with the cutlery tightly to the right, all the way to the point."),
                    beeld: {
                        basis: [],
                        flappen: [
                            { van: "100,35 120,15 195,90 160,125 100,125", naar: "176,35 176,71 195,90 176,109 176,125", kleur: "stof" },
                            { van: "96,30 114,30 114,130 96,130", naar: "170,30 188,30 188,130 170,130", kleur: "rol" }
                        ],
                        pijlen: [[110, 152, 196, 152, 12]]
                    }
                },
                {
                    titel: t("Neerleggen", "Poser", "Place it"),
                    tekst: t("Leg de rol met de naad naar onder op tafel, links van het bord of erop.",
                        "Posez le rouleau couture en dessous, à gauche de l'assiette ou dessus.",
                        "Place the roll seam-side down, to the left of the plate or on it."),
                    beeld: null
                }
            ],
            tip: t("Rol strak en houd het bestek recht: dan schuift er niets uit als je de rol oppakt.",
                "Roulez serré et gardez les couverts bien droits : rien ne glisse quand on prend le rouleau.",
                "Roll tightly and keep the cutlery straight so nothing slides out when the roll is picked up."),
            resultaat: svg(bordTop(160, 92, 56), schaduw(72, 100, 22, 66),
                `<g transform="rotate(-10 70 92)">` + vork(62, 34, 30, 0) + mes(78, 24, 40, 0) +
                `<rect x="50" y="36" width="40" height="118" rx="14" fill="url(#sv-g-rol)" class="sv-rand"/>` +
                `<path d="M50 70 L90 92 M50 104 L90 126" class="sv-plooi"/></g>`)
        },
        {
            id: "bestekzakje", niveau: "basis", minuten: 2, video: "",
            naam: t("Bestekzakje", "Pochette à couverts", "Cutlery pocket"),
            kort: t("Een plat zakje met een schuine opening waar het bestek in steekt.",
                "Une pochette plate avec une ouverture en biais où l'on glisse les couverts.",
                "A flat pocket with a diagonal opening that holds the cutlery."),
            benodigd: t("Servet van minstens 40 × 40 cm, bestek", "Serviette d'au moins 40 × 40 cm, couverts", "Napkin of at least 40 × 40 cm, cutlery"),
            stappen: [
                DUBBEL_OMHOOG,
                NOG_DUBBEL,
                {
                    titel: t("Bovenste laag schuin", "Couche du dessus en biais", "Top layer diagonally"),
                    tekst: t("Leg het vierkant met de losse hoeken rechtsboven. Pak alléén de bovenste laag en vouw die hoek schuin naar de hoek linksonder.",
                        "Placez le carré, coins libres en haut à droite. Prenez seulement la couche du dessus et rabattez ce coin en biais vers le coin en bas à gauche.",
                        "Place the square with the loose corners at the top right. Take only the top layer and fold that corner diagonally to the bottom-left corner."),
                    beeld: {
                        basis: [["stof", "60,30 180,30 180,150 60,150"]],
                        onder: `<path d="M180 30 L186 24 L186 144 L180 150 M180 30 L186 24 L66 24 L60 30" class="sv-laag"/>`,
                        flappen: [{ van: "60,30 180,30 180,150", naar: "60,30 60,150 180,150" }],
                        lijnen: [[60, 30, 180, 150]], pijlen: [[200, 44, 76, 168, -30]]
                    }
                },
                {
                    titel: t("Omdraaien", "Retourner", "Turn over"),
                    tekst: t("Draai het hele servet om, van links naar rechts. De schuine vouw ligt nu onder.",
                        "Retournez toute la serviette, de gauche à droite. Le pli en biais est maintenant dessous.",
                        "Turn the whole napkin over, left to right. The diagonal fold is now underneath."),
                    beeld: {
                        basis: [],
                        flappen: [{ van: "60,30 180,30 180,150 60,150", naar: "180,30 60,30 60,150 180,150", kleur: "om", t: [0.2, 0.6] }],
                        om: true
                    }
                },
                {
                    titel: t("Zijkanten naar het midden", "Côtés vers le centre", "Sides to the centre"),
                    tekst: t("Vouw de linkerkant een derde naar binnen (1), daarna de rechterkant er overheen (2). Je krijgt een smalle rechthoek.",
                        "Rabattez le côté gauche d'un tiers (1), puis le côté droit par-dessus (2). Vous obtenez un rectangle étroit.",
                        "Fold the left third in (1), then the right third over it (2). You get a narrow rectangle."),
                    beeld: {
                        basis: [["stof", "100,30 140,30 140,150 100,150"]],
                        flappen: [
                            { van: "60,30 100,30 100,150 60,150", naar: "140,30 100,30 100,150 140,150", t: [0.12, 0.38] },
                            { van: "140,30 180,30 180,150 140,150", naar: "100,30 140,30 140,150 100,150", t: [0.5, 0.76] }
                        ],
                        lijnen: [[100, 30, 100, 150], [140, 30, 140, 150]],
                        pijlen: [[66, 18, 128, 18, -12], [174, 162, 112, 162, -12]], nrs: [[54, 18, 1], [186, 162, 2]]
                    }
                },
                {
                    titel: t("Terugdraaien en vullen", "Retourner et garnir", "Turn back and fill"),
                    tekst: t("Draai het zakje weer om. Aan de voorkant zit nu een schuine opening: steek daar mes en vork in.",
                        "Retournez la pochette. Devant, il y a maintenant une ouverture en biais : glissez-y couteau et fourchette.",
                        "Turn the pocket back over. The front now has a diagonal opening: slide the knife and fork into it."),
                    beeld: null
                }
            ],
            tip: t("Vouw de zijkanten precies even breed, dan ligt de schuine opening netjes in het midden.",
                "Rabattez les côtés exactement de la même largeur pour que l'ouverture soit bien centrée.",
                "Fold the sides exactly the same width so the diagonal opening sits neatly in the middle."),
            resultaat: svg(schaduw(124, 104, 40, 64),
                `<rect x="86" y="38" width="70" height="124" rx="2" fill="url(#sv-g-stof2)" class="sv-rand"/>`,
                vork(108, 30, 104, -4), mes(132, 20, 112, 3),
                `<polygon points="86,96 156,60 156,162 86,162" fill="url(#sv-g-stof)" class="sv-rand"/>`,
                `<path d="M86 100 L156 64" class="sv-plooi"/>`)
        },
        {
            id: "ring", niveau: "basis", minuten: 1, video: "",
            naam: t("Rol met servetring", "Rouleau avec rond", "Roll with napkin ring"),
            kort: t("Opgerold en vastgezet met een ring. Snel en mooi voor grote aantallen.",
                "Roulée et tenue par un rond. Rapide et joli pour de grands nombres.",
                "Rolled up and held with a ring. Quick and attractive for large numbers."),
            benodigd: t("Servet en een servetring", "Serviette et rond de serviette", "Napkin and a napkin ring"),
            stappen: [
                DUBBEL_OMHOOG,
                NOG_DUBBEL,
                {
                    titel: t("Strak oprollen", "Rouler serré", "Roll up tightly"),
                    tekst: t("Rol het vierkant vanaf de onderrand strak op naar boven, tot je een stevige rol hebt.",
                        "Roulez le carré bien serré du bas vers le haut, jusqu'à obtenir un rouleau ferme.",
                        "Roll the square up tightly from the bottom edge until you have a firm roll."),
                    beeld: {
                        basis: [],
                        flappen: [
                            { van: "60,30 180,30 180,150 60,150", naar: "60,30 180,30 180,40 60,40", kleur: "stof" },
                            { van: "56,142 184,142 184,158 56,158", naar: "56,24 184,24 184,40 56,40", kleur: "rol" }
                        ],
                        pijlen: [[200, 150, 200, 36, -16]]
                    }
                },
                {
                    titel: t("Ring erom", "Passer le rond", "Add the ring"),
                    tekst: t("Schuif de servetring over de rol tot precies in het midden.",
                        "Glissez le rond sur le rouleau, exactement au milieu.",
                        "Slide the napkin ring over the roll to exactly the middle."),
                    beeld: {
                        basis: [],
                        onder: `<rect x="36" y="72" width="168" height="36" rx="18" fill="url(#sv-g-rol)" class="sv-rand"/>` +
                            `<rect x="110" y="64" width="20" height="52" rx="7" class="sv-doel"/>`,
                        flappen: [],
                        boven: inSchuiven(`<rect x="110" y="64" width="20" height="52" rx="7" fill="url(#sv-g-goud)" class="sv-rand"/>`, -90, 0),
                        pijlen: [[40, 46, 112, 46, -14]]
                    }
                },
                {
                    titel: t("Op het bord", "Sur l'assiette", "On the plate"),
                    tekst: t("Leg de rol op het bord met de naad naar onder.",
                        "Posez le rouleau sur l'assiette, couture en dessous.",
                        "Place the roll on the plate, seam-side down."),
                    beeld: null
                }
            ],
            tip: t("Een ring die te ruim zit, schuift weg. Rol dan iets dikker op.",
                "Un rond trop large glisse : roulez alors un peu plus épais.",
                "A ring that is too loose slips; roll a little thicker in that case."),
            resultaat: svg(bordTop(120, 88, 80), schaduw(122, 100, 80, 16),
                `<rect x="40" y="70" width="160" height="36" rx="18" fill="url(#sv-g-rol)" class="sv-rand"/>`,
                `<path d="M58 70 Q66 88 58 106 M182 70 Q174 88 182 106" class="sv-plooi"/>`,
                `<rect x="108" y="62" width="24" height="52" rx="8" fill="url(#sv-g-goud)" class="sv-rand"/>`,
                `<path d="M114 68 V108" stroke="#fff6dd" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>`)
        },
        {
            id: "kaars", niveau: "basis", minuten: 2, video: "",
            naam: t("Kaars", "Bougie", "Candle"),
            kort: t("Een hoge, smalle vouw die rechtop staat. Geeft hoogte aan de tafel.",
                "Un pliage haut et étroit qui tient debout. Donne de la hauteur à la table.",
                "A tall, slim fold that stands upright. Adds height to the table."),
            benodigd: t("Vierkant servet van stof, niet te dun", "Serviette carrée en tissu, pas trop fine", "Square cloth napkin, not too thin"),
            stappen: [
                RUIT_DRIEHOEK,
                {
                    titel: t("Rand omvouwen", "Replier le bord", "Fold up a cuff"),
                    tekst: t("Vouw de lange onderrand ongeveer 3 cm omhoog. Dat wordt straks de voet van de kaars.",
                        "Repliez le grand bord du bas d'environ 3 cm. Ce sera le pied de la bougie.",
                        "Fold the long bottom edge up by about 3 cm. This becomes the base of the candle."),
                    beeld: {
                        basis: [["stof", "55,135 185,135 120,70"]],
                        flappen: [{ van: "40,150 200,150 185,135 55,135", naar: "40,120 200,120 185,135 55,135" }],
                        lijnen: [[55, 135, 185, 135]], pijlen: [[222, 160, 222, 112, -10]]
                    }
                },
                {
                    titel: t("Omdraaien", "Retourner", "Turn over"),
                    tekst: t("Draai het servet om, van links naar rechts. De omgevouwen rand zit nu achter.",
                        "Retournez la serviette, de gauche à droite. Le bord replié est maintenant derrière.",
                        "Turn the napkin over, left to right. The cuff is now at the back."),
                    beeld: {
                        basis: [],
                        flappen: [{ van: "55,135 185,135 200,120 170,120 120,70 70,120 40,120", naar: "185,135 55,135 40,120 70,120 120,70 170,120 200,120", kleur: "om", t: [0.2, 0.6] }],
                        om: true
                    }
                },
                {
                    titel: t("Strak oprollen", "Rouler serré", "Roll tightly"),
                    tekst: t("Begin links en rol het servet strak op naar rechts. Houd de onderrand steeds gelijk, dan wordt de kaars recht.",
                        "Commencez à gauche et roulez bien serré vers la droite. Gardez le bas bien aligné : la bougie sera droite.",
                        "Start at the left and roll the napkin tightly to the right. Keep the bottom edge level so the candle stands straight."),
                    beeld: {
                        basis: [],
                        flappen: [
                            { van: "55,135 185,135 200,120 170,120 120,70 70,120 40,120", naar: "176,135 185,135 200,120 176,120 176,112 176,120 176,120", kleur: "stof", t: [0.15, 0.7] },
                            { van: "36,112 52,112 52,138 36,138", naar: "166,64 184,64 184,140 166,140", kleur: "rol", t: [0.15, 0.7] }
                        ],
                        pijlen: [[50, 158, 190, 158, 12]]
                    }
                },
                {
                    titel: t("Vastzetten en rechtzetten", "Fixer et dresser", "Tuck and stand up"),
                    tekst: t("Stop het laatste puntje in de rand onderaan, zodat de rol niet openspringt. Zet de kaars rechtop op het bord.",
                        "Glissez la dernière pointe dans le bord du bas pour que le rouleau tienne. Posez la bougie debout sur l'assiette.",
                        "Tuck the last point into the cuff so the roll stays closed. Stand the candle upright on the plate."),
                    beeld: null
                }
            ],
            tip: t("Rol strakker dan je denkt: een losse rol zakt in elkaar zodra je hem rechtop zet.",
                "Roulez plus serré que vous ne le pensez : un rouleau lâche s'affaisse dès qu'on le dresse.",
                "Roll tighter than you think: a loose roll collapses as soon as you stand it up."),
            resultaat: svg(bordZij(), schaduw(126, 148, 30, 6),
                `<rect x="100" y="38" width="40" height="110" rx="7" fill="url(#sv-g-rol)" class="sv-rand"/>`,
                `<path d="M100 66 L140 52 M100 92 L140 78 M100 118 L140 104" class="sv-plooi"/>`,
                `<rect x="97" y="128" width="46" height="20" rx="4" fill="url(#sv-g-stof2)" class="sv-rand"/>`,
                `<path d="M136 40 L154 12 L126 38 Z" fill="url(#sv-g-stof)" class="sv-rand"/>`)
        },
        {
            id: "piramide", niveau: "basis", minuten: 2, video: "",
            naam: t("Piramide", "Pyramide", "Pyramid"),
            kort: t("Een stevige piramide die rechtop op het bord staat.",
                "Une pyramide stable qui tient debout sur l'assiette.",
                "A sturdy pyramid that stands upright on the plate."),
            benodigd: t("Vierkant servet van stof, liefst licht gesteven", "Serviette carrée en tissu, de préférence légèrement amidonnée", "Square cloth napkin, preferably lightly starched"),
            stappen: [
                RUIT_DRIEHOEK,
                {
                    titel: t("Hoeken naar de top", "Coins vers le sommet", "Corners to the top"),
                    tekst: t("Vouw de linkerhoek omhoog tot op de bovenste punt, daarna de rechterhoek. Je krijgt een vierkant dat op zijn punt staat.",
                        "Relevez le coin gauche jusqu'à la pointe du haut, puis le coin droit. Vous obtenez un carré posé sur sa pointe.",
                        "Fold the left corner up to the top point, then the right corner. You get a square standing on its point."),
                    beeld: {
                        basis: [["stof", "120,60 160,100 120,140 80,100"]],
                        flappen: [
                            { van: "40,140 120,140 80,100", naar: "120,60 120,140 80,100", t: [0.12, 0.38] },
                            { van: "200,140 120,140 160,100", naar: "120,60 120,140 160,100", t: [0.5, 0.76] }
                        ],
                        lijnen: [[120, 140, 80, 100], [120, 140, 160, 100]],
                        pijlen: [[30, 130, 100, 50, 22], [210, 130, 140, 50, -22]], nrs: [[26, 146, 1], [214, 146, 2]]
                    }
                },
                {
                    titel: t("Omdraaien", "Retourner", "Turn over"),
                    tekst: t("Draai het servet om, van links naar rechts.", "Retournez la serviette, de gauche à droite.", "Turn the napkin over, left to right."),
                    beeld: {
                        basis: [],
                        flappen: [{ van: "120,60 160,100 120,140 80,100", naar: "120,60 80,100 120,140 160,100", kleur: "om", t: [0.2, 0.6] }],
                        om: true
                    }
                },
                {
                    titel: t("Punt op punt", "Pointe sur pointe", "Point to point"),
                    tekst: t("Vouw de onderste punt omhoog tot op de bovenste punt. Je hebt weer een driehoek.",
                        "Relevez la pointe du bas jusque sur la pointe du haut. Vous retrouvez un triangle.",
                        "Fold the bottom point up onto the top point. You have a triangle again."),
                    beeld: {
                        basis: [["stof", "80,100 160,100 120,60"]],
                        flappen: [{ van: "80,100 160,100 120,140", naar: "80,100 160,100 120,60" }],
                        lijnen: [[80, 100, 160, 100]], pijlen: [[176, 140, 176, 64, -14]]
                    }
                },
                {
                    titel: t("Rechtzetten", "Dresser", "Stand it up"),
                    tekst: t("Pak de driehoek in het midden van de lange zijde op en vouw hem licht dubbel langs de middenlijn. Zet hem rechtop: de piramide staat op twee voeten.",
                        "Prenez le triangle au milieu du grand côté et pliez-le légèrement en deux le long de la ligne centrale. Posez-le debout : la pyramide tient sur deux pieds.",
                        "Pick the triangle up at the middle of the long side and fold it slightly in half along the centre line. Stand it up: the pyramid rests on two feet."),
                    beeld: null
                }
            ],
            tip: t("Druk de middenvouw goed aan, dan blijft de piramide de hele avond staan.",
                "Marquez bien le pli central : la pyramide tiendra toute la soirée.",
                "Press the centre fold firmly and the pyramid will stay up all evening."),
            resultaat: svg(bordZij(), schaduw(122, 146, 60, 7),
                `<polygon points="120,28 62,146 120,134" fill="url(#sv-g-stof)" class="sv-rand"/>`,
                `<polygon points="120,28 120,134 178,146" fill="url(#sv-g-stof2)" class="sv-rand"/>`,
                `<path d="M120 28 L92 140 M120 28 L150 141" class="sv-plooi"/>`)
        },
        {
            id: "waaier-glas", niveau: "basis", minuten: 2, video: "",
            naam: t("Waaier in het glas", "Éventail dans le verre", "Fan in a glass"),
            kort: t("Een geplooide waaier die uit het glas komt. Feestelijk en snel.",
                "Un éventail plissé qui sort du verre. Festif et rapide.",
                "A pleated fan rising out of the glass. Festive and quick."),
            benodigd: t("Servet en een glas (wijn- of waterglas)", "Serviette et un verre (à vin ou à eau)", "Napkin and a glass (wine or water)"),
            stappen: [
                DUBBEL_OMHOOG,
                {
                    titel: t("Harmonica plooien", "Plisser en accordéon", "Pleat like a concertina"),
                    tekst: t("Begin links en plooi de rechthoek heen en weer, in plooien van 2 à 3 cm, tot je rechts bent. Druk alles samen tot een smalle strook.",
                        "Commencez à gauche et plissez le rectangle en va-et-vient, plis de 2 à 3 cm, jusqu'à droite. Serrez le tout en une bande étroite.",
                        "Start at the left and pleat the rectangle back and forth in 2 to 3 cm pleats until you reach the right. Press it all into a narrow strip."),
                    beeld: {
                        basis: [],
                        onder: `<rect x="50" y="55" width="140" height="70" class="sv-doel-vlak"/>`,
                        flappen: [
                            { van: "50,55 190,55 190,125 50,125", naar: "108,55 132,55 132,125 108,125", kleur: "stof", t: [0.15, 0.6] },
                            { vorm: "lijn", van: "50,148 67.5,138 85,148 102.5,138 120,148 137.5,138 155,148 172.5,138 190,148", naar: "108,148 111,138 114,148 117,138 120,148 123,138 126,148 129,138 132,148", t: [0.15, 0.6] }
                        ]
                    }
                },
                {
                    titel: t("Dubbel vouwen", "Plier en deux", "Fold in half"),
                    tekst: t("Houd de plooien samen en vouw de strook in het midden dubbel.",
                        "Tenez les plis serrés et pliez la bande en deux au milieu.",
                        "Hold the pleats together and fold the strip in half in the middle."),
                    beeld: {
                        basis: [["stof", "100,20 140,20 140,90 100,90"]],
                        onder: "",
                        flappen: [{ van: "100,90 140,90 140,160 100,160", naar: "100,90 140,90 140,20 100,20" }],
                        boven: [30, 40, 50, 60, 70, 80].map((y) => `<path d="M100 ${y} H140" class="sv-plooi"/>`).join(""),
                        lijnen: [[88, 90, 152, 90]], pijlen: [[160, 150, 160, 30, -18]]
                    }
                },
                {
                    titel: t("In het glas", "Dans le verre", "Into the glass"),
                    tekst: t("Zet de vouw onderaan in het glas en spreid de plooien bovenaan uit tot een waaier.",
                        "Placez le pli en bas dans le verre et écartez les plis en haut en éventail.",
                        "Put the folded end into the glass and spread the pleats at the top into a fan."),
                    beeld: null
                }
            ],
            tip: t("Gebruik een glas met een smalle opening; dan blijft de waaier mooi bij elkaar.",
                "Choisissez un verre à ouverture étroite : l'éventail reste bien groupé.",
                "Use a glass with a narrow opening so the fan stays nicely together."),
            resultaat: svg(schaduw(122, 166, 34, 5),
                `<g transform="translate(120 106)">${[-52, -39, -26, -13, 0, 13, 26, 39, 52].map((a, i) => `<rect x="-7" y="-90" width="14" height="90" rx="4" fill="url(#${i % 2 ? "sv-g-stof2" : "sv-g-stof"})" class="sv-rand-dun" transform="rotate(${a})"/>`).join("")}</g>`,
                `<path d="M88 96 L152 96 L144 134 Q120 146 96 134 Z" fill="url(#sv-g-glas)" class="sv-glasrand"/>`,
                `<path d="M98 102 L102 128" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`,
                `<path d="M120 142 V160" class="sv-glasrand" stroke-width="4"/><ellipse cx="120" cy="163" rx="22" ry="4" fill="url(#sv-g-glas)" class="sv-glasrand"/>`)
        },
        {
            id: "waaier", niveau: "gevorderd", minuten: 3, video: "",
            naam: t("Staande waaier", "Éventail debout", "Standing fan"),
            kort: t("De klassieke waaier die op het bord op een eigen voetje staat.",
                "L'éventail classique qui tient debout sur l'assiette grâce à son pied.",
                "The classic fan that stands on its own little foot on the plate."),
            benodigd: t("Vierkant servet van stof, licht gesteven", "Serviette carrée en tissu, légèrement amidonnée", "Square cloth napkin, lightly starched"),
            stappen: [
                DUBBEL_OMLAAG,
                {
                    titel: t("Twee derde plooien", "Plisser les deux tiers", "Pleat two thirds"),
                    tekst: t("Begin aan de linker korte kant en plooi heen en weer, in plooien van 2,5 cm. Stop na ongeveer twee derde: het laatste derde blijft plat.",
                        "Commencez au petit côté gauche et plissez en va-et-vient, plis de 2,5 cm. Arrêtez-vous aux deux tiers : le dernier tiers reste à plat.",
                        "Start at the short left side and pleat back and forth in 2.5 cm pleats. Stop after about two thirds: the last third stays flat."),
                    beeld: {
                        basis: [["stof", "143,55 190,55 190,125 143,125"]],
                        onder: `<rect x="50" y="55" width="93" height="70" class="sv-doel-vlak"/>`,
                        flappen: [
                            { van: "50,55 143,55 143,125 50,125", naar: "121,55 143,55 143,125 121,125", kleur: "stof", t: [0.15, 0.6] },
                            { vorm: "lijn", van: "50,148 65.5,138 81,148 96.5,138 112,148 127.5,138 143,148", naar: "121,148 124.7,138 128.3,148 132,138 135.7,148 139.3,138 143,148", t: [0.15, 0.6] }
                        ],
                        boven: `<path d="M146 150 H190" class="sv-maat"/>`
                    }
                },
                {
                    titel: t("In de lengte dubbel", "Plier en deux dans la longueur", "Fold in half lengthwise"),
                    tekst: t("Vouw het geheel in de lengte dubbel, zo dat de plooien aan de buitenkant blijven.",
                        "Pliez le tout en deux dans la longueur, de façon à garder les plis à l'extérieur.",
                        "Fold the whole thing in half lengthwise so the pleats stay on the outside."),
                    beeld: {
                        basis: [["stof", "60,40 160,40 160,90 60,90"]],
                        flappen: [{ van: "60,90 160,90 160,140 60,140", naar: "60,90 160,90 160,40 60,40" }],
                        boven: [50, 60, 70, 80].map((y) => `<path d="M60 ${y} H90" class="sv-plooi"/>`).join("") + `<path d="M90 40 V90" class="sv-plooi"/>`,
                        lijnen: [[48, 90, 172, 90]], pijlen: [[182, 140, 182, 40, -16]]
                    }
                },
                {
                    titel: t("Voetje vouwen", "Former le pied", "Make the foot"),
                    tekst: t("Vouw het platte deel schuin naar beneden, zodat het onder de plooien uitsteekt. Dat is het voetje waar de waaier op leunt.",
                        "Rabattez la partie plate en biais vers le bas, pour qu'elle dépasse sous les plis. C'est le pied sur lequel l'éventail s'appuie.",
                        "Fold the flat part diagonally down so it sticks out below the pleats. That is the foot the fan leans on."),
                    beeld: {
                        basis: [["stof", "60,40 90,40 90,90 60,90"], ["stof", "90,40 160,90 90,90"]],
                        flappen: [{ van: "90,40 160,40 160,90", naar: "90,40 112.7,106.2 160,90" }],
                        boven: [50, 60, 70, 80].map((y) => `<path d="M60 ${y} H90" class="sv-plooi"/>`).join(""),
                        lijnen: [[90, 40, 160, 90]], pijlen: [[176, 34, 128, 122, 26]]
                    }
                },
                {
                    titel: t("Rechtzetten", "Dresser", "Stand it up"),
                    tekst: t("Zet de waaier op het voetje en laat los. De plooien vallen vanzelf open.",
                        "Posez l'éventail sur son pied et lâchez : les plis s'ouvrent tout seuls.",
                        "Stand the fan on its foot and let go. The pleats open by themselves."),
                    beeld: null
                }
            ],
            tip: t("Blijft hij niet staan? Maak de plooien iets smaller en druk het voetje steviger aan.",
                "Il ne tient pas debout ? Faites des plis un peu plus étroits et appuyez mieux sur le pied.",
                "Won't stay up? Make the pleats a little narrower and press the foot more firmly."),
            resultaat: svg(bordZij(), schaduw(122, 146, 54, 6),
                `<g transform="translate(118 142)">${[-78, -66, -54, -42, -30, -18, -6, 6].map((a, i) => `<rect x="-6" y="-96" width="12" height="96" rx="4" fill="url(#${i % 2 ? "sv-g-stof2" : "sv-g-stof"})" class="sv-rand-dun" transform="rotate(${a})"/>`).join("")}</g>`,
                `<polygon points="118,142 170,144 128,76" fill="url(#sv-g-stof2)" class="sv-rand"/>`)
        },
        {
            id: "bisschopsmuts", niveau: "gevorderd", minuten: 4, video: "",
            naam: t("Bisschopsmuts", "Mitre", "Bishop's hat"),
            kort: t("Dé klassieker van het restaurant: een hoge muts die rond op het bord staat.",
                "LE classique du restaurant : une haute mitre qui se tient en rond sur l'assiette.",
                "The restaurant classic: a tall hat that stands in a round shape on the plate."),
            benodigd: t("Vierkant servet van stof, gesteven (papier is te slap)", "Serviette carrée en tissu, amidonnée (le papier est trop mou)", "Square cloth napkin, starched (paper is too limp)"),
            stappen: [
                DUBBEL_OMLAAG,
                {
                    titel: t("Twee hoeken schuin", "Deux coins en biais", "Two corners diagonally"),
                    tekst: t("Vouw de hoek rechtsboven naar het midden van de onderrand (1). Vouw daarna de hoek linksonder naar het midden van de bovenrand (2). Je krijgt een scheve rechthoek.",
                        "Amenez le coin en haut à droite au milieu du bord du bas (1). Puis le coin en bas à gauche au milieu du bord du haut (2). Vous obtenez un parallélogramme.",
                        "Fold the top-right corner to the middle of the bottom edge (1). Then fold the bottom-left corner to the middle of the top edge (2). You get a slanted rectangle."),
                    beeld: {
                        basis: [["stof", "50,55 120,55 190,125 120,125"]],
                        flappen: [
                            { van: "120,55 190,55 190,125", naar: "120,55 120,125 190,125", t: [0.12, 0.38] },
                            { van: "50,125 50,55 120,125", naar: "120,55 50,55 120,125", t: [0.5, 0.76] }
                        ],
                        lijnen: [[120, 55, 190, 125], [50, 55, 120, 125]],
                        pijlen: [[200, 46, 132, 140, -26], [40, 134, 108, 40, -26]], nrs: [[212, 46, 1], [28, 134, 2]]
                    }
                },
                {
                    titel: t("Omdraaien", "Retourner", "Turn over"),
                    tekst: t("Draai het servet om, van links naar rechts. Houd de lange kanten horizontaal.",
                        "Retournez la serviette, de gauche à droite, en gardant les grands côtés à l'horizontale.",
                        "Turn the napkin over, left to right, keeping the long edges horizontal."),
                    beeld: {
                        basis: [],
                        flappen: [{ van: "50,55 120,55 190,125 120,125", naar: "190,55 120,55 50,125 120,125", kleur: "om", t: [0.2, 0.6] }],
                        om: true
                    }
                },
                {
                    titel: t("Onderrand omhoog", "Relever le bas", "Bottom edge up"),
                    tekst: t("Vouw de onderrand omhoog tot op de bovenrand. Het driehoekje dat aan de achterkant links zit, vouw je níet mee: dat blijft naar beneden hangen.",
                        "Relevez le bord du bas jusqu'au bord du haut. Le petit triangle à l'arrière à gauche ne suit pas : il reste pendant vers le bas.",
                        "Fold the bottom edge up onto the top edge. Do NOT fold the little triangle at the back on the left: it stays hanging down."),
                    beeld: {
                        basis: [["stof", "120,55 190,55 155,90 85,90"], ["stof", "85,90 120,90 120,125 50,125"]],
                        flappen: [{ van: "85,90 155,90 120,125 50,125", naar: "85,90 155,90 120,55 50,55" }],
                        lijnen: [[85, 90, 155, 90]], pijlen: [[166, 128, 166, 60, -16]]
                    }
                },
                {
                    titel: t("Rechterkant in de zak", "Côté droit dans la poche", "Right side into the pocket"),
                    tekst: t("Draai om. Vouw de rechterkant naar links en stop de punt helemaal in de zak (de open rand) van de linkerkant.",
                        "Retournez. Rabattez le côté droit vers la gauche et glissez la pointe bien au fond de la poche (le bord ouvert) du côté gauche.",
                        "Turn over. Fold the right side to the left and tuck its point all the way into the pocket (the open edge) of the left side."),
                    beeld: {
                        basis: [["stof", "50,55 120,55 120,90 85,90"]],
                        flappen: [{ van: "120,55 190,55 155,90 190,125 120,125", naar: "120,55 50,55 85,90 50,125 120,125" }],
                        lijnen: [[120, 50, 120, 130]], pijlen: [[190, 148, 56, 148, -18]], om: true
                    }
                },
                {
                    titel: t("Linkerkant in de zak", "Côté gauche dans la poche", "Left side into the pocket"),
                    tekst: t("Draai weer om. Aan deze kant steekt nog één punt uit: stop die ook diep in de zak (de open rand). De muts is nu rond gesloten.",
                        "Retournez à nouveau. De ce côté, une pointe dépasse encore : glissez-la aussi bien au fond de la poche (le bord ouvert). La mitre est fermée en rond.",
                        "Turn over again. One point still sticks out on this side: tuck it deep into the pocket (the open edge) as well. The hat is now closed in a round."),
                    beeld: {
                        basis: [["stof", "120,55 190,55 155,90 155,125 120,125"]],
                        flappen: [{ van: "155,90 190,125 155,125", naar: "155,90 120,125 155,125", achter: true, t: [0.2, 0.6] }],
                        lijnen: [[155, 84, 155, 130]], pijlen: [[196, 136, 132, 140, -14]], om: true
                    }
                },
                {
                    titel: t("Rond opzetten", "Ouvrir en rond", "Open into a round"),
                    tekst: t("Zet de muts rechtop. Duw de binnenkant met je vingers rond, tot hij vanzelf blijft staan.",
                        "Posez la mitre debout. Arrondissez l'intérieur avec les doigts jusqu'à ce qu'elle tienne seule.",
                        "Stand the hat up. Push the inside round with your fingers until it stands by itself."),
                    beeld: null
                }
            ],
            tip: t("Oefen eerst met één servet. Lukt de laatste stap niet, controleer dan of de twee schuine hoeken in stap 2 precies op het midden liggen.",
                "Entraînez-vous d'abord avec une serviette. Si la dernière étape coince, vérifiez que les deux coins de l'étape 2 tombent bien au milieu.",
                "Practise with one napkin first. If the last step won't work, check that the two corners in step 2 land exactly on the middle."),
            resultaat: svg(bordZij(), schaduw(122, 148, 70, 8),
                `<path d="M128 148 L128 80 L160 36 L188 76 L188 140 Q160 154 128 148Z" fill="url(#sv-g-stof2)" class="sv-rand"/>`,
                `<path d="M52 146 L52 86 L100 20 L150 86 L150 148 Q100 160 52 146Z" fill="url(#sv-g-stof)" class="sv-rand"/>`,
                `<path d="M100 20 L100 154 M52 86 L100 122 L150 86" class="sv-plooi"/>`)
        },
        {
            id: "roos", niveau: "gevorderd", minuten: 3, video: "",
            naam: t("Roos", "Rose", "Rose"),
            kort: t("Een opgerolde roos met twee blaadjes. Mooi voor een feestelijk diner.",
                "Une rose roulée avec deux feuilles. Belle pour un dîner de fête.",
                "A rolled rose with two leaves. Lovely for a festive dinner."),
            benodigd: t("Vierkant servet van zachte stof, liefst met een kleur", "Serviette carrée en tissu souple, de préférence colorée", "Square napkin of soft fabric, ideally coloured"),
            stappen: [
                RUIT_DRIEHOEK,
                {
                    titel: t("Oprollen tot onder de punt", "Rouler jusque sous la pointe", "Roll up to below the point"),
                    tekst: t("Rol vanaf de lange onderrand strak op naar boven. Stop ongeveer 5 cm onder de punt: die punt blijft vrij.",
                        "Roulez serré à partir du grand bord du bas vers le haut. Arrêtez-vous à environ 5 cm sous la pointe : elle reste libre.",
                        "Roll up tightly from the long bottom edge. Stop about 5 cm below the point: that point stays free."),
                    beeld: {
                        basis: [],
                        onder: `<path d="M85 105 H155" class="sv-lijn"/>`,
                        flappen: [
                            { van: "40,150 200,150 120,70", naar: "85,105 155,105 120,70", kleur: "stof", t: [0.15, 0.6] },
                            { van: "38,142 202,142 202,158 38,158", naar: "38,98 202,98 202,114 38,114", kleur: "rol", t: [0.15, 0.6] }
                        ],
                        pijlen: [[214, 156, 214, 100, -12]]
                    }
                },
                {
                    titel: t("Spiraal draaien", "Enrouler en spirale", "Coil into a spiral"),
                    tekst: t("Begin aan één uiteinde en draai de rol als een slakkenhuis in elkaar. De vrije punt blijft daarbij onderaan.",
                        "Commencez à un bout et enroulez le boudin sur lui-même comme une coquille d'escargot. La pointe libre reste en dessous.",
                        "Start at one end and coil the roll around itself like a snail shell. The free point stays underneath."),
                    beeld: {
                        basis: [],
                        flappen: [
                            { van: "95,95 145,95 120,70", naar: "146,98 190,98 168,76", kleur: "stof", t: [0.15, 0.7] },
                            { van: "30,95 210,95 210,115 30,115", naar: "168,95 210,95 210,115 168,115", kleur: "rol", t: [0.15, 0.7] }
                        ],
                        boven: `<circle cx="168" cy="105" r="4" fill="url(#sv-g-rol)" class="sv-rand"><animate attributeName="r" values="4;4;26;26" keyTimes="0;0.15;0.7;1" dur="${DUUR}s" repeatCount="indefinite"/></circle>` +
                            `<path d="M168 105 m-4 0 a4 4 0 1 1 8 0 a8 8 0 1 1 -16 0 a12 12 0 1 1 24 0 a16 16 0 1 1 -32 0" class="sv-plooi"><animate attributeName="opacity" values="0;0;1;1" keyTimes="0;0.4;0.7;1" dur="${DUUR}s" repeatCount="indefinite"/></path>`,
                        pijlen: [[40, 130, 150, 130, 14]]
                    }
                },
                {
                    titel: t("Blaadjes uittrekken", "Sortir les feuilles", "Pull out the leaves"),
                    tekst: t("Stop het losse uiteinde onder de roos. Draai de roos om en trek de twee punten opzij als blaadjes.",
                        "Rentrez le bout libre sous la rose. Retournez-la et tirez les deux pointes sur les côtés pour faire les feuilles.",
                        "Tuck the loose end under the rose. Turn the rose over and pull the two points out to the sides as leaves."),
                    beeld: null
                }
            ],
            tip: t("Houd de spiraal tijdens het draaien plat op tafel; zo valt hij niet uit elkaar.",
                "Gardez la spirale à plat sur la table en l'enroulant : elle ne se défait pas.",
                "Keep the spiral flat on the table while coiling so it doesn't come apart."),
            resultaat: svg(bordTop(120, 90, 80),
                `<path d="M120 104 Q86 112 58 150 Q96 140 112 112Z" fill="url(#sv-g-stof2)" class="sv-rand"/>`,
                `<path d="M120 104 Q154 112 182 150 Q144 140 128 112Z" fill="url(#sv-g-stof2)" class="sv-rand"/>`,
                schaduw(122, 92, 40, 38),
                `<circle cx="120" cy="88" r="40" fill="url(#sv-g-roos)" class="sv-rand"/>`,
                `<path d="M120 88 m-5 0 a5 5 0 1 1 10 0 a10 10 0 1 1 -20 0 a15 15 0 1 1 30 0 a20 20 0 1 1 -40 0 a25 25 0 1 1 50 0 a30 30 0 1 1 -60 0" class="sv-roos-lijn"/>`)
        }        ,
        {
            id: "waterlelie", niveau: "gevorderd", minuten: 4, video: "",
            naam: t("Waterlelie", "Nénuphar", "Water lily"),
            kort: t("Een bloem met twee rijen blaadjes op het onderbord. Leg er een broodje of een amuse in: mooi én handig bij een diner.",
                "Une fleur à deux rangs de pétales sur l'assiette de présentation. On y pose un petit pain ou une mise en bouche : beau et pratique.",
                "A flower with two rows of petals on the charger plate. Put a bread roll or an amuse-bouche in it: beautiful and practical."),
            benodigd: t("Groot vierkant servet van stof (minstens 50 × 50 cm), goed gestreken; een glas om het midden vast te houden",
                "Grande serviette carrée en tissu (au moins 50 × 50 cm), bien repassée ; un verre pour tenir le centre",
                "Large square cloth napkin (at least 50 × 50 cm), well ironed; a glass to hold the centre"),
            stappen: [
                {
                    titel: t("Vier hoeken naar het midden", "Quatre coins au centre", "Four corners to the centre"),
                    tekst: t("Leg het servet open, mooie kant onder. Vouw de vier hoeken één voor één naar het middelpunt. Strijk elke vouw scherp aan.",
                        "Dépliez la serviette, beau côté dessous. Rabattez les quatre coins un par un jusqu'au centre. Marquez bien chaque pli.",
                        "Open the napkin, good side down. Fold the four corners one by one to the centre point. Crease every fold sharply."),
                    beeld: {
                        basis: [["stof", "120,20 190,90 120,160 50,90"]],
                        flappen: [
                            { van: "120,20 50,20 50,90", naar: "120,20 120,90 50,90", t: [0.06, 0.24] },
                            { van: "120,20 190,20 190,90", naar: "120,20 120,90 190,90", t: [0.28, 0.46] },
                            { van: "190,90 190,160 120,160", naar: "190,90 120,90 120,160", t: [0.5, 0.68] },
                            { van: "120,160 50,160 50,90", naar: "120,160 120,90 50,90", t: [0.72, 0.9] }
                        ],
                        lijnen: [[120, 20, 50, 90], [120, 20, 190, 90], [190, 90, 120, 160], [120, 160, 50, 90]],
                        onder: `<circle cx="120" cy="90" r="3" fill="#a8821f"/>`
                    }
                },
                {
                    titel: t("Nog een keer naar het midden", "Encore une fois au centre", "Once more to the centre"),
                    tekst: t("Je hebt nu een kleiner vierkant. Vouw de vier nieuwe hoeken opnieuw naar het midden.",
                        "Vous avez un carré plus petit. Rabattez à nouveau les quatre nouveaux coins au centre.",
                        "You now have a smaller square. Fold the four new corners to the centre again."),
                    beeld: {
                        basis: [["stof", "85,55 155,55 155,125 85,125"]],
                        flappen: [
                            { van: "85,55 120,20 155,55", naar: "85,55 120,90 155,55", t: [0.06, 0.24] },
                            { van: "155,55 190,90 155,125", naar: "155,55 120,90 155,125", t: [0.28, 0.46] },
                            { van: "155,125 120,160 85,125", naar: "155,125 120,90 85,125", t: [0.5, 0.68] },
                            { van: "85,125 50,90 85,55", naar: "85,125 120,90 85,55", t: [0.72, 0.9] }
                        ],
                        lijnen: [[85, 55, 155, 55], [155, 55, 155, 125], [155, 125, 85, 125], [85, 125, 85, 55]]
                    }
                },
                {
                    titel: t("Omdraaien", "Retourner", "Turn over"),
                    tekst: t("Draai het servet voorzichtig om. Houd de hoeken op hun plek.",
                        "Retournez délicatement la serviette en gardant les coins en place.",
                        "Carefully turn the napkin over, keeping the corners in place."),
                    beeld: {
                        basis: [],
                        flappen: [{ van: "85,55 155,55 155,125 85,125", naar: "155,55 85,55 85,125 155,125", kleur: "om", t: [0.2, 0.6] }],
                        om: true
                    }
                },
                {
                    titel: t("Weer vier hoeken naar het midden", "À nouveau quatre coins au centre", "Four corners to the centre again"),
                    tekst: t("Vouw ook aan deze kant de vier hoeken naar het midden. Zet daarna een glas midden op het servet, zodat alles op zijn plek blijft.",
                        "De ce côté aussi, rabattez les quatre coins au centre. Posez ensuite un verre au milieu pour que tout reste en place.",
                        "On this side too, fold the four corners to the centre. Then place a glass in the middle so everything stays in place."),
                    beeld: {
                        basis: [["stof", "120,55 155,90 120,125 85,90"]],
                        flappen: [
                            { van: "120,55 85,55 85,90", naar: "120,55 120,90 85,90", t: [0.06, 0.24] },
                            { van: "120,55 155,55 155,90", naar: "120,55 120,90 155,90", t: [0.28, 0.46] },
                            { van: "155,90 155,125 120,125", naar: "155,90 120,90 120,125", t: [0.5, 0.68] },
                            { van: "120,125 85,125 85,90", naar: "120,125 120,90 85,90", t: [0.72, 0.9] }
                        ],
                        lijnen: [[120, 55, 85, 90], [120, 55, 155, 90], [155, 90, 120, 125], [120, 125, 85, 90]]
                    }
                },
                {
                    titel: t("Blaadjes naar buiten trekken", "Sortir les pétales", "Pull out the petals"),
                    tekst: t("Houd het glas stevig vast. Grijp onder elke hoek en trek de punt die daar zit naar buiten en omhoog: dat zijn de vier grote blaadjes. Trek daarna tussen de blaadjes de vier kleinere punten naar buiten.",
                        "Tenez fermement le verre. Passez sous chaque coin et tirez la pointe qui s'y trouve vers l'extérieur et vers le haut : ce sont les quatre grands pétales. Tirez ensuite les quatre petites pointes entre les pétales.",
                        "Hold the glass firmly. Reach under each corner and pull the point you find there outwards and up: those are the four large petals. Then pull the four smaller points out between the petals."),
                    beeld: {
                        basis: [["stof", "120,55 155,90 120,125 85,90"]],
                        onder: [0, 90, 180, 270].map((h) => blad(h, 0.1, 0.45, false)).join("") +
                            [45, 135, 225, 315].map((h) => blad(h, 0.55, 0.85, true)).join(""),
                        flappen: [],
                        boven: `<circle cx="120" cy="90" r="17" fill="url(#sv-g-glas)" class="sv-glasrand"/><circle cx="120" cy="90" r="11" fill="none" class="sv-glasrand" opacity=".5"/>`
                    }
                },
                {
                    titel: t("Op het onderbord", "Sur l'assiette", "On the charger"),
                    tekst: t("Haal het glas weg en zet de waterlelie op het onderbord. Leg een broodje of amuse in het midden.",
                        "Retirez le verre et posez le nénuphar sur l'assiette de présentation. Placez un petit pain ou une mise en bouche au centre.",
                        "Remove the glass and set the water lily on the charger plate. Put a bread roll or amuse-bouche in the middle."),
                    beeld: null
                }
            ],
            tip: t("Gebruik een stevig, goed gestreken servet: hoe scherper de vouwen, hoe mooier de blaadjes blijven staan.",
                "Prenez une serviette ferme et bien repassée : plus les plis sont nets, mieux les pétales tiennent.",
                "Use a sturdy, well-ironed napkin: the sharper the folds, the better the petals stay up."),
            resultaat: svg(bordTop(120, 90, 84),
                [45, 135, 225, 315].map((h) => `<path transform="rotate(${h} 120 90)" d="M120 90 C104 74 106 44 120 30 C134 44 136 74 120 90 Z" fill="url(#sv-g-stof2)" class="sv-rand"/>`).join(""),
                [0, 90, 180, 270].map((h) => `<path transform="rotate(${h} 120 90)" d="M120 90 C94 70 96 28 120 12 C144 28 146 70 120 90 Z" fill="url(#sv-g-stof)" class="sv-rand"/><path transform="rotate(${h} 120 90)" d="M120 24 V66" class="sv-plooi"/>`).join(""),
                `<polygon points="120,64 146,90 120,116 94,90" fill="url(#sv-g-stof2)" class="sv-rand"/>`,
                schaduw(122, 96, 20, 12),
                `<ellipse cx="120" cy="90" rx="20" ry="14" fill="url(#sv-g-goud)" class="sv-rand"/>`,
                `<path d="M108 86 Q120 80 132 86 M110 93 Q120 88 130 93" stroke="#f3e3c0" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/>`)
        },
        {
            id: "paradijsvogel", niveau: "gevorderd", minuten: 4, video: "",
            naam: t("Paradijsvogel", "Oiseau de paradis", "Bird of paradise"),
            kort: t("Dé blikvanger van het restaurant: een staande vouw met vier pluimen. Gasten trekken hem met één beweging open.",
                "LE pliage qui attire tous les regards : un pliage debout avec quatre plumes. L'invité l'ouvre d'un seul geste.",
                "The restaurant showstopper: a standing fold with four plumes. Guests open it with a single pull."),
            benodigd: t("Vierkant servet van stof, gesteven", "Serviette carrée en tissu, amidonnée", "Square cloth napkin, starched"),
            stappen: [
                DUBBEL_OMHOOG,
                NOG_DUBBEL,
                {
                    titel: t("Punt op punt", "Pointe sur pointe", "Point to point"),
                    tekst: t("Leg het vierkant als ruit, met de vier losse punten boven. Vouw de onderste punt omhoog tot op de bovenste punt: een driehoek met de losse punten in de top.",
                        "Placez le carré en losange, les quatre pointes libres en haut. Relevez la pointe du bas jusque sur celle du haut : un triangle avec les pointes libres au sommet.",
                        "Place the square as a diamond, the four loose points at the top. Fold the bottom point up onto the top point: a triangle with the loose points at the tip."),
                    beeld: {
                        basis: [["stof", "50,90 120,20 190,90"]],
                        onder: `<path d="M120 20 L127 14 L197 84 L190 90 M120 20 L113 14 L43 84 L50 90" class="sv-laag"/>`,
                        flappen: [{ van: "50,90 190,90 120,160", naar: "50,90 190,90 120,20" }],
                        lijnen: [[50, 90, 190, 90]], pijlen: [[208, 150, 208, 36, -14]]
                    }
                },
                {
                    titel: t("Zijkanten naar het midden", "Côtés vers le centre", "Sides to the centre"),
                    tekst: t("Vouw de linker schuine zijde naar de middenlijn (1), daarna de rechter (2). Onderaan steken nu twee punten uit.",
                        "Rabattez le côté oblique gauche sur la ligne centrale (1), puis le droit (2). En bas, deux pointes dépassent.",
                        "Fold the left slanted edge onto the centre line (1), then the right one (2). Two points now stick out at the bottom."),
                    beeld: {
                        basis: [["stof", "120,50 153.1,130 86.9,130"]],
                        flappen: [
                            { van: "120,50 40,130 86.9,130", naar: "120,50 120,163.1 86.9,130", t: [0.12, 0.38] },
                            { van: "120,50 200,130 153.1,130", naar: "120,50 120,163.1 153.1,130", t: [0.5, 0.76] }
                        ],
                        lijnen: [[120, 50, 86.9, 130], [120, 50, 153.1, 130]],
                        pijlen: [[38, 112, 104, 150, -22], [202, 112, 136, 150, 22]], nrs: [[26, 112, 1], [214, 112, 2]]
                    }
                },
                {
                    titel: t("Punten naar achteren", "Pointes vers l'arrière", "Points to the back"),
                    tekst: t("Vouw de twee uitstekende punten onderaan naar achteren, langs de onderrand van de driehoek.",
                        "Rabattez les deux pointes qui dépassent vers l'arrière, le long du bord inférieur du triangle.",
                        "Fold the two points sticking out at the bottom to the back, along the bottom edge of the triangle."),
                    beeld: {
                        basis: [["stof", "120,50 153.1,130 86.9,130"]],
                        boven: `<path d="M120 50 V130" class="sv-plooi"/>`,
                        flappen: [{ van: "86.9,130 153.1,130 120,163.1", naar: "86.9,130 153.1,130 120,96.9", achter: true, t: [0.2, 0.6] }],
                        lijnen: [[80, 130, 160, 130]], pijlen: [[150, 166, 168, 112, -20]]
                    }
                },
                {
                    titel: t("Dubbel naar achteren", "En deux vers l'arrière", "Fold in half backwards"),
                    tekst: t("Vouw de vorm langs de middenlijn dubbel, met de linkerhelft naar achteren. De vouwen van stap 4 zitten nu aan de buitenkant.",
                        "Pliez la forme en deux le long de la ligne centrale, moitié gauche vers l'arrière. Les plis de l'étape 4 sont à l'extérieur.",
                        "Fold the shape in half along the centre line, left half to the back. The folds from step 4 are now on the outside."),
                    beeld: {
                        basis: [["stof", "120,50 153.1,130 120,130"]],
                        flappen: [{ van: "120,50 86.9,130 120,130", naar: "120,50 153.1,130 120,130", achter: true, t: [0.2, 0.6] }],
                        lijnen: [[120, 44, 120, 136]], pijlen: [[90, 146, 150, 146, 16]]
                    }
                },
                {
                    titel: t("Pluimen omhoog trekken", "Tirer les plumes", "Pull up the plumes"),
                    tekst: t("Zet hem rechtop op de lange gesloten kant. Houd de onderkant vast en trek de vier losse punten één voor één omhoog, elke punt iets hoger dan de vorige.",
                        "Posez-le debout sur le long côté fermé. Tenez le bas et tirez les quatre pointes libres une par une vers le haut, chacune un peu plus haut que la précédente.",
                        "Stand it up on the long closed side. Hold the base and pull the four loose points up one by one, each a little higher than the last."),
                    beeld: {
                        basis: [["stof", "60,150 176,150 92,92"]],
                        onder: pluim(72, 34, 0.06, 0.26) + pluim(92, 22, 0.28, 0.48) + pluim(112, 30, 0.5, 0.7) + pluim(130, 46, 0.72, 0.92),
                        flappen: [],
                        boven: `<path d="M92 92 L120 150" class="sv-plooi"/>`
                    }
                },
                {
                    titel: t("Op het bord", "Sur l'assiette", "On the plate"),
                    tekst: t("Zet de paradijsvogel midden op het bord, met de pluimen naar de gast.",
                        "Posez l'oiseau de paradis au centre de l'assiette, plumes vers l'invité.",
                        "Place the bird of paradise in the centre of the plate, plumes towards the guest."),
                    beeld: null
                }
            ],
            tip: t("Zonder stijfsel zakt hij in. Strijk het servet met wat stijfsel en druk de vouw onderaan goed aan.",
                "Sans amidon, il s'affaisse. Repassez la serviette avec un peu d'amidon et marquez bien le pli du bas.",
                "Without starch it collapses. Iron the napkin with a little starch and press the bottom fold firmly."),
            resultaat: svg(bordZij(), schaduw(122, 148, 60, 7),
                `<path d="M98 140 Q80 70 62 34 Q92 60 108 132 Z" fill="url(#sv-g-stof2)" class="sv-rand"/>`,
                `<path d="M106 136 Q98 60 92 18 Q114 58 116 132 Z" fill="url(#sv-g-stof)" class="sv-rand"/>`,
                `<path d="M114 134 Q118 66 126 28 Q132 70 124 134 Z" fill="url(#sv-g-stof2)" class="sv-rand"/>`,
                `<path d="M120 136 Q136 82 152 52 Q148 92 130 138 Z" fill="url(#sv-g-stof)" class="sv-rand"/>`,
                `<path d="M60 148 L176 148 L104 104 Z" fill="url(#sv-g-stof)" class="sv-rand"/>`,
                `<path d="M104 104 L120 148" class="sv-plooi"/>`)
        },
        {
            id: "kerstboom", niveau: "gevorderd", minuten: 4, video: "",
            naam: t("Kerstboom", "Sapin de Noël", "Christmas tree"),
            kort: t("Een platte kerstboom met vier treden, op het bord of naast het bestek. Hét servet voor het kerstdiner.",
                "Un sapin plat à quatre étages, sur l'assiette ou à côté des couverts. LA serviette du dîner de Noël.",
                "A flat Christmas tree with four tiers, on the plate or beside the cutlery. The napkin for Christmas dinner."),
            benodigd: t("Vierkant servet van stof, bij voorkeur groen; eventueel een klein sterretje of kaneelstokje",
                "Serviette carrée en tissu, de préférence verte ; éventuellement une petite étoile ou un bâton de cannelle",
                "Square cloth napkin, ideally green; optionally a small star or cinnamon stick"),
            stappen: [
                DUBBEL_OMHOOG,
                NOG_DUBBEL,
                {
                    titel: t("Lagen omhoog, telkens iets lager", "Relever les couches en décalé", "Layers up, each a little lower"),
                    tekst: t("Leg het vierkant als ruit met de vier losse punten onder. Vouw de bovenste laag omhoog tot 2 cm onder de top. Vouw dan de volgende laag, telkens 2 cm lager, tot alle vier de lagen trapsgewijs liggen.",
                        "Placez le carré en losange, les quatre pointes libres en bas. Relevez la couche du dessus jusqu'à 2 cm sous le sommet. Puis la couche suivante, chaque fois 2 cm plus bas, jusqu'à ce que les quatre couches soient en escalier.",
                        "Place the square as a diamond with the four loose points at the bottom. Fold the top layer up to 2 cm below the top. Then the next layer, each 2 cm lower, until all four layers are stepped."),
                    beeld: {
                        basis: [["stof", "120,20 190,90 120,160 50,90"]],
                        onder: `<path d="M120 160 L126 166 L196 96 L190 90 M120 160 L114 166 L44 96 L50 90" class="sv-laag"/>`,
                        flappen: [
                            { van: "56,96 184,96 120,160", naar: "56,96 184,96 120,32", t: [0.06, 0.24] },
                            { van: "63,103 177,103 120,160", naar: "63,103 177,103 120,46", t: [0.28, 0.46] },
                            { van: "70,110 170,110 120,160", naar: "70,110 170,110 120,60", t: [0.5, 0.68] },
                            { van: "77,117 163,117 120,160", naar: "77,117 163,117 120,74", t: [0.72, 0.9] }
                        ],
                        pijlen: [[206, 150, 206, 40, -14]]
                    }
                },
                {
                    titel: t("Omdraaien", "Retourner", "Turn over"),
                    tekst: t("Draai het servet om, van links naar rechts. De lagen liggen nu onder.",
                        "Retournez la serviette, de gauche à droite. Les couches sont maintenant dessous.",
                        "Turn the napkin over, left to right. The layers are now underneath."),
                    beeld: {
                        basis: [],
                        flappen: [{ van: "120,20 190,90 163,117 77,117 50,90", naar: "120,20 50,90 77,117 163,117 190,90", kleur: "om", t: [0.2, 0.6] }],
                        om: true
                    }
                },
                {
                    titel: t("Zijkanten naar het midden", "Côtés vers le centre", "Sides to the centre"),
                    tekst: t("Vouw de linkerzijde schuin naar de middenlijn (1), daarna de rechterzijde (2). Je krijgt een hoge, smalle driehoek.",
                        "Rabattez le côté gauche en biais sur la ligne centrale (1), puis le côté droit (2). Vous obtenez un triangle haut et étroit.",
                        "Fold the left side diagonally onto the centre line (1), then the right side (2). You get a tall, narrow triangle."),
                    beeld: {
                        basis: [["stof", "120,20 160.2,117 79.8,117"]],
                        flappen: [
                            { van: "120,20 50,90 77,117 79.8,117", naar: "120,20 120,119 81.8,119 79.8,117", t: [0.12, 0.38] },
                            { van: "120,20 190,90 163,117 160.2,117", naar: "120,20 120,119 158.2,119 160.2,117", t: [0.5, 0.76] }
                        ],
                        lijnen: [[120, 20, 79.8, 117], [120, 20, 160.2, 117]],
                        pijlen: [[40, 76, 104, 104, -20], [200, 76, 136, 104, 20]], nrs: [[30, 66, 1], [210, 66, 2]]
                    }
                },
                {
                    titel: t("Omdraaien", "Retourner", "Turn over"),
                    tekst: t("Draai de driehoek weer om. Nu zie je de vier punten van stap 3 boven elkaar liggen.",
                        "Retournez à nouveau le triangle. Vous voyez maintenant les quatre pointes de l'étape 3 les unes au-dessus des autres.",
                        "Turn the triangle over again. You now see the four points from step 3 lying one above the other."),
                    beeld: {
                        basis: [],
                        flappen: [{ van: "120,20 160.2,117 158.2,119 81.8,119 79.8,117", naar: "120,20 79.8,117 81.8,119 158.2,119 160.2,117", kleur: "om", t: [0.2, 0.6] }],
                        om: true
                    }
                },
                {
                    titel: t("Treden maken", "Former les étages", "Make the tiers"),
                    tekst: t("Begin bovenaan: vouw de bovenste punt omhoog. Vouw de volgende punt omhoog en stop hem onder de laag erboven. Herhaal tot alle vier de treden vastzitten.",
                        "Commencez en haut : relevez la pointe du haut. Relevez la pointe suivante et glissez-la sous la couche du dessus. Répétez jusqu'à ce que les quatre étages tiennent.",
                        "Start at the top: fold the top point up. Fold the next point up and tuck it under the layer above. Repeat until all four tiers are in place."),
                    beeld: {
                        basis: [["stof", "120,20 160,118 80,118"]],
                        boven: [50, 70, 90, 110].map((y) => { const h = ((y - 20) * 40 / 98).toFixed(1); return `<path d="M${(120 - h)} ${y} H${(120 + +h).toFixed(1)}" class="sv-plooi"/>`; }).join(""),
                        flappen: [50, 70, 90, 110].map((y, i) => {
                            const h = (y - 20) * 40 / 98, x1 = (120 - h).toFixed(1), x2 = (120 + h).toFixed(1);
                            return { van: `${x1},${y} 120,${y + 14} ${x2},${y}`, naar: `${x1},${y} 120,${y - 16} ${x2},${y}`, t: [0.06 + i * 0.22, 0.24 + i * 0.22] };
                        })
                    }
                },
                {
                    titel: t("Klaarleggen", "Dresser", "Set the table"),
                    tekst: t("Leg de kerstboom op het bord met de punt van de gast af. Een sterretje of kaneelstokje als stam maakt het af.",
                        "Posez le sapin sur l'assiette, pointe à l'opposé de l'invité. Une petite étoile ou un bâton de cannelle comme tronc complète le tout.",
                        "Lay the tree on the plate with the point away from the guest. A little star or a cinnamon stick as the trunk finishes it off."),
                    beeld: null
                }
            ],
            tip: t("Houd de afstand tussen de lagen in stap 3 overal gelijk: dan worden de treden van de boom mooi regelmatig.",
                "Gardez le même écart entre les couches à l'étape 3 : les étages du sapin seront bien réguliers.",
                "Keep the gap between the layers in step 3 equal everywhere: the tree's tiers will come out nice and even."),
            resultaat: svg(bordTop(120, 92, 82), schaduw(124, 98, 34, 62),
                `<rect x="113" y="140" width="14" height="22" rx="3" fill="url(#sv-g-stof2)" class="sv-rand"/>`,
                `<polygon points="120,22 166,142 74,142" fill="url(#sv-g-stof)" class="sv-rand"/>`,
                [[52, 98], [76, 112], [100, 126], [124, 140]].map(([y, w], i) => {
                    const h = (y - 22) * 46 / 120;
                    return `<polygon points="${(120 - h).toFixed(1)},${y} ${(120 + h).toFixed(1)},${y} 120,${y - 20}" fill="url(#sv-g-stof2)" class="sv-rand"/>`;
                }).join(""),
                `<path d="M120 6 L123.5 15 L133 15 L125.5 21 L128.5 30 L120 24.5 L111.5 30 L114.5 21 L107 15 L116.5 15 Z" fill="url(#sv-g-goud)" class="sv-rand-dun"/>`)
        }        ,
        {
            id: "envelop", niveau: "basis", minuten: 2, video: "",
            naam: t("Envelop", "Enveloppe", "Envelope"),
            kort: t("Een strakke envelop op het bord, met ruimte voor een menukaartje of naamkaartje.",
                "Une enveloppe nette sur l'assiette, avec de la place pour un menu ou un marque-place.",
                "A neat envelope on the plate, with room for a menu card or place card."),
            benodigd: t("Vierkant servet van stof of stevig papier; eventueel een menu- of naamkaartje",
                "Serviette carrée en tissu ou papier épais ; éventuellement un menu ou un marque-place",
                "Square napkin of cloth or sturdy paper; optionally a menu or place card"),
            stappen: [
                DUBBEL_OMHOOG,
                {
                    titel: t("Kwartslag draaien, half omhoog", "Tourner d'un quart, relever à moitié", "Quarter turn, fold halfway up"),
                    tekst: t("Draai de rechthoek een kwartslag, zodat hij rechtop ligt. Vouw de onderrand omhoog tot op het midden.",
                        "Tournez le rectangle d'un quart de tour pour qu'il soit vertical. Relevez le bord du bas jusqu'au milieu.",
                        "Turn the rectangle a quarter turn so it stands upright. Fold the bottom edge up to the middle."),
                    beeld: {
                        basis: [["stof", "85,20 155,20 155,125 85,125"]],
                        flappen: [{ van: "85,125 155,125 155,160 85,160", naar: "85,125 155,125 155,90 85,90" }],
                        lijnen: [[85, 125, 155, 125]], pijlen: [[172, 158, 172, 94, -14]]
                    }
                },
                {
                    titel: t("Omkeren en weer omhoog", "Tourner et relever", "Turn round and fold up"),
                    tekst: t("Draai het servet een halve slag rond, zodat de omgevouwen rand boven ligt. Vouw de onderrand omhoog tot tegen die rand.",
                        "Faites tourner la serviette d'un demi-tour pour que le bord replié soit en haut. Relevez le bord du bas jusqu'à ce bord.",
                        "Turn the napkin half a turn so the folded edge is at the top. Fold the bottom edge up to meet that edge."),
                    beeld: {
                        basis: [["stof", "85,35 155,35 155,105 85,105"]],
                        boven: `<path d="M85 70 H155" class="sv-plooi"/>`,
                        flappen: [{ van: "85,105 155,105 155,140 85,140", naar: "85,105 155,105 155,70 85,70" }],
                        lijnen: [[85, 105, 155, 105]], pijlen: [[172, 138, 172, 74, -14]]
                    }
                },
                {
                    titel: t("Bovenhoeken naar het midden", "Coins du haut au centre", "Top corners to the centre"),
                    tekst: t("Vouw de twee bovenhoeken schuin naar de middenlijn, zodat er bovenaan een punt ontstaat.",
                        "Rabattez les deux coins du haut en biais vers la ligne centrale, pour former une pointe en haut.",
                        "Fold the two top corners diagonally to the centre line so a point forms at the top."),
                    beeld: {
                        basis: [["stof", "120,35 155,70 155,105 85,105 85,70"]],
                        flappen: [
                            { van: "85,35 120,35 85,70", naar: "120,70 120,35 85,70", t: [0.12, 0.38] },
                            { van: "155,35 120,35 155,70", naar: "120,70 120,35 155,70", t: [0.5, 0.76] }
                        ],
                        lijnen: [[120, 35, 85, 70], [120, 35, 155, 70]],
                        pijlen: [[70, 30, 112, 62, 18], [170, 30, 128, 62, -18]], nrs: [[60, 24, 1], [180, 24, 2]]
                    }
                },
                {
                    titel: t("Klep dichtvouwen", "Fermer le rabat", "Close the flap"),
                    tekst: t("Vouw de punt naar beneden, als de klep van een envelop. Schuif eventueel een kaartje onder de klep.",
                        "Rabattez la pointe vers le bas, comme le rabat d'une enveloppe. Glissez éventuellement une carte sous le rabat.",
                        "Fold the point down like an envelope flap. Optionally slide a card under the flap."),
                    beeld: {
                        basis: [["stof", "85,70 155,70 155,105 85,105"]],
                        flappen: [{ van: "85,70 120,35 155,70", naar: "85,70 120,105 155,70" }],
                        lijnen: [[85, 70, 155, 70]], pijlen: [[170, 44, 132, 96, 20]]
                    }
                },
                {
                    titel: t("Op het bord", "Sur l'assiette", "On the plate"),
                    tekst: t("Leg de envelop midden op het bord, met de klep naar de gast.",
                        "Posez l'enveloppe au centre de l'assiette, rabat vers l'invité.",
                        "Place the envelope in the centre of the plate, flap towards the guest."),
                    beeld: null
                }
            ],
            tip: t("Druk elke vouw plat met de hand; een envelop staat of valt met scherpe randen.",
                "Aplatissez chaque pli à la main : une enveloppe réussie dépend de bords nets.",
                "Press every fold flat by hand; an envelope depends on crisp edges."),
            resultaat: svg(bordTop(120, 90, 82), schaduw(122, 96, 52, 34),
                `<rect x="92" y="34" width="56" height="40" rx="2" fill="#fffdf7" class="sv-rand-dun"/>`,
                `<text x="120" y="50" text-anchor="middle" font-family="Georgia, serif" font-size="9" fill="#0f1c3f">Menu</text>`,
                `<path d="M104 58 H136 M108 64 H132" stroke="#c5a059" stroke-width="1.5"/>`,
                `<rect x="72" y="58" width="96" height="66" rx="2" fill="url(#sv-g-stof)" class="sv-rand"/>`,
                `<polygon points="72,58 168,58 120,108" fill="url(#sv-g-stof2)" class="sv-rand"/>`,
                `<circle cx="120" cy="102" r="6" fill="url(#sv-g-goud)" class="sv-rand-dun"/>`)
        },
        {
            id: "bestekzak-band", niveau: "basis", minuten: 2, video: "",
            naam: t("Bestekzak met band", "Pochette à bande", "Banded cutlery pocket"),
            kort: t("Een rechte bestekzak met een brede band aan de voorkant. Strak, snel en ideaal voor grote groepen.",
                "Une pochette droite avec une large bande devant. Nette, rapide et idéale pour les grands groupes.",
                "A straight cutlery pocket with a wide band at the front. Neat, quick and ideal for large groups."),
            benodigd: t("Vierkant servet van stof, bestek", "Serviette carrée en tissu, couverts", "Square cloth napkin, cutlery"),
            stappen: [
                DUBBEL_OMHOOG,
                {
                    titel: t("Bovenste laag half omlaag", "Couche du dessus à moitié", "Top layer halfway down"),
                    tekst: t("Leg de rechthoek met de open kant boven. Vouw alléén de bovenste laag omlaag tot op de onderrand. Zo ontstaat de band.",
                        "Placez le rectangle, côté ouvert en haut. Rabattez seulement la couche du dessus jusqu'au bord du bas. Cela forme la bande.",
                        "Place the rectangle with the open side at the top. Fold only the top layer down to the bottom edge. This creates the band."),
                    beeld: {
                        basis: [["stof", "50,55 190,55 190,125 50,125"]],
                        onder: `<path d="M50 55 L56 49 H196 L190 55" class="sv-laag"/>`,
                        flappen: [{ van: "50,55 190,55 190,90 50,90", naar: "50,125 190,125 190,90 50,90" }],
                        lijnen: [[50, 90, 190, 90]], pijlen: [[206, 50, 206, 128, 14]]
                    }
                },
                {
                    titel: t("Omdraaien", "Retourner", "Turn over"),
                    tekst: t("Draai het servet om, van links naar rechts. De band ligt nu onder.",
                        "Retournez la serviette, de gauche à droite. La bande est maintenant dessous.",
                        "Turn the napkin over, left to right. The band is now underneath."),
                    beeld: {
                        basis: [],
                        flappen: [{ van: "50,55 190,55 190,125 50,125", naar: "190,55 50,55 50,125 190,125", kleur: "om", t: [0.2, 0.6] }],
                        om: true
                    }
                },
                {
                    titel: t("Zijkanten in drieën", "Côtés en trois", "Sides in thirds"),
                    tekst: t("Vouw de linkerkant een derde naar binnen (1) en de rechterkant er overheen (2).",
                        "Rabattez le côté gauche d'un tiers (1), puis le côté droit par-dessus (2).",
                        "Fold the left third in (1) and the right third over it (2)."),
                    beeld: {
                        basis: [["stof", "97,55 143,55 143,125 97,125"]],
                        flappen: [
                            { van: "50,55 97,55 97,125 50,125", naar: "143,55 97,55 97,125 143,125", t: [0.12, 0.38] },
                            { van: "143,55 190,55 190,125 143,125", naar: "97,55 143,55 143,125 97,125", t: [0.5, 0.76] }
                        ],
                        lijnen: [[97, 55, 97, 125], [143, 55, 143, 125]],
                        pijlen: [[56, 42, 128, 42, -14], [184, 140, 112, 140, -14]], nrs: [[44, 42, 1], [196, 140, 2]]
                    }
                },
                {
                    titel: t("Terugdraaien en vullen", "Retourner et garnir", "Turn back and fill"),
                    tekst: t("Draai de zak weer om. Steek mes en vork onder de band.",
                        "Retournez la pochette. Glissez couteau et fourchette sous la bande.",
                        "Turn the pocket back over. Slide the knife and fork under the band."),
                    beeld: null
                }
            ],
            tip: t("Leg alle zakken met de band op dezelfde hoogte; aan een lange tafel geeft dat een strakke lijn.",
                "Placez toutes les pochettes avec la bande à la même hauteur : sur une longue table, cela donne une ligne nette.",
                "Place all pockets with the band at the same height; on a long table that gives a clean line."),
            resultaat: svg(schaduw(124, 104, 40, 62),
                `<rect x="88" y="36" width="64" height="126" rx="2" fill="url(#sv-g-stof)" class="sv-rand"/>`,
                vork(110, 24, 104, -3), mes(130, 16, 112, 3),
                `<rect x="88" y="98" width="64" height="40" fill="url(#sv-g-stof2)" class="sv-rand"/>`,
                `<path d="M88 102 H152" class="sv-plooi"/>`)
        },
        {
            id: "strik", niveau: "basis", minuten: 2, video: "",
            naam: t("Strik", "Nœud", "Bow"),
            kort: t("Een vrolijke strik, bijeengehouden met een servetring. Snel gemaakt en past bij bijna elke gelegenheid.",
                "Un joli nœud tenu par un rond de serviette. Vite fait et adapté à presque toutes les occasions.",
                "A cheerful bow held together with a napkin ring. Quick to make and suits almost any occasion."),
            benodigd: t("Vierkant servet van stof en een servetring", "Serviette carrée en tissu et un rond de serviette", "Square cloth napkin and a napkin ring"),
            stappen: [
                RUIT_DRIEHOEK,
                {
                    titel: t("Punt naar de lange zijde", "Pointe vers le grand côté", "Point to the long side"),
                    tekst: t("Vouw de punt van de driehoek omlaag tot op de lange onderrand.",
                        "Rabattez la pointe du triangle jusqu'au grand bord du bas.",
                        "Fold the point of the triangle down to the long bottom edge."),
                    beeld: {
                        basis: [["stof", "40,150 200,150 160,110 80,110"]],
                        flappen: [{ van: "80,110 160,110 120,70", naar: "80,110 160,110 120,150" }],
                        lijnen: [[80, 110, 160, 110]], pijlen: [[176, 76, 150, 140, 16]]
                    }
                },
                {
                    titel: t("Twee keer dubbel in de lengte", "Deux fois en deux dans la longueur", "Fold in half lengthwise twice"),
                    tekst: t("Vouw de strook in de lengte dubbel, en daarna nog een keer. Je hebt nu een smalle strook met schuine uiteinden.",
                        "Pliez la bande en deux dans la longueur, puis encore une fois. Vous avez une bande étroite aux bouts en biais.",
                        "Fold the strip in half lengthwise, then once more. You now have a narrow strip with slanted ends."),
                    beeld: {
                        basis: [["stof", "40,150 200,150 180,130 60,130"]],
                        flappen: [{ van: "60,130 180,130 160,110 80,110", naar: "60,130 180,130 160,150 80,150" }],
                        lijnen: [[60, 130, 180, 130]], pijlen: [[196, 112, 196, 148, 10]]
                    }
                },
                {
                    titel: t("Lus links", "Boucle gauche", "Left loop"),
                    tekst: t("Leg de strook horizontaal. Vouw het linkeruiteinde naar het midden, zodat er links een lus ontstaat.",
                        "Placez la bande à l'horizontale. Ramenez le bout gauche vers le centre pour former une boucle à gauche.",
                        "Lay the strip horizontally. Bring the left end to the middle so a loop forms on the left."),
                    beeld: {
                        basis: [["stof", "75,82 196,82 210,98 75,98"]],
                        flappen: [{ van: "30,82 75,82 75,98 44,98", naar: "120,82 75,82 75,98 106,98" }],
                        lijnen: [[75, 76, 75, 104]], pijlen: [[38, 70, 110, 70, -18]]
                    }
                },
                {
                    titel: t("Lus rechts, uiteinden kruisen", "Boucle droite, bouts croisés", "Right loop, ends crossed"),
                    tekst: t("Doe hetzelfde met het rechteruiteinde. De twee uiteinden kruisen elkaar in het midden.",
                        "Faites de même avec le bout droit. Les deux bouts se croisent au centre.",
                        "Do the same with the right end. The two ends cross in the middle."),
                    beeld: {
                        basis: [["stof", "75,82 165,82 165,98 75,98"], ["mooi", "120,82 75,82 75,98 106,98"]],
                        flappen: [{ van: "165,82 196,82 210,98 165,98", naar: "165,82 134,82 120,98 165,98" }],
                        lijnen: [[165, 76, 165, 104]], pijlen: [[204, 70, 132, 70, 18]]
                    }
                },
                {
                    titel: t("Ring om het midden", "Rond au centre", "Ring round the middle"),
                    tekst: t("Knijp het midden samen en schuif de servetring erover. Trek de lussen mooi rond.",
                        "Pincez le centre et glissez le rond de serviette dessus. Arrondissez joliment les boucles.",
                        "Pinch the middle together and slide the napkin ring over it. Shape the loops nicely round."),
                    beeld: null
                }
            ],
            tip: t("Een servetring in een contrasterende kleur (goud op wit, wit op donker) maakt de strik af.",
                "Un rond de couleur contrastée (or sur blanc, blanc sur foncé) met le nœud en valeur.",
                "A napkin ring in a contrasting colour (gold on white, white on dark) finishes the bow."),
            resultaat: svg(bordTop(120, 90, 82), schaduw(122, 98, 66, 26),
                `<path d="M112 92 L100 150 L118 140 Z" fill="url(#sv-g-stof2)" class="sv-rand"/><path d="M128 92 L144 150 L124 140 Z" fill="url(#sv-g-stof2)" class="sv-rand"/>`,
                `<path d="M118 90 C90 48 40 50 46 90 C40 130 90 132 118 90 Z" fill="url(#sv-g-stof)" class="sv-rand"/>`,
                `<path d="M122 90 C150 48 200 50 194 90 C200 130 150 132 122 90 Z" fill="url(#sv-g-stof)" class="sv-rand"/>`,
                `<path d="M58 78 Q80 90 58 102 M182 78 Q160 90 182 102" class="sv-plooi"/>`,
                `<rect x="110" y="74" width="20" height="32" rx="7" fill="url(#sv-g-goud)" class="sv-rand"/>`)
        },
        {
            id: "hart", niveau: "basis", minuten: 3, video: "",
            naam: t("Hart", "Cœur", "Heart"),
            kort: t("Een plat hart op het bord. Voor Valentijn, een huwelijk of een jubileum.",
                "Un cœur plat sur l'assiette. Pour la Saint-Valentin, un mariage ou un anniversaire.",
                "A flat heart on the plate. For Valentine's Day, a wedding or an anniversary."),
            benodigd: t("Vierkant servet van stof, liefst rood of wit", "Serviette carrée en tissu, de préférence rouge ou blanche", "Square cloth napkin, ideally red or white"),
            stappen: [
                DUBBEL_OMHOOG,
                {
                    titel: t("Nog eens dubbel in de lengte", "Encore en deux dans la longueur", "In half lengthwise again"),
                    tekst: t("Vouw de onderrand nog een keer omhoog tot op de bovenrand. Je hebt nu een lange, smalle strook.",
                        "Relevez encore le bord du bas jusqu'au bord du haut. Vous avez une bande longue et étroite.",
                        "Fold the bottom edge up to the top edge once more. You now have a long, narrow strip."),
                    beeld: {
                        basis: [["stof", "50,20 190,20 190,55 50,55"]],
                        flappen: [{ van: "50,55 190,55 190,90 50,90", naar: "50,55 190,55 190,20 50,20" }],
                        lijnen: [[50, 55, 190, 55]], pijlen: [[206, 88, 206, 24, -14]]
                    }
                },
                {
                    titel: t("Beide helften schuin omlaag", "Les deux moitiés vers le bas", "Both halves diagonally down"),
                    tekst: t("Vouw de rechterhelft schuin omlaag vanuit het midden van de bovenrand, zodat hij recht naar beneden hangt (1). Doe hetzelfde met de linkerhelft (2). Bovenaan ontstaat een punt.",
                        "Rabattez la moitié droite en biais vers le bas depuis le milieu du bord du haut, pour qu'elle pende tout droit (1). Faites de même avec la moitié gauche (2). Une pointe se forme en haut.",
                        "Fold the right half diagonally down from the middle of the top edge so it hangs straight down (1). Do the same with the left half (2). A point forms at the top."),
                    beeld: {
                        basis: [["stof", "120,40 155,75 85,75"]],
                        flappen: [
                            { van: "120,40 190,40 190,75 155,75", naar: "120,40 120,110 155,110 155,75", t: [0.12, 0.38] },
                            { van: "120,40 50,40 50,75 85,75", naar: "120,40 120,110 85,110 85,75", t: [0.5, 0.76] }
                        ],
                        lijnen: [[120, 40, 155, 75], [120, 40, 85, 75]],
                        pijlen: [[196, 50, 150, 120, -24], [44, 50, 90, 120, 24]], nrs: [[206, 40, 1], [34, 40, 2]]
                    }
                },
                {
                    titel: t("Omdraaien, punt onder", "Retourner, pointe en bas", "Turn over, point down"),
                    tekst: t("Draai het geheel om en leg het met de punt naar beneden.",
                        "Retournez le tout et posez-le pointe vers le bas.",
                        "Turn it all over and lay it with the point facing down."),
                    beeld: {
                        basis: [],
                        flappen: [{ van: "120,40 155,75 155,110 85,110 85,75", naar: "120,110 155,75 155,40 85,40 85,75", kleur: "om", t: [0.2, 0.6] }],
                        om: true
                    }
                },
                {
                    titel: t("Vier hoeken naar achteren", "Quatre coins vers l'arrière", "Four corners to the back"),
                    tekst: t("Vouw bovenaan de vier hoekjes (twee per kant) een klein stukje naar achteren. Zo worden de bovenkanten rond.",
                        "En haut, rabattez les quatre petits coins (deux de chaque côté) un peu vers l'arrière. Les bords du haut s'arrondissent.",
                        "At the top, fold the four little corners (two on each side) slightly to the back. This rounds off the tops."),
                    beeld: {
                        basis: [["stof", "120,110 155,75 155,52 143,40 132,40 120,52 108,40 97,40 85,52 85,75"]],
                        boven: `<path d="M120 52 V110" class="sv-plooi"/>`,
                        flappen: [
                            { van: "85,52 85,40 97,40", naar: "85,52 97,52 97,40", achter: true, t: [0.06, 0.24] },
                            { van: "108,40 120,40 120,52", naar: "108,40 108,52 120,52", achter: true, t: [0.28, 0.46] },
                            { van: "120,52 120,40 132,40", naar: "120,52 132,52 132,40", achter: true, t: [0.5, 0.68] },
                            { van: "143,40 155,40 155,52", naar: "143,40 143,52 155,52", achter: true, t: [0.72, 0.9] }
                        ],
                        pijlen: [[70, 30, 88, 54, 12], [170, 30, 152, 54, -12]]
                    }
                },
                {
                    titel: t("Omdraaien en klaar", "Retourner, c'est prêt", "Turn over and done"),
                    tekst: t("Draai het hart om en leg het midden op het bord, met de punt naar de gast.",
                        "Retournez le cœur et posez-le au centre de l'assiette, pointe vers l'invité.",
                        "Turn the heart over and place it in the centre of the plate, point towards the guest."),
                    beeld: null
                }
            ],
            tip: t("Hoe kleiner je de hoekjes in stap 5 neemt, hoe ronder het hart wordt. Probeer het eerst met één servet.",
                "Plus les petits coins de l'étape 5 sont petits, plus le cœur est rond. Essayez d'abord avec une serviette.",
                "The smaller you make the corners in step 5, the rounder the heart. Try it with one napkin first."),
            resultaat: svg(bordTop(120, 90, 82), schaduw(122, 98, 40, 40),
                `<path d="M120 142 L74 92 L74 56 Q74 40 90 40 Q106 40 120 56 Q134 40 150 40 Q166 40 166 56 L166 92 Z" fill="url(#sv-g-stof)" class="sv-rand"/>`,
                `<path d="M120 56 V142" class="sv-plooi"/>`,
                ``)
        },
        {
            id: "lelie", niveau: "gevorderd", minuten: 3, video: "",
            naam: t("Lelie", "Lys", "Lily"),
            kort: t("Een staande bloem met twee omgeslagen blaadjes. Elegant op het bord bij een diner.",
                "Une fleur debout aux deux pétales retombants. Élégante sur l'assiette lors d'un dîner.",
                "A standing flower with two folded-down petals. Elegant on the plate at a dinner."),
            benodigd: t("Vierkant servet van stof, licht gesteven", "Serviette carrée en tissu, légèrement amidonnée", "Square cloth napkin, lightly starched"),
            stappen: [
                RUIT_DRIEHOEK,
                {
                    titel: t("Hoeken naar de top", "Coins vers le sommet", "Corners to the top"),
                    tekst: t("Vouw de linkerhoek omhoog tot op de bovenste punt (1), daarna de rechterhoek (2). Je krijgt een ruit.",
                        "Relevez le coin gauche jusqu'à la pointe du haut (1), puis le coin droit (2). Vous obtenez un losange.",
                        "Fold the left corner up to the top point (1), then the right corner (2). You get a diamond."),
                    beeld: {
                        basis: [["stof", "120,60 160,100 120,140 80,100"]],
                        flappen: [
                            { van: "40,140 120,140 80,100", naar: "120,60 120,140 80,100", t: [0.12, 0.38] },
                            { van: "200,140 120,140 160,100", naar: "120,60 120,140 160,100", t: [0.5, 0.76] }
                        ],
                        lijnen: [[120, 140, 80, 100], [120, 140, 160, 100]],
                        pijlen: [[30, 130, 100, 50, 22], [210, 130, 140, 50, -22]], nrs: [[26, 146, 1], [214, 146, 2]]
                    }
                },
                {
                    titel: t("Omdraaien", "Retourner", "Turn over"),
                    tekst: t("Draai het servet om, van links naar rechts.", "Retournez la serviette, de gauche à droite.", "Turn the napkin over, left to right."),
                    beeld: {
                        basis: [],
                        flappen: [{ van: "120,60 160,100 120,140 80,100", naar: "120,60 80,100 120,140 160,100", kleur: "om", t: [0.2, 0.6] }],
                        om: true
                    }
                },
                {
                    titel: t("Twee derde omhoog", "Relever aux deux tiers", "Two thirds up"),
                    tekst: t("Vouw de onderste punt omhoog tot ongeveer 3 cm onder de bovenste punt.",
                        "Relevez la pointe du bas jusqu'à environ 3 cm sous la pointe du haut.",
                        "Fold the bottom point up to about 3 cm below the top point."),
                    beeld: {
                        basis: [["stof", "85,105 80,100 120,60 160,100 155,105"]],
                        flappen: [{ van: "85,105 155,105 120,140", naar: "85,105 155,105 120,70" }],
                        lijnen: [[85, 105, 155, 105]], pijlen: [[176, 140, 176, 76, -14]]
                    }
                },
                {
                    titel: t("Kokertje maken", "Former un cornet", "Make a cone"),
                    tekst: t("Buig de linker- en rechterkant naar achteren tot een kokertje en stop de ene punt in de andere. Zet de lelie rechtop.",
                        "Courbez les côtés gauche et droit vers l'arrière en cornet et glissez une pointe dans l'autre. Posez le lys debout.",
                        "Curve the left and right sides back into a cone and tuck one point into the other. Stand the lily up."),
                    beeld: {
                        basis: [],
                        flappen: [{ van: "80,100 120,60 160,100 155,105 85,105", naar: "102,100 120,60 138,100 138,140 102,140", kleur: "stof", t: [0.15, 0.6] }],
                        pijlen: [[64, 96, 96, 118, -16], [176, 96, 144, 118, 16]]
                    }
                },
                {
                    titel: t("Blaadjes omslaan", "Rabattre les pétales", "Fold down the petals"),
                    tekst: t("Bovenaan zitten twee losse punten aan de voorkant. Sla ze naar buiten en omlaag, als blaadjes.",
                        "En haut, deux pointes libres se trouvent devant. Rabattez-les vers l'extérieur et vers le bas, comme des pétales.",
                        "At the top there are two loose points at the front. Fold them outwards and down, like petals."),
                    beeld: {
                        basis: [["stof", "102,80 120,30 138,80 138,146 102,146"]],
                        flappen: [
                            { van: "104,78 116,40 120,78", naar: "104,78 72,100 120,78", t: [0.12, 0.4] },
                            { van: "136,78 124,40 120,78", naar: "136,78 168,100 120,78", t: [0.5, 0.78] }
                        ],
                        lijnen: [[100, 78, 140, 78]]
                    }
                },
                {
                    titel: t("Op het bord", "Sur l'assiette", "On the plate"),
                    tekst: t("Zet de lelie midden op het bord. Duw de onderkant even rond, zodat hij stevig staat.",
                        "Posez le lys au centre de l'assiette. Arrondissez un peu la base pour qu'il tienne bien.",
                        "Place the lily in the centre of the plate. Round the base slightly so it stands firmly."),
                    beeld: null
                }
            ],
            tip: t("Steek de punten in stap 5 diep in elkaar; dan blijft het kokertje dicht, ook als een gast hem verschuift.",
                "Enfoncez bien les pointes l'une dans l'autre à l'étape 5 : le cornet reste fermé même si on le déplace.",
                "Tuck the points deep into each other in step 5 so the cone stays closed, even if a guest moves it."),
            resultaat: svg(bordZij(), schaduw(122, 148, 30, 6),
                `<path d="M100 148 L104 70 L120 22 L136 70 L140 148 Q120 154 100 148 Z" fill="url(#sv-g-rol)" class="sv-rand"/>`,
                `<path d="M104 70 L120 26 L118 80 Z" fill="url(#sv-g-stof2)" class="sv-rand-dun"/>`,
                `<path d="M104 74 Q78 80 72 116 Q92 100 118 84 Z" fill="url(#sv-g-stof)" class="sv-rand"/>`,
                `<path d="M136 74 Q162 80 168 116 Q148 100 122 84 Z" fill="url(#sv-g-stof)" class="sv-rand"/>`,
                `<path d="M112 100 Q120 110 128 100 M108 128 Q120 136 132 128" class="sv-plooi"/>`)
        },
        {
            id: "zwaan", niveau: "gevorderd", minuten: 4, video: "",
            naam: t("Zwaan", "Cygne", "Swan"),
            kort: t("Een sierlijke zwaan op het bord. Een klassieker voor huwelijken en feestdiners.",
                "Un cygne gracieux sur l'assiette. Un classique des mariages et des dîners de fête.",
                "A graceful swan on the plate. A classic for weddings and festive dinners."),
            benodigd: t("Vierkant servet van stof, goed gesteven (zonder stijfsel blijft de hals niet staan)",
                "Serviette carrée en tissu, bien amidonnée (sans amidon le cou ne tient pas)",
                "Square cloth napkin, well starched (without starch the neck won't stand)"),
            stappen: [
                {
                    titel: t("Vlieger vouwen", "Plier en cerf-volant", "Fold a kite"),
                    tekst: t("Leg het servet als ruit, met een punt naar je toe. Vouw de twee onderste zijden naar de middenlijn (1 en 2). Je krijgt een vlieger met een smalle punt onder.",
                        "Posez la serviette en losange, une pointe vers vous. Rabattez les deux côtés du bas sur la ligne centrale (1 et 2). Vous obtenez un cerf-volant à pointe étroite en bas.",
                        "Lay the napkin as a diamond, one point towards you. Fold the two lower edges onto the centre line (1 and 2). You get a kite with a narrow point at the bottom."),
                    beeld: {
                        basis: [["stof", "120,15 164,58.9 120,165 76,58.9"]],
                        flappen: [
                            { van: "120,165 45,90 76,58.9", naar: "120,165 120,58.9 76,58.9", t: [0.12, 0.38] },
                            { van: "120,165 195,90 164,58.9", naar: "120,165 120,58.9 164,58.9", t: [0.5, 0.76] }
                        ],
                        lijnen: [[120, 165, 76, 58.9], [120, 165, 164, 58.9]],
                        pijlen: [[34, 100, 108, 76, 20], [206, 100, 132, 76, -20]], nrs: [[26, 116, 1], [214, 116, 2]]
                    }
                },
                {
                    titel: t("Omdraaien", "Retourner", "Turn over"),
                    tekst: t("Draai de vlieger om, van links naar rechts.", "Retournez le cerf-volant, de gauche à droite.", "Turn the kite over, left to right."),
                    beeld: {
                        basis: [],
                        flappen: [{ van: "120,15 164,58.9 120,165 76,58.9", naar: "120,15 76,58.9 120,165 164,58.9", kleur: "om", t: [0.2, 0.6] }],
                        om: true
                    }
                },
                {
                    titel: t("Nog smaller", "Encore plus étroit", "Narrower still"),
                    tekst: t("Vouw de twee onderste zijden opnieuw naar de middenlijn (1 en 2). De vlieger wordt lang en smal.",
                        "Rabattez à nouveau les deux côtés du bas sur la ligne centrale (1 et 2). Le cerf-volant devient long et étroit.",
                        "Fold the two lower edges onto the centre line again (1 and 2). The kite becomes long and narrow."),
                    beeld: {
                        basis: [["stof", "120,15 144.9,39.9 120,165 95.1,39.9"]],
                        flappen: [
                            { van: "120,165 76,58.9 95.1,39.9", naar: "120,165 120,50.1 95.1,39.9", t: [0.12, 0.38] },
                            { van: "120,165 164,58.9 144.9,39.9", naar: "120,165 120,50.1 144.9,39.9", t: [0.5, 0.76] }
                        ],
                        lijnen: [[120, 165, 95.1, 39.9], [120, 165, 144.9, 39.9]],
                        pijlen: [[56, 70, 110, 96, 16], [184, 70, 130, 96, -16]], nrs: [[46, 60, 1], [194, 60, 2]]
                    }
                },
                {
                    titel: t("Hals omhoog vouwen", "Relever le cou", "Fold the neck up"),
                    tekst: t("Vouw de smalle punt omhoog tot op de brede punt. Dit wordt de hals.",
                        "Relevez la pointe étroite jusque sur la pointe large. Ce sera le cou.",
                        "Fold the narrow point up onto the wide point. This becomes the neck."),
                    beeld: {
                        basis: [["stof", "120,15 144.9,39.9 134.9,90 105.1,90 95.1,39.9"]],
                        flappen: [{ van: "105.1,90 134.9,90 120,165", naar: "105.1,90 134.9,90 120,15" }],
                        lijnen: [[100, 90, 140, 90]], pijlen: [[160, 160, 160, 24, -16]]
                    }
                },
                {
                    titel: t("Kopje vouwen", "Former la tête", "Fold the head"),
                    tekst: t("Vouw het puntje van de hals ongeveer 3 cm terug naar beneden. Dat is het kopje.",
                        "Rabattez le bout du cou d'environ 3 cm vers le bas. C'est la tête.",
                        "Fold the tip of the neck back down by about 3 cm. That is the head."),
                    beeld: {
                        basis: [["stof", "120,15 144.9,39.9 134.9,90 105.1,90 95.1,39.9"], ["stof", "105.1,90 134.9,90 123.6,33 116.4,33"]],
                        flappen: [{ van: "116.4,33 123.6,33 120,15", naar: "116.4,33 123.6,33 120,51" }],
                        lijnen: [[110, 33, 130, 33]], pijlen: [[146, 14, 130, 48, 14]]
                    }
                },
                {
                    titel: t("Dubbel en rechtop", "En deux et debout", "Fold in half and stand up"),
                    tekst: t("Vouw de zwaan langs de middenlijn dubbel, met de hals aan de buitenkant. Zet hem rechtop, trek de hals omhoog en spreid de staartpunten een beetje.",
                        "Pliez le cygne en deux le long de la ligne centrale, cou à l'extérieur. Posez-le debout, redressez le cou et écartez un peu les pointes de la queue.",
                        "Fold the swan in half along the centre line, neck on the outside. Stand it up, pull the neck upright and spread the tail points a little."),
                    beeld: {
                        basis: [["stof", "50,140 170,140 64,102"]],
                        onder: groei("M150 136 L186 128 L188 134 L152 140 Z", "M150 138 Q168 96 150 50 L160 46 Q180 98 160 140 Z", 0.2, 0.6, 'fill="#ead9b0" class="sv-rand"'),
                        flappen: [],
                        boven: `<path d="M64 102 L50 88 L58 104 Z" fill="#fff" class="sv-rand-dun"/>` +
                            `<path d="M150 52 L136 58 L152 60 Z" fill="#fff" class="sv-rand-dun" opacity="1"><animate attributeName="opacity" values="0;0;1;1" keyTimes="0;0.55;0.65;1" dur="${DUUR}s" repeatCount="indefinite"/></path>`
                    }
                },
                {
                    titel: t("Op het bord", "Sur l'assiette", "On the plate"),
                    tekst: t("Zet de zwaan midden op het bord, met de kop naar de gast.",
                        "Posez le cygne au centre de l'assiette, tête vers l'invité.",
                        "Place the swan in the centre of the plate, head towards the guest."),
                    beeld: null
                }
            ],
            tip: t("Twee zwanen met de koppen naar elkaar toe vormen een hart: mooi op een huwelijkstafel.",
                "Deux cygnes tête contre tête forment un cœur : superbe sur une table de mariage.",
                "Two swans facing each other form a heart: lovely on a wedding table."),
            resultaat: svg(bordZij(), schaduw(118, 148, 70, 8),
                `<path d="M48 144 Q40 112 60 96 L72 118 Q60 126 62 144 Z" fill="url(#sv-g-stof2)" class="sv-rand"/>`,
                `<path d="M56 146 Q70 104 118 108 Q160 110 170 146 Q114 156 56 146 Z" fill="url(#sv-g-stof)" class="sv-rand"/>`,
                `<path d="M150 136 Q172 100 152 62 Q144 44 156 34 Q170 28 176 40 L168 44 Q160 40 158 50 Q170 84 164 140 Z" fill="url(#sv-g-stof)" class="sv-rand"/>`,
                `<path d="M176 40 L186 44 L174 46 Z" fill="url(#sv-g-goud)" class="sv-rand-dun"/>`,
                `<path d="M80 130 Q110 116 142 128" class="sv-plooi"/>`)
        }
    ];
})();
