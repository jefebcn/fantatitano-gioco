/* La pagina del video: si guarda dal vivo, in tempo reale, con la musica. Lo script che fa il file video usa window.intro. */
import { Regia } from './regia.js';
import { INTRO, TAGLI, TOTALE } from './config.js';

const tela = document.getElementById('tela'), porta = document.getElementById('porta'), via = document.getElementById('via'), q = new URLSearchParams(location.search), file = q.has('rendi');
if (file) porta.remove();
/** Per lo script: prepara il motore a grandezza piena e rende un fotogramma alla volta. */
window.intro = {
  TOTALE, TAGLI, INTRO,
  async apri(largo = INTRO.largo, alto = INTRO.alto) { this.regia = new Regia(tela, { largo, alto, campioni: 0 }); await this.regia.carica(); },
  async foto(f, istanti, qualita = .97) { await this.regia.disegna(f, { istanti }); return tela.toDataURL('image/jpeg', qualita); },
};
async function dalVivo() {
  const stretto = Math.min(innerWidth, 1920 / 888 * innerHeight) * Math.min(devicePixelRatio, 1.5), largo = Math.round(Math.min(1920, Math.max(960, stretto)) / 2) * 2, R = new Regia(tela, { largo, alto: Math.round(largo * 888 / 1920), campioni: 4 }), nomi = TAGLI.map((t) => t.nome), musica = new Audio('musica.m4a'); musica.preload = 'auto';
  await R.carica(); for (let i = 0; i < nomi.length; i++) { via.textContent = `PREPARO LE SCENE ${Math.round(i / nomi.length * 100)}%`; await R.scena(nomi[i]); await R.disegna(TAGLI[i].da + 1); await new Promise(requestAnimationFrame); }
  via.disabled = false; via.textContent = 'GUARDA';
  let acceso = false; const giro = async () => { if (!acceso) return; const f = musica.currentTime * INTRO.fps; if (musica.ended || f >= TOTALE - 1) { acceso = false; porta.classList.remove('via'); via.textContent = 'RIVEDI'; return; } await R.disegna(f); requestAnimationFrame(giro); };
  via.onclick = async () => { musica.currentTime = 0; await musica.play(); porta.classList.add('via'); acceso = true; giro(); };
}
window.pronto = true;
if (!file) dalVivo().catch((e) => { console.error(e); via.textContent = 'QUI IL 3D NON PARTE'; });
