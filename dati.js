// Dati di prova: aziende, persone e codici sono inventati.
const STUDIO = "Studio Bernardini";
const AZIENDA_DEMO = "Officina Aurora";
// Inquadramenti inventati: quelli veri li mette lo studio.
const RUOLI = [
  { nome: "Operaio meccanico", nota: "come Marco Prova", ccnl: "Contratto di esempio", livello: "Livello 3 (esempio)" },
  { nome: "Impiegata amministrativa", nota: "come Sara Esempio", ccnl: "Contratto di esempio", livello: "Livello 4 (esempio)" },
];
const DOCUMENTI = [
  { id: "idf", nome: "Carta d'identità, fronte" },
  { id: "idr", nome: "Carta d'identità, retro" },
  { id: "cf", nome: "Tessera con codice fiscale" },
  { id: "ps", nome: "Permesso di soggiorno", soloExtra: true },
];
const CAMPI = [
  ["nome", "Nome"], ["cognome", "Cognome"], ["nascita", "Data di nascita", "date"], ["luogo", "Luogo di nascita"],
  ["cf", "Codice fiscale"], ["indirizzo", "Indirizzo di residenza"], ["comune", "Comune e CAP"],
  ["cittadinanza", "Cittadinanza"], ["titolo", "Titolo di studio"], ["scadenzaDoc", "Scadenza della carta d'identità", "date"],
];

function giorno(tra) {
  const d = new Date(); d.setDate(d.getDate() + tra);
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

// Un momento passato: tanti giorni fa, a quell'ora.
function prima_(giorniFa, h, m) { const d = new Date(); d.setDate(d.getDate() - giorniFa); d.setHours(h, m, 0, 0); return d.toISOString(); }

function facsimile(titolo, righe) {
  const t = (y, s, x, testo, colore = "#222") => `<text x="${x}" y="${y}" font-family="Helvetica" font-size="${s}" fill="${colore}">${testo}</text>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400"><rect width="640" height="400" rx="24" fill="#dfe3e6"/>`
    + t(56, 26, 32, titolo) + righe.map((r, i) => t(120 + i * 44, 22, 32, r)).join("")
    + t(370, 34, 32, "FAC-SIMILE · NON VALIDO", "#a33") + `</svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

function documentiEsempio(p) {
  return {
    idf: facsimile("Carta d'identità (inventata)", [p.nome + " " + p.cognome, "nata/o il " + p.nascita.split("-").reverse().join("/"), "a " + p.luogo]),
    idr: facsimile("Retro", ["Residenza: " + p.indirizzo, p.comune]),
    cf: facsimile("Codice fiscale (inventato)", [p.cf, p.cognome + " " + p.nome]),
  };
}

// Carattere di controllo del codice fiscale.
function controllo(c15) {
  const dispari = [1,0,5,7,9,13,15,17,19,21,2,4,18,20,11,3,6,8,12,14,16,10,22,25,24,23];
  let somma = 0;
  [...c15].forEach((ch, i) => { const n = /\d/.test(ch) ? Number(ch) : ch.charCodeAt(0) - 65; somma += i % 2 ? n : dispari[n]; });
  return String.fromCharCode(65 + (somma % 26));
}
const conControllo = (c15) => c15 + controllo(c15);

const PERSONE = {
  anna: { nome: "Anna", cognome: "Fittizia", nascita: "1999-04-12", luogo: "Borgo Esempio", cf: conControllo("FTTNNA99D52X000"), indirizzo: "Via delle Prove 3", comune: "Borgo Esempio 00000", cittadinanza: "Italiana", titolo: "Diploma", scadenzaDoc: "2031-04-12" },
  luca: { nome: "Luca", cognome: "Campione", nascita: "1988-09-30", luogo: "Villa Demo", cf: conControllo("CMPLCU88P30X000"), indirizzo: "Piazza Modello 8", comune: "Villa Demo 00000", cittadinanza: "Italiana", titolo: "Licenza media", scadenzaDoc: "2029-09-30" },
};

// Lo storico delle pratiche già avviate si ricava dai momenti segnati.
function storiaInLog(p) {
  const passi = [["chiesta", p.azienda, "ha chiesto l'assunzione"], ["documenti", p.nome, "ha mandato i documenti"], ["controllata", STUDIO, "ha controllato e confermato i dati"], ["inviata", STUDIO, "ha segnato la comunicazione come inviata"]];
  return { ...p, log: passi.filter(([k]) => p.storia?.[k]).map(([k, chi, cosa]) => ({ quando: p.storia[k], chi, cosa })) };
}

function datiIniziali() {
  const base = { conferme: {}, documenti: {}, dati: {}, extraUE: false, prova: "", inviata: "" };
  return [
    { ...base, id: 1, azienda: "Officina Aurora", nome: "Anna", cognome: "Fittizia", ruolo: "Operaio meccanico", nuovo: false,
      contratto: "Tempo determinato", inizio: giorno(6), fine: giorno(190), orario: "Tempo pieno, 40 ore", pagaMin: "1500", pagaMax: "1700",
      stato: "controllare", storia: { chiesta: prima_(2, 9, 15), documenti: prima_(1, 18, 40) }, dati: { ...PERSONE.anna }, documenti: documentiEsempio(PERSONE.anna) },
    { ...base, id: 2, azienda: "Salone Lidia", nome: "Karim", cognome: "Inventato", ruolo: "Ruolo nuovo", nuovo: true, nomeRuolo: "Addetto ricezione", mansioni: "Accoglie i clienti e tiene l'agenda",
      contratto: "Tempo indeterminato", inizio: giorno(20), fine: "", orario: "Part time, 24 ore", pagaMin: "900", pagaMax: "1000",
      stato: "attesa", storia: { chiesta: prima_(1, 11, 5) }, extraUE: true },
    { ...base, id: 3, azienda: "Officina Aurora", nome: "Luca", cognome: "Campione", ruolo: "Operaio meccanico", nuovo: false,
      contratto: "Tempo determinato", inizio: giorno(-40), fine: giorno(28), orario: "Tempo pieno, 40 ore", pagaMin: "1600", pagaMax: "1600",
      stato: "inviata", inviata: giorno(-41), storia: { chiesta: prima_(46, 10, 0), documenti: prima_(44, 19, 20), controllata: prima_(42, 9, 30), inviata: prima_(41, 12, 10) }, prova: giorno(12), dati: { ...PERSONE.luca }, documenti: documentiEsempio(PERSONE.luca) },
    { ...base, id: 4, azienda: "Salone Lidia", nome: "Sara", cognome: "Esempio", ruolo: "Addetta al banco", nuovo: false, ccnl: "Contratto di esempio", livello: "Livello 5 (esempio)",
      contratto: "Tempo indeterminato", inizio: giorno(-63), fine: "", orario: "Part time, 24 ore", pagaMin: "950", pagaMax: "950",
      stato: "inviata", inviata: giorno(-64), prova: giorno(-3), dati: { ...PERSONE.anna, nome: "Sara", cognome: "Esempio" }, documenti: documentiEsempio(PERSONE.anna),
      storia: { chiesta: prima_(70, 10, 0), documenti: prima_(68, 20, 5), controllata: prima_(65, 11, 0), inviata: prima_(64, 9, 45) } },
  ].map(storiaInLog);
}
