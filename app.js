// Demo delle assunzioni. Tutto resta in questo browser: nessun server, nessun invio.
const CHIAVE = "assunzioni-demo-4";
const app = document.getElementById("app");
let pratiche;
try { pratiche = JSON.parse(localStorage.getItem(CHIAVE)) || datiIniziali(); } catch { pratiche = datiIniziali(); }
let bozza = nuovaBozza(), passo = 0, erroreFoto = "", daRifare = {}, confermaInvio = 0;
const ruoliIniziali = () => ({ [AZIENDA_DEMO]: RUOLI.map((r) => ({ ...r })), "Salone Lidia": [] });
let ruoli;
try { ruoli = JSON.parse(localStorage.getItem(CHIAVE + "-ruoli")) || ruoliIniziali(); } catch { ruoli = ruoliIniziali(); }
const salvaRuoli = () => localStorage.setItem(CHIAVE + "-ruoli", JSON.stringify(ruoli));

function salva() {
  try { localStorage.setItem(CHIAVE, JSON.stringify(pratiche)); }
  catch { avvisa("Memoria del browser piena: foto troppo grandi."); }
}
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const data = (s) => (s ? s.split("-").reverse().join("/") : "—");
const euro = (p) => (p.pagaMin === p.pagaMax || !p.pagaMax ? `${p.pagaMin} € al mese` : `tra ${p.pagaMin} e ${p.pagaMax} € al mese`);
const nomeDi = (p) => `${p.nome} ${p.cognome}`;
const trova = (id) => pratiche.find((p) => p.id === Number(id));
const richiesti = (p) => DOCUMENTI.filter((d) => !d.soloExtra || p.extraUE);
const mancanti = (p) => richiesti(p).filter((d) => !p.documenti[d.id]);
const completo = (p) => !mancanti(p).length && CAMPI.every(([k]) => p.dati[k]) && !!p.consenso;
const confermati = (p) => CAMPI.filter(([k]) => p.conferme[k]).length;
const STATI = { attesa: "aspetta i documenti", controllare: "da controllare", pronta: "da inviare", inviata: "inviata" };
const stato = (p) => `<span class="stato ${p.stato}">${STATI[p.stato]}</span>`;
const PER_AZIENDA = { attesa: ["controllare", "manda il link"], controllare: ["attesa", "tocca allo studio"], pronta: ["attesa", "tocca allo studio"], inviata: ["inviata", "assunzione fatta"] };
const statoAzienda = (p) => `<span class="stato ${PER_AZIENDA[p.stato][0]}">${PER_AZIENDA[p.stato][1]}</span>`;
const ruoloDi = (p) => (p.nuovo ? p.nomeRuolo || p.mansioni || "ruolo da definire con lo studio" : p.ruolo);
const inquadramento = (p) => p.ccnl ? p : (ruoli[p.azienda] || []).find((r) => r.nome === p.ruolo) || {};
// Cosa non torna in un dato: si dice in arancio sotto il campo.
function problema(p, k) {
  const v = (p.dati[k] || "").trim();
  if (!v) return "Manca";
  if (k === "cf") {
    const cf = v.toUpperCase().replace(/\s/g, "");
    if (!/^[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]$/.test(cf) || controllo(cf.slice(0, 15)) !== cf[15]) return "Il codice non torna: ricontrollalo";
    const n = p.dati.nascita;
    if (n && (cf.slice(6, 8) !== n.slice(2, 4) || cf[8] !== "ABCDEHLMPRST"[Number(n.slice(5, 7)) - 1] || Number(cf.slice(9, 11)) % 40 !== Number(n.slice(8, 10)))) return "Non coincide con la data di nascita";
  }
  if (k === "scadenzaDoc" && v < giorno(0)) return "Documento scaduto";
  return "";
}
const nota = (p, k) => `<span class="nota" data-nota="${k}">${esc(problema(p, k))}</span>`;
const tra = (quando) => { const n = Math.round((new Date(quando) - new Date(giorno(0))) / 864e5); return n < 0 ? `scaduta da ${-n} ${n === -1 ? "giorno" : "giorni"}` : n === 0 ? "oggi" : n === 1 ? "domani" : `tra ${n} giorni`; };
function cosaManca(p) {
  const f = mancanti(p).length, d = CAMPI.filter(([k]) => !p.dati[k]).length;
  return [f && `${f} foto`, d && `${d} ${d === 1 ? "dato" : "dati"}`, !p.consenso && "la tua spunta"].filter(Boolean).join(", ");
}
const indietro = (dove, testo) => `<a class="indietro" href="#${dove}">${testo}</a>`;
// In testa a ogni schermata: come tornare indietro e chi sei.
const testata = (ritorno, chi) => `<header class="testata">${ritorno}${chi ? `<details class="ruolo"><summary class="chi">${esc(chi)}</summary><div><a href="#">${esc(chi.replace(/^Sei /, "Non sei "))}? Torna all'inizio</a><small>Solo nella demo</small></div></details>` : ""}</header>`;
const barra = (dentro) => `<div class="barra">${dentro}</div>`;
// Quando è successo, detto come si dice a voce.
const adesso = () => new Date().toISOString();
function ora(iso) {
  if (!iso) return "";
  const d = new Date(iso), g = new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const h = d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
  return `${g === giorno(0) ? "oggi" : g === giorno(-1) ? "ieri" : data(g).slice(0, 5)} alle ${h}`;
}
const segna = (p, k) => { (p.storia ||= {})[k] = adesso(); };
// Lo storico: ogni cosa fatta, con quando e chi. Nella versione vera «chi» è la persona con il suo accesso.
const annota = (p, chi, cosa) => (p.log ||= []).push({ quando: adesso(), chi, cosa });
const storico = (p) => `<details class="tappe storico" ${p.stato === "inviata" ? "open" : ""}><summary>Storico · ${(p.log || []).length}</summary><ol>${[...(p.log || [])].reverse().map((e) => `<li><time>${ora(e.quando)}</time><span><b>${esc(e.chi)}</b> ${esc(e.cosa)}</span></li>`).join("")}</ol></details>`;
const MOTIVI = { sfocata: "è sfocata", tagliata: "è tagliata", riflesso: "ha un riflesso", sbagliato: "è il documento sbagliato" };
const testoRifai = (p, r) => `Ciao ${p.nome}, lo studio non riesce a usare la foto «${r.doc}»: ${MOTIVI[r.motivo]}. Rifalla da qui: [link personale]`;
// WhatsApp: si apre con il testo pronto; a inviare è la persona.
const numero = (p) => { const n = (p.cellulare || "").replace(/\D/g, "").replace(/^00/, ""); return n && n.length <= 10 ? "39" + n : n; };
const whatsapp = (p, testo, classe = "") => `<a class="tasto ${classe}" href="https://wa.me/${numero(p)}?text=${encodeURIComponent(testo)}" target="_blank" rel="noopener" data-wa="${p.id}">Manda su WhatsApp</a>`;
const spostata = (s, n) => { const d = new Date(s + "T12:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const GIORNI_PRIMA = { invio: [3, 1, 0], prova: [15, 7, 3, 0], fine: [30, 15, 7, 3, 0] };
const promemoria = (tipo, quando) => quando < giorno(0) ? "" : `<div class="promemoria"><h2>Riceverai un promemoria per mail</h2><ul>${GIORNI_PRIMA[tipo].map((n) => { const g = spostata(quando, -n); return `<li class="${g < giorno(0) ? "passato" : ""}"><span>${n ? (n === 1 ? "1 giorno prima" : n + " giorni prima") : "il giorno stesso"}</span><span>${g === giorno(0) ? "oggi" : data(g)}${g < giorno(0) ? '<span class="sr"> (passato)</span>' : ""}</span></li>`; }).join("")}</ul><p class="finto">demo: non parte nulla</p></div>`;
// Le mail automatiche sono simulate: si vede a chi andrebbero e cosa direbbero, senza dati personali.
const mail = (a, testo) => `<details class="mail"><summary>Mail automatica a ${esc(a)}</summary><p>${esc(testo)}</p><p class="finto">demo: non parte nulla</p></details>`;
// Il giro di una assunzione: cosa è fatto e quando, a chi tocca adesso, cosa viene dopo.
function giro(p, chiGuarda) {
  const DI = ["azienda", "persona", "studio", "studio"];
  const adessoIl = { attesa: 1, controllare: 2, pronta: 3, inviata: 4 }[p.stato];
  const h = p.storia || {};
  const passi = [
    ["L'azienda", "chiede l'assunzione", h.chiesta, ""],
    [p.nome, "manda i documenti", h.documenti, adessoIl > 1 ? mail(STUDIO, `${nomeDi(p)} ha mandato i documenti. La pratica è da controllare.`)
      : p.rifare ? mail(p.nome, testoRifai(p, p.rifare)) : ""],
    ["Lo studio", "controlla i dati", h.controllata, ""],
    ["Lo studio", "invia la comunicazione", h.inviata, adessoIl > 3 ? mail(p.azienda, `L'assunzione di ${nomeDi(p)} è stata comunicata il ${data(p.inviata)}. Trovate tutto nell'app.`) + mail(p.nome, `Ciao ${p.nome}, la tua assunzione è stata comunicata. Inizi il ${data(p.inizio)}.`) : ""],
  ];
  const mio = DI[adessoIl] === chiGuarda;
  const riga = adessoIl > 3 ? "Giro completo" : `Passo ${adessoIl + 1} di 4 · ${mio ? "tocca a te" : "in corso"}`;
  return `<p class="giro-corto ${mio ? "mio" : ""}">${riga}</p><ol class="giro">${passi.map(([chi, cosa, quando, posta], i) => `<li class="${i < adessoIl ? "fatto" : i === adessoIl ? (mio ? "ora" : "altri") : "dopo"}"><div><span><b>${esc(chi)}</b> ${cosa}</span><small>${i < adessoIl ? ora(quando) || "fatto" : i === adessoIl ? (mio ? "tocca a te" : "in corso") : "poi"}</small>${posta}</div></li>`).join("")}</ol>`;
}
// Quanti documenti ci sono su quanti servono.
function contatore(p) {
  const tutti = richiesti(p), fatti = tutti.length - mancanti(p).length;
  return `<div class="contatore"><p><b>${fatti}</b> <span>su ${tutti.length} documenti</span></p>
  <div class="tacche" aria-hidden="true">${tutti.map((d) => `<i class="${p.documenti[d.id] ? "si" : ""}"></i>`).join("")}</div>
  <ul>${[...tutti].sort((a, b) => !!p.documenti[a.id] - !!p.documenti[b.id]).map((d) => `<li class="${p.documenti[d.id] ? "si" : ""}">${d.nome}<small>${p.documenti[d.id] ? "arrivato" : "manca"}</small></li>`).join("")}</ul></div>`;
}
// Tre errori da evitare, disegnati, prima di scattare.
const ERRORI = [
  ["Riflesso", "Niente flash", '<rect x="8" y="10" width="56" height="36" rx="4"/><path d="M14 22h22M14 30h30M14 38h18"/><circle class="luce" cx="50" cy="20" r="11"/>'],
  ["Buio", "Vicino a una finestra", '<rect class="buio" x="8" y="10" width="56" height="36" rx="4"/><path d="M14 22h22M14 30h30M14 38h18"/>'],
  ["Bordi tagliati", "Tutti e 4 gli angoli", '<path d="M68 18H34a4 4 0 0 0-4 4v30M38 30h22M38 38h26"/><path class="cornice" d="M4 4h64v48H4z"/>'],
];
const guidaFoto = () => `<ul class="errori">${ERRORI.map(([t, c, d]) => `<li><svg viewBox="0 0 72 56" aria-hidden="true">${d}</svg><span><b>${t}</b><small>${c}</small></span></li>`).join("")}</ul>`;

let timer;
function avvisa(t) {
  const a = document.getElementById("avviso");
  a.textContent = t; a.classList.add("vede");
  clearTimeout(timer); timer = setTimeout(() => a.classList.remove("vede"), 5000);
}
function copia(t) {
  navigator.clipboard?.writeText(t).then(() => avvisa("Copiato"), () => avvisa("Copia non riuscita")) ?? avvisa("Copia non disponibile qui");
}

const AUTO = { nome: "given-name", cognome: "family-name", nascita: "bday", indirizzo: "street-address" };
// Perché «Continua» è ancora spento, detto a parole.
function perche() {
  if (PASSI[passo].pronto()) return "";
  if (passo === 2 && bozza.inizio && bozza.inizio <= giorno(0)) return "Il primo giorno deve essere da domani in poi.";
  if (passo === 2 && bozza.fine && bozza.fine <= bozza.inizio) return "L'ultimo giorno deve venire dopo il primo.";
  if (passo === 3 && bozza.pagaMax && Number(bozza.pagaMax) < Number(bozza.pagaMin)) return "La cifra «A €» deve essere uguale o più alta di «Da €».";
  return "Rispondi per continuare.";
}

/* ───── ingresso ───── */
function ingresso() {
  const attesa = pratiche.filter((p) => p.stato === "attesa"), cand = attesa[attesa.length - 1];
  const link = pratiche.filter((p) => p.azienda === AZIENDA_DEMO && p.stato === "attesa").length;
  const studioDa = pratiche.filter((p) => p.stato === "controllare" || p.stato === "pronta").length;
  const porta = (n, dove, titolo, cosa, avviso) => `<li><a class="porta" href="#${dove}"><i>${n}</i><span><b>${titolo}</b><small>${cosa}</small>${avviso ? `<em>${esc(avviso)}</em>` : ""}</span></a></li>`;
  return `${testata(`<span class="marchio">${esc(STUDIO)}</span>`, "")}
  <h1>Nuove <br>assunzioni</h1><p class="sotto">Un'assunzione passa per tre persone, in quest'ordine. Tu chi sei?</p>
  <ol class="porte">
    ${porta(1, "azienda", "Sono l'azienda", "Devo assumere: dico chi, che lavoro, da quando.", link ? `${link} link da mandare` : "")}
    ${porta(2, cand ? "candidato/" + cand.id : "azienda", "Sono la persona assunta", "Compilo i miei dati e fotografo i documenti, dal link che ricevo.", cand ? `${cand.nome} deve mandare i documenti` : "")}
    ${porta(3, "studio", "Sono lo studio", "Controllo, preparo, invio. Poi seguo le scadenze.", studioDa ? `${studioDa} ${studioDa === 1 ? "pratica" : "pratiche"} da fare` : "")}
  </ol>
  <a class="tasto" href="guida.html">Come si usa, in 2 minuti</a>
  <button class="tasto prova" data-azione="azzera">Ricomincia la demo da capo</button>`;
}

/* ───── azienda ───── */
function nuovaBozza() {
  return { daStudio: false, azienda: AZIENDA_DEMO, cellulare: "", mail: "", nomeRuolo: "", ricorda: false, nome: "", cognome: "", ruolo: "", nuovo: false, mansioni: "", contratto: "", inizio: "", fine: "", orario: "", pagaMin: "", pagaMax: "", extraUE: false };
}
function azienda() {
  const mie = pratiche.filter((p) => p.azienda === AZIENDA_DEMO);
  return `${testata(indietro("", "Inizio"), "Sei l'azienda")}<p class="occhiello">${AZIENDA_DEMO}</p><h1>Le tue assunzioni</h1><p class="sotto">Qui chiedi un'assunzione e vedi a che punto è.</p>
  <div class="gruppo">${mie.map((p) => `<a class="riga" href="#fatta/${p.id}"><span><b>${esc(nomeDi(p))}</b><small>${esc(p.ruolo)} · dal ${data(p.inizio)}</small></span>${statoAzienda(p)}</a>`).join("")}</div>
  ${barra(`<a class="tasto pieno" href="#nuova" data-azione="nuova">Devo assumere una persona</a>`)}`;
}
const vuota = (tipo, v) => (tipo === "date" && !v ? 'class="vuota"' : "");
const aiutoData = (tipo, v) => (tipo === "date" && !v ? '<span class="aiuto">Tocca per scegliere la data</span>' : "");
const campo = (k, et, tipo = "text", extra = "") => `<label>${et}<input type="${tipo}" data-bozza="${k}" value="${esc(bozza[k])}" ${vuota(tipo, bozza[k])} ${extra}>${aiutoData(tipo, bozza[k])}</label>`;
const scelta = (k, val, nota = "", mostra = val) => `<button type="button" data-scelta="${k}" data-val="${esc(val)}" aria-pressed="${bozza[k] === val}">${esc(mostra)}${nota ? `<small>${esc(nota)}</small>` : ""}</button>`;
const PASSI = [
  { titolo: "Chi assumi?", corpo: () => (bozza.daStudio ? `<p class="piccolo">Per quale azienda?</p><div class="scelte">${Object.keys(ruoli).map((a) => scelta("azienda", a)).join("")}</div>` : "") + campo("nome", "Nome") + campo("cognome", "Cognome") + campo("cellulare", "Cellulare, per WhatsApp", "tel") + campo("mail", "Mail, per gli avvisi", "email")
      + `<label class="spunta"><input type="checkbox" data-bozza="extraUE" ${bozza.extraUE ? "checked" : ""}>Non è cittadino dell'Unione Europea</label>`, pronto: () => bozza.nome && bozza.cognome },
  { titolo: "Che lavoro farà?", corpo: () => `<div class="scelte">${(ruoli[bozza.azienda] || []).map((r) => scelta("ruolo", r.nome, r.nota)).join("")}${scelta("ruolo", "Ruolo nuovo", "lo studio lo inquadra", "+ Aggiungi un lavoro")}</div>`
      + (bozza.ruolo === "Ruolo nuovo" ? campo("nomeRuolo", "Come lo chiamate in azienda?") + `<label>Cosa farà, in parole tue<textarea data-bozza="mansioni">${esc(bozza.mansioni)}</textarea></label><label class="spunta"><input type="checkbox" data-bozza="ricorda" ${bozza.ricorda ? "checked" : ""}>Ricorda questo lavoro per la prossima volta</label><p class="piccolo">Senza la spunta vale solo per questa assunzione.</p>` : ""), pronto: () => bozza.ruolo && (bozza.ruolo !== "Ruolo nuovo" || (bozza.nomeRuolo && bozza.mansioni)) },
  { titolo: "Che contratto?", corpo: () => `<div class="scelte">${scelta("contratto", "Tempo indeterminato")}${scelta("contratto", "Tempo determinato")}${scelta("contratto", "Da valutare con lo studio", "per esempio un apprendistato")}</div>`
      + campo("inizio", "Primo giorno di lavoro", "date", `min="${giorno(1)}"`) + (bozza.contratto === "Tempo determinato" ? campo("fine", "Ultimo giorno", "date", `min="${bozza.inizio || giorno(1)}"`) : ""),
    pronto: () => bozza.contratto && bozza.inizio > giorno(0) && (bozza.contratto !== "Tempo determinato" || bozza.fine > bozza.inizio) },
  { titolo: "Orario e paga", corpo: () => `<div class="scelte">${scelta("orario", "Tempo pieno, 40 ore")}${scelta("orario", "Part time, 24 ore")}${scelta("orario", "Da concordare")}</div>
      <p class="piccolo">Quanto vorresti spendere in busta, netto al mese? Puoi indicare una forbice.</p><div class="coppia">${campo("pagaMin", "Da €", "number", 'inputmode="numeric" min="1"')}${campo("pagaMax", "A €", "number", 'inputmode="numeric" min="1"')}</div>`,
    pronto: () => bozza.orario && bozza.pagaMin > 0 && (!bozza.pagaMax || Number(bozza.pagaMax) >= Number(bozza.pagaMin)) },
  { titolo: "È tutto giusto?", corpo: () => `<div class="gruppo">${[["Persona", nomeDi(bozza)], ["Lavoro", bozza.ruolo === "Ruolo nuovo" ? "Nuovo: " + bozza.nomeRuolo : bozza.ruolo], ["Contratto", bozza.contratto], ["Dal", data(bozza.inizio) + (bozza.contratto === "Tempo determinato" ? " al " + data(bozza.fine) : "")], ["Orario", bozza.orario], ["Netto", euro(bozza)]]
      .map(([a, b], i) => `<button class="riga" data-vai="${[0, 1, 2, 2, 3, 3][i]}"><span><small>${a}</small>${esc(b)}</span><small>cambia</small></button>`).join("")}</div>`, pronto: () => true },
];
function nuova() {
  const p = PASSI[passo];
  return `${testata(`<button class="indietro" data-azione="su">${passo ? "Indietro" : "Annulla"}</button>`, bozza.daStudio ? "Sei lo studio" : "Sei l'azienda")}
  <div class="filo" role="img" aria-label="Domanda ${passo + 1} di ${PASSI.length}">${PASSI.map((_, i) => `<i class="${i <= passo ? "" : "no"}"></i>`).join("")}</div>
  <p class="occhiello">${passo === PASSI.length - 1 ? "Riepilogo" : "Domanda " + (passo + 1) + " di " + (PASSI.length - 1)}</p><h1>${p.titolo}</h1>${p.corpo()}
  <p class="piccolo perche" role="status">${perche()}</p>
  ${passo || bozza.daStudio ? "" : `<button class="tasto prova" data-azione="riempi">Solo per la demo: riempi con un esempio</button>`}
  ${barra(`<button class="tasto pieno" data-azione="avanti" ${p.pronto() ? "" : "disabled"}>${passo === PASSI.length - 1 ? (bozza.daStudio ? "Apri la pratica" : "Manda allo studio") : "Continua"}</button>`)}`;
}
function fatta(id) {
  const p = trova(id);
  const testo = `Ciao ${p.nome}, per prepararti il contratto servono i tuoi documenti. Caricali da qui: [link personale, scade tra 7 giorni]`;
  const attesa = p.stato === "attesa";
  return `${testata(indietro("azienda", "Assunzioni"), "Sei l'azienda")}
  <p class="occhiello">${esc(nomeDi(p))} · <span class="dato">dal ${data(p.inizio)}</span></p>
  <h1>${attesa ? "Ora manda il link a " + esc(p.nome) : p.stato === "inviata" ? "Assunzione fatta" : "Ora ci pensa lo studio"}</h1>
  ${attesa ? `<div class="messaggio">${esc(testo)}</div>` : `<p class="sotto">Non devi fare altro: se manca qualcosa lo studio ti avvisa.</p>`}
  ${giro(p, "azienda")}
  ${barra(attesa ? `${whatsapp(p, testo, "pieno")}<button class="tasto" data-copia="${esc(testo)}">Copia il messaggio</button><a class="tasto prova" href="#candidato/${p.id}">Demo: ora diventi ${esc(p.nome)}</a>`
    : `<a class="tasto prova" href="#studio">Demo: ora diventi lo studio</a>`)}`;
}

// L'azienda al computer: menu a sinistra, lavoro a destra. Sul telefono restano le pagine.
const DOMANDE = ["Chi assumi", "Che lavoro", "Che contratto", "Orario e paga", "Riepilogo"];
function latoAzienda(nome, id) {
  const chi = nome === "fatta" ? trova(id).azienda : AZIENDA_DEMO;
  return `<nav class="lato" aria-label="Menu dell'azienda"><p class="marchio">${esc(chi)}</p>
  <div class="voci"><a href="#azienda" class="${nome === "azienda" ? "qui" : ""}">Le assunzioni</a><a href="#nuova" data-azione="nuova" class="${nome === "nuova" ? "qui" : ""}">Nuova assunzione</a></div>
  ${nome === "nuova" ? `<h2>I passi</h2><ol class="domande-lato">${DOMANDE.map((t, i) => `<li class="${i < passo ? "fatta" : i === passo ? "qui" : ""}">${i < passo ? `<button type="button" data-vai="${i}">${t}</button>` : `<span${i === passo ? ' aria-current="step"' : ""}>${t}</span>`}</li>`).join("")}</ol>` : ""}
  <p class="piccolo">Studio di riferimento: ${esc(STUDIO)}</p></nav>`;
}

/* ───── candidato ───── */
// Una cosa per schermata: una foto alla volta, poi i dati, poi l'invio.
const tappe = (p) => richiesti(p).length + 2;
const tappaDi = (p) => Math.min(p.tappa || 0, tappe(p) - 1);
function candidato(id) {
  const p = trova(id);
  if (p.stato !== "attesa") return `${testata(indietro("", "Inizio"), "Sei " + p.nome)}<h1>Fatto, ${esc(p.nome)}.</h1><p class="sotto">I tuoi documenti sono arrivati allo studio. Puoi chiudere.</p>${giro(p, "persona")}${barra(`<a class="tasto prova" href="#studio">Demo: ora diventi lo studio</a>`)}`;
  const docs = richiesti(p), i = tappaDi(p);
  const testa = `${testata(i ? `<button class="indietro" data-azione="c-su" data-id="${p.id}">Indietro</button>` : indietro("", "Inizio"), "Sei " + p.nome)}
  <div class="filo" role="img" aria-label="Passo ${i + 1} di ${tappe(p)}">${Array.from({ length: tappe(p) }, (_, n) => `<i class="${n <= i ? "" : "no"}"></i>`).join("")}</div>`;
  const esempio = `<button class="tasto prova" data-azione="esempio" data-id="${p.id}">Solo per la demo: usa documenti finti</button>`;
  if (i < docs.length) {
    const d = docs[i], foto = p.documenti[d.id];
    return `${testa}<p class="occhiello">${i ? "Documento " + (i + 1) + " di " + docs.length : `Ciao ${esc(p.nome)}, servono ${docs.length} foto per ${esc(p.azienda)}`}</p><h1>Fotografa: ${d.nome.toLowerCase()}</h1>
    ${erroreFoto ? `<p class="allarme" role="alert"><b>${esc(erroreFoto)}</b></p>` : p.rifare?.doc === d.nome && !foto ? `<p class="allarme"><b>Lo studio chiede di rifarla: ${MOTIVI[p.rifare.motivo]}.</b></p>` : ""}
    <p class="conta"><b>${docs.length - mancanti(p).length}</b> di ${docs.length} foto fatte</p>
    ${foto ? "" : i ? `<p class="piccolo">Sul tavolo: niente riflessi, niente buio, tutti gli angoli dentro.</p>` : `<p class="piccolo">Appoggia il documento su un tavolo. Evita questi tre errori:</p>${guidaFoto()}`}
    ${foto ? `<div class="doc"><img src="${foto}" alt="${d.nome}"></div>` : ""}
    ${foto ? `<label class="tasto file">Rifai la foto<input type="file" accept="image/*" data-foto="${d.id}" data-id="${p.id}"></label>` : `<p class="piccolo">In questa demo non usare documenti veri.</p>${esempio}`}
    ${barra(foto ? `<button class="tasto pieno" data-azione="c-avanti" data-id="${p.id}">Continua</button>` : `<label class="tasto pieno file">Scatta o scegli la foto<input type="file" accept="image/*" data-foto="${d.id}" data-id="${p.id}"></label>`)}`;
  }
  if (i === docs.length) {
    const ok = CAMPI.every(([k]) => p.dati[k]);
    return `${testa}<h1>Controlla i tuoi dati</h1><p><span class="finto">lettura automatica simulata</span></p>
    ${CAMPI.map(([k, et, tipo]) => `<label class="${problema(p, k) ? "allarmato" : ""}">${et}<input type="${tipo || "text"}" data-dato="${k}" data-id="${p.id}" value="${esc(p.dati[k])}" autocomplete="${AUTO[k] || "off"}" aria-invalid="${!!problema(p, k)}" ${vuota(tipo, p.dati[k])}>${aiutoData(tipo, p.dati[k])}${nota(p, k)}</label>`).join("")}
    <p class="piccolo manca-cosa">${ok ? "" : "Compila tutti i campi per continuare."}</p>
    ${barra(`<button class="tasto pieno" data-azione="c-avanti" data-id="${p.id}" ${ok ? "" : "disabled"}>Continua</button>`)}`;
  }
  return `${testa}<h1>Ultimo passo</h1>
  <label class="spunta"><input type="checkbox" data-consenso data-id="${p.id}" ${p.consenso ? "checked" : ""}>Dichiaro che la residenza è giusta e ho letto come vengono usati i miei dati (testo da scrivere con un legale).</label>
  <p class="piccolo manca-cosa">${completo(p) ? "" : "Manca: " + cosaManca(p) + "."}</p>
  ${barra(`<button class="tasto pieno" data-azione="manda-doc" data-id="${p.id}" ${completo(p) ? "" : "disabled"}>Manda allo studio</button>`)}`;
}

/* ───── studio ───── */
const chiave = (s) => `${s.p.id}-${s.quale}`;
// Le scadenze passate restano in vista finché qualcuno non le segna come fatte.
function scadenze() {
  return pratiche.filter((p) => p.stato === "inviata").flatMap((p) => [
    p.prova && { p, quale: "prova", cosa: "Fine periodo di prova", quando: p.prova },
    p.fine && { p, quale: "fine", cosa: "Fine del contratto", quando: p.fine },
  ]).filter((s) => s && !s.p.gestite?.[s.quale]).sort((a, b) => a.quando.localeCompare(b.quando));
}
const GRUPPI = [["Tocca a voi", ["controllare", "pronta"], "tocca-voi"], ["Aspettano documenti", ["attesa"], ""], ["Inviate", ["inviata"], ""]];
const daFareInStudio = () => pratiche.find((p) => p.stato === "controllare") || pratiche.find((p) => p.stato === "pronta");
const rigaPratica = (p, attiva) => `<a class="riga ${String(p.id) === attiva ? "attiva" : ""}" href="#pratica/${p.id}"><span><b>${esc(nomeDi(p))}</b><small>${esc(p.azienda)} · dal ${data(p.inizio)}${p.nuovo ? " · ruolo nuovo" : ""}</small></span>${p.stato === "attesa" ? `<span class="stato attesa">${richiesti(p).length - mancanti(p).length} di ${richiesti(p).length} documenti</span>` : stato(p)}</a>`;
function elencoPratiche(attiva) {
  return GRUPPI.map(([titolo, stati, classe]) => {
    const qui = pratiche.filter((p) => stati.includes(p.stato));
    return qui.length ? `<h2 class="${classe}">${titolo} · ${qui.length}</h2><div class="gruppo">${qui.map((p) => rigaPratica(p, attiva)).join("")}</div>` : "";
  }).join("");
}
// Al computer l'elenco resta sempre a sinistra.
const lato = (nome, id) => `<aside class="lato"><a class="marchio" href="#studio">${esc(STUDIO)}</a>
  <nav><a href="#studio" class="${nome === "calendario" || nome === "scadenza" ? "" : "qui"}">Pratiche</a><a href="#calendario" class="${nome === "calendario" || nome === "scadenza" ? "qui" : ""}">Calendario</a></nav>
  <a class="tasto" href="#nuova" data-azione="avvia">Nuova pratica</a>${elencoPratiche(nome === "pratica" || nome === "lettera" ? id : "")}</aside>`;
function studio() {
  const conta = (s) => pratiche.filter((p) => p.stato === s).length;
  return `${testata(indietro("", "Inizio"), "Sei lo studio")}<p><span class="marchio">${esc(STUDIO)}</span></p><h1>Oggi in studio</h1><p class="sotto">Le pratiche in arancio aspettano voi.</p>
  <div class="coppia solo-tel"><a class="tasto" href="#calendario">Calendario</a><a class="tasto" href="#nuova" data-azione="avvia">Nuova pratica</a></div>
  <div class="numeri"><p><b>${conta("controllare")}</b><span>da controllare</span></p><p><b>${conta("pronta")}</b><span>da inviare</span></p><p><b>${conta("attesa")}</b><span>aspettano documenti</span></p></div>
  <section class="solo-tel">${elencoPratiche("")}</section>
  <section><h2>Scadenze</h2><div class="gruppo">${scadenze().map((s) => `<a class="riga" href="#scadenza/${s.p.id}/${s.quale}"><span><b>${s.cosa}</b><small>${esc(nomeDi(s.p))} · ${esc(s.p.azienda)}</small></span><span class="quando ${s.quando < giorno(0) ? "segno tardi" : ""}">${tra(s.quando)}</span></a>`).join("") || `<p class="riga">Nessuna.</p>`}</div></section>`;
}
function impegni() {
  return pratiche.flatMap((p) => [
    { p, tipo: "invio", cosa: p.stato === "inviata" ? "Comunicazione inviata" : "Comunicazione da inviare", quando: prima(p.inizio), fatta: p.stato === "inviata", dove: "pratica/" + p.id },
    ...(p.stato === "inviata" ? [p.prova && { p, tipo: "prova", cosa: "Fine periodo di prova", quando: p.prova }, p.fine && { p, tipo: "fine", cosa: "Fine del contratto", quando: p.fine }]
      .filter(Boolean).map((s) => ({ ...s, fatta: !!p.gestite?.[s.tipo], dove: `scadenza/${p.id}/${s.tipo}` })) : []),
  ]).sort((a, b) => a.quando.localeCompare(b.quando));
}
const comeVa = (x) => (x.fatta ? "fatta" : x.quando < giorno(0) ? "tardi" : "dafare");
const DETTO = { fatta: "fatta", tardi: "in ritardo", dafare: "da fare" };
// Nel calendario va l'iniziale del cognome: meno dati in giro.
const titoloImpegno = (x) => `${x.cosa}: ${x.p.nome} ${x.p.cognome.charAt(0)}. (${x.p.azienda})`;
const giornoDopo = (s) => { const d = new Date(s + "T12:00"); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); };
const compatta = (s) => s.replace(/-/g, "");
const perGoogle = (x) => `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(titoloImpegno(x))}&dates=${compatta(x.quando)}/${compatta(giornoDopo(x.quando))}`;
const perFile = (x) => "data:text/calendar;charset=utf-8," + encodeURIComponent(["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Sbroglio//Demo//IT", "BEGIN:VEVENT", `UID:${x.p.id}-${compatta(x.quando)}@demo`, `DTSTAMP:${compatta(giorno(0))}T000000Z`, `DTSTART;VALUE=DATE:${compatta(x.quando)}`, `DTEND;VALUE=DATE:${compatta(giornoDopo(x.quando))}`, `SUMMARY:${titoloImpegno(x).replace(/[,;]/g, "\\$&")}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n"));
let meseVisto = 0;
const esporta = (x) => `<p class="esporta"><a href="${perGoogle(x)}" target="_blank" rel="noopener">Google Calendar</a><a href="${perFile(x)}" download="scadenza.ics">Apple o Outlook</a></p>`;
const unImpegno = (x) => `<div class="impegno ${comeVa(x)}"><a class="riga" href="#${x.dove}"><span><b>${x.cosa}</b><small>${esc(nomeDi(x.p))} · ${esc(x.p.azienda)}</small></span><span class="quando">${data(x.quando)}<small class="segno ${comeVa(x)}">${x.fatta ? "fatta" : tra(x.quando)}</small></span></a></div>`;
function mese(tutti) {
  const oggi = new Date(giorno(0) + "T12:00"), primo = new Date(oggi.getFullYear(), oggi.getMonth() + meseVisto, 1, 12);
  const a = primo.getFullYear(), m = primo.getMonth(), giorni = new Date(a, m + 1, 0).getDate(), vuoti = (primo.getDay() + 6) % 7;
  const nome = primo.toLocaleDateString("it-IT", { month: "long", year: "numeric" }).replace(/^./, (l) => l.toUpperCase());
  let celle = "<span></span>".repeat(vuoti);
  for (let g = 1; g <= giorni; g++) {
    const iso = `${a}-${String(m + 1).padStart(2, "0")}-${String(g).padStart(2, "0")}`, del = tutti.filter((x) => x.quando === iso), n = del.length;
    celle += `<span class="${iso === giorno(0) ? "oggi" : ""} "><u>${g}</u>${del.map((x) => `<i class="${comeVa(x)}" aria-hidden="true"></i>`).join("")}${n ? `<b class="sr solo-puntini">${n} ${n === 1 ? "impegno" : "impegni"}: ${del.map((x) => DETTO[comeVa(x)]).join(", ")}</b>` : ""}${del.slice(0, 2).map((x) => `<a class="segno ${comeVa(x)}" href="#${x.dove}">${esc(x.p.nome)} · ${x.cosa.includes("prova") ? "prova" : x.cosa.includes("contratto") ? "contratto" : "invio"}<span class="sr">, ${DETTO[comeVa(x)]}</span></a>`).join("")}${n > 2 ? `<small>+${n - 2}</small>` : ""}</span>`;
  }
  return `<div class="mese"><div class="testa-mese"><button data-azione="mese-su" aria-label="Mese prima (ora ${nome})">‹</button><b>${nome}</b><button data-azione="mese-giu" aria-label="Mese dopo (ora ${nome})">›</button></div>
  <div class="giorni">${["L", "M", "M", "G", "V", "S", "D"].map((g) => `<em aria-hidden="true">${g}</em>`).join("")}${celle}</div></div>`;
}
function calendario() {
  const tutti = impegni(), aperti = tutti.filter((x) => !x.fatta);
  const gruppi = [["In ritardo", "ritardo", aperti.filter((x) => x.quando < giorno(0))], ["Prossimi 7 giorni", "", aperti.filter((x) => x.quando >= giorno(0) && x.quando <= giorno(7))],
    ["Più avanti", "", aperti.filter((x) => x.quando > giorno(7))], ["Fatte", "", tutti.filter((x) => x.fatta).reverse()]];
  return `${testata(indietro("studio", "Pratiche"), "Sei lo studio")}<h1>Calendario</h1><p class="sotto">Cosa fare e entro quando.</p>
  <p class="legenda"><span class="segno dafare">da fare</span><span class="segno tardi">in ritardo</span><span class="segno fatta">fatta</span></p>
  <div class="agenda">${mese(tutti)}<div>${gruppi.filter((g) => g[2].length).map(([titolo, classe, lista]) => `<h2 class="${classe}">${titolo} · ${lista.length}</h2>${lista.map(unImpegno).join("")}`).join("") || "<p>Niente in programma.</p>"}</div></div>`;
}
function scadenza(id, quale) {
  const p = trova(id), prova = quale === "prova", quando = prova ? p.prova : p.fine;
  if (!quando) return calendario();
  const x = { p, cosa: prova ? "Fine periodo di prova" : "Fine del contratto", quando, fatta: !!p.gestite?.[quale] };
  const testo = `Buongiorno,\nil ${data(quando)} ${quando < giorno(0) ? (prova ? "è terminato il periodo di prova" : "è scaduto il contratto") : prova ? "termina il periodo di prova" : "scade il contratto"} di ${nomeDi(p)}.\nCome volete procedere?\n\n${STUDIO}`;
  return `${testata(indietro("calendario", "Calendario"), "Sei lo studio")}<p class="occhiello">${esc(p.azienda)} · ${esc(nomeDi(p))}</p><h1>${x.cosa}</h1>
  <p class="segno ${comeVa(x)}">${data(quando)} · ${x.fatta ? "fatta" : tra(quando)}</p>
  <p><b>Cosa fare:</b> ${prova ? "chiedere all'azienda se conferma " + esc(p.nome) : "chiedere all'azienda se rinnova il contratto di " + esc(p.nome)}.</p>
  <a class="tasto" href="#pratica/${p.id}">Apri la scheda di ${esc(p.nome)}</a>
  ${x.fatta ? "" : promemoria(quale, quando)}
  <h2>Messaggio per l'azienda, già scritto</h2><textarea id="testo" aria-label="Messaggio">${esc(testo)}</textarea>
  ${x.fatta ? "" : esporta(x)}
  ${barra(`<button class="tasto" data-azione="${x.fatta ? "riapri" : "gestita"}" data-id="${p.id}" data-quale="${quale}">${x.fatta ? "Rimetti da fare" : "Segna come fatta"}</button><button class="tasto pieno" data-azione="copia-testo">Copia il messaggio</button>`)}`;
}
const testoPronta = (n) => (n ? `Conferma ancora ${n} ${n === 1 ? "dato" : "dati"}` : "Dati controllati");
function pratica(id) {
  const p = trova(id), manca = mancanti(p);
  const COSA = { attesa: "Aspettiamo " + p.nome, controllare: "Controlla i dati e confermali", pronta: "Copia in Zucchetti e fai l'invio", inviata: "Fatta. Ora restano le scadenze" };
  const testa = `${testata(indietro("studio", "Pratiche"), "Sei lo studio")}<p class="occhiello">${esc(p.azienda)} · ${esc(nomeDi(p))}</p><h1>${esc(COSA[p.stato])}</h1>
  ${p.stato === "controllare" ? `<details class="tappe"><summary>Passo 3 di 4 · tocca a te</summary>${giro(p, "studio")}</details>` : giro(p, "studio")}${p.stato === "attesa" ? contatore(p) : ""}
  <dl class="scheda">${[["Lavoro", ruoloDi(p)], ["Livello", inquadramento(p).livello || "da decidere"], ["Contratto", p.contratto], ["Dal", data(p.inizio) + (p.fine ? " al " + data(p.fine) : "")], ["Orario", p.orario], ["Netto", euro(p)]].map(([a, b]) => `<div class="${b === "da decidere" ? "manca-dato" : ""}"><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl>
  ${p.nuovo ? `<div class="inquadra"><p class="allarme"><b>Lavoro nuovo per questa azienda: va inquadrato.</b>${p.mansioni ? " «" + esc(p.mansioni) + "»" : ""}</p>
  <label>Nome del lavoro<input data-inq="nomeRuolo" data-id="${p.id}" value="${esc(p.nomeRuolo)}"></label>
  <label>Contratto collettivo<input data-inq="ccnlNuovo" data-id="${p.id}" value="${esc(p.ccnlNuovo)}"></label>
  <label>Livello<input data-inq="livelloNuovo" data-id="${p.id}" value="${esc(p.livelloNuovo)}"></label>
  <button class="tasto" data-azione="inquadra" data-id="${p.id}" ${p.nomeRuolo && p.ccnlNuovo && p.livelloNuovo ? "" : "disabled"}>Salva l'inquadramento</button></div>` : ""}${storico(p)}`;
  if (p.stato === "attesa") {
    const t = `Buongiorno, per l'assunzione di ${nomeDi(p)} mancano: ${manca.map((d) => d.nome.toLowerCase()).join(", ") || "i dati"}. Grazie.`;
    return `${testa}
    ${barra(`${whatsapp(p, p.rifare ? testoRifai(p, p.rifare) : t, "pieno")}<button class="tasto" data-copia="${esc(t)}">Copia il sollecito</button><a class="tasto prova" href="#candidato/${p.id}">Demo: ora diventi ${esc(p.nome)}</a>`)}`;
  }
  const docs = richiesti(p).map((d) => `<div class="doc ${p.documenti[d.id] ? "" : "manca"}"><b>${d.nome}</b>${p.documenti[d.id] ? `<img src="${p.documenti[d.id]}" alt="${d.nome}">` : "<p>Manca</p>"}</div>`).join("");
  if (p.stato === "controllare") {
    const daFare = CAMPI.length - confermati(p);
    const rifare = richiesti(p).map((d) => `<div class="doc"><b>${d.nome}</b>${p.documenti[d.id] ? `<img src="${p.documenti[d.id]}" alt="${d.nome}">` : "<p>Manca</p>"}${daRifare.id === p.id && daRifare.doc === d.id ? `<div class="rifai"><p><b>Cosa non va?</b></p><div class="motivi">${Object.keys(MOTIVI).map((m) => `<button type="button" data-motivo="${m}" aria-pressed="${daRifare.motivo === m}">${m === "sbagliato" ? "Documento sbagliato" : m[0].toUpperCase() + m.slice(1)}</button>`).join("")}</div>${daRifare.motivo ? `<p class="piccolo">${esc(p.nome)} riceverà:</p><p class="messaggio">${esc(testoRifai(p, { doc: d.nome, motivo: daRifare.motivo }))}</p>` : ""}<button class="tasto pieno" data-azione="respingi" data-doc="${d.id}" data-id="${p.id}" ${daRifare.motivo ? "" : "disabled"}>Invia la richiesta</button><button class="tasto" data-azione="annulla-rifai">Annulla</button></div>` : `<button class="tasto corto" data-azione="chiedi" data-doc="${d.id}" data-id="${p.id}">Chiedi di rifarla</button>`}</div>`).join("");
    return `${testa}<div class="due"><section class="fermi"><h2>Documenti</h2>${rifare}</section><section><h2>Dati da confermare · ${confermati(p)} di ${CAMPI.length}</h2><p class="piccolo">Confrontali con le foto. In arancio quello che non torna.</p>
    <button class="tasto" data-azione="conferma-tutti" data-id="${p.id}">Conferma tutti quelli che tornano</button>
    ${CAMPI.map(([k, et, tipo]) => `<div class="campo"><label class="${problema(p, k) ? "allarmato" : ""}">${et}<input type="${tipo || "text"}" data-dato="${k}" data-id="${p.id}" value="${esc(p.dati[k])}" aria-invalid="${!!problema(p, k)}">${nota(p, k)}</label>
      <button class="ok" data-conferma="${k}" data-id="${p.id}" aria-pressed="${!!p.conferme[k]}" aria-label="Conferma ${et}">${p.conferme[k] ? "✓" : "Conferma"}</button></div>`).join("")}
    </section></div>${barra(`<button class="tasto pieno" data-azione="pronta" data-id="${p.id}" ${daFare ? "disabled" : ""}>${testoPronta(daFare)}</button>`)}`;
  }
  const righe = [...CAMPI.map(([k, et, tipo]) => [et, tipo === "date" ? data(p.dati[k]) : p.dati[k]]), ["Contratto collettivo", inquadramento(p).ccnl || "—"], ["Livello", inquadramento(p).livello || "—"]];
  return `${testa}<div class="due"><section><h2>Da riportare in Zucchetti </h2><p><span class="finto">a mano, per ora</span></p><div class="gruppo">
    ${righe.map(([a, b]) => `<button class="riga" data-copia="${esc(b)}"><span><small>${a}</small>${esc(b)}</span><small>copia</small></button>`).join("")}</div>
    <a class="tasto" href="#lettera/${p.id}">Lettera di promessa di assunzione (esempio)</a></section>
  <section><h2>Comunicazione al centro per l'impiego</h2>
    ${p.stato === "inviata" ? `<p>Segnata come inviata il ${data(p.inviata)}. La invia una persona dal portale.</p><button class="tasto corto" data-azione="riapri-invio" data-id="${p.id}">Segnata per sbaglio? Rimetti da inviare</button>` : `<p class="allarme">Va inviata entro il <b>${data(prima(p.inizio))}</b>, il giorno prima dell'inizio.</p>${promemoria("invio", prima(p.inizio))}${esporta({ p, cosa: "Comunicazione da inviare", quando: prima(p.inizio) })}`}
    <label>Fine del periodo di prova (la decidi tu dal contratto collettivo)<input type="date" data-prova data-id="${p.id}" value="${p.prova}" ${vuota("date", p.prova)}>${aiutoData("date", p.prova)}</label>
    </section></div>${p.stato !== "pronta" ? "" : confermaInvio === p.id ? barra(`<p class="conferma">Confermi l'invio? Partono le mail a ${esc(p.azienda)} e a ${esc(p.nome)}.</p><button class="tasto" data-azione="annulla-invio" data-id="${p.id}">No, non ancora</button><button class="tasto pieno" data-azione="inviata" data-id="${p.id}">Sì, l'ho inviata</button>`) : barra(`<button class="tasto pieno" data-id="${p.id}" data-azione="${p.nuovo ? "vai-inquadra" : "chiedi-invio"}">${p.nuovo ? "Prima inquadra il lavoro" : "Ho fatto l'invio"}</button>`)}`;
}
function prima(s) { const d = new Date(s + "T12:00"); d.setDate(d.getDate() - 1); return d.toISOString().slice(0, 10); }
function lettera(id) {
  const p = trova(id);
  return `${testata(indietro("pratica/" + p.id, "Pratica"), "Sei lo studio")}<h1>Lettera</h1><p class="piccolo">Testo di esempio scritto da noi: lo sostituiamo con il vostro modello.</p>
  <div class="foglio">${esc(`${p.azienda}

a ${nomeDi(p)}
${p.dati.indirizzo || ""}, ${p.dati.comune || ""}

Oggetto: impegno all'assunzione

Ci impegniamo ad assumerLa dal ${data(p.inizio)}${p.fine ? " al " + data(p.fine) : ""} con contratto a ${p.contratto.toLowerCase()}, per il ruolo di ${p.nuovo ? "[ruolo da definire con lo studio]" : p.ruolo}, ${p.orario.toLowerCase()}.

Data e firma dell'azienda ________________
Data e firma per accettazione ________________`)}</div>
  <button class="tasto pieno" data-azione="stampa">Stampa o salva in PDF</button>`;
}

/* ───── percorso e tocchi ───── */
const PAGINE = { calendario, "": ingresso, azienda, nuova, fatta, candidato, studio, pratica, scadenza, lettera };
const computer = matchMedia("(min-width:1080px)");
computer.addEventListener("change", () => disegna());
const DELLO_STUDIO = ["studio", "calendario", "pratica", "scadenza", "lettera"];
// Ridisegnando la pagina il fuoco non si deve perdere: chi usa tastiera o lettore resta dov'era.
const firma = (e) => [e.tagName, JSON.stringify(e.dataset), e.getAttribute("href"), e.getAttribute("type")].join("|");
let avviata = false, prossimo = "";
function disegna(inCima = false) {
  const att = document.activeElement, era = att && app.contains(att) ? firma(att) : "";
  let [nome, a, b] = location.hash.slice(1).split("/");
  if (nome === "studio" && computer.matches && daFareInStudio()) { nome = "pratica"; a = String(daFareInStudio().id); }
  if (inCima) document.getElementById("avviso").classList.remove("vede");
  if (a && !trova(a)) { location.hash = ""; return; }
  const inStudio = DELLO_STUDIO.includes(nome);
  const y = scrollY, lista = app.querySelector(".lato")?.scrollTop || 0;
  const pagina = (PAGINE[nome] || ingresso)(a, b);
  const inAzienda = computer.matches && (nome === "azienda" || nome === "fatta" || (nome === "nuova" && !bozza.daStudio));
  app.className = inStudio ? "studio-pc" : inAzienda ? "studio-pc azienda-pc" : "";
  app.innerHTML = inStudio || inAzienda ? `<button class="salta" data-azione="salta">Salta ${inAzienda ? "il menu" : "l'elenco"}</button>${inAzienda ? latoAzienda(nome, a) : lato(nome, a)}<div class="dettaglio d-${nome}">${pagina}</div>` : pagina;
  if (inStudio) app.querySelector(".lato").scrollTop = lista;

  scrollTo(0, inCima ? 0 : y);
  const titolo = app.querySelector("h1");
  titolo.tabIndex = -1;
  document.title = `${titolo.textContent} · Assunzioni demo`;
  const meta = prossimo && app.querySelector(prossimo); prossimo = "";
  if (meta) meta.focus();
  else if (avviata && (inCima || era)) ((!inCima && [...app.querySelectorAll("a,button,input,textarea,summary")].find((x) => firma(x) === era && !x.disabled)) || titolo).focus({ preventScroll: true });
  avviata = true;
}
document.addEventListener("click", (e) => {
  for (const m of document.querySelectorAll(".ruolo[open]")) if (!m.contains(e.target) || e.target.closest("a")) m.open = false;
});
addEventListener("keydown", (e) => {
  const m = e.key === "Escape" && document.querySelector(".ruolo[open]");
  if (m) { m.open = false; m.querySelector("summary").focus(); }
});
addEventListener("hashchange", () => { erroreFoto = ""; daRifare = {}; confermaInvio = 0; disegna(true); });

app.addEventListener("click", (e) => {
  const el = e.target.closest("button,a");
  if (!el) return;
  const { azione, id, scelta: chiave, val, vai, conferma, copia: testo, motivo, wa } = el.dataset;
  if (wa) { const x = trova(wa); annota(x, location.hash.startsWith("#fatta") ? x.azienda : STUDIO, "ha preparato un messaggio WhatsApp per " + x.nome); salva(); setTimeout(disegna, 300); return; }
  if (motivo) { daRifare.motivo = motivo; return disegna(); }
  const p = id && trova(id);
  if (testo !== undefined) return copia(testo);
  if (chiave) { bozza[chiave] = val; if (chiave === "contratto" && val !== "Tempo determinato") bozza.fine = ""; if (chiave === "ruolo") bozza.nuovo = val === "Ruolo nuovo"; return disegna(); }
  if (vai !== undefined) { passo = Number(vai); return disegna(true); }
  if (conferma) { p.conferme[conferma] = !p.conferme[conferma] && !!p.dati[conferma]; salva(); return disegna(); }
  switch (azione) {
    case "nuova": if (bozza.daStudio || !(bozza.nome || bozza.cognome || passo)) { bozza = nuovaBozza(); passo = 0; } if (location.hash === "#nuova") disegna(true); break;
    case "avvia": bozza = { ...nuovaBozza(), daStudio: true }; passo = 0; break;
    case "su": if (passo) { passo--; disegna(true); } else { location.hash = bozza.daStudio ? "studio" : "azienda"; bozza = nuovaBozza(); } break;
    case "avanti": {
      if (passo < PASSI.length - 1) { passo++; disegna(true); break; }
      const nuovoId = Math.max(0, ...pratiche.map((x) => x.id)) + 1;
      pratiche.push({ ...bozza, id: nuovoId, ruolo: bozza.nuovo ? "Ruolo nuovo" : bozza.ruolo, stato: "attesa", storia: { chiesta: adesso() }, conferme: {}, documenti: {}, dati: { nome: bozza.nome, cognome: bozza.cognome }, prova: "", inviata: "" });
      annota(pratiche.at(-1), bozza.daStudio ? STUDIO : bozza.azienda, "ha chiesto l'assunzione");
      if (bozza.ruolo === "Ruolo nuovo" && bozza.ricorda && !(ruoli[bozza.azienda] ||= []).some((r) => r.nome === bozza.nomeRuolo)) { ruoli[bozza.azienda].push({ nome: bozza.nomeRuolo, nota: "lo studio lo sta inquadrando", mansioni: bozza.mansioni }); salvaRuoli(); }
      salva(); const dove = bozza.daStudio ? "pratica/" : "fatta/"; bozza = nuovaBozza(); passo = 0; location.hash = dove + nuovoId; break;
    }
    case "riempi": Object.assign(bozza, { nuovo: false, nomeRuolo: "", mansioni: "", ricorda: false, fine: "", nome: "Marta", cognome: "Esempio", ruolo: RUOLI[0].nome, contratto: "Tempo indeterminato", inizio: giorno(10), orario: "Tempo pieno, 40 ore", pagaMin: "1400", pagaMax: "1600" }); passo = PASSI.length - 1; disegna(true); break;
    case "esempio": {
      const es = { ...PERSONE.anna, nome: p.nome, cognome: p.cognome };
      p.dati = es; p.documenti = documentiEsempio(es); p.tappa = richiesti(p).length;
      if (p.extraUE) p.documenti.ps = facsimile("Permesso di soggiorno (inventato)", [nomeDi(p)]);
      salva(); disegna(true); avvisa("Documenti finti inseriti"); break;
    }
    case "c-avanti": erroreFoto = ""; p.tappa = tappaDi(p) + 1; salva(); disegna(true); break;
    case "c-su": erroreFoto = ""; p.tappa = tappaDi(p) - 1; salva(); disegna(true); break;
    case "manda-doc": segna(p, "documenti"); delete p.rifare; annota(p, p.nome, "ha mandato i documenti"); annota(p, "App", "mail automatica allo studio (simulata)"); p.stato = "controllare"; p.conferme = {}; salva(); disegna(true); break;
    case "pronta": segna(p, "controllata"); annota(p, STUDIO, "ha controllato e confermato i dati"); p.stato = "pronta"; salva(); disegna(true); break;
    case "conferma-tutti": CAMPI.forEach(([k]) => { if (!problema(p, k)) p.conferme[k] = true; }); salva(); disegna(); break;
    case "vai-inquadra": {
      const vuoto = [...app.querySelectorAll("[data-inq]")].find((x) => !x.value) || app.querySelector("[data-inq]");
      vuoto.scrollIntoView({ block: "center" }); vuoto.focus(); break;
    }
    case "inquadra": {
      const r = { nome: p.nomeRuolo, nota: "aggiunto dallo studio", ccnl: p.ccnlNuovo, livello: p.livelloNuovo };
      annota(p, STUDIO, `ha inquadrato il lavoro: ${r.nome}, ${r.livello}`);
      const salvato = p.ricorda && (ruoli[p.azienda] || []).find((x) => x.nome === p.nomeRuolo);
      if (salvato) { Object.assign(salvato, r, { nota: "inquadrato dallo studio" }); salvaRuoli(); }
      Object.assign(p, { nuovo: false, ruolo: r.nome, ccnl: r.ccnl, livello: r.livello }); salva(); disegna(); avvisa(salvato ? "Inquadrato e salvato tra i lavori di " + p.azienda : "Inquadrato per questa assunzione"); break;
    }
    case "chiedi": daRifare = { id: p.id, doc: el.dataset.doc }; prossimo = "[data-motivo]"; disegna(); break;
    case "annulla-rifai": prossimo = `[data-azione="chiedi"][data-doc="${daRifare.doc}"]`; daRifare = {}; disegna(); break;
    case "respingi": {
      const doc = richiesti(p).find((d) => d.id === el.dataset.doc);
      p.rifare = { doc: doc.nome, motivo: daRifare.motivo }; daRifare = {};
      segna(p, "rifare"); p.stato = "attesa"; delete p.documenti[doc.id]; p.tappa = richiesti(p).findIndex((d) => d.id === doc.id); p.conferme = {}; p.consenso = false;
      annota(p, STUDIO, `ha chiesto di rifare «${doc.nome}»: ${MOTIVI[p.rifare.motivo]}`); annota(p, "App", `mail automatica a ${p.nome} (simulata)`);
      salva(); disegna(true); avvisa("Richiesta inviata a " + p.nome + " (demo: non parte)"); break;
    }
    case "inviata": confermaInvio = 0; segna(p, "inviata"); annota(p, STUDIO, "ha segnato la comunicazione come inviata"); annota(p, "App", `mail automatica a ${p.azienda} e a ${p.nome} (simulata)`); p.stato = "inviata"; p.inviata = giorno(0); salva(); disegna(); avvisa("Mail all'azienda e a " + p.nome + " (demo: non parte)"); break;
    case "salta": app.querySelector(".dettaglio h1").focus(); break;
    case "gestita": (p.gestite ||= {})[el.dataset.quale] = true; annota(p, STUDIO, "ha segnato come fatta: " + (el.dataset.quale === "prova" ? "fine del periodo di prova" : "fine del contratto")); salva(); location.hash = "calendario"; avvisa("Segnata come fatta"); break;
    case "riapri": delete p.gestite[el.dataset.quale]; annota(p, STUDIO, "ha rimesso da fare: " + (el.dataset.quale === "prova" ? "fine del periodo di prova" : "fine del contratto")); salva(); disegna(); avvisa("Rimessa da fare"); break;
    case "chiedi-invio": confermaInvio = p.id; prossimo = '[data-azione="annulla-invio"]'; disegna(); break;
    case "annulla-invio": confermaInvio = 0; prossimo = '[data-azione="chiedi-invio"]'; disegna(); break;
    case "riapri-invio": p.stato = "pronta"; p.inviata = ""; delete p.storia.inviata; annota(p, STUDIO, "ha annullato «comunicazione inviata»"); salva(); disegna(true); avvisa("La comunicazione è di nuovo da inviare"); break;
    case "mese-su": meseVisto--; disegna(); break;
    case "mese-giu": meseVisto++; disegna(); break;
    case "copia-testo": copia(document.getElementById("testo").value); break;
    case "stampa": print(); break;
    case "azzera": localStorage.removeItem(CHIAVE); localStorage.removeItem(CHIAVE + "-ruoli"); pratiche = datiIniziali(); ruoli = ruoliIniziali(); bozza = nuovaBozza(); passo = 0; avvisa("Demo ricominciata"); break;
  }
});

app.addEventListener("input", (e) => {
  const t = e.target, { bozza: k, dato, id, inq } = t.dataset;
  if (inq) {
    const p = trova(id); p[inq] = t.value; salva();
    app.querySelector('[data-azione="inquadra"]').disabled = !(p.nomeRuolo && p.ccnlNuovo && p.livelloNuovo);
  }
  if (k) {
    bozza[k] = t.type === "checkbox" ? t.checked : t.value;
    const b = app.querySelector('[data-azione="avanti"]');
    if (b) { b.disabled = !PASSI[passo].pronto(); app.querySelector(".perche").textContent = perche(); }
  }
  if (dato) {
    // niente ridisegno mentre si scrive: si aggiornano solo i tasti, così il tocco successivo non si perde
    const p = trova(id); p.dati[dato] = t.value; delete p.conferme[dato]; salva();
    for (const x of app.querySelectorAll("[data-nota]")) { const m = problema(p, x.dataset.nota); x.textContent = m; x.closest("label").classList.toggle("allarmato", !!m); x.closest("label").querySelector("input").setAttribute("aria-invalid", !!m); }
    const ok = app.querySelector(`[data-conferma="${dato}"]`);
    if (ok) { ok.setAttribute("aria-pressed", "false"); ok.textContent = "Conferma"; }
    const avanti = app.querySelector('[data-azione="c-avanti"]'), pronta = app.querySelector('[data-azione="pronta"]');
    if (avanti) avanti.disabled = !CAMPI.every(([k]) => p.dati[k]);
    if (pronta) { const n = CAMPI.length - confermati(p); pronta.disabled = !!n; pronta.textContent = testoPronta(n); }
    const nota = app.querySelector(".manca-cosa"), daFare = CAMPI.length - confermati(p);
    if (nota && avanti) nota.textContent = avanti.disabled ? "Compila tutti i campi per continuare." : "";
  }
  if (t.type === "date") { t.classList.toggle("vuota", !t.value); t.parentElement.querySelector(".aiuto")?.toggleAttribute("hidden", !!t.value); }
});

app.addEventListener("change", (e) => {
  const t = e.target, p = t.dataset.id && trova(t.dataset.id);
  if (t.dataset.foto) return caricaFoto(t, p);
  if (t.dataset.consenso !== undefined) { p.consenso = t.checked; salva(); disegna(); }
  else if (t.dataset.prova !== undefined) { p.prova = t.value; salva(); }
});

// Una foto passa solo se è abbastanza grande, illuminata e nitida.
function difetto(img) {
  if (Math.max(img.width, img.height) < 1000) return "La foto è troppo piccola: avvicinati e scattala di nuovo.";
  const k = 500 / Math.max(img.width, img.height), w = Math.round(img.width * k), h = Math.round(img.height * k);
  const c = Object.assign(document.createElement("canvas"), { width: w, height: h }), g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(img, 0, 0, w, h);
  const px = g.getImageData(0, 0, w, h).data, L = new Float32Array(w * h);
  let luce = 0;
  for (let i = 0; i < w * h; i++) luce += L[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];
  luce /= w * h;
  if (luce < 60) return "La foto è troppo scura: cerca più luce.";
  if (luce > 245) return "La foto è troppo chiara: evita il flash e i riflessi.";
  // Nitidezza: quanto sono secchi i bordi rispetto al loro contrasto (così non conta se il documento è chiaro).
  // Soglia tarata su immagini di prova: va ricontrollata con foto vere di documenti.
  const secchi = [], salti = [];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; secchi.push(Math.abs(4 * L[i] - L[i - 1] - L[i + 1] - L[i - w] - L[i + w])); salti.push(Math.abs(L[i + 1] - L[i - 1])); }
  const forte = (v) => v.sort((a, b) => b - a)[Math.floor(v.length * 0.01)];
  const salto = forte(salti);
  return salto < 12 || forte(secchi) / salto < 1.1 ? "La foto è sfocata: tieni fermo il telefono e riprova." : "";
}
// Le foto vengono rimpicciolite, perché la memoria del browser è poca.
function caricaFoto(input, p) {
  const file = input.files[0];
  if (!file) return;
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => {
    erroreFoto = difetto(img);
    URL.revokeObjectURL(url);
    if (!erroreFoto) {
      const k = Math.min(1, 1200 / Math.max(img.width, img.height));
      const c = Object.assign(document.createElement("canvas"), { width: img.width * k, height: img.height * k });
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      p.documenti[input.dataset.foto] = c.toDataURL("image/jpeg", 0.72);
      salva();
    }
    disegna();
  };
  img.onerror = () => { URL.revokeObjectURL(url); avvisa("Questo file non è una foto leggibile."); };
  img.src = url;
}

disegna(true);
