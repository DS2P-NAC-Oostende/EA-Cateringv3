// =============================================================
// Servetvouwen - de vouwen zelf
// -------------------------------------------------------------
// LEERMODUS - een vouw toevoegen of aanpassen:
//   1. Kopieer één blok uit de lijst VOUWEN (tussen { en }).
//   2. Geef het een nieuw, uniek id (kleine letters, geen spaties).
//   3. Vul de teksten in voor nl, fr en en. Ontbreekt er één, dan
//      wordt de Nederlandse tekst getoond.
//   4. niveau: "basis" of "gevorderd". minuten: een getal.
//   5. resultaat: een SVG met viewBox "0 0 200 160". Gebruik de kleuren
//      uit KLEUR hieronder zodat het in de huisstijl past.
// De pagina servetvouwen.html leest deze lijst; er is verder niets
// om aan te passen.
// =============================================================

(function () {
    "use strict";

    const KLEUR = { navy: "#0f1c3f", goud: "#c5a059", licht: "#e6e1d6" };
    const n = KLEUR.navy, g = KLEUR.goud, l = KLEUR.licht, w = "#ffffff";

    const SVG = {
        waaier: `<svg viewBox="0 0 200 160"><g transform="translate(100,150)">${[-54, -36, -18, 0, 18, 36, 54].map((a, i) => `<rect x="-9" y="-130" width="18" height="130" rx="3" fill="${i % 2 ? g : n}" transform="rotate(${a})"/>`).join("")}</g><rect x="88" y="142" width="24" height="12" rx="3" fill="${n}"/></svg>`,
        roos: `<svg viewBox="0 0 200 160"><path d="M100 20 C130 10 160 40 150 70 C180 90 160 130 120 125 C110 150 70 150 60 125 C20 130 10 90 45 70 C35 40 70 10 100 20Z" fill="${l}" stroke="${n}" stroke-width="2"/><circle cx="100" cy="80" r="34" fill="${n}"/><circle cx="100" cy="80" r="22" fill="none" stroke="${g}" stroke-width="3"/><circle cx="100" cy="80" r="10" fill="${g}"/><rect x="92" y="112" width="16" height="36" fill="${g}"/></svg>`,
        bestekzakje: `<svg viewBox="0 0 200 160"><rect x="45" y="60" width="110" height="80" rx="4" fill="${l}" stroke="${n}" stroke-width="2"/><path d="M45 60 L100 100 L155 60" fill="${w}" stroke="${n}" stroke-width="2"/><rect x="92" y="30" width="6" height="70" rx="3" fill="${g}"/><rect x="82" y="30" width="26" height="12" rx="3" fill="${n}"/><rect x="112" y="30" width="6" height="58" rx="3" fill="${n}"/></svg>`,
        ring: `<svg viewBox="0 0 200 160"><ellipse cx="100" cy="80" rx="48" ry="48" fill="none" stroke="${g}" stroke-width="10"/><rect x="40" y="66" width="120" height="28" rx="14" fill="${n}"/><rect x="40" y="72" width="120" height="4" fill="${w}" opacity="0.35"/></svg>`,
        mijter: `<svg viewBox="0 0 200 160"><polygon points="100,15 55,140 145,140" fill="${n}"/><polygon points="100,15 100,140 145,140" fill="${g}" opacity="0.85"/><rect x="55" y="120" width="90" height="20" fill="${l}" stroke="${n}" stroke-width="1.5"/></svg>`,
        kelk: `<svg viewBox="0 0 200 160"><path d="M55 30 L145 30 L120 120 L80 120 Z" fill="${n}"/><path d="M55 30 L145 30 L138 42 L62 42 Z" fill="${g}"/><rect x="88" y="120" width="24" height="18" fill="${n}"/><rect x="62" y="136" width="76" height="10" rx="4" fill="${g}"/></svg>`,
        tent: `<svg viewBox="0 0 200 160"><polygon points="100,25 30,135 170,135" fill="${l}" stroke="${n}" stroke-width="2"/><polygon points="100,25 100,135 170,135" fill="${n}" opacity="0.85"/><line x1="30" y1="135" x2="170" y2="135" stroke="${g}" stroke-width="5"/></svg>`,
        strik: `<svg viewBox="0 0 200 160"><polygon points="100,80 35,45 35,115" fill="${n}"/><polygon points="100,80 165,45 165,115" fill="${n}"/><circle cx="100" cy="80" r="12" fill="${g}"/><rect x="92" y="88" width="16" height="50" fill="${g}" opacity="0.8"/></svg>`,
        boot: `<svg viewBox="0 0 200 160"><polygon points="100,20 100,100 150,100" fill="${g}"/><polygon points="95,20 95,100 50,100" fill="${l}" stroke="${n}" stroke-width="1.5"/><path d="M30 105 L170 105 L145 135 L55 135 Z" fill="${n}"/></svg>`,
        vlinder: `<svg viewBox="0 0 200 160"><path d="M100 80 C60 30 20 30 30 70 C40 90 70 90 100 80Z" fill="${n}"/><path d="M100 80 C140 30 180 30 170 70 C160 90 130 90 100 80Z" fill="${n}"/><path d="M100 80 C70 120 35 120 45 100 C55 85 80 90 100 80Z" fill="${g}"/><path d="M100 80 C130 120 165 120 155 100 C145 85 120 90 100 80Z" fill="${g}"/><rect x="96" y="55" width="8" height="55" rx="4" fill="${n}"/></svg>`,
        kaars: `<svg viewBox="0 0 200 160"><rect x="82" y="60" width="36" height="88" rx="6" fill="${l}" stroke="${n}" stroke-width="2"/><path d="M100 18 C120 40 120 58 100 62 C80 58 80 40 100 18Z" fill="${g}"/><line x1="82" y1="90" x2="118" y2="90" stroke="${n}" stroke-width="1.5"/><line x1="82" y1="120" x2="118" y2="120" stroke="${n}" stroke-width="1.5"/></svg>`
    };

    window.SERVETVOUWEN = [
        {
            id: "waaier", niveau: "basis", minuten: 1,
            naam: { nl: "Waaier", fr: "Éventail", en: "Fan" },
            kort: { nl: "Een klassieke waaier die rechtop op het bord of in het glas staat.", fr: "Un éventail classique qui tient debout sur l'assiette ou dans le verre.", en: "A classic fan that stands upright on the plate or in the glass." },
            benodigd: { nl: "Servet van minimaal 40 × 40 cm, dun stof of papier", fr: "Serviette d'au moins 40 × 40 cm, tissu fin ou papier", en: "Napkin of at least 40 × 40 cm, thin fabric or paper" },
            stappen: [
                { titel: { nl: "Servet neerleggen", fr: "Serviette à plat", en: "Lay the napkin flat" }, tekst: { nl: "Leg het servet plat neer met de mooie kant naar beneden.", fr: "Posez la serviette à plat, le beau côté vers le bas.", en: "Lay the napkin flat with the nice side facing down." } },
                { titel: { nl: "Harmonica vouwen", fr: "Plier en accordéon", en: "Fold like a concertina" }, tekst: { nl: "Vouw het servet in de lengte heen en weer in gelijke plooien van ongeveer 2 à 3 cm.", fr: "Pliez la serviette en longueur, en plis égaux d'environ 2 à 3 cm, comme un accordéon.", en: "Fold the napkin lengthwise back and forth in even pleats of about 2 to 3 cm." } },
                { titel: { nl: "Midden vastpakken", fr: "Tenir le milieu", en: "Hold the middle" }, tekst: { nl: "Knijp het midden dicht en houd dat punt stevig vast met één hand.", fr: "Serrez le milieu et tenez fermement ce point d'une main.", en: "Pinch the middle closed and hold that point firmly with one hand." } },
                { titel: { nl: "Uiteinden gelijk maken", fr: "Égaliser les bords", en: "Even out the edges" }, tekst: { nl: "Trek de onderste plooien recht, zodat de onderkant netjes gelijk loopt.", fr: "Redressez les plis du bas pour que le bord soit bien droit.", en: "Straighten the lower pleats so the bottom edge lines up." } },
                { titel: { nl: "Uitspreiden", fr: "Déployer", en: "Spread out" }, tekst: { nl: "Spreid de bovenkant voorzichtig uit tot een waaier en zet hem rechtop op de voet.", fr: "Écartez doucement le haut en éventail et posez-le debout sur le pied.", en: "Gently fan out the top and stand it upright on its base." } }
            ],
            tip: { nl: "Houd de plooien even breed; dan blijft de waaier mooi symmetrisch.", fr: "Des plis de même largeur donnent un éventail symétrique.", en: "Keep the pleats the same width for a symmetrical fan." },
            resultaat: SVG.waaier
        },
        {
            id: "roos", niveau: "gevorderd", minuten: 3,
            naam: { nl: "Roos", fr: "Rose", en: "Rose" },
            kort: { nl: "Een roos op een steel van opgerold servet, ideaal voor het bord van een gast.", fr: "Une rose sur une tige de serviette roulée, idéale sur l'assiette d'un invité.", en: "A rose on a stem of rolled napkin, ideal on a guest's plate." },
            benodigd: { nl: "Vierkant servet van stof, niet te stijf gestreken", fr: "Serviette carrée en tissu, pas trop amidonnée", en: "Square cloth napkin, not too starched" },
            stappen: [
                { titel: { nl: "Vierkant klaarleggen", fr: "Étendre en carré", en: "Lay it square" }, tekst: { nl: "Leg het servet vierkant voor je neer met de mooie kant naar boven.", fr: "Posez la serviette carrée devant vous, le beau côté vers le haut.", en: "Lay the napkin square in front of you, nice side up." } },
                { titel: { nl: "Strak oprollen", fr: "Rouler serré", en: "Roll tightly" }, tekst: { nl: "Pak één punt vast en rol het servet strak op tot een lange, stevige worst.", fr: "Prenez un coin et roulez la serviette serré en un long boudin bien ferme.", en: "Grip one corner and roll the napkin tightly into a long, firm roll." } },
                { titel: { nl: "Spiraal beginnen", fr: "Former la spirale", en: "Start the spiral" }, tekst: { nl: "Begin aan het uiteinde en draai de worst op zichzelf tot een spiraal. Houd die met één hand vast.", fr: "Commencez au bout et enroulez le boudin sur lui-même en spirale ; tenez-la d'une main.", en: "Start at the end and coil the roll around itself into a spiral; hold it with one hand." } },
                { titel: { nl: "Losse einde wegwerken", fr: "Rentrer le bout", en: "Tuck the loose end" }, tekst: { nl: "Stop het losse einde onder de onderkant van de spiraal, zodat hij vastzit.", fr: "Glissez le bout libre sous la base de la spirale pour le fixer.", en: "Tuck the loose end under the base of the spiral so it stays put." } },
                { titel: { nl: "Blaadjes vormen", fr: "Former les pétales", en: "Shape the petals" }, tekst: { nl: "Zet de roos rechtop en trek de buitenste lagen zachtjes naar buiten. Hoe meer je trekt, hoe opener de roos.", fr: "Posez la rose debout et tirez doucement les couches extérieures ; plus vous tirez, plus elle s'ouvre.", en: "Stand the rose upright and gently pull the outer layers outward; the more you pull, the more open it gets." } }
            ],
            tip: { nl: "Rol niet te los, dan valt de roos uit elkaar.", fr: "Ne roulez pas trop lâche, sinon la rose se défait.", en: "Don't roll too loosely or the rose will fall apart." },
            resultaat: SVG.roos
        },
        {
            id: "bestekzakje", niveau: "basis", minuten: 1,
            naam: { nl: "Bestekzakje", fr: "Pochette couverts", en: "Cutlery pouch" },
            kort: { nl: "Een envelopje met het bestek erin, zodat het klaarligt voor de gast.", fr: "Une petite pochette contenant les couverts, prête pour l'invité.", en: "A little pouch with the cutlery inside, ready for the guest." },
            benodigd: { nl: "Servet van minimaal 40 × 40 cm, bestek (vork, mes, lepel)", fr: "Serviette d'au moins 40 × 40 cm, couverts (fourchette, couteau, cuillère)", en: "Napkin of at least 40 × 40 cm, cutlery (fork, knife, spoon)" },
            stappen: [
                { titel: { nl: "Ruit leggen", fr: "Poser en losange", en: "Set it as a diamond" }, tekst: { nl: "Leg het servet als ruit voor je neer, met één punt naar je toe.", fr: "Posez la serviette en losange, une pointe vers vous.", en: "Place the napkin as a diamond, one point towards you." } },
                { titel: { nl: "Onderste punt omhoog", fr: "Replier la pointe du bas", en: "Fold the bottom point up" }, tekst: { nl: "Vouw de onderste punt omhoog tot ongeveer een derde van het servet.", fr: "Repliez la pointe du bas vers le haut, sur environ un tiers de la serviette.", en: "Fold the bottom point up to about a third of the napkin." } },
                { titel: { nl: "Bestek neerleggen", fr: "Déposer les couverts", en: "Place the cutlery" }, tekst: { nl: "Leg het bestek op die omgevouwen rand, net boven het midden, met de steel naar buiten.", fr: "Posez les couverts sur ce rebord replié, juste au-dessus du milieu, manches vers l'extérieur.", en: "Lay the cutlery on that folded edge, just above the middle, handles outward." } },
                { titel: { nl: "Zijkanten inslaan", fr: "Rabattre les côtés", en: "Fold in the sides" }, tekst: { nl: "Vouw de linker- en rechterpunt naar het midden, over het bestek heen.", fr: "Repliez les pointes gauche et droite vers le centre, par-dessus les couverts.", en: "Fold the left and right points to the middle, over the cutlery." } },
                { titel: { nl: "Bovenste punt afsluiten", fr: "Fermer le haut", en: "Close the top" }, tekst: { nl: "Vouw de bovenste punt naar beneden over het geheel, keer het pakje om en leg het met de vouw naar beneden.", fr: "Repliez la pointe du haut sur le tout, retournez la pochette et posez-la pli vers le bas.", en: "Fold the top point down over everything, turn the pouch over and place it fold-side down." } }
            ],
            tip: { nl: "Leg het bestek altijd op dezelfde manier, dan ziet elke gast hetzelfde pakje.", fr: "Placez toujours les couverts de la même façon pour que chaque pochette soit identique.", en: "Always place the cutlery the same way so every pouch looks identical." },
            resultaat: SVG.bestekzakje
        },
        {
            id: "ring", niveau: "basis", minuten: 1,
            naam: { nl: "Ring", fr: "Rond de serviette", en: "Napkin ring" },
            kort: { nl: "Het servet rolt zich vast in de ring. Snel en goed voor grote aantallen.", fr: "La serviette se fixe dans le rond. Rapide et idéal pour de grands groupes.", en: "The napkin locks into the ring. Quick and great for large numbers." },
            benodigd: { nl: "Servet en een servetring", fr: "Serviette et un rond de serviette", en: "Napkin and a napkin ring" },
            stappen: [
                { titel: { nl: "Dubbel vouwen", fr: "Plier en deux, deux fois", en: "Fold in half twice" }, tekst: { nl: "Vouw het servet in de helft en nog eens in de helft, zodat je een vierkant krijgt.", fr: "Pliez la serviette en deux, puis encore en deux, pour obtenir un carré.", en: "Fold the napkin in half and again in half to make a square." } },
                { titel: { nl: "Oprollen", fr: "Rouler", en: "Roll it up" }, tekst: { nl: "Rol het vierkant van één kant strak op tot een smalle rol.", fr: "Roulez le carré serré depuis un côté, en un rouleau étroit.", en: "Roll the square tightly from one side into a narrow roll." } },
                { titel: { nl: "Door de ring steken", fr: "Passer dans le rond", en: "Pass through the ring" }, tekst: { nl: "Steek de rol door de servetring.", fr: "Passez le rouleau dans le rond.", en: "Push the roll through the napkin ring." } },
                { titel: { nl: "Centreren", fr: "Centrer", en: "Centre it" }, tekst: { nl: "Schuif de ring naar het midden, zodat de gesloten zijde achter ligt.", fr: "Glissez le rond au centre, le côté fermé à l'arrière.", en: "Slide the ring to the middle, with the closed side at the back." } },
                { titel: { nl: "Uiteinden gelijk trekken", fr: "Égaliser les pans", en: "Even out the ends" }, tekst: { nl: "Trek de twee uiteinden gelijk en zet het servet op het bord.", fr: "Égalisez les deux pans et posez la serviette sur l'assiette.", en: "Even out both ends and place the napkin on the plate." } }
            ],
            tip: { nl: "Strak oprollen voorkomt dat het servet in de ring verschuift.", fr: "Un roulage serré évite que la serviette glisse dans le rond.", en: "Rolling tightly stops the napkin shifting in the ring." },
            resultaat: SVG.ring
        },
        {
            id: "mijter", niveau: "gevorderd", minuten: 3,
            naam: { nl: "Bisschopsmijter", fr: "Mitre", en: "Bishop's mitre" },
            kort: { nl: "Een hoge, spitse vorm die op het bord een feestelijke indruk maakt.", fr: "Une forme haute et pointue, très festive sur l'assiette.", en: "A tall, pointed shape that looks festive on the plate." },
            benodigd: { nl: "Vierkant servet van stof, bij voorkeur iets stijver dan voor de waaier", fr: "Serviette carrée en tissu, de préférence un peu plus raide que pour l'éventail", en: "Square cloth napkin, preferably a bit stiffer than for the fan" },
            stappen: [
                { titel: { nl: "Driehoek vouwen", fr: "Plier en triangle", en: "Fold a triangle" }, tekst: { nl: "Vouw het servet diagonaal dubbel tot een driehoek, met de punt naar boven.", fr: "Pliez la serviette en diagonale pour former un triangle, pointe vers le haut.", en: "Fold the napkin diagonally in half to a triangle, point upwards." } },
                { titel: { nl: "Onderhoeken optrekken", fr: "Relever les coins du bas", en: "Lift the bottom corners" }, tekst: { nl: "Vouw de twee onderste hoeken omhoog naar de bovenste punt, zodat er een ruit ontstaat.", fr: "Repliez les deux coins du bas vers la pointe du haut pour former un losange.", en: "Fold the two bottom corners up to the top point to form a diamond." } },
                { titel: { nl: "Onderrand opvouwen", fr: "Replier le bas", en: "Fold the bottom edge" }, tekst: { nl: "Vouw de onderste rand ongeveer een derde omhoog.", fr: "Repliez le bord du bas vers le haut, sur environ un tiers.", en: "Fold the bottom edge up by about a third." } },
                { titel: { nl: "Omdraaien", fr: "Retourner", en: "Turn over" }, tekst: { nl: "Draai het servet om, zodat de opgevouwen rand onderaan zit.", fr: "Retournez la serviette, le rebord replié en bas.", en: "Turn the napkin over so the folded edge is at the bottom." } },
                { titel: { nl: "Zijkanten invouwen", fr: "Rabattre les côtés", en: "Fold in the sides" }, tekst: { nl: "Vouw de linker- en rechterzijde naar het midden, zodat de wanden van de mijter ontstaan.", fr: "Repliez les côtés gauche et droit vers le centre pour former les parois de la mitre.", en: "Fold the left and right sides to the middle to form the mitre's walls." } },
                { titel: { nl: "Punt openen", fr: "Ouvrir la pointe", en: "Open the tip" }, tekst: { nl: "Zet de mijter rechtop en open de bovenkant tot een punt.", fr: "Posez la mitre debout et ouvrez le haut en pointe.", en: "Stand the mitre upright and open the top into a point." } }
            ],
            tip: { nl: "Oefen eerst met een proefservet voordat je hem op de dag zelf gebruikt.", fr: "Entraînez-vous d'abord avec une serviette d'essai avant le service.", en: "Practise with a test napkin before using it on the day." },
            resultaat: SVG.mijter
        },
        {
            id: "kelk", niveau: "basis", minuten: 1,
            naam: { nl: "Kelk", fr: "Calice", en: "Goblet" },
            kort: { nl: "Een kleine beker die rechtop staat, geschikt voor brood of een kleine bijlage.", fr: "Un petit gobelet tenant debout, pour le pain ou un petit accompagnement.", en: "A small cup that stands upright, suitable for bread or a small side." },
            benodigd: { nl: "Vierkant servet van minimaal 40 × 40 cm", fr: "Serviette carrée d'au moins 40 × 40 cm", en: "Square napkin of at least 40 × 40 cm" },
            stappen: [
                { titel: { nl: "Driehoek vouwen", fr: "Plier en triangle", en: "Fold a triangle" }, tekst: { nl: "Vouw het vierkante servet diagonaal dubbel tot een driehoek.", fr: "Pliez la serviette carrée en diagonale pour former un triangle.", en: "Fold the square napkin diagonally in half to a triangle." } },
                { titel: { nl: "Onderhoeken naar de punt", fr: "Relever les coins", en: "Lift the corners" }, tekst: { nl: "Vouw de twee onderste hoeken omhoog naar de bovenste punt, zodat er een ruit ontstaat.", fr: "Repliez les deux coins du bas vers la pointe du haut pour former un losange.", en: "Fold the two bottom corners up to the top point to form a diamond." } },
                { titel: { nl: "Onderrand omhoog", fr: "Replier le bas", en: "Fold the bottom up" }, tekst: { nl: "Vouw de onderste rand ongeveer 2 cm omhoog.", fr: "Repliez le bord du bas d'environ 2 cm.", en: "Fold the bottom edge up about 2 cm." } },
                { titel: { nl: "Omdraaien en oprollen", fr: "Retourner et rouler", en: "Turn and roll" }, tekst: { nl: "Draai het servet om en rol de onderkant losjes op tot een kegel.", fr: "Retournez la serviette et roulez le bas, sans serrer, en cône.", en: "Turn the napkin over and loosely roll the bottom into a cone." } },
                { titel: { nl: "Rechtzetten", fr: "Redresser", en: "Stand upright" }, tekst: { nl: "Zet de kelk rechtop en open de bovenkant iets, zodat er een kom ontstaat.", fr: "Posez le calice debout et ouvrez légèrement le haut pour former une coupe.", en: "Stand the goblet upright and open the top slightly to form a bowl." } }
            ],
            tip: { nl: "Hoe losser je oprolt, hoe breder de kelk.", fr: "Plus le roulage est lâche, plus le calice est large.", en: "The looser the roll, the wider the goblet." },
            resultaat: SVG.kelk
        },
        {
            id: "tent", niveau: "basis", minuten: 1,
            naam: { nl: "Tent", fr: "Chapiteau", en: "Tent" },
            kort: { nl: "Een simpele, stevige driehoek die je snel voor veel gasten maakt.", fr: "Un triangle simple et stable, rapide à faire pour beaucoup d'invités.", en: "A simple, sturdy triangle you can make quickly for many guests." },
            benodigd: { nl: "Vierkant servet van minimaal 40 × 40 cm", fr: "Serviette carrée d'au moins 40 × 40 cm", en: "Square napkin of at least 40 × 40 cm" },
            stappen: [
                { titel: { nl: "Vierkant leggen", fr: "Étendre en carré", en: "Lay it square" }, tekst: { nl: "Leg het servet vierkant voor je neer.", fr: "Posez la serviette carrée devant vous.", en: "Lay the napkin square in front of you." } },
                { titel: { nl: "Diagonaal vouwen", fr: "Plier en diagonale", en: "Fold diagonally" }, tekst: { nl: "Vouw het servet diagonaal dubbel tot een driehoek, met de dubbele vouw boven.", fr: "Pliez en diagonale pour former un triangle, le pli double en haut.", en: "Fold diagonally to a triangle with the double fold at the top." } },
                { titel: { nl: "Rand strak strijken", fr: "Lisser le pli", en: "Smooth the fold" }, tekst: { nl: "Strijk de vouw glad met je handen, zodat hij scherp is.", fr: "Lissez le pli avec les mains pour qu'il soit net.", en: "Smooth the fold with your hands so it's crisp." } },
                { titel: { nl: "Zijden openen", fr: "Ouvrir les côtés", en: "Open the sides" }, tekst: { nl: "Pak de onderkant van de driehoek vast en open de twee zijden iets, zodat hij rechtop komt te staan.", fr: "Tenez le bas du triangle et écartez légèrement les deux côtés pour qu'il tienne debout.", en: "Hold the bottom of the triangle and open the two sides slightly so it stands upright." } },
                { titel: { nl: "Neerzetten", fr: "Poser", en: "Place it" }, tekst: { nl: "Zet de tent op het bord met de dubbele vouw boven, zodat de voorkant naar de gast wijst.", fr: "Posez la tente sur l'assiette, le pli double vers le haut, face à l'invité.", en: "Place the tent on the plate with the double fold at the top, facing the guest." } }
            ],
            tip: { nl: "Vouw de onderrand een tweede keer om; dan staat hij steviger op een gladde tafel.", fr: "Repliez le bas une seconde fois pour qu'il tienne mieux sur une table lisse.", en: "Fold the bottom edge over a second time so it stands more firmly on a smooth table." },
            resultaat: SVG.tent
        },
        {
            id: "strik", niveau: "basis", minuten: 2,
            naam: { nl: "Strik", fr: "Nœud", en: "Bow" },
            kort: { nl: "Een strik om een glas of op een bord, voor een feestelijke tafel.", fr: "Un nœud autour d'un verre ou sur une assiette, pour une table festive.", en: "A bow around a glass or on a plate, for a festive table." },
            benodigd: { nl: "Vierkant servet van stof, plus een smal strookje of een servetring", fr: "Serviette carrée en tissu, plus une bande étroite ou un rond", en: "Square cloth napkin, plus a narrow strip or a napkin ring" },
            stappen: [
                { titel: { nl: "Harmonica vouwen", fr: "Plier en accordéon", en: "Fold like a concertina" }, tekst: { nl: "Vouw het servet in smalle, gelijke plooien heen en weer, net als bij de waaier.", fr: "Pliez la serviette en plis étroits et égaux, comme pour l'éventail.", en: "Fold the napkin in narrow, even pleats back and forth, as for the fan." } },
                { titel: { nl: "Midden vastpakken", fr: "Tenir le milieu", en: "Hold the middle" }, tekst: { nl: "Knijp het midden van de harmonica dicht en houd het vast.", fr: "Serrez le milieu de l'accordéon et tenez-le.", en: "Pinch the middle of the concertina closed and hold it." } },
                { titel: { nl: "Strookje omheen", fr: "Bande autour", en: "Wrap a strip" }, tekst: { nl: "Wikkel een smal strookje of een servetuiteinde één keer om het midden.", fr: "Enroulez une bande étroite, ou un bout de serviette, une fois autour du milieu.", en: "Wrap a narrow strip or a napkin end once around the middle." } },
                { titel: { nl: "Vastzetten", fr: "Fixer", en: "Secure it" }, tekst: { nl: "Draai het strookje aan de achterkant vast, zodat het midden blijft zitten.", fr: "Fixez la bande à l'arrière pour que le centre tienne.", en: "Secure the strip at the back so the middle stays in place." } },
                { titel: { nl: "Strik afwerken", fr: "Finir le nœud", en: "Finish the bow" }, tekst: { nl: "Spreid de twee lussen aan de voorkant en trek de uiteinden gelijk.", fr: "Écartez les deux boucles devant et égalisez les extrémités.", en: "Spread the two loops at the front and even out the ends." } }
            ],
            tip: { nl: "Neem stof met wat body; dun papier zakt snel door.", fr: "Un tissu un peu ferme tient mieux ; le papier fin s'affaisse vite.", en: "Use fabric with some body; thin paper sags quickly." },
            resultaat: SVG.strik
        },
        {
            id: "boot", niveau: "gevorderd", minuten: 3,
            naam: { nl: "Boot", fr: "Bateau", en: "Boat" },
            kort: { nl: "Een scheepje dat op het bord ligt, leuk bij een thema-tafel.", fr: "Un petit bateau posé sur l'assiette, idéal pour une table à thème.", en: "A little boat on the plate, fun for a themed table." },
            benodigd: { nl: "Vierkant servet van stof of papier", fr: "Serviette carrée en tissu ou en papier", en: "Square napkin of cloth or paper" },
            stappen: [
                { titel: { nl: "Dubbel vouwen", fr: "Plier en deux", en: "Fold in half" }, tekst: { nl: "Vouw het servet in de helft tot een rechthoek, met de vouw naar boven.", fr: "Pliez en deux pour former un rectangle, le pli en haut.", en: "Fold in half to a rectangle, fold at the top." } },
                { titel: { nl: "Bovenhoeken naar het midden", fr: "Coins du haut vers le centre", en: "Top corners to the centre" }, tekst: { nl: "Vouw de twee bovenste hoeken naar de middenvouw, zodat aan de bovenkant een punt ontstaat.", fr: "Repliez les deux coins du haut vers le pli central pour former une pointe.", en: "Fold the two top corners to the centre fold so a point forms at the top." } },
                { titel: { nl: "Onderrand omhoog", fr: "Replier le bas", en: "Fold the bottom up" }, tekst: { nl: "Vouw de onderste rand ongeveer een derde omhoog.", fr: "Repliez le bas sur environ un tiers.", en: "Fold the bottom edge up by about a third." } },
                { titel: { nl: "Omdraaien", fr: "Retourner", en: "Turn over" }, tekst: { nl: "Draai het servet om. De punt blijft bovenaan.", fr: "Retournez la serviette ; la pointe reste en haut.", en: "Turn the napkin over; the point stays at the top." } },
                { titel: { nl: "Boot openen", fr: "Ouvrir le bateau", en: "Open the boat" }, tekst: { nl: "Open het servet aan de onderkant en druk de zijkanten naar buiten, zodat een romp ontstaat.", fr: "Ouvrez le bas et écartez les côtés vers l'extérieur pour former la coque.", en: "Open the bottom and push the sides outward to form a hull." } },
                { titel: { nl: "Neerzetten", fr: "Poser", en: "Set it down" }, tekst: { nl: "Zet de boot op het bord met de punt naar voren.", fr: "Posez le bateau sur l'assiette, la pointe vers l'avant.", en: "Place the boat on the plate with the point facing forward." } }
            ],
            tip: { nl: "Een stevig servet houdt de romp beter in vorm.", fr: "Une serviette plus ferme garde mieux la coque.", en: "A sturdier napkin keeps the hull in shape better." },
            resultaat: SVG.boot
        },
        {
            id: "vlinder", niveau: "gevorderd", minuten: 3,
            naam: { nl: "Vlinder", fr: "Papillon", en: "Butterfly" },
            kort: { nl: "Een vlinder met vleugels die je op het bord of in een glas zet.", fr: "Un papillon aux ailes déployées, posé sur l'assiette ou dans un verre.", en: "A butterfly with spread wings, placed on the plate or in a glass." },
            benodigd: { nl: "Vierkant servet van stof, plus een smal strookje of een servetring", fr: "Serviette carrée en tissu, plus une bande étroite ou un rond", en: "Square cloth napkin, plus a narrow strip or a napkin ring" },
            stappen: [
                { titel: { nl: "Ruit leggen", fr: "Poser en losange", en: "Set as a diamond" }, tekst: { nl: "Leg het servet als ruit voor je neer.", fr: "Posez la serviette en losange.", en: "Place the napkin as a diamond." } },
                { titel: { nl: "Zijkanten naar het midden", fr: "Côtés vers le centre", en: "Sides to the centre" }, tekst: { nl: "Vouw de linker- en rechterpunt naar het midden. Je krijgt een smalle rechthoek.", fr: "Repliez les pointes gauche et droite vers le centre : vous obtenez un rectangle étroit.", en: "Fold the left and right points to the centre to form a narrow rectangle." } },
                { titel: { nl: "In de helft vouwen", fr: "Plier en deux", en: "Fold in half" }, tekst: { nl: "Vouw de smalle rechthoek in de helft, zodat de vouw onderaan ligt.", fr: "Pliez le rectangle en deux, le pli en bas.", en: "Fold the narrow rectangle in half, the fold at the bottom." } },
                { titel: { nl: "Midden vastzetten", fr: "Fixer le centre", en: "Secure the centre" }, tekst: { nl: "Wikkel een smal strookje om het midden en zet het vast. Dit wordt het lijf.", fr: "Enroulez une bande étroite autour du centre et fixez-la : c'est le corps.", en: "Wrap a narrow strip around the centre and secure it; this becomes the body." } },
                { titel: { nl: "Vleugels spreiden", fr: "Ouvrir les ailes", en: "Spread the wings" }, tekst: { nl: "Spreid de vleugels aan beide kanten en zet de vlinder rechtop op het bord.", fr: "Écartez les ailes des deux côtés et posez le papillon debout sur l'assiette.", en: "Spread the wings on both sides and stand the butterfly upright on the plate." } }
            ],
            tip: { nl: "Zet de vleugels met een beetje spanning uit; dan blijven ze mooi open.", fr: "Écartez les ailes avec un peu de tension pour qu'elles restent ouvertes.", en: "Spread the wings with a little tension so they stay open." },
            resultaat: SVG.vlinder
        },
        {
            id: "kaars", niveau: "basis", minuten: 1,
            naam: { nl: "Kaars", fr: "Bougie", en: "Candle" },
            kort: { nl: "Een hoog, smal servet dat op het bord lijkt op een kaars met vlam.", fr: "Une serviette haute et étroite qui ressemble à une bougie avec sa flamme.", en: "A tall, narrow napkin that looks like a candle with a flame." },
            benodigd: { nl: "Vierkant servet van stof of papier", fr: "Serviette carrée en tissu ou en papier", en: "Square napkin of cloth or paper" },
            stappen: [
                { titel: { nl: "Vierkant leggen", fr: "Étendre en carré", en: "Lay it square" }, tekst: { nl: "Leg het servet vierkant voor je neer.", fr: "Posez la serviette carrée devant vous.", en: "Lay the napkin square in front of you." } },
                { titel: { nl: "Dubbel vouwen", fr: "Plier en deux", en: "Fold in half" }, tekst: { nl: "Vouw het servet in de helft tot een rechthoek.", fr: "Pliez en deux pour former un rectangle.", en: "Fold in half to a rectangle." } },
                { titel: { nl: "Strak oprollen", fr: "Rouler serré", en: "Roll tightly" }, tekst: { nl: "Rol de rechthoek strak op vanaf één lange kant tot een smalle rol.", fr: "Roulez le rectangle serré depuis un grand côté en un rouleau étroit.", en: "Roll the rectangle tightly from one long side into a narrow roll." } },
                { titel: { nl: "Uiteinde wegwerken", fr: "Rentrer le bout", en: "Tuck the end" }, tekst: { nl: "Stop het losse einde onder de rol, zodat hij vastzit.", fr: "Glissez le bout libre sous le rouleau pour qu'il tienne.", en: "Tuck the loose end under the roll so it stays put." } },
                { titel: { nl: "Rechtzetten", fr: "Dresser", en: "Stand upright" }, tekst: { nl: "Zet de kaars rechtop op het bord en trek de bovenkant een beetje open als vlam.", fr: "Posez la bougie debout sur l'assiette et ouvrez un peu le haut en flamme.", en: "Stand the candle upright on the plate and open the top slightly as a flame." } }
            ],
            tip: { nl: "Rol strakker dan je denkt; een losse rol zakt in elkaar.", fr: "Roulez plus serré que vous ne le pensez ; un rouleau lâche s'affaisse.", en: "Roll tighter than you think; a loose roll collapses." },
            resultaat: SVG.kaars
        }
    ];
})();
