// =============================================================
// Videolijst laden uit de Google Sheet "EA Catering – videolijst"
// -------------------------------------------------------------
// LEERMODUS - wat gebeurt hier?
// 1. De Sheet is "gepubliceerd op internet" als CSV: een simpel
//    tekstbestand met komma's tussen de kolommen. Iedereen kan het
//    lezen, niemand kan via dit adres iets wijzigen.
// 2. We halen twee tabbladen op (Video's en Categorieën), zetten
//    ze om naar dezelfde lijsten die videos.js vroeger had, en
//    starten daarna pas app.js en favorieten.js.
// 3. Veiligheden:
//    - foute regels (geen titel, geen geldige YouTube-link,
//      onbekende categorie, Tonen = Nee) worden overgeslagen;
//    - de laatst goed geladen lijst wordt bewaard op het toestel
//      en gebruikt als Google even niet bereikbaar is;
//    - lukt ook dat niet, dan valt de app terug op videos.js.
// =============================================================

(function () {
    // Adressen van de gepubliceerde tabbladen (Bestand > Delen > Publiceren op internet, als CSV).
    // Leeg = nog niet gepubliceerd: de app gebruikt dan videos.js.
    const BRON = {
        videos: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQoe7zWFTQrhdwAXQv3ckLRjSR-xwkC4fB6ZJviVZVIM93zCs-ZH25S8w0Aq_dnjtp6mn_daJ7IswPv/pub?single=true&output=csv&gid=0",
        categorieen: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQoe7zWFTQrhdwAXQv3ckLRjSR-xwkC4fB6ZJviVZVIM93zCs-ZH25S8w0Aq_dnjtp6mn_daJ7IswPv/pub?single=true&output=csv&gid=1"
    };
    const CACHE_SLEUTEL = "eac-v3-videolijst";
    const TERUGVAL = "videos.js";
    const SCRIPTS = window.EAC_SCRIPTS || ["app.js?v=6", "favorieten.js?v=1", "recepten.js?v=4"];  // qr.html laadt geen app

    // ---------- CSV omzetten naar rijen (houdt rekening met komma's binnen "aanhalingstekens") ----------
    function leesCsv(tekst) {
        const rijen = []; let rij = []; let veld = ""; let inQuote = false;
        for (let i = 0; i < tekst.length; i++) {
            const t = tekst[i];
            if (inQuote) {
                if (t === '"' && tekst[i + 1] === '"') { veld += '"'; i++; }
                else if (t === '"') inQuote = false;
                else veld += t;
            } else if (t === '"') inQuote = true;
            else if (t === ",") { rij.push(veld); veld = ""; }
            else if (t === "\n") { rij.push(veld); rijen.push(rij); rij = []; veld = ""; }
            else if (t !== "\r") veld += t;
        }
        if (veld !== "" || rij.length) { rij.push(veld); rijen.push(rij); }
        return rijen;
    }

    const slug = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
        .replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

    const youtubeId = link => {
        const m = String(link).match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/);
        return m ? m[1] : null;
    };

    // ---------- Rijen omzetten naar de lijsten die app.js verwacht ----------
    function bouwLijsten(catRijen, vidRijen) {
        const categorieen = catRijen.slice(1)
            .filter(r => (r[0] || "").trim())
            .map(r => ({ id: slug(r[0]), naam: r[0].trim(), fr: (r[1] || "").trim() || undefined, en: (r[2] || "").trim() || undefined }));
        const perNaam = Object.fromEntries(categorieen.map(c => [c.naam.toLowerCase(), c.id]));

        const videos = []; const overgeslagen = [];
        vidRijen.slice(1).forEach((r, i) => {
            const [titel = "", fr = "", en = "", link = "", cat = "", tonen = "Ja", woorden = ""] = r.map(x => (x || "").trim());
            if (!titel && !link) return;                                   // lege regel
            if (tonen.toLowerCase() === "nee") return;                     // bewust verborgen
            const id = youtubeId(link);
            const categorie = perNaam[cat.toLowerCase()];
            if (!titel || !id || !categorie) { overgeslagen.push(`rij ${i + 2}`); return; }
            videos.push({ id, titel, fr: fr || undefined, en: en || undefined, categorie, woorden: woorden || undefined });  // woorden: kolom "Zoekwoorden recepten"
        });
        if (overgeslagen.length) console.warn("Videolijst: overgeslagen (controleer de Sheet):", overgeslagen.join(", "));
        if (!categorieen.length || !videos.length) throw new Error("Videolijst leeg");
        return { categorieen, videos };
    }

    async function haal(url) {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 12000);
        try {
            // Eigen tijdstempel achter het adres. Google bewaart van elk adres een
            // kopie en geeft die soms dagenlang terug, ook als de Sheet al bij is.
            // Een adres dat elke keer anders is, dwingt een verse kopie af.
            const r = await fetch(url + "&_=" + Date.now(), { signal: ctrl.signal, cache: "no-store" });
            if (!r.ok) throw new Error("HTTP " + r.status);
            return await r.text();
        } finally { clearTimeout(timer); }
    }

    // Eén herkansing: op mobiel internet mislukt de eerste poging geregeld.
    async function haalTwee(url) {
        try { return await haal(url); }
        catch (e) {
            await new Promise((ok) => setTimeout(ok, 1200));
            return await haal(url);
        }
    }

    function laadScript(src) {
        return new Promise((ok, fout) => {
            const s = document.createElement("script");
            s.src = src; s.onload = ok; s.onerror = fout;
            document.body.appendChild(s);
        });
    }

    // Sheet ophalen en omzetten; gooit een fout als het niet lukt.
    async function haalLijst() {
        const [cat, vid] = await Promise.all([haalTwee(BRON.categorieen), haalTwee(BRON.videos)]);
        const lijst = bouwLijsten(leesCsv(cat), leesCsv(vid));
        lijst.tijd = Date.now();
        try { localStorage.setItem(CACHE_SLEUTEL, JSON.stringify(lijst)); } catch (e) {}
        return lijst;
    }
    const vingerafdruk = l => JSON.stringify([l.categorieen, l.videos]);

    async function start() {
        let lijst = null;
        let bron = "terugval";
        let bewaard = null;
        try { bewaard = JSON.parse(localStorage.getItem(CACHE_SLEUTEL)); } catch (e) { bewaard = null; }

        if (BRON.videos && BRON.categorieen && bewaard && bewaard.videos && bewaard.videos.length) {
            // SNEL STARTEN: de app opent meteen met de lijst van de vorige keer.
            // De Sheet wordt op de achtergrond opgehaald. Is die anders, dan
            // worden menu en kaarten bijgewerkt zonder dat je iets merkt.
            // Vooral op een iPhone duurt het ophalen bij Google soms lang.
            lijst = bewaard;
            bron = "bezig";
            haalLijst().then((nieuw) => {
                window.EAC_LIJST = { bron: "sheet", tijd: nieuw.tijd };
                if (vingerafdruk(nieuw) !== vingerafdruk(bewaard)) {
                    window.categorieen = nieuw.categorieen;
                    window.videos = nieuw.videos;
                    try { if (typeof bouwMenu === "function") bouwMenu(); if (typeof toonVideos === "function") toonVideos(); } catch (e) {}
                }
                document.dispatchEvent(new Event("eac-lijst"));
            }).catch((e) => {
                console.warn("Google Sheet niet bereikbaar, laatst bewaarde lijst blijft staan.", e);
                window.EAC_LIJST = { bron: "bewaard", tijd: bewaard.tijd || null };
                document.dispatchEvent(new Event("eac-lijst"));
            });
        } else if (BRON.videos && BRON.categorieen) {
            // Eerste keer op dit toestel (nog niets bewaard): wachten op de Sheet.
            try { lijst = await haalLijst(); bron = "sheet"; }
            catch (e) { console.warn("Google Sheet niet bereikbaar.", e); lijst = null; }
        }
        // Waar de lijst vandaan komt, zodat de voettekst het kan laten zien.
        window.EAC_LIJST = { bron: lijst ? bron : "terugval", tijd: (lijst && lijst.tijd) || null };
        if (lijst) {
            window.categorieen = lijst.categorieen;
            window.videos = lijst.videos;
        } else {
            await laadScript(TERUGVAL);       // zet zelf 'videos' en 'categorieen' klaar
        }
        for (const src of SCRIPTS) await laadScript(src);
        document.dispatchEvent(new Event("eac-klaar"));  // lijst staat klaar (gebruikt door qr.html)
    }

    start();
})();
