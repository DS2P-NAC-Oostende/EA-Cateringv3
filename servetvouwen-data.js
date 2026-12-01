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
                        basis: [["stof", "105,40 135,40 135,140 105,140"]],
                        flappen: [
                            { van: "75,40 105,40 105,140 75,140", naar: "135,40 105,40 105,140 135,140", t: [0.12, 0.38] },
                            { van: "135,40 165,40 165,140 135,140", naar: "105,40 135,40 135,140 105,140", t: [0.5, 0.76] }
                        ],
                        lijnen: [[105, 40, 105, 140], [135, 40, 135, 140]],
                        pijlen: [[82, 28, 128, 28, -12], [158, 152, 112, 152, -12]], nrs: [[70, 28, 1], [170, 152, 2]]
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
                    tekst: t("Draai weer om en doe hetzelfde met de andere kant: naar het midden vouwen en de punt in de zak stoppen. De muts is nu rond gesloten.",
                        "Retournez à nouveau et faites de même avec l'autre côté : rabattre vers le milieu et glisser la pointe dans la poche. La mitre est fermée en rond.",
                        "Turn over again and do the same on the other side: fold to the middle and tuck the point into the pocket. The hat is now closed in a round."),
                    beeld: {
                        basis: [["stof", "120,55 190,55 190,90 155,90"]],
                        flappen: [{ van: "120,55 50,55 85,90 50,125 120,125", naar: "120,55 190,55 155,90 190,125 120,125" }],
                        lijnen: [[120, 50, 120, 130]], pijlen: [[50, 148, 184, 148, 18]], om: true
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
                        basis: [["stof", "95,95 145,95 120,70"]],
                        flappen: [{ van: "30,95 210,95 210,115 30,115", naar: "168,95 210,95 210,115 168,115", kleur: "rol", t: [0.15, 0.7] }],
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
                `<path d="M120 104 Q86 112 58 150 Q96 140 112 112Z" fill="url(#sv-g-goud)" class="sv-rand"/>`,
                `<path d="M120 104 Q154 112 182 150 Q144 140 128 112Z" fill="url(#sv-g-goud)" class="sv-rand"/>`,
                schaduw(122, 92, 40, 38),
                `<circle cx="120" cy="88" r="40" fill="url(#sv-g-roos)" class="sv-rand"/>`,
                `<path d="M120 88 m-5 0 a5 5 0 1 1 10 0 a10 10 0 1 1 -20 0 a15 15 0 1 1 30 0 a20 20 0 1 1 -40 0 a25 25 0 1 1 50 0 a30 30 0 1 1 -60 0" class="sv-roos-lijn"/>`)
        }
    ];
})();
