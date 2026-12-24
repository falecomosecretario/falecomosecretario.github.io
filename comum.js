const $ = i => document.getElementById(i), app = $('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
const BAIRROS = ['Centro', 'Cristal', 'Nossa Senhora de Fátima', 'Nossa Senhora da Penha', 'Floresta', 'Industrial', 'Santa Luzia', 'Santo Afonso', 'Monte Líbano', 'Cohab', 'Vila Nova de Cima', 'Crubixá', 'Cavalinho', 'Demétrio Ribeiro', 'Barra do Triunfo', 'Ribeirão de Cima'];
$('bairros').innerHTML = BAIRROS.map(b => `<option value="${b}">`).join('');
const guarda = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { } } };
const uid = () => crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
const dBR = d => d ? d.slice(0, 10).split('-').reverse().join('/') : '', quando = q => dBR(q).slice(0, 5) + ' ' + q.slice(11, 16);
const linkMapa = g => 'https://www.google.com/maps?q=' + encodeURIComponent(g);

async function chama(a, p = {}) {
  let r;
  try { r = await (await fetch(API, { method: 'POST', body: JSON.stringify({ a, t: CHAVE.get(), ...p }) })).json(); }
  catch { throw new Error('Sem conexão. O que você escreveu continua aqui: tente de novo.'); }
  if (r.ok) return r.d;
  const e = new Error(r.erro); if (r.sair) { CHAVE.set(null); e.sair = true; } throw e;
}
const ICO = { image: '<path d="M3 8h5l2-3h8l2 3h5v14H3z"/><circle cx="14" cy="15" r="4.5"/>', galeria: '<path d="M3 5h22v18H3zM3 19l7-7 6 6 4-4 5 5"/>', video: '<path d="M3 7h15v14H3zM18 12l7-4v12l-7-4"/>', audio: '<path d="M10 4h8v12h-8zM6 13c0 9 16 9 16 0M14 20v5"/>' };
const svg = c => `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${c}</svg>`;

const ASSUNTOS = [['Buraco na rua', '<path d="M2 20h24M7 20c0-5 14-5 14 0M4 13l4-3M24 13l-4-3"/>', '#e4572e'], ['Lâmpada queimada', '<path d="M10 20h8M11 24h6M10 20c0-4-4-5-4-10a8 8 0 0 1 16 0c0 5-4 6-4 10"/>', '#f7b500'], ['Limpeza urbana', '<path d="M18 3l-6 12M8 14l9 4-3 7H4z"/>', '#0fa3a3'], ['Cata-galho', '<path d="M14 25V9M14 17l-7-6M14 13l7-6M7 11V6M21 7V3"/>', '#2f9e44'], ['Entulho', '<path d="M3 9h22l-3 14H6zM8 9l3-5 4 5 3-3 3 3"/>', '#9a5b34'], ['Material deixado na rua', '<path d="M2 23h24L17 9l-5 7-3-3z"/>', '#7a4fd6'], ['Ligação de água', '<path d="M14 3c5 7 8 10 8 14a8 8 0 0 1-16 0c0-4 3-7 8-14z"/>', '#1590f0'], ['Alvará', '<path d="M6 3h11l5 5v17H6zM10 13h8M10 18h8"/>', '#d6336c'], ['Escritura (REURB)', '<path d="M3 14L14 4l11 10M6 12v12h16V12M11 24v-7h6v7"/>', '#0b7a5b'], ['Outro assunto', '<path d="M3 5h22v14H13l-6 5v-5H3z"/>', '#1b3fc4']];
ASSUNTOS.push(['Elogio', '<path d="M14 24C-3 13 7 1 14 9c7-8 17 4 0 15z"/>', '#e8316b'], ['Sugestão', '<path d="M14 2l3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/>', '#7a4fd6']);
const selo = n => { const a = ASSUNTOS.find(x => x[0] === n) || ASSUNTOS[9]; return `<span class="selo" style="background:${a[2]}">${svg(a[1])}</span>`; };

/* ----- anexos ----- */
let anex = [], grava = null, abrindo = 0;
/* Não deixa enviar pela metade: áudio gravando ou foto ainda abrindo. */
const ocupado = () => grava ? 'Toque em Parar para terminar o áudio.' : abrindo ? 'A foto ainda está carregando. Espere um instante.' : '';
const anexos = () => `<div class="att"><label>${svg(ICO.image)}Foto<input type="file" id="f-foto" accept="image/*" capture="environment"></label><label>${svg(ICO.video)}Vídeo<input type="file" id="f-video" accept="video/*" capture="environment"></label><button type="button" id="gravar-audio">${svg(ICO.audio)}<span>Áudio</span></button><label>${svg(ICO.galeria)}Galeria<input type="file" id="f-gal" accept="image/*,video/*,audio/*" multiple></label></div><p class="err" id="er-arq" role="alert"></p><div id="pre" class="pre"></div>`;
const tocar = (u, m) => m.startsWith('image') ? `<img src="${u}" alt="Foto enviada">` : m.startsWith('video') ? `<video src="${u}" controls playsinline></video>` : `<audio src="${u}" controls></audio>`;
const previa = () => { if ($('pre')) $('pre').innerHTML = anex.map((a, i) => `<div class="row">${tocar(a.u, a.mime)}<button type="button" class="alt" data-tira="${i}">Tirar</button></div>`).join(''); };
function limpaAnexos() { anex.forEach(a => URL.revokeObjectURL(a.u)); anex = []; if (grava) { grava.descarta = 1; grava.stop(); } }
function poe(blob, mime) {
  const e = $('er-arq'); if (anex.length > 5) return e.textContent = 'No máximo 6 arquivos por vez.';
  if (blob.size > 20 * 1048576) return e.textContent = 'O arquivo passa de 20 MB. Mande um vídeo mais curto.';
  e.textContent = ''; anex.push({ blob, mime, u: URL.createObjectURL(blob) }); previa();
}
/* Redesenhar a foto deixa leve e tira a localização escondida no arquivo. */
async function foto(f) {
  const u = URL.createObjectURL(f), im = new Image(); await new Promise((ok, nao) => { im.onload = ok; im.onerror = nao; im.src = u; });
  const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
  c.width = im.naturalWidth * k; c.height = im.naturalHeight * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
  return new Promise(r => c.toBlob(r, 'image/jpeg', .82));
}
app.addEventListener('change', async e => {
  if (e.target.type !== 'file') return; const fs = [...e.target.files]; e.target.value = '';
  const lugar = $('pre'); abrindo++;
  for (const f of fs) try { const b = f.type.startsWith('image') ? await foto(f) : f; if ($('pre') !== lugar) break; poe(b, f.type.startsWith('image') ? 'image/jpeg' : f.type); } catch { if ($('er-arq')) $('er-arq').textContent = 'Não consegui abrir essa foto. Tente outra.'; }
  abrindo--;
});
async function gravar(b) {
  if (grava) return grava.stop();
  let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return $('er-arq').textContent = 'Libere o microfone para gravar, ou escolha um áudio na Galeria.'; }
  const p = [], g = grava = new MediaRecorder(s), fim = setTimeout(() => g.state !== 'inactive' && g.stop(), 180000);
  g.ondataavailable = e => p.push(e.data);
  g.onstop = () => { clearTimeout(fim); s.getTracks().forEach(t => t.stop()); grava = null; b.classList.remove('rec'); b.lastChild.textContent = 'Áudio'; const m = (g.mimeType || 'audio/webm').split(';')[0]; if (!g.descarta && $('pre')) poe(new Blob(p, { type: m }), m); };
  g.start(); b.classList.add('rec'); b.lastChild.textContent = 'Parar';
}
const b64 = b => new Promise((r, x) => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.onerror = x; f.readAsDataURL(b); });
async function sobe(acao, diz) { for (let i = 0; i < anex.length; i++) { const a = anex[i]; if (a.id) continue; diz(`Enviando arquivo ${i + 1} de ${anex.length}…`); a.id = (await chama(acao, { mime: a.mime, b64: await b64(a.blob) })).id; } return anex.map(a => a.id); }

/* ----- conversa ----- */
const cache = {};
const conversa = d => d.conversa.map(m => m.de === 'X' ? `<p class="sys">${esc(m.texto)} · ${quando(m.quando)}</p>` : `<div class="msg ${m.de === 'S' ? 's' : ''}">${esc(m.texto)}${m.arq.map(a => `<div class="arq" data-arq="${esc(a.id)}">Abrindo arquivo…</div>`).join('')}<div class="m">${m.de === 'S' ? 'Allan Dantas, Secretário' : esc(d.pessoa ? d.pessoa.nome : 'Você')} · ${quando(m.quando)}</div></div>`).join('');
async function carregaArq(acao) {
  for (const el of document.querySelectorAll('[data-arq]')) {
    const id = el.dataset.arq;
    try { if (!cache[id]) { const r = await chama(acao, { id }), b = Uint8Array.from(atob(r.b64), c => c.charCodeAt()); cache[id] = { u: URL.createObjectURL(new Blob([b], { type: r.mime })), m: r.mime }; } el.innerHTML = tocar(cache[id].u, cache[id].m); }
    catch { el.textContent = 'Não consegui abrir este arquivo.'; }
  }
}
/* Desliga o botão enquanto trabalha e mostra o erro perto dele. */
async function faz(b, er, f) {
  const t = b.textContent; b.disabled = true; if (er) er.textContent = '';
  try { await f(x => b.textContent = x); } catch (e) { if (e.sair) return inicia(e.message); if (er && er.isConnected) er.textContent = e.message; } finally { b.disabled = false; if (b.isConnected) b.textContent = t; }
}
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.tira) { const [a] = anex.splice(+b.dataset.tira, 1); URL.revokeObjectURL(a.u); previa(); } else if (b.id === 'gravar-audio') gravar(b); });
