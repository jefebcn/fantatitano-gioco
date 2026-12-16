// Tutti i testi della home di Tre Torri, in un posto solo. Un testo è una frase o una funzione che la compone coi numeri.
const num = (n) => Math.round(n).toLocaleString('it-IT');
const dec = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
const BUSTE = { blu: 'Busta blu', argento: 'Busta d\'argento', oro: 'Busta d\'oro' };

export const T = {
  titolo: 'Fantatitano Tre Torri (prova)',
  num, dec,
  livello: (n) => `Livello ${n}`,
  monete: 'Monete', diamanti: 'Diamanti', coppe: 'Coppe', nCoppe: (n) => `${num(n)} coppe`,
  sezioni: { premi: 'Premi', mazzo: 'Mazzo', gioca: 'Gioca', squadra: 'Squadra', eventi: 'Eventi' },
  gira: 'Gira il telefono in verticale',

  // Gioca
  arenaCorta: (n) => `Arena ${n}`,
  arenaN: (n, da, a) => (a ? `Arena ${n} · da ${num(da)} a ${num(a)} coppe` : `Arena ${n} · da ${num(da)} coppe`),
  prossima: (nome) => `Prossima arena: ${nome}`,
  ultima: 'Sei nell\'ultima arena',
  conto: (n, tot) => `${num(n)} / ${num(tot)}`,
  gioca: 'Gioca', sfidaAmico: 'Sfida un amico', classifica: 'Classifica',
  amico: 'Amico', vaiMazzo: 'Il tuo mazzo',
  // dentro Fantatitano, per chi non è il proprietario
  riservatoTitolo: 'Accesso riservato', riservatoTesto: 'Per ora Tre Torri lo può aprire solo il proprietario di Fantatitano, con il suo account.',
  riservatoControllo: 'Controllo l\'accesso…', riservatoVai: 'Vai a Fantatitano', riprova: 'Riprova',
  amicoTitolo: 'Sfida un amico',
  // la striscia del fantasy in Gioca
  daFare: 'Formazione da fare', formazioneOk: 'Formazione OK', vaiFantasy: 'Apri Fantatitano',
  scadeTra: (resta) => `scade tra ${resta < 3600000 ? `${Math.max(1, Math.floor(resta / 60000))} min` : `${Math.floor(resta / 3600000)} h`}`,
  lega: (nome) => (/^lega\b/i.test(nome) ? nome : `Lega ${nome}`),
  amicoTesto: 'Manda il link a un amico: quando lo apre giocate in diretta, tu contro lui. È un\'amichevole: non si vincono e non si perdono coppe.',
  mandaLink: 'Manda il link', invito: (nome) => `${nome} ti sfida a Tre Torri!`,
  copiato: 'Link copiato: incollalo nella chat col tuo amico, poi entra nella sfida e aspettalo.', entraSfida: 'Entra nella sfida',
  tiSfida: (nome) => `${nome} ti sfida!`, sfidaTesto: 'Una partita in diretta, amichevole: non si vincono e non si perdono coppe.',
  accetta: 'Gioca', noGrazie: 'Non ora', unAmico: 'Il tuo amico',
  amichevole: 'Amichevole: coppe e premi non cambiano', rivincita: 'Rivincita',
  classificaTitolo: 'Classifica',
  avvisoBusta: (nome) => `La ${nome.toLowerCase()} è pronta!`,
  avvisoBuste: (n) => `${n} buste sono pronte!`,
  avvisoApri: (n) => (n === 1 ? 'Toccala per aprirla' : 'Toccale per aprirle'),
  classificaAccediTitolo: 'Sfida la tua lega',
  classificaAccedi: 'Entra con il tuo account Fantatitano per vedere la classifica della tua lega.',
  classificaReteTitolo: 'Niente connessione',
  classificaNessunaTitolo: 'Ancora nessuna lega',
  classificaGiocano: (g, i) => `${g} su ${i} ${g === 1 ? 'gioca' : 'giocano'}`,
  classificaEntra: 'Entra con Fantatitano',
  classificaCarico: 'Carico la classifica…',
  classificaRete: 'Classifica non disponibile ora. Controlla la connessione e riprova.',
  classificaNessuna: 'Entra in una lega su Fantatitano: qui vedrai la classifica dei tuoi compagni.',
  classificaVaiLeghe: 'Vai alle leghe',
  classificaSolo: 'Per ora la classifica sei tu.',
  classificaAltri: (n) => (n === 1 ? 'Un altro compagno non gioca ancora a Tre Torri.' : `Altri ${n} compagni non giocano ancora a Tre Torri.`),
  classificaTu: 'Tu',
  bustePremi: 'Buste premi', siVincono: 'Si vincono giocando',
  buste: BUSTE,
  postoLibero: 'Vinci per riempire',
  libero: 'Libero',
  indietro: 'Sezione prima',
  modalita: 'Modalità', cammino: 'Cammino delle coppe', sfidaGiorno: 'Sfida del giorno', inArrivo: 'In arrivo',
  prossimeModalita: 'Prossime modalità', ok: 'OK', sfidaAmicoNota: 'In diretta, con un link',
  // i premi lungo il cammino delle coppe
  premioCammino: 'Premio del cammino', prendi: 'Prendi', preso: 'Preso',
  daPrendere: (n) => (n === 1 ? '1 premio da prendere' : `${n} premi da prendere`),
  cosaPremio: (p) => [p.carta && `Carta: ${p.nomeCarta}`, p.busta && BUSTE[p.busta], p.monete && `${num(p.monete)} monete`, p.diamanti && `${num(p.diamanti)} diamanti`].filter(Boolean).join(' + '),
  cartaAperta: (nome) => `Ora puoi mettere ${nome} nel mazzo.`,
  apreA: (n) => `A ${num(n)} coppe`,
  chiusaFino: (n) => `Si apre a ${num(n)} coppe, col suo premio del cammino delle coppe.`,
  avanti: 'Sezione dopo',
  pronta: 'Apri', siApre: 'si apre', ore: (h) => (h === 1 ? '1 ora' : `${h} ore`),
  tempo: (ms) => {
    const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
    return h ? `${h} h ${m} min` : m ? `${m} min ${s % 60} s` : `${s} s`;
  },
  // finestre delle buste
  dentro: (B) => `Dentro: da ${num(B.monete[0])} a ${num(B.monete[1])} monete (di più nelle arene alte) e fino a ${B.diamanti[1]} diamanti.`,
  avvia: (h) => `Avvia: si apre in ${h === 1 ? '1 ora' : `${h} ore`}`,
  unaAllaVolta: 'Si apre una busta alla volta: aspetta che finisca quella che si sta aprendo, o aprila subito.',
  manca: (ms) => `Manca ${T.tempo(ms)}`,
  subito: (n) => `Apri subito: ${num(n)} diamanti`,
  pochiDiamanti: 'Non hai abbastanza diamanti. Si guadagnano giocando.',
  aperta: (tipo) => `${BUSTE[tipo]} aperta!`,
  premioMonete: (n) => (n === 1 ? 'moneta' : 'monete'), premioDiamanti: (n) => (n === 1 ? 'diamante' : 'diamanti'),
  chiudi: 'Chiudi', continua: 'Continua', annulla: 'Annulla',

  // Ricerca dell'avversario
  cerco: 'Cerco avversario…', trovato: 'Avversario trovato', inCoda: 'in coda',
  sconosciuto: 'In arrivo', vs: 'VS', cercando: 'Cerco…', tuLivello: (liv, c) => `Livello ${liv} · ${num(c)} coppe`,
  consiglio: 'Consiglio di Tito',
  // i consigli di Tito: uno per carta del mazzo, più quelli che valgono sempre
  consigli: {
    tordella: 'Tordella attira chi arriva a terra: posalo davanti alla torre quando corre verso di te un\'ala.',
    nanni: 'Nanni carica col toro: il suo primo colpo vale doppio. Mandalo contro l\'unità più forte.',
    pasolini: 'Pasolini con la ruspa prende meno colpi: mettilo davanti, gli altri passano dietro di lui.',
    azzurro: 'Azzurro vola col deltaplano sopra il fossato: lo fermano solo torri, tiri da lontano e unità in volo.',
    fusco: 'Fusco col cappello da mago rallenta chi gli sta vicino al primo colpo.',
    ulizio: 'Ulizio, lo chef, cura chi gli sta intorno: tienilo dietro al gruppo.',
    bernardi: 'Bernardi tira da lontano con l\'arco: mettilo dietro Pasolini e la ruspa gli fa da scudo.',
    babboni: 'Babboni in moto va dritto alle torri: lancialo quando la corsia è libera.',
    tito: 'Io volo! Mi colpiscono solo le torri, il portiere, i registi, la rovesciata e chi vola come me.',
    rovesciata: 'La rovesciata arriva dopo un secondo: mirala dove stanno andando, non dove sono.',
    fallo: 'Il fallo tattico ferma un gruppo di avversari per un attimo: perfetto contro la Curva.',
    contropiede: 'Il contropiede fa correre e colpire più forte i tuoi vicini: usalo quando passano il ponte.',
    sempre: 'Nell\'ultimo minuto il fiato si ricarica al doppio: tieni pronte le carte che costano di più.',
  },

  // Fine partita
  esiti: { vittoria: 'Hai vinto!', sconfitta: 'Hai perso', pareggio: 'Pareggio' },
  motivi: { guaita: 'Guaita abbattuta', tempo: 'a fine tempo', golden: 'golden gol ai supplementari', torri: 'torre messa peggio', pari: 'tutto pari', resa: 'resa' },
  durata: (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`,
  durataPartita: (s) => `durata ${T.durata(s)}`,
  corone: 'Corone', tue: 'Tu', sue: 'Avversario',
  piuUsata: (nome, n) => `Carta più giocata: ${nome} (${n} ${n === 1 ? 'volta' : 'volte'})`,
  rCoppe: (n) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${num(Math.abs(n))} coppe`, rMonete: (n) => `+${num(n)} monete`, rXp: (n) => `+${num(n)} esperienza`,
  rBusta: (tipo, posto) => `${BUSTE[tipo]} nel posto ${posto}`,
  rPieni: 'I posti delle buste sono pieni: questa volta niente busta.',
  // sotto i riquadri dei premi a fine partita
  pXp: 'Esperienza', pPosto: (n) => `posto ${n}`,
  rArena: (nome) => `Nuova arena: ${nome}!`,
  rigioca: 'Rigioca', tornaHome: 'Home', rivedi: 'Rivedi',
  ultimaPartita: (nome) => `Ultima partita: contro ${nome}`,

  // Mazzo
  ilMazzo: 'Il tuo mazzo', mazzoN: (n) => `Mazzo ${n}`,
  fiatoMedio: 'Fiato medio', fiato: 'Fiato', altre: 'Le altre carte',
  altreNota: 'Tocca una carta: con «Usa» entra nel mazzo al posto di un\'altra, con «Info» la vedi da vicino.',
  // la sostituzione guidata (passo 3.6): il mazzo è sempre pieno, chi entra prende il posto di chi esce
  usaBreve: 'Usa', info: 'Info', consigliata: 'Consigliata',
  chiEsce: (nome) => `Chi esce per far posto a ${nome}?`,
  consiglioUscita: (nome, perche) => `Consiglio: ${nome}, ${perche === 'ruolo' ? 'stesso ruolo' : 'fiato simile'}`,
  entra: (dentro, fuori) => `${dentro} entra al posto di ${fuori}`,
  fiatoDaA: (prima, dopo) => `fiato medio ${prima} → ${dopo}`,
  salvato: 'Ogni cambio si salva da solo', nelMazzo: 'È nel mazzo', usa: 'Usa nel mazzo',
  ruoli: { P: 'Portiere', D: 'Difensore', C: 'Centrocampista', A: 'Attaccante', L: 'Leggendaria', AZ: 'Azione' },
  // la scheda della carta
  classi: { portiere: 'Portiere', difensore: 'Difensore', terzino: 'Terzino', mediano: 'Mediano', regista: 'Regista', ala: 'Ala', bomber: 'Bomber', curva: 'Curva' },
  leggendaria: 'Leggendaria', azione: 'Azione',
  // la scritta nel tondino della carta: i ruoli con la lettera (come nel listone), le altre per intero
  tondino: { P: 'P', D: 'D', C: 'C', A: 'A', L: 'Leggenda', AZ: 'Azione' },
  vita: 'Vita', danno: 'Danno', passoNome: 'Velocità', area: 'Area', raggio: 'Raggio', dura: 'Dura',
  gittata: 'Gittata', bersagli: 'Bersagli', allaTorre: 'Alle torri', arriva: 'Arriva', colpi: 'Colpi', su: 'Su',
  passo: { lenta: 'Lenta', media: 'Media', veloce: 'Veloce', moltoVeloce: 'Velocissima', fermo: 'Ferma' },
  vicino: 'Da vicino', adesso: 'Subito', dopo: (n) => `Dopo ${dec(n)} s`, percento: (n) => `${n}%`, piuPercento: (n) => `+${n}%`, tueUnita: 'Le tue',
  // chi può colpire: unità a terra e torri, anche chi vola, solo le torri; le azioni: anche chi vola o solo a terra
  mira: { tutto: 'Terra', terraAria: 'Terra e aria', torri: 'Solo torri' },
  // la rarità (passo 3.5): come la si legge sulla scheda
  rarita: { comune: 'Comune', rara: 'Rara', epica: 'Epica', leggendaria: 'Leggendaria' },
  mascotte: 'Mascotte',
  caselle: (n) => `${dec(n)} caselle`, secondi: (n) => `${dec(n)} secondi`,
  tratto: 'Tratto',
  // i temi dei personaggi (gli oggetti del pacchetto 3D di Alex) e cosa fa ogni tratto
  temi: { nanni: 'Toro', pasolini: 'Ruspa', azzurro: 'Deltaplano', fusco: 'Cappello da mago', ulizio: 'Cappello da chef', bernardi: 'Arco', babboni: 'Moto' },
  tratti: {
    corazza: { nome: 'Corazza', fa: 'Prende un quarto dei colpi in meno, ma va col passo lento.' },
    carica: { nome: 'Carica', fa: 'Scatta sul primo bersaglio e il primo colpo vale doppio.' },
    vola: { nome: 'Vola', fa: 'Vola sopra il fossato: lo colpiscono solo torri, tiri a distanza e unità in volo.' },
    incantesimo: { nome: 'Incantesimo', fa: 'Al primo colpo rallenta i nemici vicini.' },
    cura: { nome: 'Rifornimento', fa: 'Cura le unità amiche vicine, anche sé stesso.' },
    tiroLungo: { nome: 'Tiro lungo', fa: 'Tira da più lontano e colpisce anche le unità in volo.' },
  },
  faClasse: {
    portiere: 'Resta fermo dove lo metti per 30 secondi e attira le unità di terra nemiche.',
    difensore: 'Il muro: regge i colpi davanti alle altre unità.',
    terzino: 'Costa poco e fa girare il mazzo.',
    mediano: 'Il contrasto colpisce tutte le unità vicine.',
    regista: 'Lancio lungo: colpisce da lontano, anche le unità in volo.',
    ala: 'Ignora le unità e punta dritta alla torre.',
    bomber: 'Tanto danno su un bersaglio solo.',
    curva: 'Quattro tifosi veloci ma fragili.',
  },
  fa: {
    tito: 'La mascotte: un draghetto che vola e colpisce un\'area.',
    rovesciata: 'Un pallone che arriva dopo un secondo sul punto scelto e colpisce un\'area, anche le unità in volo. Alle torri fa meno danno.',
    fallo: 'Subito: colpisce un\'area e ferma per un attimo le unità. Alle torri fa meno danno.',
    contropiede: 'Le tue unità vicine si muovono e colpiscono più veloci per qualche secondo.',
  },

  // Premi: il percorso delle arene
  percorsoTitolo: 'Percorso delle arene',
  percorsoTesto: 'Le arene si sbloccano con le coppe. Sotto l\'arena raggiunta non si scende più.',
  daCoppe: (n) => `da ${num(n)} coppe`, seiQui: 'Sei qui', raggiunta: 'Raggiunta',
  statistiche: (v, s, p) => `Vittorie ${num(v)} · Sconfitte ${num(s)} · Pareggi ${num(p)}`,
  // sezioni ancora da fare
  costruzione: 'In costruzione',
  squadra: ['La tua squadra del cuore del Campionato del Titano, con lo stemma inventato', 'La classifica settimanale per squadra', 'Arriva con gli account'],
  eventi: ['Sfide a tempo con regole speciali', 'La forma della settimana: il migliore di giornata con la carta dorata', 'Arriva con la fase 3'],
};
