/* La scheda Squadra della home: i gruppi di giocatori del genere, col nome «Squadra» (Alex 18/12, passo 1).
   Le regole stanno nel database (supabase/013-tretorri-squadre.sql): qui si chiede, si mostra e si manda.
   Senza squadra: «Crea squadra», le richieste mandate, la ricerca per nome e le squadre consigliate. Con la squadra:
   lo stemma con nome e frase, le richieste da accettare (capitano e vice), i compagni con coppe, arena e quando
   sono passati; toccando un compagno lo si sfida e, secondo il ruolo, lo si nomina vice, gli si passa la fascia o
   lo si allontana. In fondo «Esci dalla squadra».
   Nomi e frasi arrivano dagli altri giocatori: nella pagina entrano solo come testo (esc). */
import { HOME_NUOVA as H } from '../../config.js';
import { T } from './testi.js';
import * as N from './stato.js';

const Q = H.squadra, TS = T.sq;
// un testo degli altri dentro l'HTML della pagina: solo come testo
const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------- lo stemma: una forma col colore della squadra e le sue iniziali ----------
// la stella a cinque punte, coi punti calcolati una volta
const STELLA = `M${Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 9 : 20, a = -Math.PI / 2 + (i * Math.PI) / 5;
  return `${(20 + r * Math.cos(a)).toFixed(1)} ${(25 + r * Math.sin(a)).toFixed(1)}`;
}).join(' L')} Z`;
const FORME = {
  scudo: 'M20 2 L37 8 V22 C37 33 29 40 20 44 C11 40 3 33 3 22 V8 Z',
  tondo: 'M2 23 A18 18 0 1 0 38 23 A18 18 0 1 0 2 23 Z',
  rombo: 'M20 2 L38 23 L20 44 L2 23 Z',
  esagono: 'M20 2 L37 12 V34 L20 44 L3 34 V12 Z',
  stella: STELLA,
  torre: 'M5 9 H11 V3 H17 V9 H23 V3 H29 V9 H35 V44 H5 Z',
};
// su un colore chiaro le iniziali scure, su uno scuro bianche
function chiaro(hex) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
}
const iniziali = (nome) => String(nome || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((p) => [...p][0]).join('').toUpperCase();
export function stemma(forma, colore, nome, classe = '') {
  const f = FORME[Q.forme[forma]] || FORME.scudo, c = Q.colori[colore] || Q.colori[0];
  return `<svg class="sq-stemma ${classe}" viewBox="0 0 40 46" aria-hidden="true"><path d="${f}" fill="${c}" stroke="#120B26" stroke-width="2.5" stroke-linejoin="round"/>`
    + `<text x="20" y="${Q.forme[forma] === 'stella' ? 28 : 27}" text-anchor="middle" fill="${chiaro(c) ? '#120B26' : '#fff'}">${esc(iniziali(nome))}</text></svg>`;
}

const arena = (coppe) => (H.arene[N.arenaDi(coppe)] || H.arene[0]).nome;
const coppeIcona = (n, IC) => `<span class="sq-coppe"><img src="${IC('trofeo')}" alt="">${T.num(n)}</span>`;

/**
 * Avvia la scheda nel pannello #p-squadra. c: { pannello, apriFinestra, chiudiFinestra, chiudi (il tasto Chiudi),
 * conto() → { stato: 'no'|'carica'|'si', ammesso }, mieCoppe(), sfida(id, nome), nonRiuscito(), IC, IL }.
 * Torna { mostra(forza) }: la home lo chiama quando si apre la scheda o cambia l'accesso.
 */
export function avviaSquadra(c) {
  const { pannello, IC } = c;
  const acc = () => window.__account;
  let dati = null, caricata = 0, giro = 0, nota = '';

  // ---------- il pannello ----------
  function vuoto(testo, tasto = '') {
    pannello.innerHTML = `<div class="cantiere pannello"><img src="${IC('squadra')}" alt=""><h2 class="titolo-gioco">${TS.titolo}</h2><p class="nota">${testo}</p>${tasto}</div>`;
  }
  async function mostra(forza = false) {
    const k = c.conto();
    if (k.stato === 'carica') return vuoto(TS.carico);
    if (k.stato !== 'si' || !k.ammesso || !acc() || !acc().miaSquadra) return vuoto(TS.accedi);
    // tornando sulla scheda poco dopo si mostra quello che c'è; si richiede dopo un po' o dopo un'azione
    if (!forza && dati && Date.now() - caricata < 20000) return disegna();
    if (!dati) vuoto(TS.carico);
    const mio = ++giro, r = await acc().miaSquadra();
    if (mio !== giro) return;
    if (!r || typeof r !== 'object') { dati = null; return vuoto(TS.rete, `<button class="tasto" data-fa="sq-riprova">${T.riprova}</button>`); }
    dati = r; caricata = Date.now();
    disegna();
  }
  function disegna() {
    if (!dati) return;
    const n = nota ? `<p class="sq-nota" role="status">${esc(nota)}</p>` : '';
    nota = '';
    if (!dati.squadra) return disegnaSenza(n);
    const q = dati.squadra, capo = dati.ruolo === 'capitano' || dati.ruolo === 'vice';
    const compagni = (Array.isArray(dati.compagni) ? dati.compagni : []).slice().sort((a, b) => b.coppe - a.coppe || String(a.nome).localeCompare(String(b.nome)));
    const richieste = Array.isArray(dati.richieste) ? dati.richieste : [];
    const ora = Date.now();
    pannello.innerHTML = `${n}<div class="pannello sq-testa">${stemma(q.forma, q.colore, q.nome, 'grande')}
        <div class="sq-nome"><h2 class="titolo-gioco">${esc(q.nome)}</h2>${q.frase ? `<p>${esc(q.frase)}</p>` : ''}</div>
        <dl class="sq-info"><div><dt>${TS.coppeSquadra}</dt><dd>${coppeIcona(q.coppe, IC)}</dd></div><div><dt>${TS.giocatori}</dt><dd>${TS.membri(q.membri, Q.massimo)}</dd></div>
          <div><dt>${TS.regole}</dt><dd>${TS.tipi[q.tipo] || ''} · ${TS.coppeMin(q.coppe_min)}</dd></div></dl>
        ${capo ? `<button class="tasto" data-fa="sq-modifica">${TS.modifica}</button>` : ''}</div>
      ${capo && richieste.length ? `<div class="pannello sq-blocco"><h3>${TS.richieste}</h3><ul class="sq-lista">${richieste.map((x) => `<li><span class="sq-chi"><b>${esc(x.nome)}</b><small>${esc(arena(x.coppe))}</small></span>${coppeIcona(x.coppe, IC)}
        <span class="sq-tasti"><button class="tasto primo" data-fa="sq-accetta" data-id="${esc(x.id)}">${TS.accetta}</button><button class="tasto" data-fa="sq-rifiuta" data-id="${esc(x.id)}">${TS.rifiuta}</button></span></li>`).join('')}</ul></div>` : ''}
      <div class="pannello sq-blocco"><h3>${TS.compagni}</h3><ol class="sq-lista sq-compagni">${compagni.map((x, i) => {
        const visto = Date.parse(x.visto), su = Number.isFinite(visto) && ora - visto < Q.online;
        const quando = su ? `<em class="sq-online">${TS.online}</em>` : Number.isFinite(visto) ? TS.visto(Math.max(0, ora - visto)) : '';
        return `<li class="${x.io ? 'io' : ''}"><button class="sq-riga" data-fa="sq-compagno" data-id="${esc(x.id)}"${x.io ? ' disabled' : ''}><span class="sq-n">${i + 1}</span>
          <span class="sq-chi"><b>${esc(x.nome)}${x.io ? ` <em class="sq-tu">${TS.tu}</em>` : ''}</b><small>${TS.ruoli[x.ruolo] || ''} · ${esc(arena(x.coppe))}${quando ? ` · ${quando}` : ''}</small></span>${coppeIcona(x.coppe, IC)}</button></li>`;
      }).join('')}</ol></div>
      <button class="tasto sq-esci" data-fa="sq-esci">${TS.esci}</button>`;
  }
  function disegnaSenza(n) {
    const chieste = Array.isArray(dati.chieste) ? dati.chieste : [];
    pannello.innerHTML = `${n}<div class="cantiere pannello sq-senza"><img src="${IC('squadra')}" alt=""><h2 class="titolo-gioco">${TS.titolo}</h2><p class="nota">${TS.senza}</p>
        <button class="tasto primo" data-fa="sq-crea">${TS.crea}</button></div>
      ${chieste.length ? `<div class="pannello sq-blocco"><h3>${TS.chieste}</h3><ul class="sq-lista">${chieste.map((x) => `<li><span class="sq-chi"><b>${esc(x.nome)}</b></span><button class="tasto" data-fa="sq-annulla" data-id="${Number(x.id)}">${TS.annulla}</button></li>`).join('')}</ul></div>` : ''}
      <div class="pannello sq-blocco"><label class="campo-testo"><span>${TS.cerca}</span><input id="sqCerca" maxlength="${Q.nome[1]}" autocomplete="off" enterkeyhint="search"></label>
        <h3 id="sqTitoloLista">${TS.consigliate}</h3><ul class="sq-lista" id="sqTrovate"></ul></div>`;
    const campo = pannello.querySelector('#sqCerca');
    let attesa = 0;
    campo.addEventListener('input', () => {
      clearTimeout(attesa);
      const t = campo.value.trim();
      if (t && t.length < Q.minimo) return;
      attesa = setTimeout(() => cerca(t), Q.attesa);
    });
    cerca('');
  }
  // la ricerca (o, senza testo, le consigliate): vale solo l'ultima risposta
  let giroCerca = 0;
  async function cerca(t) {
    const mio = ++giroCerca, l = await acc().cercaSquadre(t), lista = pannello.querySelector('#sqTrovate');
    if (mio !== giroCerca || !lista) return;
    pannello.querySelector('#sqTitoloLista').textContent = t ? TS.trovate : TS.consigliate;
    if (!Array.isArray(l)) { lista.innerHTML = `<li><small>${TS.rete}</small></li>`; return; }
    if (!l.length) { lista.innerHTML = `<li><small>${t ? TS.nessuna : TS.nessunaConsigliata}</small></li>`; return; }
    lista.innerHTML = l.map((q) => `<li><button class="sq-riga" data-fa="sq-vedi" data-id="${Number(q.id)}">${stemma(q.forma, q.colore, q.nome)}
      <span class="sq-chi"><b>${esc(q.nome)}</b><small>${TS.tipi[q.tipo] || ''} · ${TS.membri(q.membri, Q.massimo)}${q.chiesta ? ` · ${TS.giaChiesta}` : ''}</small></span>${coppeIcona(q.coppe, IC)}</button></li>`).join('');
  }

  // ---------- le finestre ----------
  // una squadra da fuori: frase, regole, giocatori, e il tasto per entrare (o chiedere)
  async function vedi(id) {
    c.apriFinestra(`<h2>${TS.titolo}</h2><p>${TS.carico}</p>${c.chiudi}`);
    const q = await acc().vediSquadra(id);
    if (!q) return c.nonRiuscito();
    const giocatori = (Array.isArray(q.compagni) ? q.compagni : []).slice().sort((a, b) => b.coppe - a.coppe);
    const poche = c.mieCoppe() < q.coppe_min, piena = q.membri >= Q.massimo;
    const tasto = q.chiesta ? `<p class="nota">${TS.giaChiesta}</p>` : q.tipo === 'chiusa' ? `<p class="nota">${TS.esiti.chiusa}</p>`
      : piena ? `<p class="nota">${TS.esiti.piena}</p>` : poche ? `<p class="nota">${TS.esiti.coppe}</p>`
        : `<button class="tasto primo" data-fa="entra">${q.tipo === 'richiesta' ? TS.chiedi : TS.entra}</button>`;
    c.apriFinestra(`<div class="sq-fin-testa">${stemma(q.forma, q.colore, q.nome, 'grande')}<h2>${esc(q.nome)}</h2>${q.frase ? `<p>${esc(q.frase)}</p>` : ''}</div>
      <dl class="sq-info"><div><dt>${TS.coppeSquadra}</dt><dd>${coppeIcona(q.coppe, IC)}</dd></div><div><dt>${TS.giocatori}</dt><dd>${TS.membri(q.membri, Q.massimo)}</dd></div>
        <div><dt>${TS.regole}</dt><dd>${TS.tipi[q.tipo] || ''} · ${TS.coppeMin(q.coppe_min)}</dd></div></dl>
      <ul class="sq-lista sq-piccola">${giocatori.map((x) => `<li><span class="sq-chi"><b>${esc(x.nome)}</b><small>${TS.ruoli[x.ruolo] || ''}</small></span>${coppeIcona(x.coppe, IC)}</li>`).join('')}</ul>
      <div class="tasti">${tasto}${c.chiudi}</div>`, async (fa, b) => {
      if (fa !== 'entra') return;
      b.disabled = true;
      const r = await acc().entraSquadra(id);
      if (r === null || r === 'accesso' || r === 'no') return c.nonRiuscito();
      c.chiudiFinestra();
      nota = r === 'chiesta' ? TS.chiesta : TS.esiti[r] || '';
      mostra(true);
    });
  }

  // il modulo per creare la squadra o cambiarla (senza il nome, che resta quello)
  function modulo(q) {
    const nuova = !q, scelte = { forma: q ? q.forma : 0, colore: q ? q.colore : 1, tipo: q ? q.tipo : 'aperta' };
    const coppeScelte = Q.coppe.includes(q && q.coppe_min) || !q ? Q.coppe : [...Q.coppe, q.coppe_min].sort((a, b) => a - b);
    const anteprima = () => stemma(scelte.forma, scelte.colore, nuova ? (document.getElementById('sqNome') || {}).value : q.nome, 'grande');
    c.apriFinestra(`<h2>${nuova ? TS.nuova : TS.modificaTitolo}</h2><div class="sq-anteprima" id="sqAnteprima"></div>
      ${nuova ? `<label class="campo-testo"><span>${TS.nome}</span><input id="sqNome" maxlength="${Q.nome[1]}" autocomplete="off"></label>` : ''}
      <label class="campo-testo"><span>${TS.frase}</span><input id="sqFrase" maxlength="${Q.frase}" autocomplete="off" value="${esc(q ? q.frase : '')}"></label>
      <div class="sq-campo"><span>${TS.forma}</span><div class="sq-scelte">${Q.forme.map((f, i) => `<button class="sq-scelta${i === scelte.forma ? ' si' : ''}" data-fa="forma" data-i="${i}" aria-label="${f}"><svg viewBox="0 0 40 46" aria-hidden="true"><path d="${FORME[f]}"/></svg></button>`).join('')}</div></div>
      <div class="sq-campo"><span>${TS.colore}</span><div class="sq-scelte">${Q.colori.map((col, i) => `<button class="sq-scelta sq-colore${i === scelte.colore ? ' si' : ''}" data-fa="colore" data-i="${i}" style="--c:${col}" aria-label="${col}"></button>`).join('')}</div></div>
      <div class="sq-campo"><span>${TS.tipo}</span><div class="sq-scelte sq-tipi">${Object.keys(TS.tipi).map((k) => `<button class="sq-scelta sq-tipo${k === scelte.tipo ? ' si' : ''}" data-fa="tipo" data-v="${k}"><b>${TS.tipi[k]}</b><small>${TS.tipiTesto[k]}</small></button>`).join('')}</div></div>
      <label class="campo-testo"><span>${TS.coppe}</span><select id="sqCoppe">${coppeScelte.map((n) => `<option value="${n}"${(q ? q.coppe_min : 0) === n ? ' selected' : ''}>${TS.coppeMin(n)}</option>`).join('')}</select></label>
      <p class="sq-errore" id="sqErrore" role="alert"></p>
      <div class="tasti"><button class="tasto primo" data-fa="salva">${nuova ? TS.creaSi : TS.salva}</button>${c.chiudi}</div>`, async (fa, b) => {
      if (fa === 'forma' || fa === 'colore') { scelte[fa] = Number(b.dataset.i); segnaScelta(b); return; }
      if (fa === 'tipo') { scelte.tipo = b.dataset.v; segnaScelta(b); return; }
      if (fa !== 'salva') return;
      const nome = nuova ? document.getElementById('sqNome').value.trim() : '', frase = document.getElementById('sqFrase').value.trim();
      const coppe = Number(document.getElementById('sqCoppe').value) || 0, errore = document.getElementById('sqErrore');
      if (nuova && [...nome].length < Q.nome[0]) { errore.textContent = TS.esiti.nome(Q.nome[0]); return; }
      b.disabled = true;
      if (nuova) {
        const r = await acc().creaSquadra({ nome, frase, forma: scelte.forma, colore: scelte.colore, tipo: scelte.tipo, coppe });
        if (r === 'nome' || r === 'usato' || r === 'gia') { b.disabled = false; errore.textContent = r === 'nome' ? TS.esiti.nome(Q.nome[0]) : TS.esiti[r]; return; }
        if (r !== 'fatta') return c.nonRiuscito();
        nota = TS.esiti.fatta;
      } else if (!(await acc().modificaSquadra({ frase, forma: scelte.forma, colore: scelte.colore, tipo: scelte.tipo, coppe }))) return c.nonRiuscito();
      c.chiudiFinestra();
      mostra(true);
    });
    const ridisegna = () => { const a = document.getElementById('sqAnteprima'); if (a) a.innerHTML = anteprima(); };
    function segnaScelta(b) { for (const x of b.parentElement.children) x.classList.toggle('si', x === b); ridisegna(); }
    const campoNome = document.getElementById('sqNome');
    // scrivendo il nome cambia lo stemma e l'errore di prima sparisce
    if (campoNome) campoNome.addEventListener('input', () => { ridisegna(); document.getElementById('sqErrore').textContent = ''; });
    ridisegna();
  }

  // un compagno: la sfida e, secondo il mio ruolo, i tasti dei ruoli
  function compagno(id) {
    const x = (dati.compagni || []).find((m) => m.id === id);
    if (!x) return;
    const io = dati.ruolo, tasti = [`<button class="tasto primo" data-fa="sfida">${TS.sfida}</button>`];
    if (io === 'capitano') {
      tasti.push(x.ruolo === 'vice' ? `<button class="tasto" data-fa="giocatore">${TS.togliVice}</button>` : `<button class="tasto" data-fa="vice">${TS.nominaVice}</button>`);
      tasti.push(`<button class="tasto" data-fa="capitano">${TS.passaFascia}</button>`);
    }
    if (io === 'capitano' || (io === 'vice' && x.ruolo === 'giocatore')) tasti.push(`<button class="tasto sq-via" data-fa="fuori">${TS.allontana}</button>`);
    c.apriFinestra(`<h2></h2><p>${TS.ruoli[x.ruolo] || ''} · ${esc(arena(x.coppe))}</p><p>${coppeIcona(x.coppe, IC)}</p><div class="tasti">${tasti.join('')}${c.chiudi}</div>`, async (fa, b) => {
      if (fa === 'sfida') { b.disabled = true; return c.sfida(x.id, x.nome); }
      if (fa === 'capitano' || fa === 'fuori') return conferma(fa === 'capitano' ? TS.passaSicuro(x.nome) : TS.allontanaSicuro(x.nome), () => ruolo(x.id, fa));
      b.disabled = true;
      ruolo(x.id, fa);
    });
    document.querySelector('#finestraN h2').textContent = x.nome;
  }
  async function ruolo(id, azione) {
    if (!(await acc().ruoloSquadra(id, azione))) return c.nonRiuscito();
    c.chiudiFinestra();
    mostra(true);
  }
  // una domanda prima delle cose che non si disfano da soli; la domanda contiene nomi: solo come testo
  function conferma(domanda, poi) {
    c.apriFinestra(`<p class="sq-domanda"></p><div class="tasti"><button class="tasto primo" data-fa="si">${TS.conferma}</button><button class="tasto" data-chiudi>${TS.annullaTasto}</button></div>`, (fa, b) => {
      if (fa !== 'si') return;
      b.disabled = true;
      poi();
    });
    document.querySelector('#finestraN .sq-domanda').textContent = domanda;
  }
  function esci() {
    const altri = (dati.compagni || []).length - 1;
    const domanda = [TS.esciSicuro, altri < 1 ? TS.esciUltimo : dati.ruolo === 'capitano' ? TS.esciCapitano : ''].filter(Boolean).join(' ');
    conferma(domanda, async () => {
      if (!(await acc().esciSquadra())) return c.nonRiuscito();
      c.chiudiFinestra();
      mostra(true);
    });
  }

  // ---------- i tocchi nel pannello ----------
  pannello.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-fa]');
    if (!b || b.disabled || !b.dataset.fa.startsWith('sq-')) return;
    const fa = b.dataset.fa, id = b.dataset.id;
    if (fa === 'sq-riprova') return mostra(true);
    if (fa === 'sq-crea') return modulo(null);
    if (fa === 'sq-modifica') return modulo(dati.squadra);
    if (fa === 'sq-vedi') return vedi(Number(id));
    if (fa === 'sq-compagno') return compagno(id);
    if (fa === 'sq-esci') return esci();
    b.disabled = true;
    if (fa === 'sq-annulla') { if (!(await acc().annullaRichiesta(Number(id)))) return c.nonRiuscito(); return mostra(true); }
    if (fa === 'sq-accetta' || fa === 'sq-rifiuta') {
      const r = await acc().rispondiRichiesta(id, fa === 'sq-accetta');
      if (r === null || r === 'no' || r === 'accesso') return c.nonRiuscito();
      nota = r === 'entrato' ? TS.esiti.accettato : r === 'gia' ? TS.esiti.giaAltrove : r === 'piena' ? TS.esiti.piena : '';
      return mostra(true);
    }
  });

  return { mostra };
}
