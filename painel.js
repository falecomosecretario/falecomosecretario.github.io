const CHAVE = { get: () => guarda.get('fs_painel'), set: v => guarda.set('fs_painel', v) };
const ST = ['Nova', 'Vista', 'Em análise', 'Programada', 'Em andamento', 'Concluída', 'Não é da Secretaria'];
const PRONTAS = [['Recebi', 'Recebi sua demanda. Vou verificar e te respondo por aqui.'], ['Pedir foto', 'Pode me mandar uma foto e um ponto de referência?'], ['Vistoria', 'Nossa equipe vai fazer a vistoria no local.'], ['Concluído', 'Serviço concluído. Obrigado por avisar!']];
let L = [], filtro = '', busca = '', at = null, envio = '', aberto = false;
const hoje = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
const F = { Novas: d => d.nova, Andamento: d => ['Vista', 'Em análise', 'Programada', 'Em andamento'].includes(d.st), Atrasadas: d => d.st === 'Programada' && d.prazo < hoje(), Concluídas: d => d.st === 'Concluída' };
const tag = s => `<span class="st" data-s="${esc(s)}">${esc(s)}</span>`;
const sem = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/* Um quadro por demanda. Várias pessoas que pediram a mesma coisa ficam juntas. */
let gr = '';
const chaveG = d => d.grupo || d.prot;
const juntos = l => { const m = new Map(); l.forEach(d => { const k = chaveG(d); m.has(k) ? m.get(k).push(d) : m.set(k, [d]); }); return [...m.values()]; };
const cabeca = g => g.find(d => d.radar && d.radar === d.grupo) || g[0];
const foraTxt = d => d.fora ? '<span class="st">Ainda não abriu o link</span><br>' : '';
const texto1 = d => `${d.origem ? 'Sua resposta: ' : ''}${esc(d.texto || 'Mandou foto, vídeo ou áudio')}`;
const linhas = () => juntos(L).filter(g => g.some(d => (!filtro || F[filtro](d)) && sem([d.nome, d.assoc, d.bairro, d.onde, d.prot, d.radar, d.assunto, d.texto].join(' ')).includes(sem(busca)))).map(g => {
  const d = cabeca(g), n = g.length, faltam = g.filter(x => x.fora).length, novo = g.some(x => x.nova) ? '<i class="dot"></i>' : '';
  return `<button class="item" ${n > 1 ? `data-g="${esc(chaveG(d))}"` : `data-ver="${esc(d.prot)}"`}>${selo(d.assunto)}<span class="cx"><span class="top"><b>${novo}${esc(d.assunto)}</b>${tag(d.st)}</span>${n > 1 ? `<span><b>${n} pessoas pediram</b></span><br><span>${esc(g.map(x => x.assoc || x.nome).join(', '))}</span><br>${faltam ? `<span class="st">${faltam === 1 ? '1 ainda não abriu' : faltam + ' ainda não abriram'} o link</span><br>` : ''}` : `<span>${texto1(d)}</span><br>${foraTxt(d)}`}<span class="m">${n > 1 ? '' : esc(d.assoc || d.nome) + ' · '}${esc(d.bairro || d.onde)} · ${esc(n > 1 ? d.grupo : d.num || d.prot)} · ${quando(g[0].mudou)}${d.prazo ? ' · para ' + dBR(d.prazo) : ''}</span></span></button>`;
}).join('') || '<p>Nada aqui agora.</p>';
function lista() { limpaAnexos(); aberto = false; at = null; gr = ''; app.className = 'w'; app.innerHTML = `<div class="top"><h2>O que chegou para você</h2><button class="alt" id="atualizar">Atualizar</button></div><div class="nums">${Object.keys(F).map(k => `<button data-f="${k}" aria-pressed="${k === filtro}"><b>${juntos(L).filter(g => g.some(F[k])).length}</b>${k}</button>`).join('')}</div><label for="bu">Procurar por nome, bairro, assunto ou protocolo</label><input id="bu" type="search" value="${esc(busca)}"><p class="err" id="er" role="alert"></p><div id="li">${linhas()}</div>`; }
function grupo(k) {
  const g = L.filter(d => chaveG(d) === k); if (g.length < 2) return lista(); const d = cabeca(g); limpaAnexos(); aberto = false; at = d; gr = k; app.className = 'w';
  app.innerHTML = `<button class="alt" id="voltarG">Voltar</button><div class="top" style="margin-top:14px"><h2 class="ti">${selo(d.assunto)}${esc(d.assunto)}</h2>${tag(d.st)}</div><p class="m">${esc(d.onde || d.bairro)} · ${esc(k)}</p>
<label for="s-st">Situação, vale para todos</label><select id="s-st">${ST.filter(s => s === d.st || s !== 'Nova' && s !== 'Vista').map(s => `<option ${s === d.st ? 'selected' : ''}>${s}</option>`).join('')}</select><div id="dt" ${d.st === 'Programada' ? '' : 'hidden'}><label for="s-dt">Data programada</label><input type="date" id="s-dt" value="${esc(d.prazo)}"></div><p class="err" id="er2" role="alert"></p><div class="row"><button class="alt" id="gravarG">Salvar situação</button><span class="st">Radar JN ${esc(k)}</span></div>
<h2 style="margin-top:22px">${g.length} pessoas pediram</h2><p class="m">Toque no nome para abrir a conversa.</p><p class="err" id="er" role="alert"></p>${g.map(x => `<button class="item" data-ver="${esc(x.prot)}"><span class="cx"><span class="top"><b>${x.nova ? '<i class="dot"></i>' : ''}${esc(x.assoc || x.nome)}</b></span>${foraTxt(x)}<span class="m">${quando(x.mudou)}</span></span></button>`).join('')}`; scrollTo(0, 0);
}
async function carrega() { L = await chama('painel'); $('sair').hidden = false; lista(); }
function ficha(d) {
  limpaAnexos(); aberto = true; at = d; envio = uid(); app.className = ''; const p = d.pessoa, z = `https://api.whatsapp.com/send?phone=55${p.fone}&text=` + encodeURIComponent(d.fora ? `Olá, ${p.nome}! Respondi sua demanda ${d.num || d.prot} no aplicativo Fale com o Secretário.\n\n👇👇👇 *TOQUE AQUI PARA ENTRAR* 👇👇👇\n${new URL('./', location.href).href}#a=${d.codigo}\n\nAllan Dantas` : `Olá, ${p.nome}! Respondi sua demanda ${d.num || d.prot} (${d.assunto}) no aplicativo Fale com o Secretário. Abra o aplicativo para ver. Allan Dantas`);
  app.innerHTML = `<button class="alt" id="voltar">Voltar</button><div class="top" style="margin-top:14px"><h2 class="ti">${selo(d.assunto)}${esc(d.assunto)}</h2>${tag(d.st)}</div><p class="m">${esc(d.tipo)} · ${esc(d.num || d.prot)}</p><p><b>${esc(p.nome)}</b>${p.assoc ? ', ' + esc(p.assoc) : ''}${p.nasc ? `<br>Nascimento: ${dBR(p.nasc)}${p.nasc.slice(5) === hoje().slice(5) ? ' <span class="st n">Aniversário hoje</span>' : ''}` : ''}<br>${esc([d.onde, d.bairro].filter(Boolean).join(', '))}</p><p>${d.gps ? `<a href="${esc(linkMapa(d.gps))}" target="_blank" rel="noopener">Ver no mapa</a> · ` : ''}<a href="${esc(z)}" target="_blank" rel="noopener">${d.fora ? 'Mandar o link no WhatsApp' : 'Avisar no WhatsApp'}</a> · <a href="tel:+55${esc(p.fone)}">Ligar</a></p>${d.fora ? '<p><b>Ainda não abriu o link.</b> O que você escrever aqui só chega quando a pessoa entrar. Para falar agora, use o WhatsApp.</p>' : ''}
<label for="s-st">Situação</label><select id="s-st">${ST.map(s => `<option ${s === d.st ? 'selected' : ''}>${s}</option>`).join('')}</select><div id="dt" ${d.st === 'Programada' ? '' : 'hidden'}><label for="s-dt">Data programada</label><input type="date" id="s-dt" value="${esc(d.prazo)}"></div><p class="err" id="er2" role="alert"></p><div class="row"><button class="alt" id="gravar">Salvar situação</button>${d.radar ? `<span class="st">Radar JN ${esc(d.radar)}</span>` : '<button class="alt" id="radar">Mandar ao Radar JN</button>'}${d.fora ? '' : '<button class="alt" id="acesso">Trocou de celular</button>'}</div><p id="cod"></p>
${conversa(d)}<label for="rx">Sua resposta</label><div class="row">${PRONTAS.map(([n], i) => `<button class="alt" data-p="${i}">${n}</button>`).join('')}</div><textarea id="rx" maxlength="3000"></textarea><div style="height:10px"></div>${anexos()}<p class="err" id="er" role="alert"></p><button class="big" id="responder">Enviar resposta</button>`; carregaArq('midiaS'); scrollTo(0, 0);
}
function porta(aviso, ativa) { aberto = false; $('sair').hidden = true; app.className = ''; app.innerHTML = `<h2>${ativa ? 'Criar sua senha' : 'Entrar'}</h2><form id="fe">${ativa ? '<p>Só na primeira vez. O código aparece na instalação.</p><label for="cd">Código de ativação</label><input id="cd" autocomplete="off">' : ''}<label for="se">${ativa ? 'Nova senha, com 10 caracteres ou mais' : 'Senha'}</label><input type="password" id="se" autocomplete="${ativa ? 'new' : 'current'}-password"><p class="err" id="er" role="alert">${esc(aviso)}</p><button class="big" id="entra">${ativa ? 'Criar e entrar' : 'Entrar'}</button></form><p><button class="alt" id="muda">${ativa ? 'Já tenho senha' : 'Primeira vez'}</button></p>`; $('muda').onclick = () => porta('', !ativa); $('fe').onsubmit = e => { e.preventDefault(); faz($('entra'), $('er'), async () => { CHAVE.set((await chama(ativa ? 'ativar' : 'entrar', { senha: $('se').value, codigo: ativa ? $('cd').value : '' })).t); await carrega(); }); }; }
app.addEventListener('change', e => { if (e.target.id === 's-st') $('dt').hidden = e.target.value !== 'Programada'; });
app.addEventListener('input', e => { if (e.target.id === 'bu') { busca = e.target.value; $('li').innerHTML = linhas(); } });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
  if (s.ver) faz(b, $('er'), async () => ficha(await chama('verS', { prot: s.ver })));
  else if (s.g) grupo(s.g);
  else if (b.id === 'voltarG') lista();
  else if (b.id === 'gravarG') { const st = $('s-st').value, prazo = $('s-dt').value, k = gr; if (st === 'Programada' && !prazo) return $('er2').textContent = 'Escolha a data programada.'; faz(b, $('er2'), async () => { await chama('situacao', { prot: at.prot, st, prazo }); L = await chama('painel'); grupo(k); }); }
  else if (s.f) { filtro = filtro === s.f ? '' : s.f; lista(); }
  else if (s.p) { $('rx').value = PRONTAS[s.p][1]; $('rx').focus(); }
  else if (b.id === 'atualizar') { versaoNova(); faz(b, $('er'), carrega); }
  else if (b.id === 'voltar') faz(b, $('er'), async () => { const k = gr; L = await chama('painel'); k ? grupo(k) : lista(); });
  else if (b.id === 'sair') faz(b, null, async () => { try { await chama('sair'); } catch { } CHAVE.set(null); L = []; porta(''); });
  else if (b.id === 'gravar') { const st = $('s-st').value, prazo = $('s-dt').value; if (st === 'Programada' && !prazo) return $('er2').textContent = 'Escolha a data programada.'; faz(b, $('er2'), async () => { const tx = $('rx').value, an = anex; anex = []; try { ficha(await chama('situacao', { prot: at.prot, st, prazo })); } finally { anex = an; previa(); $('rx').value = tx; } }); }
  else if (b.id === 'radar') faz(b, $('er2'), async () => { const x = await chama('paraRadar', { prot: at.prot }); at.radar = x.radar; b.outerHTML = `<span class="st">Radar JN ${esc(x.radar)}</span>`; });
  else if (b.id === 'acesso') faz(b, $('er2'), async () => { const x = await chama('novoAcesso', { prot: at.prot }); $('cod').innerHTML = `Código para ${esc(at.pessoa.nome)}: <b>${esc(x.codigo)}</b>. Vale 6 horas. Mande só para o WhatsApp do cadastro.`; });
  else if (b.id === 'responder') { if (ocupado()) return $('er').textContent = ocupado(); faz(b, $('er'), async diz => { const arq = await sobe('subirS', diz); diz('Enviando…'); ficha(await chama('escreverS', { prot: at.prot, texto: $('rx').value, arq, envio })); }); }
});
function inicia(aviso = '') { if (!CHAVE.get()) return porta(aviso); app.innerHTML = '<p>Abrindo…</p>'; carrega().catch(e => porta(e.message)); }
/* O celular guarda a tela por alguns minutos. Se saiu versão nova, troca sozinho, menos com uma conversa aberta. */
async function versaoNova() {
  try {
    const minha = document.querySelector('script[src*="painel.js"]').src.split('v=')[1], h = await (await fetch('painel.html', { cache: 'reload' })).text(), nova = (h.match(/painel\.js\?v=(\d+)/) || [])[1];
    if (!nova || +nova <= +minha || aberto || sessionStorage.getItem('fs_v') === nova) return; sessionStorage.setItem('fs_v', nova); location.reload();
  } catch { }
}
versaoNova(); document.addEventListener('visibilitychange', () => { if (!document.hidden) versaoNova(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && CHAVE.get() && !aberto && L.length) carrega().catch(() => { }); });
inicia();
