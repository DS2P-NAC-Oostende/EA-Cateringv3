// =============================================================
// Servetvouwen - de vouwen en hun tekeningen
// -------------------------------------------------------------
// LEERMODUS - een vouw toevoegen of aanpassen
//   Elke vouw is één blok in de lijst onderaan (window.SERVETVOUWEN).
//   - id: kort, kleine letters, uniek (komt in het adres: servetvouwen.html#id)
//   - niveau: "basis" of "gevorderd"; minuten: een getal
//   - teksten via t("Nederlands", "Français", "English")
//   - elke stap heeft een titel, een tekst en een tekening (beeld)
//
// TEKENINGEN - alles in een vak van 240 x 180 (x naar rechts, y naar onder).
// Gebruik de bouwstenen hieronder; dan blijven alle tekeningen gelijk van stijl:
//   stof("x,y x,y ...")        servet, de kant die je nu ziet (wit)
//   mooi("x,y x,y ...")        servet, de mooie kant (goud getint)
//   lijn(x1,y1,x2,y2)          vouwlijn (gestippeld)
//   pijl(x1,y1,x2,y2,bocht)    vouwrichting (gebogen pijl; bocht + of - kiest de kant)
//   om()                       symbool "omdraaien" rechtsboven
//   bestek(x,boven,onder)      mes en vork rechtop
//   bord() / bordBoven()       een bord (zijaanzicht / bovenaanzicht) voor het resultaat
// =============================================================

(function () {
    "use strict";

    const t = (nl, fr, en) => ({ nl, fr, en });

    // ---------- Bouwstenen voor de tekeningen ----------
    const stof = (p) => `<polygon class="sv-stof" points="${p}"/>`;
    const mooi = (p) => `<polygon class="sv-mooi" points="${p}"/>`;
    const lijn = (x1, y1, x2, y2) => `<line class="sv-lijn" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
    const pijl = (x1, y1, x2, y2, b) => {
        b = b === undefined ? 30 : b;
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1;
        const l = Math.hypot(dx, dy) || 1;
        const cx = (mx - dy / l * b).toFixed(1), cy = (my + dx / l * b).toFixed(1);
        return `<path class="sv-pijl" d="M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}"/>`;
    };
    const om = () => `<g class="sv-om" transform="translate(210 28)"><circle r="17"/><path d="M-9 -3 A9 9 0 0 1 8 -4"/><path d="M9 3 A9 9 0 0 1 -8 4"/></g>`;
    const nr = (x, y, n) => `<g class="sv-nr"><circle cx="${x}" cy="${y}" r="8"/><text x="${x}" y="${y + 3.5}">${n}</text></g>`;
    const bestek = (x, y1, y2) =>
        `<g class="sv-bestek"><rect x="${x}" y="${y1}" width="6" height="${y2 - y1}" rx="3"/>` +
        `<rect x="${x + 14}" y="${y1 + 14}" width="5" height="${y2 - y1 - 14}" rx="2.5"/>` +
        `<rect x="${x + 11}" y="${y1}" width="11" height="16" rx="3"/>` +
        `<path d="M${x + 13.5} ${y1 - 1}v7M${x + 16.5} ${y1 - 1}v7M${x + 19.5} ${y1 - 1}v7" class="sv-tand"/></g>`;
    const bord = () => `<ellipse class="sv-bord" cx="120" cy="150" rx="96" ry="20"/><ellipse class="sv-bord-in" cx="120" cy="148" rx="66" ry="12"/>`;
    const bordBoven = (cx, cy, r) => `<circle class="sv-bord" cx="${cx}" cy="${cy}" r="${r}"/><circle class="sv-bord-in" cx="${cx}" cy="${cy}" r="${r * 0.7}"/>`;
    const svg = (...delen) => `<svg viewBox="0 0 240 180" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${delen.join("")}</svg>`;

    // Veelgebruikte vormen
    const VIERKANT = "50,20 190,20 190,160 50,160";
    const RUIT = "120,15 195,90 120,165 45,90";
    const RECHTHOEK = "50,55 190,55 190,125 50,125";
    const KWART = "60,30 180,30 180,150 60,150";

    // Stap die bij meerdere vouwen hetzelfde is: ruit -> driehoek (vouw onder)
    const stapRuitDriehoek = {
        titel: t("Driehoek vouwen", "Plier en triangle", "Fold a triangle"),
        tekst: t(
            "Leg het servet als ruit voor je, met een punt naar je toe. Vouw die onderste punt naar de bovenste punt. De vouw ligt nu onderaan.",
            "Posez la serviette en losange, une pointe vers vous. Amenez cette pointe sur la pointe du haut. Le pli se trouve maintenant en bas.",
            "Lay the napkin as a diamond, one point towards you. Fold that bottom point up to the top point. The fold is now at the bottom."
        ),
        beeld: svg(stof(RUIT), lijn(45, 90, 195, 90), pijl(120, 156, 120, 26, 45))
    };

    // Stap: in vieren vouwen
    const stapInVieren = {
        titel: t("In vieren vouwen", "Plier en quatre", "Fold into quarters"),
        tekst: t(
            "Vouw het servet dubbel van onder naar boven (1). Vouw het daarna nog eens dubbel van links naar rechts (2). Je hebt nu een klein vierkant.",
            "Pliez la serviette en deux du bas vers le haut (1), puis encore en deux de gauche à droite (2). Vous obtenez un petit carré.",
            "Fold the napkin in half from bottom to top (1), then in half again from left to right (2). You now have a small square."
        ),
        beeld: svg(stof(VIERKANT), lijn(50, 90, 190, 90), lijn(120, 20, 120, 160),
            pijl(85, 150, 85, 32, 30), nr(68, 148, 1), pijl(58, 50, 182, 50, -26), nr(180, 34, 2))
    };

    // ---------- De vouwen ----------
    window.SERVETVOUWEN = [
        {
            id: "rechthoek", niveau: "basis", minuten: 1,
            naam: t("Klassieke rechthoek", "Rectangle classique", "Classic oblong"),
            kort: t("De snelste vouw voor dagelijks gebruik: plat naast het bord, met de vork erop.",
                "Le pliage le plus rapide au quotidien : à plat à côté de l'assiette, fourchette dessus.",
                "The quickest everyday fold: flat beside the plate, with the fork on top."),
            benodigd: t("Elk servet, stof of papier", "Toute serviette, tissu ou papier", "Any napkin, cloth or paper"),
            stappen: [
                {
                    titel: t("Dubbel vouwen", "Plier en deux", "Fold in half"),
                    tekst: t("Leg het servet plat neer. Vouw de onderkant naar de bovenkant.",
                        "Posez la serviette à plat. Amenez le bord du bas sur le bord du haut.",
                        "Lay the napkin flat. Fold the bottom edge up to the top edge."),
                    beeld: svg(stof(VIERKANT), lijn(50, 90, 190, 90), pijl(120, 150, 120, 30, 40))
                },
                {
                    titel: t("Nog eens dubbel", "Encore en deux", "Fold in half again"),
                    tekst: t("Vouw de linkerkant naar de rechterkant. Je hebt nu een vierkant van een kwart.",
                        "Amenez le côté gauche sur le côté droit. Vous avez un carré quatre fois plus petit.",
                        "Fold the left side over to the right side. You now have a quarter-size square."),
                    beeld: svg(stof(RECHTHOEK), lijn(120, 55, 120, 125), pijl(62, 90, 178, 90, -36))
                },
                {
                    titel: t("In drieën vouwen", "Plier en trois", "Fold in thirds"),
                    tekst: t("Vouw de linkerkant een derde naar binnen, en vouw de rechterkant daar overheen. Je krijgt een smalle strook.",
                        "Rabattez le côté gauche d'un tiers, puis le côté droit par-dessus. Vous obtenez une bande étroite.",
                        "Fold the left third in, then fold the right third over it. You get a narrow strip."),
                    beeld: svg(stof("75,40 165,40 165,140 75,140"), lijn(105, 40, 105, 140), lijn(135, 40, 135, 140),
                        pijl(80, 75, 128, 75, -22), pijl(160, 110, 112, 110, -22))
                },
                {
                    titel: t("Klaarleggen", "Dresser", "Set the table"),
                    tekst: t("Leg de strook links van het bord, met de open rand naar het bord toe. Leg de vork erop.",
                        "Posez la bande à gauche de l'assiette, côté ouvert vers l'assiette. Posez la fourchette dessus.",
                        "Place the strip to the left of the plate, open edge towards the plate. Put the fork on top."),
                    beeld: null
                }
            ],
            tip: t("Strijk elke vouw met de hand glad; scherpe vouwen ogen meteen verzorgd.",
                "Lissez chaque pli à la main : des plis nets font tout de suite soigné.",
                "Smooth every fold by hand; crisp folds look neat straight away."),
            resultaat: svg(bordBoven(160, 92, 58), stof("38,30 82,30 82,154 38,154"), lijn(52, 30, 52, 154), bestek(50, 42, 140))
        },
        {
            id: "driehoek", niveau: "basis", minuten: 1,
            naam: t("Driehoek", "Triangle", "Triangle"),
            kort: t("Eenvoudig en strak op het bord. Ideaal als je veel tafels snel moet dekken.",
                "Simple et net sur l'assiette. Idéal pour dresser beaucoup de tables vite.",
                "Simple and tidy on the plate. Ideal when you need to set many tables quickly."),
            benodigd: t("Vierkant servet, stof of papier", "Serviette carrée, tissu ou papier", "Square napkin, cloth or paper"),
            stappen: [
                {
                    titel: t("Diagonaal vouwen", "Plier en diagonale", "Fold diagonally"),
                    tekst: t("Vouw de hoek linksonder naar de hoek rechtsboven. Je krijgt een grote driehoek.",
                        "Amenez le coin en bas à gauche sur le coin en haut à droite. Vous obtenez un grand triangle.",
                        "Fold the bottom-left corner to the top-right corner. You get a large triangle."),
                    beeld: svg(stof(VIERKANT), lijn(50, 20, 190, 160), pijl(58, 152, 182, 28, 38))
                },
                {
                    titel: t("Punt op punt", "Pointe sur pointe", "Point to point"),
                    tekst: t("Vouw de driehoek nog eens dubbel: leg de linkerpunt op de onderste punt.",
                        "Pliez encore le triangle en deux : amenez la pointe gauche sur la pointe du bas.",
                        "Fold the triangle in half again: bring the left point down onto the bottom point."),
                    beeld: svg(stof("50,20 190,20 190,160"), lijn(190, 20, 120, 90), pijl(60, 26, 184, 150, -40))
                },
                {
                    titel: t("Op het bord leggen", "Poser sur l'assiette", "Place on the plate"),
                    tekst: t("Leg de driehoek midden op het bord, met de lange zijde naar de gast.",
                        "Posez le triangle au centre de l'assiette, le grand côté vers l'invité.",
                        "Place the triangle in the centre of the plate, long side facing the guest."),
                    beeld: null
                }
            ],
            tip: t("Leg alle driehoeken dezelfde kant op; aan een lange tafel valt dat direct op.",
                "Orientez tous les triangles dans le même sens ; sur une longue table, cela se voit tout de suite.",
                "Point all triangles the same way; on a long table it shows immediately."),
            resultaat: svg(bordBoven(120, 90, 78), stof("70,118 170,118 120,58"), lijn(120, 58, 120, 118))
        },
        {
            id: "bestekrol", niveau: "basis", minuten: 2,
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
                    beeld: svg(stof(RUIT), lijn(80, 125, 160, 125), pijl(120, 160, 120, 98, -26))
                },
                {
                    titel: t("Bestek neerleggen", "Poser les couverts", "Lay the cutlery"),
                    tekst: t("Leg mes en vork samen in het midden, met de handvatten op de omgevouwen rand.",
                        "Posez couteau et fourchette ensemble au milieu, manches sur le bord replié.",
                        "Lay the knife and fork together in the middle, handles on the folded edge."),
                    beeld: svg(stof("120,15 195,90 160,125 80,125 45,90"), mooi("80,125 160,125 120,85"), bestek(108, 42, 132))
                },
                {
                    titel: t("Linkerkant over het bestek", "Côté gauche sur les couverts", "Left side over the cutlery"),
                    tekst: t("Vouw de linkerpunt strak over het bestek heen.",
                        "Rabattez la pointe gauche bien serrée par-dessus les couverts.",
                        "Fold the left point tightly over the cutlery."),
                    beeld: svg(stof("120,15 195,90 160,125 80,125 45,90"), mooi("80,125 160,125 120,85"), bestek(108, 42, 132),
                        lijn(100, 35, 100, 125), pijl(52, 92, 118, 92, -28))
                },
                {
                    titel: t("Strak oprollen", "Rouler serré", "Roll up tightly"),
                    tekst: t("Rol het servet met het bestek erin strak op naar rechts, tot aan de punt.",
                        "Roulez la serviette avec les couverts bien serrée vers la droite, jusqu'à la pointe.",
                        "Roll the napkin with the cutlery tightly to the right, up to the point."),
                    beeld: svg(stof("100,35 120,15 195,90 160,125 100,125"), mooi("100,35 100,125 135,125 135,60"),
                        pijl(110, 145, 182, 145, 18), `<circle class="sv-rol" cx="104" cy="145" r="7"/>`)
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
            resultaat: svg(bordBoven(150, 92, 62),
                `<g transform="rotate(-8 70 92)"><rect class="sv-stof" x="54" y="30" width="34" height="124" rx="10"/><line class="sv-lijn" x1="54" y1="70" x2="88" y2="98"/>` +
                `<rect class="sv-bestek-vlak" x="62" y="12" width="6" height="22" rx="3"/><rect class="sv-bestek-vlak" x="73" y="14" width="10" height="20" rx="3"/></g>`)
        },
        {
            id: "bestekzakje", niveau: "basis", minuten: 2,
            naam: t("Bestekzakje", "Pochette à couverts", "Cutlery pocket"),
            kort: t("Een plat zakje met een schuine opening waar het bestek in steekt.",
                "Une pochette plate avec une ouverture en biais où l'on glisse les couverts.",
                "A flat pocket with a diagonal opening that holds the cutlery."),
            benodigd: t("Servet van minstens 40 × 40 cm, bestek", "Serviette d'au moins 40 × 40 cm, couverts", "Napkin of at least 40 × 40 cm, cutlery"),
            stappen: [
                stapInVieren,
                {
                    titel: t("Bovenste laag schuin", "Couche du dessus en biais", "Top layer diagonally"),
                    tekst: t("Leg het vierkant met de losse hoeken rechtsboven. Vouw alleen de bovenste laag schuin naar de hoek linksonder.",
                        "Placez le carré avec les coins libres en haut à droite. Rabattez seulement la couche du dessus en biais vers le coin en bas à gauche.",
                        "Place the square with the loose corners at the top right. Fold only the top layer diagonally to the bottom-left corner."),
                    beeld: svg(stof(KWART), `<path class="sv-laag" d="M170 30 L180 40 M160 30 L180 50"/>`, lijn(60, 30, 180, 150), pijl(172, 38, 70, 140, 34))
                },
                {
                    titel: t("Omdraaien", "Retourner", "Turn over"),
                    tekst: t("Draai het hele servet om. De schuine vouw ligt nu aan de onderkant.",
                        "Retournez toute la serviette. Le pli en biais se trouve maintenant en dessous.",
                        "Turn the whole napkin over. The diagonal fold is now underneath."),
                    beeld: svg(stof(KWART), om())
                },
                {
                    titel: t("Zijkanten naar het midden", "Côtés vers le centre", "Sides to the centre"),
                    tekst: t("Vouw de linkerkant een derde naar het midden en de rechterkant daar overheen.",
                        "Rabattez le côté gauche d'un tiers vers le centre, puis le côté droit par-dessus.",
                        "Fold the left third to the centre, then the right third over it."),
                    beeld: svg(stof(KWART), lijn(100, 30, 100, 150), lijn(140, 30, 140, 150), pijl(66, 70, 128, 70, -24), pijl(174, 112, 112, 112, -24))
                },
                {
                    titel: t("Terugdraaien en vullen", "Retourner et garnir", "Turn back and fill"),
                    tekst: t("Draai het zakje weer om. Steek het bestek in de schuine opening aan de voorkant.",
                        "Retournez la pochette. Glissez les couverts dans l'ouverture en biais, sur le devant.",
                        "Turn the pocket back over. Slide the cutlery into the diagonal opening at the front."),
                    beeld: null
                }
            ],
            tip: t("Vouw de zijkanten precies even breed, dan ligt de schuine opening netjes in het midden.",
                "Rabattez les côtés exactement de la même largeur pour que l'ouverture soit bien centrée.",
                "Fold the sides exactly the same width so the diagonal opening sits neatly in the middle."),
            resultaat: svg(stof("92,36 148,36 148,160 92,160"), bestek(108, 16, 120), mooi("92,92 148,64 148,160 92,160"), lijn(92, 92, 148, 64))
        },
        {
            id: "ring", niveau: "basis", minuten: 1,
            naam: t("Rol met servetring", "Rouleau avec rond", "Roll with napkin ring"),
            kort: t("Opgerold en vastgezet met een ring. Snel en mooi voor grote aantallen.",
                "Roulée et tenue par un rond. Rapide et joli pour de grands nombres.",
                "Rolled up and held with a ring. Quick and attractive for large numbers."),
            benodigd: t("Servet en een servetring", "Serviette et rond de serviette", "Napkin and a napkin ring"),
            stappen: [
                stapInVieren,
                {
                    titel: t("Strak oprollen", "Rouler serré", "Roll up tightly"),
                    tekst: t("Rol het vierkant vanaf de onderkant strak op tot een rol.",
                        "Roulez le carré bien serré à partir du bas.",
                        "Roll the square up tightly from the bottom edge."),
                    beeld: svg(stof(KWART), pijl(150, 146, 150, 40, 26), `<rect class="sv-rol" x="60" y="140" width="120" height="14" rx="7"/>`)
                },
                {
                    titel: t("Ring erom", "Passer le rond", "Add the ring"),
                    tekst: t("Schuif de servetring over de rol tot precies in het midden.",
                        "Glissez le rond sur le rouleau, exactement au milieu.",
                        "Slide the napkin ring over the roll to exactly the middle."),
                    beeld: svg(`<rect class="sv-stof" x="40" y="76" width="160" height="28" rx="14"/>`,
                        `<ellipse class="sv-ring" cx="70" cy="90" rx="9" ry="20"/>`, pijl(80, 58, 118, 58, -14),
                        `<ellipse class="sv-ring sv-ring-doel" cx="120" cy="90" rx="9" ry="20"/>`)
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
            resultaat: svg(bordBoven(120, 90, 80), `<rect class="sv-stof" x="44" y="74" width="152" height="32" rx="16"/>`,
                `<rect class="sv-ring-vlak" x="110" y="68" width="20" height="44" rx="6"/>`)
        },
        {
            id: "kaars", niveau: "basis", minuten: 2,
            naam: t("Kaars", "Bougie", "Candle"),
            kort: t("Een hoge, smalle vouw die rechtop staat. Geeft hoogte aan de tafel.",
                "Un pliage haut et étroit qui tient debout. Donne de la hauteur à la table.",
                "A tall, slim fold that stands upright. Adds height to the table."),
            benodigd: t("Vierkant servet van stof, niet te dun", "Serviette carrée en tissu, pas trop fine", "Square cloth napkin, not too thin"),
            stappen: [
                stapRuitDriehoek,
                {
                    titel: t("Rand omvouwen", "Replier le bord", "Fold up a cuff"),
                    tekst: t("Vouw de lange onderrand ongeveer 3 cm omhoog.",
                        "Repliez le grand bord du bas d'environ 3 cm.",
                        "Fold the long bottom edge up by about 3 cm."),
                    beeld: svg(stof("40,150 200,150 120,70"), lijn(55, 135, 185, 135), pijl(150, 149, 150, 108, -22))
                },
                {
                    titel: t("Omdraaien", "Retourner", "Turn over"),
                    tekst: t("Draai het servet om. De omgevouwen rand ligt nu achter.",
                        "Retournez la serviette. Le bord replié est maintenant derrière.",
                        "Turn the napkin over. The cuff is now at the back."),
                    beeld: svg(stof("55,135 185,135 120,70"), om())
                },
                {
                    titel: t("Strak oprollen", "Rouler serré", "Roll tightly"),
                    tekst: t("Rol het servet vanaf links strak op naar rechts. Houd de onderkant mooi gelijk.",
                        "Roulez la serviette bien serrée de gauche à droite. Gardez le bas bien droit.",
                        "Roll the napkin tightly from left to right. Keep the bottom edge even."),
                    beeld: svg(stof("55,135 185,135 120,70"), `<rect class="sv-rol" x="56" y="98" width="14" height="37" rx="7"/>`, pijl(76, 122, 178, 122, -24))
                },
                {
                    titel: t("Vastzetten en rechtzetten", "Fixer et dresser", "Tuck and stand up"),
                    tekst: t("Stop het laatste puntje in de rand onderaan. Zet de kaars rechtop op het bord.",
                        "Glissez la dernière pointe dans le bord du bas. Posez la bougie debout sur l'assiette.",
                        "Tuck the last point into the cuff at the bottom. Stand the candle upright on the plate."),
                    beeld: null
                }
            ],
            tip: t("Rol strakker dan je denkt: een losse rol zakt in elkaar zodra je hem rechtop zet.",
                "Roulez plus serré que vous ne le pensez : un rouleau lâche s'affaisse dès qu'on le dresse.",
                "Roll tighter than you think: a loose roll collapses as soon as you stand it up."),
            resultaat: svg(bord(), `<rect class="sv-stof" x="102" y="38" width="36" height="110" rx="6"/>`,
                `<path class="sv-lijn-vast" d="M102 70 L138 58 M102 100 L138 88 M102 130 L138 118"/>`,
                `<rect class="sv-mooi" x="100" y="132" width="40" height="16" rx="3"/>`, `<path class="sv-mooi" d="M138 40 L150 18 L126 38 Z"/>`)
        },
        {
            id: "piramide", niveau: "basis", minuten: 2,
            naam: t("Piramide", "Pyramide", "Pyramid"),
            kort: t("Een stevige piramide die rechtop op het bord staat.",
                "Une pyramide stable qui tient debout sur l'assiette.",
                "A sturdy pyramid that stands upright on the plate."),
            benodigd: t("Vierkant servet van stof, liefst licht gesteven", "Serviette carrée en tissu, de préférence légèrement amidonnée", "Square cloth napkin, preferably lightly starched"),
            stappen: [
                stapRuitDriehoek,
                {
                    titel: t("Hoeken naar de top", "Coins vers le sommet", "Corners to the top"),
                    tekst: t("Vouw de linker- en rechterhoek omhoog naar de bovenste punt. Je krijgt een vierkant op zijn punt.",
                        "Relevez les coins gauche et droit jusqu'à la pointe du haut. Vous obtenez un carré posé sur sa pointe.",
                        "Fold the left and right corners up to the top point. You get a square standing on its point."),
                    beeld: svg(stof("40,140 200,140 120,60"), lijn(120, 140, 80, 100), lijn(120, 140, 160, 100),
                        pijl(48, 134, 112, 66, -30), pijl(192, 134, 128, 66, 30))
                },
                {
                    titel: t("Omdraaien", "Retourner", "Turn over"),
                    tekst: t("Draai het servet om.", "Retournez la serviette.", "Turn the napkin over."),
                    beeld: svg(stof("120,60 160,100 120,140 80,100"), lijn(120, 60, 120, 140), om())
                },
                {
                    titel: t("Punt op punt", "Pointe sur pointe", "Point to point"),
                    tekst: t("Vouw de onderste punt naar de bovenste punt. Je hebt weer een driehoek.",
                        "Amenez la pointe du bas sur la pointe du haut. Vous retrouvez un triangle.",
                        "Fold the bottom point up to the top point. You have a triangle again."),
                    beeld: svg(stof("120,60 160,100 120,140 80,100"), lijn(80, 100, 160, 100), pijl(132, 134, 132, 66, -24))
                },
                {
                    titel: t("Rechtzetten", "Dresser", "Stand it up"),
                    tekst: t("Pak de driehoek in het midden van de lange zijde op en vouw hem licht dubbel. Zet hem rechtop: de piramide staat op twee voeten.",
                        "Prenez le triangle au milieu du grand côté et pliez-le légèrement en deux. Posez-le debout : la pyramide tient sur deux pieds.",
                        "Pick the triangle up at the middle of the long side and fold it slightly in half. Stand it up: the pyramid rests on two feet."),
                    beeld: null
                }
            ],
            tip: t("Druk de middenvouw goed aan, dan blijft de piramide de hele avond staan.",
                "Marquez bien le pli central : la pyramide tiendra toute la soirée.",
                "Press the centre fold firmly and the pyramid will stay up all evening."),
            resultaat: svg(bord(), `<polygon class="sv-stof" points="120,30 66,146 120,132"/>`, `<polygon class="sv-mooi" points="120,30 120,132 174,146"/>`)
        },
        {
            id: "waaier-glas", niveau: "basis", minuten: 2,
            naam: t("Waaier in het glas", "Éventail dans le verre", "Fan in a glass"),
            kort: t("Een geplooide waaier die uit het glas komt. Feestelijk en snel.",
                "Un éventail plissé qui sort du verre. Festif et rapide.",
                "A pleated fan rising out of the glass. Festive and quick."),
            benodigd: t("Servet en een glas (wijn- of waterglas)", "Serviette et un verre (à vin ou à eau)", "Napkin and a glass (wine or water)"),
            stappen: [
                {
                    titel: t("Dubbel vouwen", "Plier en deux", "Fold in half"),
                    tekst: t("Vouw het servet dubbel tot een rechthoek.", "Pliez la serviette en deux en rectangle.", "Fold the napkin in half into a rectangle."),
                    beeld: svg(stof(VIERKANT), lijn(50, 90, 190, 90), pijl(120, 150, 120, 30, 40))
                },
                {
                    titel: t("Harmonica plooien", "Plisser en accordéon", "Pleat like a concertina"),
                    tekst: t("Plooi de rechthoek over de hele lengte heen en weer, in plooien van 2 à 3 cm.",
                        "Plissez le rectangle sur toute la longueur, en plis de 2 à 3 cm.",
                        "Pleat the rectangle back and forth along its whole length, in pleats of 2 to 3 cm."),
                    beeld: svg(stof(RECHTHOEK), [70, 90, 110, 130, 150, 170].map((x) => lijn(x, 55, x, 125)).join(""),
                        `<path class="sv-zigzag" d="M50 150 L70 140 L90 150 L110 140 L130 150 L150 140 L170 150 L190 140"/>`)
                },
                {
                    titel: t("Dubbel vouwen", "Plier en deux", "Fold in half"),
                    tekst: t("Druk de plooien samen en vouw de strook in het midden dubbel.",
                        "Serrez les plis et pliez la bande en deux au milieu.",
                        "Press the pleats together and fold the strip in half in the middle."),
                    beeld: svg(`<rect class="sv-stof" x="108" y="20" width="24" height="140" rx="3"/>`,
                        [40, 60, 80, 100, 120, 140].map((y) => `<line class="sv-lijn-vast" x1="108" y1="${y}" x2="132" y2="${y}"/>`).join(""),
                        lijn(96, 90, 144, 90), pijl(140, 150, 140, 30, -30))
                },
                {
                    titel: t("In het glas", "Dans le verre", "Into the glass"),
                    tekst: t("Zet de vouw onderaan in het glas en spreid de plooien bovenaan uit.",
                        "Placez le pli en bas dans le verre et écartez les plis en haut.",
                        "Put the folded end into the glass and spread the pleats at the top."),
                    beeld: null
                }
            ],
            tip: t("Gebruik een glas met een smalle opening; dan blijft de waaier mooi bij elkaar.",
                "Choisissez un verre à ouverture étroite : l'éventail reste bien groupé.",
                "Use a glass with a narrow opening so the fan stays nicely together."),
            resultaat: svg(`<g transform="translate(120 104)">${[-50, -33, -16, 0, 16, 33, 50].map((a, i) => `<rect class="${i % 2 ? "sv-mooi" : "sv-stof"}" x="-7" y="-86" width="14" height="86" rx="3" transform="rotate(${a})"/>`).join("")}</g>`,
                `<path class="sv-glas" d="M92 96 L148 96 L140 132 Q120 142 100 132 Z"/><path class="sv-glas" d="M120 140 L120 160 M100 162 L140 162"/>`)
        },
        {
            id: "waaier", niveau: "gevorderd", minuten: 3,
            naam: t("Staande waaier", "Éventail debout", "Standing fan"),
            kort: t("De klassieke waaier die op het bord op een eigen voetje staat.",
                "L'éventail classique qui tient debout sur l'assiette grâce à son pied.",
                "The classic fan that stands on its own little foot on the plate."),
            benodigd: t("Vierkant servet van stof, licht gesteven", "Serviette carrée en tissu, légèrement amidonnée", "Square cloth napkin, lightly starched"),
            stappen: [
                {
                    titel: t("Dubbel vouwen", "Plier en deux", "Fold in half"),
                    tekst: t("Vouw de bovenkant naar de onderkant. Je hebt een rechthoek.",
                        "Amenez le haut sur le bas. Vous avez un rectangle.",
                        "Fold the top edge down to the bottom edge. You have a rectangle."),
                    beeld: svg(stof(VIERKANT), lijn(50, 90, 190, 90), pijl(120, 30, 120, 150, 40))
                },
                {
                    titel: t("Twee derde plooien", "Plisser les deux tiers", "Pleat two thirds"),
                    tekst: t("Plooi vanaf de linker korte kant ongeveer twee derde als een harmonica, in plooien van 2,5 cm. Laat het laatste derde plat.",
                        "En partant du petit côté gauche, plissez environ les deux tiers en accordéon, plis de 2,5 cm. Laissez le dernier tiers à plat.",
                        "Starting from the short left side, pleat about two thirds like a concertina, in 2.5 cm pleats. Leave the last third flat."),
                    beeld: svg(stof(RECHTHOEK), [65, 80, 95, 110, 125, 140].map((x) => lijn(x, 55, x, 125)).join(""),
                        `<path class="sv-zigzag" d="M50 145 L65 137 L80 145 L95 137 L110 145 L125 137 L140 145"/>`,
                        `<path class="sv-maat" d="M142 145 H190"/>`)
                },
                {
                    titel: t("In de lengte dubbel", "Plier en deux dans la longueur", "Fold in half lengthwise"),
                    tekst: t("Vouw het geheel in de lengte dubbel, met de plooien aan de buitenkant.",
                        "Pliez le tout en deux dans la longueur, plis à l'extérieur.",
                        "Fold the whole thing in half lengthwise, with the pleats on the outside."),
                    beeld: svg(`<rect class="sv-stof" x="60" y="40" width="30" height="100" rx="3"/>`,
                        [55, 70, 85, 100, 115, 130].map((y) => `<line class="sv-lijn-vast" x1="60" y1="${y}" x2="90" y2="${y}"/>`).join(""),
                        stof("90,40 160,40 160,140 90,140"), lijn(50, 90, 170, 90), pijl(175, 135, 175, 45, 22))
                },
                {
                    titel: t("Voetje vouwen", "Former le pied", "Make the foot"),
                    tekst: t("Vouw het platte deel schuin naar beneden en stop het onder de plooien. Dit is het voetje.",
                        "Rabattez la partie plate en biais vers le bas et glissez-la sous les plis. C'est le pied.",
                        "Fold the flat part diagonally down and tuck it under the pleats. This is the foot."),
                    beeld: svg(`<rect class="sv-stof" x="60" y="90" width="30" height="50" rx="3"/>`,
                        [100, 112, 124].map((y) => `<line class="sv-lijn-vast" x1="60" y1="${y}" x2="90" y2="${y}"/>`).join(""),
                        stof("90,90 160,90 160,140 90,140"), lijn(90, 90, 140, 140), pijl(156, 96, 102, 134, 22))
                },
                {
                    titel: t("Rechtzetten", "Dresser", "Stand it up"),
                    tekst: t("Zet de waaier op het voetje en laat los. De plooien vallen vanzelf open.",
                        "Posez l'éventail sur son pied et lâchez : les plis s'ouvrent tout seuls.",
                        "Stand the fan on its foot and let go. The pleats open by themselves."),
                    beeld: null
                }
            ],
            tip: t("Lukt het niet om te blijven staan? Maak de plooien iets smaller en druk het voetje steviger aan.",
                "Il ne tient pas debout ? Faites des plis un peu plus étroits et appuyez mieux sur le pied.",
                "Won't stay up? Make the pleats a little narrower and press the foot more firmly."),
            resultaat: svg(bord(), `<g transform="translate(110 144)">${[-70, -56, -42, -28, -14, 0].map((a, i) => `<rect class="${i % 2 ? "sv-mooi" : "sv-stof"}" x="-6" y="-100" width="12" height="100" rx="3" transform="rotate(${a})"/>`).join("")}</g>`,
                `<polygon class="sv-stof" points="110,144 150,144 116,60"/>`)
        },
        {
            id: "bisschopsmuts", niveau: "gevorderd", minuten: 4,
            naam: t("Bisschopsmuts", "Mitre", "Bishop's hat"),
            kort: t("Dé klassieker van het restaurant: een hoge muts die rond op het bord staat.",
                "LE classique du restaurant : une haute mitre qui se tient en rond sur l'assiette.",
                "The restaurant classic: a tall hat that stands in a round shape on the plate."),
            benodigd: t("Vierkant servet van stof, gesteven (papier is te slap)", "Serviette carrée en tissu, amidonnée (le papier est trop mou)", "Square cloth napkin, starched (paper is too limp)"),
            stappen: [
                {
                    titel: t("Dubbel vouwen", "Plier en deux", "Fold in half"),
                    tekst: t("Vouw de bovenkant naar de onderkant. De gesloten vouw ligt boven.",
                        "Amenez le haut sur le bas. Le pli fermé est en haut.",
                        "Fold the top edge down to the bottom edge. The closed fold is at the top."),
                    beeld: svg(stof(VIERKANT), lijn(50, 90, 190, 90), pijl(120, 30, 120, 150, 40))
                },
                {
                    titel: t("Twee hoeken schuin", "Deux coins en biais", "Two corners diagonally"),
                    tekst: t("Vouw de hoek rechtsboven naar het midden van de onderrand (1). Vouw de hoek linksonder naar het midden van de bovenrand (2).",
                        "Amenez le coin en haut à droite au milieu du bord du bas (1). Amenez le coin en bas à gauche au milieu du bord du haut (2).",
                        "Fold the top-right corner to the middle of the bottom edge (1). Fold the bottom-left corner to the middle of the top edge (2)."),
                    beeld: svg(stof(RECHTHOEK), lijn(120, 55, 190, 125), lijn(50, 55, 120, 125),
                        pijl(184, 60, 126, 120, 22), nr(196, 50, 1), pijl(56, 120, 114, 60, 22), nr(44, 132, 2))
                },
                {
                    titel: t("Omdraaien", "Retourner", "Turn over"),
                    tekst: t("Draai het servet om. Houd de lange kanten horizontaal.",
                        "Retournez la serviette en gardant les grands côtés à l'horizontale.",
                        "Turn the napkin over, keeping the long edges horizontal."),
                    beeld: svg(stof("120,55 190,55 120,125 50,125"), om())
                },
                {
                    titel: t("Onderrand omhoog", "Relever le bas", "Bottom edge up"),
                    tekst: t("Vouw de onderrand omhoog tot de bovenrand. Laat de driehoek die achter vastzit naar beneden uitsteken.",
                        "Relevez le bord du bas jusqu'au bord du haut. Laissez dépasser vers le bas le triangle coincé derrière.",
                        "Fold the bottom edge up to the top edge. Let the triangle trapped behind stick out downwards."),
                    beeld: svg(stof("120,55 190,55 120,125 50,125"), lijn(85, 90, 155, 90), pijl(100, 120, 100, 62, -24))
                },
                {
                    titel: t("Rechts in de zak", "Droite dans la poche", "Right into the pocket"),
                    tekst: t("Draai om. Vouw de rechterkant naar links en stop de punt in de zak van de linkerdriehoek.",
                        "Retournez. Rabattez le côté droit vers la gauche et glissez la pointe dans la poche du triangle gauche.",
                        "Turn over. Fold the right side to the left and tuck its point into the pocket of the left triangle."),
                    beeld: svg(stof("50,70 190,70 190,110 50,110"), stof("50,70 95,70 50,28"), stof("145,110 190,110 190,152"),
                        lijn(120, 70, 120, 110), pijl(182, 90, 70, 90, -32), om())
                },
                {
                    titel: t("Links in de zak", "Gauche dans la poche", "Left into the pocket"),
                    tekst: t("Draai weer om en doe hetzelfde met de andere kant: linkerkant naar rechts, punt in de zak.",
                        "Retournez à nouveau et faites de même avec l'autre côté : gauche vers la droite, pointe dans la poche.",
                        "Turn over again and do the same on the other side: left side to the right, point into the pocket."),
                    beeld: svg(stof("70,70 170,70 170,110 70,110"), stof("120,70 170,70 120,26"), pijl(76, 90, 160, 90, 30), om())
                },
                {
                    titel: t("Rond opzetten", "Ouvrir en rond", "Open into a round"),
                    tekst: t("Zet de muts rechtop en duw de binnenkant met je vingers rond, tot hij vanzelf blijft staan.",
                        "Posez la mitre debout et arrondissez l'intérieur avec les doigts jusqu'à ce qu'elle tienne seule.",
                        "Stand the hat up and push the inside round with your fingers until it stands by itself."),
                    beeld: null
                }
            ],
            tip: t("Oefen eerst met één servet. Lukt de laatste stap niet, controleer dan of de twee schuine hoeken in stap 2 precies op het midden liggen.",
                "Entraînez-vous d'abord avec une serviette. Si la dernière étape coince, vérifiez que les deux coins de l'étape 2 tombent bien au milieu.",
                "Practise with one napkin first. If the last step won't work, check that the two corners in step 2 land exactly on the middle."),
            resultaat: svg(bord(), `<path class="sv-mooi" d="M126 148 L126 78 L158 38 L182 76 L182 146 Q154 154 126 148 Z"/>`,
                `<path class="sv-stof" d="M58 146 L58 84 L102 24 L146 84 L146 148 Q102 156 58 146 Z"/>`,
                `<path class="sv-lijn-vast" d="M102 24 L102 152 M58 84 L146 84"/>`)
        },
        {
            id: "roos", niveau: "gevorderd", minuten: 3,
            naam: t("Roos", "Rose", "Rose"),
            kort: t("Een opgerolde roos met twee blaadjes. Mooi voor een feestelijk diner.",
                "Une rose roulée avec deux feuilles. Belle pour un dîner de fête.",
                "A rolled rose with two leaves. Lovely for a festive dinner."),
            benodigd: t("Vierkant servet van zachte stof, liefst met een kleur", "Serviette carrée en tissu souple, de préférence colorée", "Square napkin of soft fabric, ideally coloured"),
            stappen: [
                stapRuitDriehoek,
                {
                    titel: t("Oprollen tot onder de punt", "Rouler jusque sous la pointe", "Roll up to below the point"),
                    tekst: t("Rol vanaf de lange onderrand strak op, tot ongeveer 5 cm onder de punt.",
                        "Roulez serré à partir du grand bord du bas, jusqu'à environ 5 cm sous la pointe.",
                        "Roll up tightly from the long bottom edge to about 5 cm below the point."),
                    beeld: svg(stof("40,150 200,150 120,70"), `<rect class="sv-rol" x="42" y="138" width="156" height="14" rx="7"/>`,
                        lijn(95, 95, 145, 95), pijl(150, 134, 150, 100, -14))
                },
                {
                    titel: t("Spiraal draaien", "Enrouler en spirale", "Coil into a spiral"),
                    tekst: t("Draai de rol vanaf één uiteinde als een slakkenhuis in elkaar. De driehoekige punt blijft onderaan.",
                        "Enroulez le boudin sur lui-même depuis un bout, comme une coquille d'escargot. La pointe reste en dessous.",
                        "Coil the roll from one end like a snail shell. The triangular point stays underneath."),
                    beeld: svg(stof("95,95 145,95 120,70"), `<rect class="sv-rol" x="30" y="95" width="180" height="20" rx="10"/>`,
                        `<path class="sv-pijl" d="M44 92 C44 60 82 58 86 84"/>`)
                },
                {
                    titel: t("Blaadjes uittrekken", "Sortir les feuilles", "Pull out the leaves"),
                    tekst: t("Stop het losse uiteinde onder de roos. Draai hem om en trek de twee punten naar buiten als blaadjes.",
                        "Rentrez le bout libre sous la rose. Retournez-la et tirez les deux pointes vers l'extérieur pour faire les feuilles.",
                        "Tuck the loose end under the rose. Turn it over and pull the two points outwards as leaves."),
                    beeld: null
                }
            ],
            tip: t("Houd de spiraal tijdens het draaien plat op tafel; zo valt hij niet uit elkaar.",
                "Gardez la spirale à plat sur la table en l'enroulant : elle ne se défait pas.",
                "Keep the spiral flat on the table while coiling so it doesn't come apart."),
            resultaat: svg(bordBoven(120, 92, 80), `<path class="sv-blad" d="M120 110 L64 150 L84 100 Z"/>`, `<path class="sv-blad" d="M120 110 L176 150 L156 100 Z"/>`,
                `<circle class="sv-stof" cx="120" cy="88" r="36"/>`, `<path class="sv-lijn-vast" d="M120 88 m-6 0 a6 6 0 1 1 12 0 a12 12 0 1 1 -24 0 a18 18 0 1 1 36 0 a24 24 0 1 1 -48 0"/>`)
        }
    ];
})();
