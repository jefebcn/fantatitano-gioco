/* Fantatitano Tre Torri: tutti i valori della partita in un solo file, presi dal documento di progetto di Alex
   (docs/tre-torri/progetto-fase1.md, §2-§5 e §7). Si tarano qui, senza toccare il resto del codice.
   Unità di misura della simulazione, tutte intere:
   - posizioni e distanze in millesimi di casella (una casella = 1000);
   - tempi in passi da 50 ms (20 passi = 1 secondo);
   - velocità in millesimi di casella per passo;
   - percentuali come numeri da 0 a 100. */

// Un passo della simulazione dura 50 ms.
export const PASSO_MS = 50;
export const PASSI_SECONDO = 20;

// Una casella in millesimi: le posizioni sono numeri interi.
export const CASELLA = 1000;

// Il campo: 18 × 32 caselle, il giocatore 0 sta in basso. Una fascia divide le due metà e si passa dai due varchi:
// sullo schermo è il fossato coi due ponti (prima era la cresta del Titano, da cui i nomi crestaDa e crestaA).
export const CAMPO = {
  largo: 18000,
  lungo: 32000,
  crestaDa: 15000,
  crestaA: 17000,
  varchi: [
    { nome: 'Porta San Francesco', x: 3500 },
    { nome: 'Porta della Fratta', x: 14500 },
  ],
  // Mezza larghezza di un varco.
  varcoMezzo: 1200,
  /* Chi passa il ponte punta al suo centro: resta entro varcoTieni dalla linea di mezzo, così ha sempre margine dal
     bordo e non cammina sulla riva (Alex, 15/12: Bernardi fermo sulla riva accanto al ponte). */
  varcoTieni: 300,
  // Sul ponte si resta ancora così lontani dal bordo, oltre il proprio raggio: è la corsia del ponte.
  varcoMargine: 100,
  // Quanto avanza la zona di schieramento in una corsia quando cade la torre laterale avversaria.
  avanzaDopoTorre: 4000,
  // Distanza minima dal bordo per schierare.
  bordo: 500,
  /* Chi cammina e trova davanti qualcosa di fermo (torre, struttura, unità che combatte) lo aggira: del passo tiene
     solo la parte di lato. aggira: se quella parte è meno di un aggira-esimo del passo (ostacolo preso in pieno), gira
     tutto di lato. */
  aggira: 10,
  // Chi in «sbloccaDopo» passi non si è spostato di «sbloccaEntro» millesimi è chiuso: gira dall'altra parte.
  sbloccaDopo: 20, sbloccaEntro: 300,
  /* Quanto resta fuori dal basamento delle torri il bordo di chi sta a terra, e quanto in più dal lato del centro
     (TORRI). Lo stacco copre anche i mezzi, disegnati più larghi del loro corpo (la lama della ruspa). */
  staccoTorri: 300,
  fronteTorri: 300,
};

/* Le torri del giocatore 0; quelle del giocatore 1 sono specchiate in verticale. raggio è il corpo (da lì si
   misurano i tiri), gittata il tiro. base: metà del lato del basamento di pietra quadrato, quello che si vede (3 × 3
   caselle le laterali, 4 × 4 la Guaita; la grafica lo disegna da qui). Chi sta a terra non ci entra mai: il bordo
   del suo corpo resta fuori dal quadrato di CAMPO.staccoTorri, e dal lato che guarda il centro del campo, da dove
   arriva chi attacca, di CAMPO.fronteTorri in più, perché con la telecamera di tre quarti chi sta davanti copre la
   torre (Alex, 16/12: il toro di Nanni sopra il portone). Chi è appoggiato al basamento colpisce anche se dal
   raggio sarebbe appena fuori gittata (negli angoli del quadrato).
   Vita come nel genere al livello dei tornei (Alex, 13/12: «il più simile»), 3052 le laterali e 4824 la principale; il
   danno delle torri resta il nostro (quello del genere toglie quasi tutte le vittorie per Guaita abbattuta). */
export const TORRI = {
  guaita: { x: 9000, y: 29500, raggio: 1500, base: 2000, vita: 4824, danno: 60, colpoOgni: 20, gittata: 7000, corone: 3, principale: true },
  cesta: { x: 3500, y: 26000, raggio: 1100, base: 1500, vita: 3052, danno: 50, colpoOgni: 16, gittata: 7500, corone: 1 },
  montale: { x: 14500, y: 26000, raggio: 1100, base: 1500, vita: 3052, danno: 50, colpoOgni: 16, gittata: 7500, corone: 1 },
};

// Tempo regolamentare 3:00; negli ultimi 60 s il fiato va al doppio; supplementari 1:00 con golden gol.
export const TEMPO = {
  partita: 3600,
  doppioDa: 2400,
  supplementari: 1200,
};

// Il fiato: si conta in «gocce», una goccia per passo (due quando va al doppio). Un punto di fiato = 56 gocce = 2,8 s.
export const FIATO = {
  goccePerPunto: 56,
  inizio: 5,
  massimo: 10,
};

// Mazzo da 8 carte diverse, 4 in mano più la prossima.
export const MAZZO = { carte: 8, mano: 4 };

/* I livelli delle carte in partita (Alex, 17/12). crescita: vita e danno crescono di tanto per cento a ogni livello
   sopra il primo; massimo: il livello più alto (Alex, 26/12: da 1 a 14); amichevole: il livello di tutte le carte
   di tutti e due nelle sfide con un amico; bot: i livelli delle carte del bot, da a (compresi), per ogni bot;
   insegue: il bot dell'ultima arena sta dietro a chi è più forte di lui (27/12): il suo livello è la media delle carte
   del giocatore meno un numero tra questi due (compresi), se è più alto del suo di sempre. Vale anche per le torri. */
export const LIVELLI_CARTE = {
  crescita: 6,
  massimo: 14,
  amichevole: 1,
  bot: { primo: [1, 1], facile: [1, 2], medio: [3, 5], difficile: [5, 7] },
  insegue: { difficile: [1, 3] },
};

/* I livelli delle torri (Alex, 26/12: da 1 a 10, e salgono con l'esperienza, non con le carte). Valgono per tutte e tre
   le torri di un giocatore. crescita: vita e danno crescono di tanto per cento a ogni livello sopra il primo, più delle
   carte perché i livelli sono di meno: così torri al 10 e carte al 14 stanno come torri e carte al primo. massimo: il
   livello più alto; amichevole: quello delle sfide con un amico; bot: i livelli delle torri del bot, come le carte. */
export const LIVELLI_TORRI = {
  crescita: 8,
  massimo: 10,
  amichevole: 1,
  bot: { primo: [1, 1], facile: [1, 2], medio: [2, 4], difficile: [4, 6] },
};

// Dopo essere posata, un'unità impiega mezzo secondo a entrare in gioco (Alex, 17/12: era 1 s, «c'è un po' di attesa»).
export const ENTRATA = 10;

// Ritardo tra la giocata e il passo in cui viene eseguita contro il bot: 0. In diretta vale DIRETTA.ritardo, qui sotto.
export const RITARDO_GIOCATA = 0;

/* La partita in diretta tra due persone (fase 4, Alex 15/12: «Sfida in diretta»). La stanza sul server
   (server/src/stanza.js) fa girare la stessa partita e manda ai due telefoni le giocate di tutti, ognuna col passo in
   cui va eseguita; i telefoni rifanno la partita da soli, uguale, perché è a numeri interi e col seed.
   ritardo: i passi tra quando la giocata arriva al server e quando si esegue (6 = 300 ms), così fa in tempo ad
   arrivare all'altro telefono. turno: ogni quanti passi il server manda il punto fin dove si può andare avanti.
   attesa: millesimi in cui la stanza aspetta il secondo giocatore, poi si chiude (5 minuti, Alex 16/12: il tempo per
   mandare il link della sfida a un amico e farglielo aprire). assenza: millesimi dopo i quali chi
   è uscito dalla partita (rete persa, app chiusa) ha perso, se non è rientrato. nome: lettere massime dei nomi.
   messaggio: caratteri massimi di un messaggio dal telefono. versione: dei messaggi, cresce quando cambiano (2 dal
   17/12: il «via» porta i livelli delle carte; 3 dal 17/12 sera: entrata in campo in mezzo secondo, un telefono con
   le regole vecchie andrebbe fuori passo; 4 dal 26/12: torri coi livelli e forza del mazzo nella ricerca; 5 dal 27/12: la Curva e il
   Pullman; 6 dal 27/12 sera: il pullman occupa tutto il suo spazio; 7 dal 29/12: velocità del genere). livelli: millesimi in cui la stanza aspetta dal server delle coppe i
   livelli delle carte di chi gioca la partita ufficiale; poi parte lo stesso, con quel giocatore al primo livello.
   Per il telefono (tre-torri/app/avvio.js): indirizzo del server; riprova: millesimi tra un tentativo e l'altro di
   ricollegarsi quando cade la rete; recupera: se il telefono resta indietro di più passi di così rispetto al turno
   (pagina nascosta, telefono lento) li fa tutti in una volta; partenza: millesimi in cui la pagina aspetta l'avversario
   trovato dalla sala prima di rinunciare.
   La sala (server/src/sala.js), dove si cerca l'avversario: cerca: millesimi dopo i quali, se in coda non c'è nessun
   altro, la sala risponde «nessuno» e si gioca col bot (simile all'attesa della ricerca di oggi, HOME_NUOVA.ricerca);
   zone: quanto può essere diverso l'avversario (Alex, 26/12: prima due giocatori simili, poi la zona si allarga, poi
   chiunque). Ogni zona vale da «da» millesimi di attesa: coppe è la differenza massima di coppe, forza quella del
   livello medio di carte e torri; l'ultima, senza numeri, accetta tutti e deve arrivare ben prima di
   HOME_NUOVA.ricerca.massimo, se no il telefono è già andato col bot. cifre: lettere del codice della stanza che la
   sala crea per due giocatori. */
export const DIRETTA = { ritardo: 6, turno: 2, attesa: 300000, assenza: 30000, nome: 18, messaggio: 600, versione: 7, livelli: 5000,
  indirizzo: 'wss://partite.fantatitano-gioco.workers.dev', riprova: 1500, recupera: 12, partenza: 20000, cerca: 4000, cifre: 12,
  zone: [{ da: 0, coppe: 150, forza: 1 }, { da: 1500, coppe: 400, forza: 2 }, { da: 3000, coppe: 1000, forza: 4 }, { da: 5000 }] };

// Raggio di visione delle unità: oltre questa distanza non agganciano un bersaglio.
export const VISIONE = 5500;

/* Velocità in millesimi di casella al passo: lenta 0,92, media 1,24, veloce 1,86, molto veloce 2,48 caselle al secondo.
   Sono quelle del genere, misurate sui video di Alex (29/12): media e veloce prese dai fotogrammi, le altre due in
   proporzione. Prima erano 40, 55, 75 e 100: chi correva era il più lontano dal genere. */
export const VELOCITA = { lenta: 46, media: 62, veloce: 93, moltoVeloce: 124 };

// Raggio del corpo: piccole, medie, grandi, e il pullman, che occupa tutto lo spazio del suo disegno (Alex, 27/12:
// «i personaggi non devono attraversare le strutture»).
export const CORPO = { piccola: 400, media: 500, grande: 700, pullman: 1400 };

/* Le classi (§3): ogni giocatore vero ne eredita i numeri. bersagli: «tutto» = unità di terra e torri,
   «terraAria» = anche le unità in volo, «torri» = solo torri e strutture. colpoOgni in passi, gittata in millesimi.
   Il danno è il doppio di quello del documento (13/12): con la vita delle torri del genere le partite restano col
   ritmo di prima (npm run sim, 2000 partite), e i numeri si avvicinano a quelli del genere.
   durata (strutture): in tanti passi la vita cala da piena a zero da sola, un poco a ogni passo, come nel genere; i
   colpi ricevuti la fanno finire prima (prima del 15/12 la struttura spariva di colpo, a vita piena).
   manda (il pullman, Alex 27/12: «ogni tot tempo viene inviata tot truppe ad attaccare»): la struttura non colpisce e
   fa scendere «quanti» unità della carta «carta», la prima volta dopo «prima» passi e poi ogni «ogni» passi. Hanno il
   livello della struttura. largo: quanto stanno distanti tra loro, in millesimi. scesa: i passi che ci mettono a
   scendere, in cui stanno fermi davanti al pullman (sullo schermo escono dalla porta e ci girano attorno).
   spazio: il pullman si parcheggia almeno così lontano da rive, bordi laterali e basamenti delle torri: ci passa anche il
   personaggio più grosso (il suo raggio più il diametro di chi passa). */
export const CLASSI = {
  portiere: { costo: 3, tipo: 'struttura', vita: 1000, danno: 140, colpoOgni: 20, gittata: 5500, velocita: 0, bersagli: 'terraAria', corpo: 'grande', durata: 600, attira: 6000 },
  difensore: { costo: 4, tipo: 'terra', vita: 2000, danno: 200, colpoOgni: 30, gittata: 1000, velocita: 'lenta', bersagli: 'tutto', corpo: 'grande' },
  terzino: { costo: 2, tipo: 'terra', vita: 450, danno: 200, colpoOgni: 20, gittata: 1000, velocita: 'veloce', bersagli: 'tutto', corpo: 'piccola' },
  mediano: { costo: 3, tipo: 'terra', vita: 900, danno: 160, area: 1000, colpoOgni: 26, gittata: 1200, velocita: 'media', bersagli: 'tutto', corpo: 'media' },
  regista: { costo: 4, tipo: 'terra', vita: 600, danno: 180, colpoOgni: 24, gittata: 5000, velocita: 'media', bersagli: 'terraAria', corpo: 'media' },
  // Ala: vita 750→1200 e danno 140→200 dal simulatore (12/12), coi valori del documento vinceva il 41-43%.
  ala: { costo: 3, tipo: 'terra', vita: 1200, danno: 400, colpoOgni: 32, gittata: 1000, velocita: 'moltoVeloce', bersagli: 'torri', corpo: 'media' },
  bomber: { costo: 5, tipo: 'terra', vita: 1100, danno: 760, colpoOgni: 36, gittata: 1200, velocita: 'media', bersagli: 'tutto', corpo: 'grande' },
  // Curva: vita 180→240 e danno 120→150 dal simulatore (27/12), coi valori del documento vinceva il 42%.
  curva: { costo: 3, tipo: 'terra', quanti: 4, vita: 240, danno: 150, colpoOgni: 20, gittata: 1000, velocita: 'veloce', bersagli: 'tutto', corpo: 'piccola' },
  pullman: { costo: 5, tipo: 'struttura', vita: 1100, danno: 0, colpoOgni: 20, gittata: 0, velocita: 0, bersagli: 'nessuno', corpo: 'pullman', durata: 600, spazio: 2900,
    manda: { carta: 'curva', quanti: 2, prima: 0, ogni: 120, largo: 900, scesa: 12 } },
  mascotte: { costo: 6, tipo: 'aria', vita: 1300, danno: 240, area: 1500, colpoOgni: 32, gittata: 3500, velocita: 'lenta', bersagli: 'terraAria', corpo: 'grande' },
};

/* I tratti (§5): un'abilità dal tema del personaggio, non un «più forte». La correzione del costo sta nella carta. */
export const TRATTI = {
  // Prende il 25% di danni in meno e va col passo lento.
  corazza: { dannoRicevuto: 75, velocita: 'lenta' },
  // Scatta verso il primo bersaglio (velocità × scatto/100) e il primo colpo fa doppio danno.
  carica: { scatto: 200, primoColpo: 200 },
  // Vola: passa sopra il fossato, lo colpiscono solo torri, tiri a distanza e unità in volo.
  vola: {},
  // Al primo colpo rallenta i nemici vicini (velocità e colpi al «rallenta» per cento) per «durata» passi.
  incantesimo: { raggio: 2500, rallenta: 65, durata: 60 },
  // Ogni «ogni» passi cura di «cura» punti vita le unità alleate entro «raggio» (anche sé stesso, mai le strutture).
  cura: { raggio: 3000, cura: 40, ogni: 20 },
  // Tiro a distanza: gittata più lunga e colpisce anche le unità in volo.
  tiroLungo: { gittata: 2000 },
  /* Raffica (Prandelli, Alex 17/12: «il Pistolero», due pistole): solo numeri, nessuna regola nuova. Colpisce più
     spesso (colpoOgni per cento), regge di più (vita per cento) e tira più corto (gittata in più, qui in meno). */
  raffica: { colpoOgni: 75, vita: 140, gittata: -2000 },
};

/* Le carte della fase 1 (scelte di Alex, 12/12): 8 giocatori, Tito e 3 azioni. modello: nome del file 3D del
   personaggio (<id>.glb), usato solo dalle carte senza figurina (Pesciarelli). Pesciarelli sta solo nei mazzi
   del bot: attaccante, Bomber senza tratto (Alex, 12/12). piuCosto: correzione del costo per il tratto, +1 se il
   tratto aggiunge e basta, 0 se ha anche un difetto (Alex, 12/12), poi tarata col simulatore.
   rarita (piano, passo 3.5): per la collezione e la scheda della carta, la partita non la usa. Decisa da Alex il 15/12:
   più il comportamento in campo è particolare, più la carta è rara. Comuni le unità base (Nanni, Ulizio, Bernardi),
   rare i ruoli tattici (Pasolini, Babboni, Tordella), epiche le meccaniche speciali (Fusco, Azzurro), leggendaria Tito.
   Le azioni: fallo comune, contropiede raro, rovesciata epica; Pesciarelli, solo del bot, comune. */
export const CARTE = {
  tordella: { nome: 'Tordella', ruolo: 'P', classe: 'portiere', tratto: 'corazza', modello: 'cailungo_1', ritratto: 'giocatori/cailungo_1.webp', rarita: 'rara' },
  // Nanni sulla nuvola (Alex, 18/12): figura della carta nuova nel bucket, la vecchia (col toro) resta all'app
  nanni: { nome: 'Nanni', ruolo: 'D', classe: 'difensore', tratto: 'carica', modello: 'domagnano_9', ritratto: 'figurine/nanni_carta_v2.webp', rarita: 'comune' },
  pasolini: { nome: 'Pasolini', ruolo: 'C', classe: 'mediano', tratto: 'corazza', modello: 'academy_19', ritratto: 'giocatori/academy_19.webp', rarita: 'rara' },
  azzurro: { nome: 'Azzurro', ruolo: 'C', classe: 'regista', tratto: 'vola', modello: 'fiorentino_14', ritratto: 'giocatori/fiorentino_14.webp', oggetto: 'deltaplano', piuCosto: 1, rarita: 'epica' },
  fusco: { nome: 'Fusco', ruolo: 'C', classe: 'regista', tratto: 'incantesimo', modello: 'domagnano_14', ritratto: 'giocatori/domagnano_14.webp', oggetto: 'cappello_mago', rarita: 'epica' },
  ulizio: { nome: 'Ulizio', ruolo: 'C', classe: 'mediano', tratto: 'cura', modello: 'faetano_21', ritratto: 'giocatori/faetano_21.webp', oggetto: 'cappello_chef', piuCosto: 1, rarita: 'comune' },
  // Bernardi: arco = tiro a distanza, quindi classe Regista (Alex, 12/12). +1 di costo lo portava al 44%: resta 0.
  bernardi: { nome: 'Bernardi', ruolo: 'A', classe: 'regista', tratto: 'tiroLungo', modello: 'trefiori_23', ritratto: 'giocatori/trefiori_23.webp', oggetto: 'arco', piuCosto: 0, rarita: 'comune' },
  // Prandelli (Alex, 17/12): il Pistolero, regista con la raffica. Epico, si apre nel cammino delle coppe.
  prandelli: { nome: 'Prandelli', ruolo: 'A', classe: 'regista', tratto: 'raffica', modello: 'trefiori_24', ritratto: 'giocatori/trefiori_24.webp', rarita: 'epica' },
  babboni: { nome: 'Babboni', ruolo: 'A', classe: 'ala', tratto: 'carica', modello: 'domagnano_23', ritratto: 'giocatori/domagnano_23.webp', piuCosto: 1, rarita: 'rara' },
  tito: { nome: 'Tito', ruolo: 'L', classe: 'mascotte', tratto: null, modello: 'tito', leggendaria: true, rarita: 'leggendaria' },
  /* Liverani (Alex, 19/12): la leggenda sul bolide, centrocampista; in campo ala con la carica come Babboni e coi suoi
     numeri (il ruolo è solo la scritta sulla carta). Il ritratto è quello della card che ha mandato Alex. Il modello è il
     suo player_id nelle adesioni (leggenda_liverani), così il server lo mette nelle casse col consenso commerciale.
     Si trova solo nelle casse e nelle buste, non nel cammino delle coppe. */
  liverani: { nome: 'Liverani', ruolo: 'C', classe: 'ala', tratto: 'carica', modello: 'leggenda_liverani', ritratto: 'figurine/liverani_carta_v2.webp', piuCosto: 1, rarita: 'leggendaria' },
  /* I tifosi (Alex, 27/12): non sono persone vere, quindi niente consenso, e possono uscire nelle casse. ruolo «T» è la
     scritta sulla carta. figura: il disegno sta nel sito (public/img/nuova), non nell'archivio dei giocatori.
     La Curva sono 4 tifosi insieme; il Pullman li fa scendere due alla volta. */
  curva: { nome: 'La Curva', ruolo: 'T', classe: 'curva', tratto: null, figura: 'carta-curva', rarita: 'comune' },
  pullman: { nome: 'Pullman', ruolo: 'T', classe: 'pullman', tratto: null, figura: 'carta-pullman', rarita: 'rara' },
  rovesciata: { nome: 'Rovesciata', azione: 'rovesciata', rarita: 'epica' },
  fallo: { nome: 'Fallo tattico', azione: 'fallo', rarita: 'comune' },
  contropiede: { nome: 'Contropiede', azione: 'contropiede', rarita: 'rara' },
  pesciarelli: { nome: 'Pesciarelli', ruolo: 'A', classe: 'bomber', tratto: null, modello: 'fiorentino_22', ritratto: 'giocatori/fiorentino_22.webp', soloBot: true, rarita: 'comune' },
};

/* Le azioni (§3). ritardo in passi, area e raggio in millesimi; torri: percentuale del danno sulle torri. */
export const AZIONI = {
  rovesciata: { costo: 4, ritardo: 20, danno: 420, area: 2500, torri: 35, aria: true },
  fallo: { costo: 2, ritardo: 0, danno: 160, area: 2000, torri: 35, aria: false, stordisce: 10 },
  contropiede: { costo: 3, ritardo: 0, raggio: 4000, piu: 45, durata: 120 },
};

// Il mazzo pronto per chi gioca la prima volta.
export const MAZZO_INIZIALE = ['tordella', 'nanni', 'pasolini', 'azzurro', 'bernardi', 'babboni', 'rovesciata', 'fallo'];

/* Il bot (§7). reazione: dopo quanti passi risponde a un'unità entrata nella sua metà. Chi aspetta di più la lascia
   arrivare sotto la propria torre, che lo aiuta: per questo il difficile aspetta e il facile risponde subito, lontano
   dalle torri. errore: quanto sbaglia la posa, in millesimi (una campana, vedi bot.js). risposte: percentuale delle
   difese in cui sceglie la carta che vince il duello; le altre volte una a caso. attesa: fiato minimo prima di
   attaccare senza minacce; accumula: fiato a cui parte la spinta grossa. Il facile aspetta tanto fiato e attacca
   poco. sostiene (solo il difficile): appena un suo giocatore passa il fiume con almeno metà vita gli manda un
   rinforzo, senza aspettare il fiato di `accumula`: le sue spinte arrivano in due o tre, come quelle di chi gioca bene.
   Piano, passo 3.3 (15/12): i tre livelli si distinguono per quanto aspettano e per come spingono, mai per il danno.
   Prima il medio attaccava a 4 di fiato e il difficile appena poteva: per chi è nuovo erano uguali (vinceva il 31% e
   il 28%) e la sua prima torre cadeva a 28 s. Misurati (1000 partite, `npm run sim`): chi è nuovo vince col facile il
   60%, col medio il 41%, col difficile il 13%; la sua prima torre cade a 70 s, 44 s e 39 s. Tra bot, facile contro
   medio vince il 38%, medio contro difficile il 26%. Il medio a 6 di fiato era più lento ancora (prima torre a 58 s)
   ma gioca Tito il doppio e in medio contro medio Tito e Fallo tattico escono dal 45-55%.
   Piano, passo 3.4 (ritmo, 15/12). apre: nei primi tanti passi il bot non attacca, difende soltanto. Prima il medio
   attaccava al primo secondo con i 5 di fiato iniziali e chi era nuovo perdeva una torre entro 30 s nel 36% delle
   partite (difficile 21%, facile 7%). Ora apre a 20 s per tutti tranne `primo`, che già aspetta il fiato pieno; il
   medio sbaglia un po' di più la posa (errore 1100, prima 800) e aspetta 6 di fiato (prima 5), se no l'attesa
   iniziale lo rendeva troppo forte (chi è nuovo vinceva il 33%). Misurati (1000 partite, `npm run sim`): chi è nuovo
   vince col facile il 59%, col medio il 40%, col difficile il 16%; torre persa entro 30 s 2,1%, 1,9% e 2,4%; prima
   torre a 75 s, 58 s e 51 s (prima 70, 44, 39); chi perde la prima torre vince poi il 39%, 34% e 19%. Tra bot, facile
   contro medio vince il 37%, medio contro difficile il 36%. Medio contro medio: carte tra 45% e 55% sui due semi
   insieme (Tito 54,8%, Fallo tattico 45,5%; sul seme 1 Tito è a 55,2%, dentro l'errore della misura). */
export const BOT = {
  /* primo: il bot delle prime partite di chi comincia (piano, passo 3.1). Risponde subito ma solo a metà degli attacchi
     (difende: percentuale; gli altri livelli rispondono sempre), mette male le carte, sceglie la difesa a caso e
     attacca solo col fiato pieno; non usa azioni (mazzi più sotto). Rispondere tardi non lo indebolisce: lascia
     arrivare gli attaccanti sotto le sue torri, che lo aiutano. Misurato (15/12, 1000 partite col giocatore di prova
     e il mazzo iniziale, `npm run sim -- --principiante --contro primo`): chi è nuovo vince il 91%, ma nel 61% delle
     partite perde almeno una torre (contro il facile vince il 60%). */
  primo: { reazione: [5, 10], errore: 2500, risposte: 0, attesa: 10, accumula: 10, difende: 50 },
  facile: { reazione: [10, 20], errore: 1500, risposte: 30, attesa: 8, accumula: 8, apre: 400 },
  medio: { reazione: [25, 40], errore: 1100, risposte: 70, attesa: 4, accumula: 6, apre: 400 },
  difficile: { reazione: [40, 60], errore: 300, risposte: 100, attesa: 0, accumula: 8, sostiene: true, apre: 400 },
  // La difesa parte quando un'unità nemica entra nella propria metà; la carta si posa 2-3 caselle di lato.
  // a quanto dal fiume il bot parcheggia il pullman, in millesimi
  parcheggio: 4000,
  spostamento: [2000, 3000],
  // Rovesciata: almeno 3 unità nemiche entro 2,5 caselle con almeno 600 punti vita in tutto.
  rovesciataUnita: 3,
  rovesciataVita: 600,
  /* Fallo tattico: quando prende almeno 2 unità a terra nella propria metà, o finisce un'unità con vita piena di almeno
     3 volte il suo danno. */
  falloUnita: 2,
  falloFerita: 3,
  /* Il giocatore di prova delle misure (strumenti/principiante.mjs), che nel gioco non scende mai in campo: gioca come
     chi è nuovo. Ogni `ogni` passi, se ha il fiato che si è prefissato (un numero tra soglia[0] e soglia[1]), mette una
     carta a caso, mai un'azione. reagisce: percentuale delle volte in cui, con un nemico nella sua metà, la mette
     davanti a lui; le altre volte la mette in una corsia a caso, tra fondo[0] e fondo[1] dal fiume verso casa, spostata
     di lato fino a `sparso`. */
  principiante: { ogni: 20, soglia: [5, 10], reagisce: 50, sparso: 1500, fondo: [1000, 7000] },
  /* Mazzi del bot: tre o quattro per livello, scelti a caso a ogni partita. Dal 15/12 senza Pesciarelli (Alex: in campo era
     ancora la caricatura vecchia, il modello 3D, perché non ha il foglio di figurine): al suo posto la carta col
     disegno nuovo che mancava nel mazzo e ha il fiato più vicino, Azzurro (5) o Bernardi (attaccante, 4); nel primo
     Azzurro e Tordella. Quando arriva il suo foglio può tornare. */
  mazzi: {
    primo: [
      ['tordella', 'nanni', 'pasolini', 'azzurro', 'fusco', 'ulizio', 'bernardi', 'babboni'],
      ['tordella', 'nanni', 'pasolini', 'ulizio', 'bernardi', 'babboni', 'fusco', 'azzurro'],
      ['nanni', 'pasolini', 'azzurro', 'fusco', 'ulizio', 'bernardi', 'babboni', 'tordella'],
    ],
    facile: [
      ['tordella', 'nanni', 'pasolini', 'azzurro', 'fusco', 'ulizio', 'bernardi', 'babboni'],
      ['azzurro', 'nanni', 'pasolini', 'ulizio', 'bernardi', 'babboni', 'fallo', 'contropiede'],
      ['tordella', 'bernardi', 'azzurro', 'fusco', 'babboni', 'tito', 'rovesciata', 'fallo'],
    ],
    medio: [
      ['tordella', 'nanni', 'pasolini', 'azzurro', 'bernardi', 'babboni', 'rovesciata', 'fallo'],
      ['azzurro', 'nanni', 'fusco', 'ulizio', 'bernardi', 'babboni', 'tito', 'contropiede'],
      ['tordella', 'bernardi', 'pasolini', 'azzurro', 'fusco', 'babboni', 'rovesciata', 'contropiede'],
    ],
    difficile: [
      ['tordella', 'nanni', 'pasolini', 'azzurro', 'bernardi', 'babboni', 'rovesciata', 'fallo'],
      ['nanni', 'azzurro', 'fusco', 'ulizio', 'bernardi', 'babboni', 'tito', 'rovesciata'],
      ['tordella', 'pasolini', 'azzurro', 'fusco', 'ulizio', 'babboni', 'tito', 'fallo'],
      // coi tifosi (27/12), solo qui: al medio chi è nuovo passava dal 48% al 38% di vittorie
      ['tordella', 'curva', 'pullman', 'nanni', 'bernardi', 'azzurro', 'babboni', 'rovesciata'],
    ],
  },
};

/* La vista 3D (non tocca la partita): telecamera, colori, misure dei personaggi. Una casella = un'unità del mondo 3D. */
export const VISTA = {
  /* Inclinazione della telecamera sull'orizzonte (gradi) e apertura verticale. Alex, 13/12, guardando il genere: le
     torri si devono vedere un po' di fronte e non dalla cima, e il campo resta quasi un rettangolo. Per questo
     l'angolo resta basso e l'apertura è stretta, con la telecamera lontana (quasi senza prospettiva). margine: caselle
     attorno al campo che restano nell'inquadratura. profondita: fin dove si vede, in caselle oltre il centro del campo.
     Alex, 18/12, con la foto del genere: lì una casella in profondità è il 77,5% della sua larghezza (con 56° era
     l'84%, il campo sembrava più lungo), cioè la telecamera è a circa 51°. */
  angolo: 51,
  apertura: 12,
  /* il contatore dei fotogrammi al secondo (passo 2.8, si accende con «?fps»): ogni quanti secondi si aggiorna */
  fps: { ogni: 1 },
  margine: 0.3,
  profondita: 120,
  /* L'inquadratura misurata sulla foto del genere che ha mandato Alex (18/12, iPhone 1179 × 2556): il campo, 18
     caselle, prende il 95% della larghezza dello schermo (1120 punti su 1179) e va dal 14,1% al 74,5% dell'altezza
     (360 e 1905 su 2556), quindi il suo centro, il fiume, sta al 44,3%. Così sotto il campo, prima delle carte,
     resta una fascia per le decorazioni. Vale solo se tutto il campo sta tra la barra in alto e le carte. */
  inquadratura: { largo: 0.95, fiume: 0.443 },
  // Anello sotto le unità: viola le mie, arancio quelle dell'avversario.
  mio: '#7B4DFF',
  suo: '#FF4B2B',
  /* Altezza dei personaggi in caselle. A che quota sta chi vola lo dice la sua posa (posaVolo). Alex, 18/12, col video
     del genere: lì i personaggi di taglia umana (gli arcieri) sono alti sullo schermo 1,65 caselle, i nostri con 3,2
     erano 2 caselle; con 2,6 sono 1,65 (34 punti su un iPhone da 390). */
  statura: 2.6,
  // La macchia d'ombra a terra sotto chi vola: larga e profonda in stature, e quanto è scura.
  ombraVolo: { larga: 0.8, fonda: 0.6, scura: 0.42 },
  /* Chi vola non cammina in aria. Ci sono due pose, scelte dalla classe della carta (diClasse, le altre «disteso»):
     «disteso» per chi vola appeso al deltaplano, «sospeso» per la mascotte, che sta dritta in aria e batte le ali.
     Di ogni posa: la quota dei piedi in caselle da terra, di quanti gradi il corpo si inclina in avanti, dove sta la
     barra della vita (stature sopra la quota) e, per ogni pezzo di braccio e di gamba, la direzione [fuori, verso la
     testa, verso dove guarda] nel modello in piedi; la testa si alza di `testa` gradi.
     batte: di quanti gradi si aprono e chiudono le spalle, a cui sono attaccate le ali, e quante volte al secondo.
     attacco: il colpo di chi vola, fatto muovendo la posa e non con una clip da terra (Alex, 12/12: «un colpo
     proprio per chi vola»). Dura `dura` secondi, il contatto arriva dopo `tocco` (il gesto parte in anticipo di
     tanto); al contatto il corpo si inclina di `inclina` gradi, scende di `scende` caselle, braccia e gambe puntano
     dove dicono le loro direzioni e le ali battono `batte` volte più forte. Chi ha il deltaplano fa una picchiata
     e lancia il pallone in basso con le due mani; la mascotte si slancia in avanti e calcia.
     Per tutti: il dondolo su e giù (caselle, giri al secondo) e la piega di lato (gradi).
     L'oggetto del volo (il deltaplano) resta in piano sopra chi è disteso: sta a `ala` stature sopra il centro del
     corpo e `alaAvanti` stature più avanti, grande `alaMisura` volte la sua misura a terra e piegato di `alaPiega`
     gradi col muso in giù, perché il modello nasce col muso in su. */
  posaVolo: {
    dondolo: 0.14, ritmo: 0.45, rollio: 5, ala: 0.22, alaAvanti: 0.12, alaMisura: 0.62, alaPiega: 18,
    diClasse: { mascotte: 'sospeso' },
    disteso: {
      quota: 3.2, inclina: 84, barra: 1.75, testa: 40,
      braccio: [0.45, 1, 0.3], avambraccio: [0.1, 1, 0.2], coscia: [0.08, -1, -0.05], gamba: [0.06, -1, -0.3], piede: [0, -1, -0.1],
      attacco: {
        dura: 0.7, tocco: 0.32, inclina: 104, scende: 0.7,
        braccio: [0.2, 0.35, 1], avambraccio: [0.05, 0.1, 1], coscia: [0.1, -1, -0.35], gamba: [0.06, -0.8, -0.6],
      },
    },
    sospeso: {
      quota: 1.8, inclina: 16, barra: 1.4, testa: -8, batte: { gradi: 24, ritmo: 3 },
      braccio: [0.75, -0.7, 0.25], avambraccio: [0.3, -0.45, 0.85], coscia: [0.18, -1, 0.5], gamba: [0.05, -1, -0.65], piede: [0, -1, 0.2],
      attacco: {
        dura: 0.6, tocco: 0.26, inclina: 42, scende: 0.35, batte: 1.8,
        braccio: [0.9, -0.2, 0.5], coscia: [0.12, -0.25, 1], gamba: [0.05, -0.2, 1], piede: [0, 0.3, 1],
      },
    },
  },
  // Velocità della corsa: caselle al secondo per cui la clip «corsa» va al suo ritmo normale.
  corsaNormale: 2.2,
  /* Il momento del tiro in cui il piede colpisce, in secondi dall'inizio della clip «tiro», quanto la si accelera e
     quanta rincorsa si vede prima del contatto (secondi di clip). Chi sta per colpire comincia il gesto in anticipo
     di quel tanto, così il piede arriva insieme al colpo. */
  tiroContatto: 0.95,
  tiroRitmo: 1.6,
  tiroRincorsa: 0.45,
  /* I colpi di ognuno: la carta ha la sua lista, se no vale quella della classe, se no il tiro di sempre. Si
     alternano a ogni colpo. Vengono dal file dei colpi: destro, sinistro, piatto, lancio, testa, testa_salto,
     contrasto, rimessa (con le mani sopra la testa), rinvio (il calcio lungo del portiere). ritmo: quanto si
     accelerano. coda: quanti secondi di clip si vedono ancora dopo il contatto, poi si torna a camminare (un gesto
     lungo sotto un corpo che riparte fa strisciare i piedi). Chi vola e la mascotte tengono la loro posa. */
  colpi: {
    ritmo: 1,
    coda: 0.4,
    diClasse: {
      portiere: ['rinvio', 'destro'], difensore: ['contrasto', 'testa'], mediano: ['piatto', 'contrasto'],
      regista: ['lancio', 'piatto'], ala: ['destro', 'sinistro'], bomber: ['testa_salto', 'destro'],
    },
    diCarta: {
      tordella: ['rinvio', 'destro'], nanni: ['contrasto', 'testa'], pasolini: ['piatto', 'contrasto'],
      fusco: ['rimessa', 'lancio'], ulizio: ['sinistro', 'piatto'], bernardi: ['lancio', 'sinistro'],
      babboni: ['destro', 'sinistro'], pesciarelli: ['testa_salto', 'destro'], azzurro: ['destro', 'sinistro'],
    },
  },
  /* L'impatto: quante scintille schizzano dal punto colpito, quanto sono grandi (caselle), quanto vanno veloci
     (caselle al secondo), quanto pesano e quanto durano (secondi), e il loro colore. */
  scintille: { quante: 6, grande: 0.11, veloci: 3.6, peso: 9, dura: 0.32, colore: '#FFF1A8' },
  // Quanto dura il volo di un pallone calciato da lontano (secondi per casella) e quanto sale.
  pallone: 0.05,
  arco: 0.2,
  // Lato della mappa delle ombre in pixel.
  ombre: 2048,
  /* Le luci della partita. Nella foto del genere la luce è morbida, le ombre cadono in basso a sinistra e non sono
     nere ma blu-viola: la luce del cielo (che riempie le ombre) è appena lilla, quella del sole calda. Alex, 13/12:
     «colori troppo spenti», quindi il sole è forte e il lilla leggero.
     cielo e terra: i due colori della luce che viene dall'alto e dal basso, e la sua forza; sole: colore, forza e da
     dove arriva [x, y, z] in caselle (x verso destra, z verso chi guarda). */
  luci: { cielo: '#E8E8FF', terra: '#74806A', forza: 1.65, sole: '#FFF4E2', soleForza: 2.45, da: [7, 20, -7] },
  // Barre della vita: quanto sopra la torre e sopra il personaggio (caselle).
  sopraTorre: 1.2,
  /* La vita delle torri copiata dalla foto del genere (Alex, 13/12, misurata al punto: schermo largo 923, 18 caselle
     da 51 punti). Tutte le misure in caselle (un diciottesimo della larghezza dello schermo). corona: larga e alta,
     a sinistra e centrata sulla barra; barra: lunga dopo la corona (principale per la Guaita) e alta, bordo scuro
     intorno, luce la parte alta più chiara; cifre: alte (senza contorno) e larghe per quattro cifre, dentro quanto
     partono dopo l'inizio della barra, in Lilita One (tonda e pesante come quella del genere: con Anton e Montserrat
     le cifre stavano attaccate), contorno lo spessore del bordo scuro e tinta quanto il bianco prende il colore della
     squadra. Le cifre dell'avversario poggiano sul bordo alto della barra, le proprie partono da metà barra e
     scendono sotto. La Guaita intatta mostra solo la corona (coronaSola volte più grande); la barra appare quando
     la colpiscono. Le barre delle proprie torri stanno a metà torre (mia, parte dell'altezza), quelle
     dell'avversario sopra. Il numero nella corona è il livello delle torri (LIVELLI_TORRI).
     staccoCorona: sulle torri laterali la corona si sposta di tanto a sinistra, per non toccare le cifre (Alex, 15/12:
     5-6 punti sullo schermo del telefono). */
  vitaTorri: { corona: [0.64, 0.59], coronaSola: 1.5, barra: 2.18, principale: 2.6, alta: 0.31, staccoCorona: 0.26,
    bordo: 0.04, luce: 0.5, cifre: 0.41, largheCifre: 1.29, dentro: 0.16, contorno: 0.05, tinta: 0.15, mia: 0.5,
    oro: '#FCE13A', oroScuro: '#D99A12', bordoOro: '#4C2800' },
  // la barra di chi vola o non ha la testa: 0,6 caselle sopra la statura
  sopraUnita: 3.2,
  /* La barra di chi sta a terra disegnato con la figurina: sopra la testa, a tante stature dai piedi contate lungo il
     verso «in su» dello schermo (la figurina sta dritta verso la telecamera, non verso il cielo). */
  sopraTesta: 1.16,
  /* Mentre si trascina una struttura (il portiere), il cerchio della sua gittata vera attorno al punto dove cade
     (Alex, 15/12): bordo tratteggiato (trattini e spazi in punti, spessore), velo chiaro dentro, quanti punti fanno
     il giro. Il raggio è quello della partita: gittata più il corpo, fin dove arriva il bordo di chi viene colpito. */
  gittataStruttura: { trattino: 6, linea: 2, bordo: 'rgba(255,255,255,.9)', velo: 'rgba(255,255,255,0.08)', punti: 72 },
  /* Barre della vita delle unità (punti dello schermo): spessore, larghezza minima, bordo del colore della squadra,
     e quanto spazio tenere tra due barre: quando due si toccano, quella dell'unità più vicina a chi guarda sale sopra
     l'altra invece di coprirla (al massimo `pila` volte). */
  barra: { alta: 6, minima: 22, bordo: 1, stacco: 3, pila: 12 },
  /* Il livello sopra ogni unità, sempre in vista come nel genere (Alex, 29/12): una targhetta del colore della squadra,
     in punti. Da sola se l'unità è intera, a sinistra della barra se è ferita. stacco: lo spazio prima della barra;
     cifra: quanto è grande il numero rispetto alla targhetta. */
  livelloUnita: { largo: 14, alto: 14, stacco: 2, cifra: 0.82 },
  // Il disco pieno dentro l'anello delle unità: quanto si vede (0 = solo l'anello).
  anelloPieno: 0.3,
  // Sotto questa velocità in caselle al secondo si cammina, sopra si corre. A camminataNormale la clip va al suo ritmo.
  cammina: 1.0,
  camminataNormale: 0.9,
  /* Torri vere: altezza massima in caselle e larghezza massima (larghe) in caselle; vale la misura che arriva prima.
     Come nella foto del genere (Alex, 13/12: «troppo grandi»), su 18 caselle di campo la laterale è larga circa 3 e
     la principale circa 4. cima: la parte della torre da cui partono i palloni e sopra cui sta la barra della vita. */
  torri: { guaita: 5.3, cesta: 4.4, montale: 4.4, cima: 0.78, larghe: { guaita: 3.9, cesta: 2.9, montale: 2.9 } },
  /* Gli stendardi bianchi dei modelli delle torri prendono il colore della squadra: si tingono i punti dell'immagine
     chiari (canale più scuro sopra «chiaro», da 0 a 1) e quasi senza colore (canali distanti meno di «grigio»). */
  stendardi: { chiaro: 0.74, grigio: 0.09, sfuma: 0.04 },
  // Le rocce ai lati del fossato vengono dal modello della cresta: quanto è alta la luce dei suoi archi (caselle).
  crestaLuce: 1.5,
  /* Il terreno dipinto e la cornice (caselle). Alex, 13/12, guardando la foto del genere: «graficamente il più
     simile possibile». Lì il pavimento è fatto di lastre di una casella, tutte quasi dello stesso tono, con giunti
     appena visibili, il bordo verso l'alto più chiaro e quello verso il basso più scuro, colori morbidi e non accesi.
     Da noi resta un prato da calcio, fatto allo stesso modo.
       punti: quanti punti di tela per casella. passo: ogni quante caselle si ripete ciascuna immagine dipinta.
       Alex, 13/12, dopo la prima prova: «sembra troppo una scacchiera e con colori troppo spenti». Il prato è tornato
       verde vivo, i giunti si vedono appena e le lastre del prato hanno luce e ombra leggere (tessera.prato, la parte
       di quelle delle lastre di pietra); tornano le strisce di taglio del campo da calcio, larghe due caselle.
       erba: il colore medio del prato; grana: quanto si vede sopra l'erba dipinta; strisce: quanto scuriscono le
       strisce di taglio. tessera: quanto cambia il tono da
       una casella all'altra (misurato sulla foto: circa 4 su 100), giunto e sua larghezza, luce sul bordo alto e ombra
       su quello basso (larghezza e forza), il seme che tiene le caselle sempre uguali. linee: quanto si vedono le
       linee bianche del campo. incise: le caselle col pallone inciso (nella foto ci sono simboli incisi su poche
       lastre), [x, y] nella metà vicina, ripetute specchiate nell'altra.
       sentiero: largo una casella come nella foto, fatto di lastre chiare una per casella, di due toni a turno, con
       luce e ombra sui bordi come le tessere. bordo: l'anello di pietra attorno al campo, a blocchi di una casella.
       basamenti: la lastra di pietra sotto ogni torre (nella foto la laterale ne occupa 3 per 3 e la principale 4
       per 4: il lato viene da TORRI.base, perché è anche l'ostacolo della partita), alta `alto`, con un filo nel colore della squadra largo `filo` che si vede quanto `filoVisto`.
     L'acqua: la tinta che la addolcisce (nella foto è verde acqua spento), il colore che la scurisce verso la parete
     lontana e quante ripetizioni scorre al secondo. La cornice: quanto sta fuori dal campo, larga e alta, la fascia
     colorata sopra (solo sui lati corti, dietro le torri: quelle lunghe ai lati dello schermo erano strisce
     accese che nella foto non ci sono), i pilastri d'angolo. Attorno, la piazza lastricata (lato e tinta). */
  campo: {
    punti: 48,
    passo: { erba: 4, lastre: 3, acqua: 3.2, muro: 2.4 },
    erba: '#6CBE4C', grana: 0.3, strisce: 0.08,
    tessera: { varia: 0.025, giunto: 'rgba(24,58,30,.09)', giuntoLargo: 0.025, luce: [0.07, 0.13], ombra: [0.08, 0.12], prato: 0.3, seme: 7331 },
    linee: 0.5,
    incise: [[6, 20], [12, 22], [5, 27], [13, 30]],
    sentiero: { largo: 1, toni: ['#FBE7D3', '#EEDDC2'], giunto: '#B7A491', spazio: 0.05 },
    bordo: { toni: ['#C7B89F', '#BBAC93'], giunto: '#8D7F6A' },
    basamenti: { alto: 0.12, toni: ['#DCCAB1', '#D2BFA5'], lato: '#A8957C', filo: 0.07, filoVisto: 0.55 },
    acqua: { tinta: '#E2FBF4', fondo: '#9FCFD2', scorre: 0.012 },
    cornice: { fuori: 0.7, larga: 0.5, alta: 0.42, fascia: 0.26, fasciaAlta: 0.07, pilastro: 0.95, pilastroAlto: 1.15 },
    piazza: 80, piazzaTinta: '#C4A27C',
  },
  /* Il centro del campo (caselle). Il fossato sta nella fascia CAMPO.crestaDa–crestaA: sul prato si dipingono la
     parete della sponda lontana (parete), l'acqua e il bordo di quella vicina (bordo); sopra, un cordolo di pietra
     (sponda alta, spondaLarga). I ponti stanno sui due varchi: piano più basso dell'anello delle unità, quanto
     sporgono sulle sponde (oltre), parapetti (spalla larga, parapetto alto) e pilastri. Ai lati, fuori dal campo, le
     rocce (dalla distanza «da» alla distanza «a» dal bordo, profonde tante volte la fascia; nella partita solo se
     «partita», perché allungate si vedevano come una macchia sfocata, Alex 16/12) e un torrione che le chiude. */
  fossato: {
    parete: 0.5, bordo: 0.14, sponda: 0.16, spondaLarga: 0.24,
    ponte: { piano: 0.035, oltre: 0.4, spalla: 0.16, parapetto: 0.34, pilastro: 0.62 },
    rocce: { da: 0.45, a: 2.05, profonde: 1.6, partita: false },
    torrione: { largo: 0.6, alto: 1.5, oltre: 0.35 },
    /* Le ninfee sull'acqua, come le foglie tonde con i fiori rosa della foto del genere: quante, grandi (raggio in
       caselle, da, a), quante col fiore, i colori di foglia e fiore, il seme che le tiene sempre al loro posto.
       Stanno lontane dai ponti almeno `ponti` caselle. */
    ninfee: { quante: 10, grande: [0.22, 0.36], fiori: 0.4, foglia: '#47B25A', fiore: '#F48CC4', ponti: 0.5, seme: 2087 },
  },
  /* Chi prende un colpo si accende per un attimo: colore e forza della luce che gli si accende addosso, per quanti
     secondi; i modelli dipinti con la luce propria diventano più chiari di `dipinto` volte. Intanto il corpo si
     gonfia di `gonfia` (parti di sé) e torna com'era. */
  lampo: { colore: '#FFFFFF', forza: 0.4, dipinto: 1.2, dura: 0.16, gonfia: 0.09 },
  /* La torre colpita (Alex, 15/12): si accende di bianco per `lampo` secondi (forza della luce) e trema di `trema`
     caselle (circa un punto e mezzo sullo schermo del telefono). Sotto `crepe` della vita (parte) le si aprono le
     crepe sulla facciata: tante righe scure, larghe `larghe` della torre, alte `alte` della sua cima, sempre uguali
     per la stessa torre (seme). */
  torreColpita: { lampo: 0.09, forza: 0.7, trema: 0.07, crepe: 0.5, righe: 5, larghe: 0.62, alte: 0.62, seme: 4409 },
  /* Il piedistallo sotto le strutture (il portiere): un disco di pietra largo `parte` del corpo, alto `alto` caselle,
     coi colori della pietra dei basamenti. */
  piedistallo: { parte: 0.78, alto: 0.07, colore: '#E3D3B6', lato: '#A8957C' },
  /* Un colpo da vicino che non tocca il bersaglio (tra i corpi più di `passaggio` caselle, misurate come nella
     partita, dai bordi) si vede come un passaggio: il pallone parte e arriva, invece di colpire l'aria. */
  passaggio: 0.35,
  /* Il tutorial della prima partita (piano, passo 3.2): fumetti di Tito sopra la partita, solo grafica.
     attesa: secondi dopo la prima carta entro cui un avversario deve entrare nella tua metà per il fumetto «Difendi»
     (se non arriva si passa ad «Attacca»); difendi e attacca: secondi in cui restano quei fumetti (difendi si chiude
     prima se metti una carta, ma non prima di minimo secondi). Col bot «primo» il primo avversario entra nella tua
     metà dopo 22 s in mediana, entro 35 s nell'80% delle partite (200 semi, 15/12). fumetto: largo (parte dello schermo), tito (lato
     del disegno in punti), stacco dal bordo, colori. freccia: alta e larga in punti, quanto salta, giri al secondo.
     anello: giri al secondo del bordo che pulsa attorno a quello da guardare; raggio sul prato in caselle. */
  tutorial: {
    attesa: 35, difendi: 8, minimo: 2.5, attacca: 7,
    fumetto: { largo: 0.9, tito: 62, stacco: 14, sfondo: 'rgba(18,11,38,.94)', bordo: '#7B4DFF', titolo: '#FFD84D' },
    freccia: { alta: 30, larga: 26, salta: 9, ritmo: 1.6, colore: '#FFD84D', contorno: '#0A0A0C' },
    anello: { ritmo: 1.3, colore: '#FFD84D', raggio: 1.6 },
  },
  // Chi esce dal campo: quanto dura la caduta prima di sparire (secondi). Il portiere si tuffa su chi arriva entro
  // questa distanza (caselle), da più lontano tira.
  caduta: 0.8,
  tuffoEntro: 2.5,
  // Tito rispetto a un giocatore: quante stature.
  mascotte: 1.05,
  /* La festa di chi vince (Alex, 12/12: «le esultanze solamente quando si vince la partita», cioè Guaita abbattuta o
     tempo scaduto). Solo con questi motivi di fine (anche il golden gol ai supplementari): non a ogni torre caduta e
     non dopo una resa. Ogni giocatore di chi vince fa una delle esultanze, a turno, e la ripete finché dura la festa.
     Chi vola fa giri su sé stesso (`giro`: secondi per un giro) e la mascotte batte le ali più forte.
     coriandoli: quanti, i colori oltre a quello di chi vince, quanto sono grandi e da che altezza partono (caselle),
     a che velocità scendono (caselle al secondo), quanto ondeggiano di lato (caselle) e in quanti secondi cadono
     tutti (partono sparsi in quel tempo). */
  festa: {
    motivi: ['guaita', 'tempo', 'golden', 'torri'],
    esultanze: ['vittoria', 'saltello', 'applauso', 'ginocchio'],
    giro: 1.1,
    coriandoli: { quanti: 170, colori: ['#FFFFFF', '#FFD84D'], grande: 0.55, alto: 14, cade: 2.8, ondeggia: 0.5, entro: 1.4 },
  },
  /* Il contorno del campo, come nel video: niente pubblico, sotto il campo una piazza lastricata in festa. Le misure
     sono in caselle; z si conta dal bordo del campo verso la telecamera, x dal centro. `sotto`: quanta parte dello
     spazio libero tra la barra in alto e le carte va sotto il campo (0 a metà, 1 tutto sotto, dove sta la piazza, -1
     tutto sopra). Alex, 13/12: come nella foto del genere il campo sta in basso, vicino alle carte, e sopra si vede il
     paesaggio.
     Paletti: i due pali di legno uniti da una corda (dove stanno, quanto sono alti, quanto cala la corda a metà).
     Stemma: il palo al centro con lo scudo delle tre torri e i nastri che pendono (dove sta, alto quanto, quanto è
     largo lo scudo, quanto è piegato all'indietro verso la telecamera in radianti, i colori di scudo, torri e nastri). Festoni: i fili di bandierine, ognuno da un punto [x, y, z]
     a un altro, coi loro colori, ogni quanto una bandierina, quanto è larga e lunga, quanto cala il filo a metà,
     quanto ondeggia (radianti) e quante volte al secondo. Casse a sinistra e barili a destra: quanto sono grandi e
     dove stanno, coppie [x, z]; solo nel plastico della home: nella partita dal 18/12 (Alex: «tutto molto pulito») al
     loro posto ci sono le fioriere di VISTA.paesaggio.decori. */
  contorno: {
    sotto: -0.6,
    paletti: { x: 4.6, z: 1.6, alto: 2, cala: 0.4 },
    stemma: { z: 3.3, alto: 2.3, largo: 1.9, piega: 0.35, scudo: '#7B4DFF', torri: '#FFD84D', nastri: ['#7B4DFF', '#FFD84D', '#FFFFFF'] },
    festoni: {
      fili: [
        [[-12, 3.6, 3.4], [-4.6, 2, 1.6]], [[4.6, 2, 1.6], [12, 3.6, 3.4]],
        [[-4.6, 2, 1.6], [0, 2.6, 3.3]], [[0, 2.6, 3.3], [4.6, 2, 1.6]],
        [[-12, 3.4, 5.6], [12, 3.4, 5.6]],
      ],
      colori: ['#7B4DFF', '#FFD84D', '#FFFFFF', '#2EC4B6'], passo: 0.62, largo: 0.52, lungo: 0.76, cala: 1, ondeggia: 0.35, svelto: 1.6,
    },
    cassa: 0.85, barile: [0.4, 0.95],
    casse: [[-7.6, 1.6], [-6.8, 2.5], [-8.1, 2.9]],
    barili: [[7.4, 1.6], [8.1, 2.3], [7.0, 2.8]],
  },
  /* Il paesaggio del Monte Titano attorno al campo, solo nella partita (la home tiene il suo plastico). Alex, 13/12:
     «abbellisci un po' il contesto intorno», guardando il genere, dove il campo sta in mezzo a un posto vero (acqua,
     rocce, alberi) e non su un piano vuoto. Misure in caselle.
       prato: il prato attorno, il colore che scurisce l'erba dipinta; resta di lastre una fascia larga `bordo` attorno
       alla cornice, e davanti la piazza in festa per `davanti` caselle.
       alberi: quanti, sparsi tra `vicino` e `lontano` caselle dal bordo della fascia (ai lati e oltre la Guaita
       lontana), lontani `rocce` caselle dalle rocce del fossato; la parte di cipressi; altezza dei cipressi e dei
       tondi (da, a), colori delle chiome, del tronco. cespugli: quanti, grandezza (da, a), colore.
       massi: quanti, grandezza (da, a), colore. Il seme tiene il paesaggio sempre uguale.
       mura: il tratto di mura oltre la Guaita lontana, a `dietro` caselle dalla fascia, alto `alto`, spesso `spesso`,
       largo quanto il campo più `oltre` per lato, con le torrette alte `torretta` ogni `passo` caselle. */
  paesaggio: {
    seme: 4417,
    /* I pezzi dipinti fatti con Higgsfield (Alex, 13/12: «il più simile possibile» alla foto del genere, dove attorno
       al campo ci sono alberi folti, fiori, rocce col muschio e una costruzione grande in fondo): arena/<nome>.glb.
       Ognuno sta in un pezzo ripetuto; se manca si usano le forme semplici. `modello` dice quanto è grande il
       modello rispetto alla forma semplice che sostituisce. Ogni modello ha circa 3000 triangoli: alberi, cespugli e
       massi sono meno di prima (erano 120, 90 e 34) perché il telefono non fatichi, e solo gli alberi fanno ombra. */
    modelli: ['albero', 'cespuglio', 'massi', 'porta', 'staccionata', 'siepe', 'pilastro', 'fioriera', 'alberello', 'sassi'],
    prato: { tinta: '#9CCB7E', bordo: 0.45, davanti: 7 },
    alberi: { quanti: 70, vicino: 0.5, lontano: 8, rocce: 2.4, cipressi: 0.3, cipresso: [2.8, 4.2], tondo: [2, 3],
      chiome: ['#2F6B2A', '#3C7F30', '#4E8F37', '#2A5A2E'], tronco: '#6B4A2E', modello: 1.15 },
    cespugli: { quanti: 45, grande: [0.35, 0.75], colore: '#4F9A3A', modello: 1.5 },
    massi: { quanti: 22, grande: [0.25, 0.75], colore: '#A9A398', modello: 1.2 },
    /* Le decorazioni messe a mano, in ordine e non a caso (Alex, 18/12, guardando il genere: «lati decorati ma tutto
       molto pulito»). Sei pezzi dipinti con Higgsfield e fatti 3D (arena/<nome>.glb, 3000 triangoli). Ogni riga: il
       modello, x dal centro del campo e z dal centro (il campo va da -16, il fondo avversario, a 16, il nostro), alto
       in caselle, giro in gradi; con specchio c'è anche dall'altra parte (x cambiata di segno). Il campo con la
       cornice finisce a 9,95 di lato e a 16,95 sui fondi. */
    decori: [
      // fondo avversario: staccionata dai lati della Guaita fino agli angoli (i pilastri agli angoli li ha la cornice)
      ...[3.2, 4.5, 5.8, 7.1, 8.4].map((x) => ({ nome: 'staccionata', x, z: -17.9, alto: 0.8, specchio: true })),
      { nome: 'siepe', x: 2.1, z: -18.2, alto: 0.75, specchio: true },
      { nome: 'sassi', x: 10.9, z: -18.4, alto: 0.55, giro: 30, specchio: true },
      // il nostro fondo, nella piazza: tra le carte e il campo si vedono poco più di due caselle, i pezzi stanno sul bordo
      { nome: 'fioriera', x: 6.6, z: 17.7, alto: 0.7, specchio: true },
      { nome: 'alberello', x: 8.5, z: 18.1, alto: 1.7, specchio: true },
    ],
    mura: { dietro: 2.2, alto: 1.5, spesso: 0.7, oltre: 6, torretta: 2.3, passo: 7, porta: { largo: 8, avanti: 0.6 } },
  },
  /* Mentre si sceglie una carta da mettere in campo, la parte dove non si può va coperta di rosso come nel genere
     (Alex, 13/12): il colore, quanto si vede il velo, a che quota sta (sopra acqua e ponti), quanto è largo in caselle
     il bordo acceso dove finisce e quanto si vede. Quando cade una torre avversaria il velo si ritira dalla sacca
     davanti a lei, dove si può schierare. */
  vietata: { colore: '#FF3B3B', velo: 0.32, alto: 0.3, bordo: 0.14, bordoVelo: 0.9 },
  // L'anteprima di chi sta per entrare, mentre si trascina la carta (Alex, 18/12): quanto si vede la sua figura.
  anteprima: { vede: 0.55 },
  /* L'area delle carte azione sul prato (Alex, 18/12: «serve un'animazione quando si tirano, che si veda l'area che
     colpiscono»): un disco pieno e leggero col bordo acceso, grande quanto l'area vera della carta (AZIONI). Si
     allarga dal centro in `cresce` secondi, resta `resta` e sparisce in `svanisce`; disco e bordo: quanto si vedono;
     bordoLargo: il bordo, in parti del raggio. attesa: il punto dove cadrà la Rovesciata, finché il pallone scende,
     col bordo che pulsa `pulsa` volte al secondo. Il Contropiede prende il colore di chi lo gioca. */
  aree: {
    bordoLargo: 0.08,
    rovesciata: { colore: '#FFFFFF', disco: 0.3, bordo: 0.95, cresce: 0.12, resta: 0.5, svanisce: 0.4 },
    attesa: { colore: '#FFFFFF', disco: 0.14, bordo: 0.8, cresce: 0.18, svanisce: 0.08, pulsa: 3 },
    fallo: { colore: '#FFD23F', disco: 0.3, bordo: 0.95, cresce: 0.12, resta: 0.5, svanisce: 0.4 },
    contropiede: { disco: 0.2, bordo: 0.9, cresce: 0.25, resta: 0.7, svanisce: 0.5 },
  },
  /* I momenti forti (Alex, 29/12, misurati sul video del genere a 60 fotogrammi al secondo). Tempi in secondi, misure in
     caselle dello schermo (un diciottesimo della larghezza).
     crollo: la torre che cade. pezzi: quanti blocchi di pietra saltano, grandi (da, a), veloci e quanto salgono, peso e
       quanto durano; fumo: quante nuvole, grandi, quanto crescono, quanto durano e il colore; lampo: la luce bianca;
       trema: lo schermo trema per `dura`, di `forza` caselle all'inizio, che calano.
     corona: esce dalla torre (`quota` da terra) e sale di `salita` in `sale`, resta ferma `resta`, poi vola sul
       punteggio in `vola` con un arco alto `arco`; grande e, all'arrivo, arriva.
     punteggio: le due corone ai lati si vedono solo quando ne arriva una, entrano in `entra` e restano `resta`.
     avviso: le scritte a metà campo; corpo del carattere, quanto si vedono, quanto durano, entrano ed escono, colori.
     ultimi: da quanti secondi dalla fine l'orologio lampeggia e arriva l'ultimo avviso.
     finale: dopo quanto le carte scendono via e in quanto; torri: quando salta la prima torre rimasta a chi ha perso, e
       ogni quanto le altre (solo se è caduta la Guaita); scritta: quando arriva «partita finita» se c'è la Guaita che
       cade, subito: quando arriva negli altri casi (tempo, resa); dura: dopo quanto si passa al risultato. */
  momenti: {
    crollo: {
      pezzi: { quanti: 26, grandi: [0.18, 0.5], veloci: 4.6, su: 7.5, peso: 15, dura: 1.3 },
      fumo: { quanti: 13, grande: 2.1, cresce: 2, dura: 1.2, colore: '#D8CDBB' },
      lampo: 0.18, trema: { dura: 0.9, forza: 0.22 },
    },
    corona: { quota: 2.2, sale: 0.35, resta: 1.05, vola: 0.5, salita: 1.7, arco: 1.4, grande: 3, arriva: 0.9 },
    punteggio: { entra: 0.2, resta: 1.4 },
    avviso: { corpo: 2, visto: 0.92, dura: 1.9, entra: 0.22, via: 0.3, colori: { tempo: '#FFFFFF', fiato: '#C9B3FF', fine: '#D9F51F' } },
    ultimi: 30,
    finale: { carte: 0.1, scendono: 0.3, torri: 0.6, ogni: 0.35, scritta: 2.3, subito: 0.4, corpo: 1.75, dura: 4 },
  },
  // La foto dell'arena lasciata alla home a fine partita: quanti punti di larghezza e la qualità del JPEG.
  fotoFine: { largo: 360, qualita: 0.72 },
  /* Il nome della carta appena messa in campo, sopra il punto dove cade, con il ruolo sotto più piccolo: per quanti
     secondi, a che quota in caselle e da che punto (parte del tempo) comincia a sparire. */
  nomeCarta: { dura: 1.4, quota: 3.4, sparisce: 0.7 },
  /* La mano (tre-torri/app/mano.js), tempi in secondi. vola: quanto ci mette la carta nuova da «Poi» al suo posto, con un
     arco alto `arco` volte la carta; compare: quanto ci mette la nuova «Poi»; pronta: il lampo di una carta quando il
     fiato basta; velo: quanto è scura la parte grigia di chi non si può pagare; spesa: il lampo del fiato speso sulla
     barra. meno: il «-4» sul campo: raggio del bollo e quanto sale, in caselle, e per quale parte del tempo si vede. */
  mano: { vola: 0.35, arco: 0.12, compare: 0.25, pronta: 0.35, velo: 0.42, spesa: 0.45, meno: { raggio: 0.62, sopra: 1.35, sale: 0.9, finche: 0.75 } },
  // Rivedendo una partita: quante volte più svelto del vero si può andare (il tasto passa da una all'altra).
  replayVelocita: [1, 2, 4],
};

// L'indirizzo pubblico del bucket «personaggi» dell'app: solo lettura, il gioco non ci carica mai niente.
const BUCKET = 'https://nskgzpbcssnpfuxmbepa.supabase.co/storage/v1/object/public/personaggi/';

/* Dove si trovano i personaggi 3D (<id>.glb), provati in ordine. I giocatori veri stanno nel bucket
   (personaggi/3d/<id>.glb, Alex 12/12) e mai nel repo. Tito c'è anche nel repo (mascotte/), perché non è una
   persona: se il bucket non risponde si usa quello. Se un file manca la figura resta vuota (solo l'anello).
   Sul computer (prove automatiche e sviluppo, indirizzi in «locali») il bucket non si usa mai: il traffico gratis
   di Supabase è poco e serve anche a fantatitano.site (12/12). Lì si prende la copia in public/tre-torri/personaggi/,
   che non va nel repo (.gitignore), e se manca Tito o la figura vuota. */
export const PERSONAGGI = {
  cartelle: [BUCKET + '3d/', 'mascotte/'],
  cartelleProva: ['personaggi/', 'mascotte/'],
  locali: ['localhost', '127.0.0.1', '[::1]', '0.0.0.0'],
  /* Il pezzo che si aggiunge al nome dei file nel bucket (<id><versione>.glb), solo lì. Quando un modello cambia
     si carica con un nome nuovo (per esempio _v2) e si cambia questa riga: così il telefono può tenerlo in memoria
     un anno (cacheControl 31536000 al caricamento) senza mai vedere quello vecchio. */
  versione: '_v2',
  animazioni: 'animazioni/',
  // Le animazioni condivise, una per file. Quelle sul posto tengono le anche ferme in x e z: lo spostamento lo fa il gioco.
  clip: ['fermo', 'camminata', 'corsa', 'tiro', 'scivolata', 'tuffo', 'caduta', 'esultanza'],
  // I colpi portati dalla libreria della partita di calcio (li scrive scripts/animazioni-tre-torri.mjs), in un file solo.
  colpi: 'colpi.json',
  // Torri e cresta (arena/<nome>.glb) e oggetti dei tratti (oggetti/<nome>.glb): non sono persone, stanno nel repo.
  arena: 'arena/',
  oggetti: 'oggetti/',
  /* Le card 2D dei giocatori, lette dall'indirizzo pubblico del bucket «personaggi» dell'app: solo lettura, non si
     carica niente. Il percorso di ogni carta (ritratto) viene da PERSONAGGI_ATTIVI dell'app, mai costruito dall'id. */
  ritratti: BUCKET,
};

/* Le figurine animate (Alex, 14/12): una tavola per carta, 6 colonne × 5 righe di fotogrammi da `lato` pixel, fatta
   da scripts/figurine.mjs partendo dai disegni di Alex. Le righe: 0 cammina verso l'alto (di schiena), 1 verso il
   basso, 2 di lato verso destra (a sinistra si specchia), 3 colpo di lato (anche verso l'alto), 4 colpo verso il
   basso. Chi sta a terra ha il punto più basso del corpo alla riga `piedi`, chi vola il centro del corpo a `centro`.
   I giocatori veri stanno nel bucket (figurine/<id><versione>.webp) e mai nel repo; sul computer di prova si leggono
   da public/tre-torri/personaggi/figurine/, che git ignora. versioni: le carte la cui tavola è stata rifatta, con la
   loro versione al posto di `versione` (nel bucket un file non si sovrascrive).
   In partita (grafica/figurine.js) ogni unità è un'immagine piatta sempre rivolta alla telecamera, al posto del
   modello 3D. attive: false torna ai modelli 3D. alto: l'altezza del corpo in pixel di ogni tavola, la scrive
   scripts/figurine.mjs nel suo figurine.json; la figura si scala perché quel corpo sia alto `statura` volte la statura
   dei modelli. colpo: il fotogramma del colpo in cui il pallone parte. passo: a quante caselle al secondo la camminata
   va a `fps`. salto: quanto saltella in festa, in parti della statura. dondolo: quanto sale e scende chi vola.
   alzaVolo: chi vola ha il centro del corpo tanto sopra la quota della sua posa (in parti della statura), così come
   nei modelli 3D sono i piedi a stare a quella quota.
   luce: quanto si scurisce la figura per stare con la luce del campo (1 = colori del disegno).
   Il movimento fatto dal codice sopra il disegno (Alex, 15/12: «senso di movimento un po' rigido»), tutto solo grafico.
   peso: le carte su un mezzo (moto, toro, ruspa), un po' più grandi di chi va a piedi. veicoli: le stesse, che
   sobbalzano e lasciano polvere al posto dei passi. ritmo: la camminata va da tanto a tanto `fps`, secondo la velocità
   vera; fpsColpo: il colpo è più svelto; fermo: secondi in cui il fotogramma del colpo resta fermo (il tocco si sente).
   ombra: l'ovale scuro sotto i piedi, largo e profondo in stature, e quanto è scuro.
   molla: lo schiaccia e allunga quando la figura tocca terra, quando colpisce e a GIOCA; forza: quanto si allarga
   (e si abbassa) all'inizio, dura: in quanti secondi torna com'era. passi: chi cammina sale e scende di `su` stature
   per passo e si inclina di `piega` gradi; chi è su un mezzo sobbalza di `su` stature `volte` al secondo e si inclina
   di `piega` gradi. polvere: gli sbuffi dietro i piedi o le ruote; ogni quanti secondi ne parte uno da un mezzo,
   quanto vive, quanto è grande alla partenza e alla fine (stature), quanto sale, quanto è chiaro e di che colore
   (passi a piedi, mezzi). respiro: le strutture (Tordella) stanno ferme di fronte e respirano, allungandosi di `ampio`
   (parte dell'altezza) `ritmo` volte al secondo (Alex, 15/12).
   sorgente: come si pulisce il disegno. soglia: un pixel è sfondo se il suo canale più scuro arriva a tanto ed è
   collegato al bordo della cella; scuro: il canale più scuro sotto cui il bordo del disegno resta pieno (tra i due
   si toglie l'alone bianco), per `alone` pixel dal fondo; buco: il bianco chiuso dentro al disegno resta (palloni,
   occhi), ma da tanti pixel in su è fondo (dentro l'arco teso, tra le aste del deltaplano). aste: le carte disegnate
   con cavi e corde, dove restavano anche buchi bianchi piccoli (Alex, 14/12: «parti bianche su Bernardi e Azzurro»).
   Lì un buco si riconosce già da `sogliaAste` (vicino alle corde il bianco si sporca di grigio) ed è fondo da
   `bucoPiccolo` pixel in su, tranne gli spicchi del pallone, riconosciuti perché nel riquadro attorno almeno
   `palla.nero` dei pixel sono neri e al massimo `palla.colore` sono colorati. Anche le briciole da `briciola` pixel
   in su sono fondo, se arrivano a `vicino` pixel dal fondo (occhi e denti stanno dentro la faccia). minimo: le
   macchie più piccole di tanti pixel si buttano; maglia: le carte con la maglia bianca, dove il bianco chiuso dentro al
   disegno è la maglia e resta tutto (Tordella, 15/12; Liverani, 20/12: senza, la maglietta e il fumo restavano
   bucati); sbavature: le carte nei cui fogli i fotogrammi si toccano
   (Prandelli, 17/12: piedi della riga sopra, lampi del vicino): lì i pezzi che toccano il bordo della cella e sono
   più piccoli di `sbavatura` (parte della cella) si buttano; nuvola: le carte su una nuvola quasi bianca (Nanni,
   18/12): lì un buco è solo il bianco puro dello sfondo (al massimo `neutro` di differenza tra i colori, la nuvola tira
   all'azzurro) ed è fondo già da `bucoNuvola` pixel (sotto le ascelle), tranne il cuore bianco dell'energia, che ha
   attorno il bagliore azzurro (`energia`: nella fascia di tanti pixel attorno al buco, più della parte `quanti` dei
   pixel ha il blu sopra il rosso di almeno `azzurro`); angolo: la parte dell'ultima cella, in basso a destra, dove si
   toglie la firma del generatore; margine: pixel lasciati vuoti attorno al disegno. qualita: della compressione
   WebP (colore e trasparenza). */
export const FIGURINE = {
  colonne: 6,
  righe: 5,
  lato: 256,
  piedi: 235,
  centro: 128,
  gesti: { su: 0, giu: 1, lato: 2, colpoLato: 3, colpoGiu: 4 },
  fps: 10,
  versione: '_v1',
  versioni: { tordella: '_v2', nanni: '_v2', nanni_extra: '_v2', liverani: '_v2', liverani_diag: '_v2' },
  attive: true,
  cartelle: [BUCKET + 'figurine/'],
  cartelleProva: ['personaggi/figurine/'],
  /* locali: le tavole che stanno nel sito (public/tre-torri/figurine), perché non sono di giocatori veri (Alex, 27/12: i
     tifosi e il pullman, disegni nostri fatti con Higgsfield). */
  locali: ['curva', 'curva_extra', 'pullman', 'tito_fluido'],
  /* divisa: per chi sta dalla parte dell'avversario il blu di queste tavole diventa rosso-arancio, il colore della sua
     squadra, così in mischia si capisce di chi sono (27/12). verde: quanto verde resta, soglia: da quanto blu in più del
     rosso si cambia, così pelle, barba e giallo restano. */
  divisa: { carte: ['curva', 'pullman'], verde: 0.42, soglia: 0.015 },
  cartellaLocali: 'figurine/',
  alto: { curva: 216, curva_extra: 213, pullman: 213, azzurro: 186, babboni: 219, bernardi: 221, fusco: 223, nanni: 223, nanni_extra: 208, pasolini: 222, tito: 222, ulizio: 227, tordella: 230, bernardi_extra: 220, tordella_extra: 204, prandelli: 230, prandelli_extra: 209, bernardi_diag: 224, pasolini_diag: 203, liverani: 220, liverani_diag: 205 },
  /* Il secondo foglio di una carta (<id>_extra), con la sua griglia (colonne × righe da `lato` pixel) e le sue righe
     (gesti). Bernardi (Alex, 15/12), 6 × 5: 0 colpo verso l'alto di schiena, 1 fermo di fronte che respira, 2 fermo di
     schiena pronto a mirare, 3 esultanza, 4 colpito e a terra (KO). Tordella (Alex, 16/12), 5 × 3: 0 fermo di
     schiena, 1 lancio verso l'alto di schiena, 2 KO. Chi ce l'ha: tira verso l'alto con colpoSu invece che di lato,
     da fermo usa fermoGiu e fermoSu (se li ha) al ritmo fpsFermo invece del primo passo, fa festa con festa (in
     partita e a GIOCA nella home) e quando esce dal campo gioca ko a fpsKo, poi resta sull'ultimo fotogramma.
     La struttura (Tordella) di schiena, cioè messa da chi guarda, sta su fermoSu; di fronte resta sul primo foglio. */
  extra: {
    // I tifosi (27/12), 6 × 3: 0 colpo verso l'alto di schiena, 1 esultanza, 2 KO
    curva: { colonne: 6, righe: 3, gesti: { colpoSu: 0, festa: 1, ko: 2 } },
    bernardi: { colonne: 6, righe: 5, gesti: { colpoSu: 0, fermoGiu: 1, fermoSu: 2, festa: 3, ko: 4 } },
    // Prandelli (Alex, 17/12), 5 × 3: 0 sparo verso l'alto di schiena, 1 esultanza, 2 KO
    prandelli: { colonne: 5, righe: 3, gesti: { colpoSu: 0, festa: 1, ko: 2 } },
    tordella: { colonne: 5, righe: 3, gesti: { fermoSu: 0, colpoSu: 1, ko: 2 } },
    /* Nanni sulla nuvola (Alex, 18/12), 5 × 4: 0 e 1 cammina e tira il raggio di lato verso sinistra (non servono, il
       primo foglio li ha), 2 raggio verso l'alto di schiena, 3 esultanza */
    nanni: { colonne: 5, righe: 4, gesti: { colpoSu: 2, festa: 3 } },
  },
  /* Il terzo foglio di una carta (<id>_diag), in diagonale (Alex, 17/12, Bernardi 5 × 6): 0 cammina in diagonale di
     fronte, 1 e 2 tira di fronte (due varianti, a turno), 3 cammina in diagonale di schiena, 4 tira di schiena,
     5 fermo di schiena. Il disegno guarda a sinistra, a destra si specchia. Chi ce l'ha lo usa quando guarda di
     sbieco: quando il seno dell'angolo tra dove guarda e l'asse più vicino (su e giù o di lato) supera `obliquo`
     (0,38 è poco più di 22 gradi). */
  diagonali: {
    bernardi: { colonne: 5, righe: 6, gesti: { giu: 0, colpoGiu: 1, colpoGiuBis: 2, su: 3, colpoSu: 4, fermoSu: 5 } },
    // Pasolini sulla ruspa (Alex, 17/12), 5 × 4: 0 avanza di fronte, 1 colpo con la chiave di fronte, 2 e 3 di schiena
    pasolini: { colonne: 5, righe: 4, gesti: { giu: 0, colpoGiu: 1, su: 2, colpoSu: 3 } },
    /* Liverani sul bolide (Alex, 19/12), 6 × 5: 0 avanza di fronte, 1 lancia il panino di fronte, 2 di schiena dritto
       (non serve, il primo foglio ce l'ha), 3 avanza di schiena, 4 lancia il panino di schiena */
    liverani: { colonne: 6, righe: 5, gesti: { giu: 0, colpoGiu: 1, su: 3, colpoSu: 4 } },
  },
  obliquo: 0.38,
  /* Il foglio fluido (<id>_fluido, Alex 27/12: «ok prova con Tito»): il modello 3D fotografato in tanti fotogrammi e da
     otto direzioni, al posto della tavola disegnata. Righe 0-4 il volo, 5-9 il colpo. lato: la cella, alto: il corpo,
     in pixel; colpo: il fotogramma del tocco, che arriva dopo gli stessi secondi di prima. margineOtto: quanto oltre
     metà spicchio deve girarsi prima di cambiare direzione, in spicchi da 45 gradi. */
  fluidi: { tito: { colonne: 16, righe: 10, lato: 192, alto: 146, fps: 22, fpsColpo: 21.7, colpo: 5 } },
  margineOtto: 0.15,
  /* stabile: di quante volte deve prevalere l'altra direzione prima di passare dal disegno di lato a quello di fronte
     o di schiena, e viceversa (Alex, 27/12: tifosi che andavano a sinistra e guardavano a destra). */
  stabile: 1.4,
  /* ordine: le carte il cui primo foglio ha le righe in un altro ordine; per ogni riga della tavola (gesti: su, giu,
     lato, colpoLato, colpoGiu) la riga del disegno da cui prenderla. Prandelli (Alex, 17/12) è disegnato di fronte,
     di schiena, di lato, sparo di fronte, sparo di lato; Nanni sulla nuvola (18/12) nello stesso ordine. */
  ordine: { prandelli: [1, 0, 2, 4, 3], nanni: [1, 0, 2, 4, 3], liverani: [1, 0, 2, 4, 3] },
  /* porta: le strutture con la porta (il pullman). Nella tavola la riga di fronte e quella di schiena sono la porta che
     si apre e si richiude: da fermo si vede il primo fotogramma, e quando scende qualcuno la riga si gioca una volta,
     a fps fotogrammi al secondo (la porta aperta resta per «aperta» secondi in più). giu: di quante caselle il
     disegno sta più in basso del suo punto sul campo, perché le ruote stiano attorno al centro e non sopra;
     barra: dove sta la barra della vita, in stature sopra le ruote. Chi l'ha messo lo vede di schiena. esce: dove sta la porta, in caselle a destra e in basso rispetto al centro, vista di schiena (su) e
     di fronte (giu): chi scende parte da lì e raggiunge il suo posto; di schiena passa largo, se no la fiancata lo
     copre. fila: quanto il secondo sta a destra e più in basso del primo, in caselle. scende: chi esce dalla porta cresce da «da» alla
     sua misura in «dura» secondi, invece di cadere dal cielo, e raggiunge il suo posto correndo: al massimo «svelto»
     volte la sua velocità, mai di più (Alex, 27/12: «hanno una corsa super veloce»). Di schiena costeggia il pullman
     finché non è «oltre» caselle più su del suo centro, poi rientra. */
  porta: { carte: ['pullman'], fps: 9, aperta: 0.7, giu: 0.9, barra: 1,
    esce: { su: [1.95, 1], giu: [-0.35, 1] }, fila: { su: [0.45, 0.5], giu: [0.5, 0] } },
  scende: { da: 0.35, dura: 0.28, svelto: 1.3, oltre: 1.8 },
  fpsFermo: 6,
  fpsKo: 10,
  statura: 1,
  colpo: 3,
  passo: 1.4,
  salto: 0.12,
  dondolo: 0.12,
  alzaVolo: 0.5,
  luce: 0.92,
  peso: { curva: 0.74, pullman: 1.13, babboni: 1.15, nanni: 1.15, pasolini: 1.15 },
  veicoli: ['babboni', 'nanni', 'pasolini'],
  ritmo: [7, 11],
  fpsColpo: 13,
  fermo: 0.06,
  ombra: { larga: 0.42, fonda: 0.16, scura: 0.3 },
  molla: { forza: 0.12, dura: 0.12 },
  passi: { su: 0.035, piega: 2.5, mezzo: { su: 0.015, volte: 14, piega: 1.5 } },
  polvere: { ogni: 0.08, vive: 0.55, da: 0.1, a: 0.3, sale: 0.08, chiara: 0.7, piedi: '#B9D98A', mezzi: '#D8C49A' },
  respiro: { ampio: 0.018, ritmo: 0.45 },
  sorgente: { soglia: 240, scuro: 70, alone: 2, buco: 450, aste: ['azzurro', 'bernardi'], maglia: ['tordella', 'liverani', 'curva', 'curva_extra'], sbavature: ['prandelli'], sbavatura: 0.01, nuvola: ['nanni'], neutro: 6, bucoNuvola: 120, energia: { fascia: 4, azzurro: 15, quanti: 0.3 }, sogliaAste: 225, bucoPiccolo: 60, briciola: 15, vicino: 4, palla: { nero: 0.12, colore: 0.25 },
    minimo: 30, angolo: 0.15, margine: 2 },
  qualita: { colore: 88, trasparenza: 90 },
};

/* Gli oggetti dei tratti, attaccati a un osso del giocatore (pacchetto 2, LEGGIMI_ASSET_3D). misura: il lato lungo
   in parti della statura. quota: dove sta il centro, in parti della statura dai piedi, nella posa ad A del modello.
   avanti e lato spostano un po' l'oggetto, sempre in parti della statura. Le cavalcature restano fuori per ora. */
export const OGGETTI = {
  deltaplano: { osso: 'Spine02', misura: 1.25, quota: 1.12, avanti: 0, lato: 0 },
  cappello_mago: { osso: 'Head', misura: 0.42, quota: 1.0, avanti: 0, lato: 0 },
  cappello_chef: { osso: 'Head', misura: 0.36, quota: 1.0, avanti: 0, lato: 0 },
  arco: { osso: 'LeftHand', misura: 0.75, quota: 0.45, avanti: 0.04, lato: 0 },
};
