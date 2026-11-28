(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'text') e.textContent = v; else e.setAttribute(k, v);
    }
    kids.flat().forEach(c => e.append(c));
    return e;
  };
  const on = (n, fn) => n.addEventListener('click', e => { e.preventDefault(); fn(e); });
  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };

  const linhas = [
    { num: '201', cor: 'azul',    nome: 'Terminal Central',  dir: 'Centro', min: 3,  freq: 15, paradas: ['Terminal Central', 'Av. Brasil', 'Praça da Liberdade', 'Hospital Municipal', 'Centro'] },
    { num: '307', cor: 'verde',   nome: 'Jardim das Flores', dir: 'Centro', min: 7,  freq: 20, paradas: ['Jardim das Flores', 'Rua das Acácias', 'Escola Estadual', 'Mercado Público', 'Centro'] },
    { num: '412', cor: 'roxa',    nome: 'Vila Nova',         dir: 'Centro', min: 12, freq: 25, paradas: ['Vila Nova', 'Posto de Saúde', 'Av. Principal', 'Parque Municipal', 'Centro'] },
    { num: '118', cor: 'laranja', nome: 'Shopping',          dir: 'Centro', min: 18, freq: 30, paradas: ['Shopping', 'Av. Norte', 'Rodoviária', 'Centro'] },
    { num: '520', cor: 'azul',    nome: 'Parque Municipal',  dir: 'Terminal Central', min: 24, freq: 30, paradas: ['Parque Municipal', 'Praça da Liberdade', 'Av. Brasil', 'Terminal Central'] }
  ];
  let nome = store.get('nome', 'usuário');
  let favoritos = store.get('favoritos', []);

  const telaHome = $('#tela-home'), telaMapa = $('#tela-mapa');
  const tempo = m => (m <= 0 ? 'Agora' : m + ' min');

  function ir(tela) {
    document.querySelectorAll('.celular').forEach(c => c.classList.toggle('ativa', c.id === 'tela-' + tela));
    const t = $('#tela-' + tela);
    t.classList.remove('destaque'); void t.offsetWidth; t.classList.add('destaque');
  }

  function toast(tela, msg) {
    const t = $('.toast', tela);
    t.textContent = msg; t.hidden = false;
    clearTimeout(t._h); t._h = setTimeout(() => { t.hidden = true; }, 2800);
  }
  let opener = null;
  function abrirFolha(tela, titulo, corpo) {
    const f = $('.folha', tela);
    if (f.hidden) opener = document.activeElement;
    $('h3', f).textContent = titulo;
    $('.caixa', f).setAttribute('aria-label', titulo);
    $('.folha-corpo', f).replaceChildren(corpo);
    f.hidden = false;
    ($('input, button', $('.folha-corpo', f)) || $('.fechar', f)).focus();
  }
  function fecharFolha(tela) {
    const f = $('.folha', tela);
    if (f.hidden) return;
    f.hidden = true; $('.folha-corpo', f).replaceChildren();
    if (opener && document.contains(opener)) opener.focus();
    opener = null;
  }
  [telaHome, telaMapa].forEach(t => {
    $('.fundo', t).addEventListener('click', () => fecharFolha(t));
    $('.fechar', t).addEventListener('click', () => fecharFolha(t));
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') [telaHome, telaMapa].forEach(fecharFolha);
  });

  function ativar(node, fn) {
    node.addEventListener('click', fn);
    node.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
  }
  function renderProximos() {
    const prox = [...linhas].sort((a, b) => a.min - b.min).slice(0, 3);
    $('#lista-proximos').replaceChildren(...prox.map(l => {
      const li = el('li', { role: 'button', tabindex: '0', 'aria-label': `Linha ${l.num}, ${l.nome}, ${tempo(l.min)}` },
        el('span', { class: 'linha ' + l.cor, text: l.num }),
        el('div', { class: 'info' }, el('strong', { text: l.nome }), el('small', { text: 'Direção: ' + l.dir })),
        el('span', { class: 'tempo', text: tempo(l.min) + ' >' }));
      ativar(li, () => abrirDetalhe(l));
      return li;
    }));
  }
  setInterval(() => {
    linhas.forEach(l => { l.min -= 1; if (l.min < 0) l.min = l.freq; });
    renderProximos();
  }, 60000);

  function abrirDetalhe(l) {
    const corpo = el('div', {},
      el('div', { class: 'item fixo' },
        el('span', { class: 'linha ' + l.cor, text: l.num }),
        el('div', { class: 'info' },
          el('strong', { text: l.nome }),
          el('small', { text: `Direção: ${l.dir}. Próximo ônibus: ${tempo(l.min)}` }))),
      el('p', { class: 'campo', text: 'Itinerário (exemplo)' }),
      el('ul', { class: 'paradas-lista' }, l.paradas.map(p => el('li', { text: p }))));
    const btn = el('button', { class: 'botao-primario', type: 'button', text: 'Ver paradas no mapa' });
    btn.addEventListener('click', () => {
      fecharFolha(telaHome);
      mapa.paradas = true; ir('mapa'); atualizarMapa();
    });
    corpo.append(btn);
    abrirFolha(telaHome, 'Linha ' + l.num, corpo);
  }
  function abrirLinhas() {
    const corpo = el('div', {}, [...linhas].sort((a, b) => a.num.localeCompare(b.num)).map(l => {
      const b = el('button', { class: 'item', type: 'button' },
        el('span', { class: 'linha ' + l.cor, text: l.num }),
        el('div', { class: 'info' }, el('strong', { text: l.nome }), el('small', { text: `Direção: ${l.dir}. Próximo: ${tempo(l.min)}` })));
      b.addEventListener('click', () => abrirDetalhe(l));
      return b;
    }));
    abrirFolha(telaHome, 'Linhas de ônibus', corpo);
  }

  const busca = $('#busca'), res = $('#resultados');
  function renderBusca() {
    const q = busca.value.trim();
    if (!q) { res.hidden = true; res.replaceChildren(); return; }
    const ql = q.toLowerCase();
    const achadas = linhas.filter(l => l.num.includes(ql) || l.nome.toLowerCase().includes(ql));
    const itens = achadas.map(l => {
      const b = el('button', { type: 'button', class: 'res' },
        el('span', { class: 'linha ' + l.cor, text: l.num }), el('span', { text: l.nome }));
      b.addEventListener('click', () => { busca.value = ''; renderBusca(); abrirDetalhe(l); });
      return b;
    });
    const m = el('button', { type: 'button', class: 'res' },
      el('span', { class: 'icone mini', text: '📍' }), el('span', { text: `Buscar “${q}” no mapa` }));
    m.addEventListener('click', () => buscarNoMapa(q));
    res.replaceChildren(...itens, m); res.hidden = false;
  }
  busca.addEventListener('input', renderBusca);
  busca.addEventListener('keydown', e => {
    if (e.key === 'Escape') { busca.value = ''; renderBusca(); }
    if (e.key === 'Enter') {
      const q = busca.value.trim(); if (!q) return;
      const exata = linhas.find(l => l.num === q);
      if (exata) { busca.value = ''; renderBusca(); abrirDetalhe(exata); } else buscarNoMapa(q);
    }
  });
  document.addEventListener('click', e => { if (!e.target.closest('.busca-wrap')) res.hidden = true; });

  on($('#atalho-mapa'), () => { ir('mapa'); $('#mapa-busca').focus(); });
  on($('#atalho-linhas'), abrirLinhas);
  on($('#ver-todos'), abrirLinhas);
  on($('#btn-planejar'), abrirPlanejar);
  $('#btn-perfil').addEventListener('click', abrirPerfil);

  function abrirPlanejar() {
    const origem = el('input', { class: 'entrada', id: 'plan-origem', autocomplete: 'off', placeholder: 'Minha localização' });
    const destino = el('input', { class: 'entrada', id: 'plan-destino', autocomplete: 'off', placeholder: 'Para onde você vai?' });
    const erro = el('p', { class: 'erro', role: 'alert' });
    const buscarRota = () => {
      const d = destino.value.trim();
      if (!d) { erro.textContent = 'Informe o destino.'; destino.focus(); return; }
      const p = new URLSearchParams({ api: '1', destination: d, travelmode: 'transit' });
      if (origem.value.trim()) p.set('origin', origem.value.trim());
      window.open('https://www.google.com/maps/dir/?' + p, '_blank', 'noopener');
    };
    destino.addEventListener('keydown', e => { if (e.key === 'Enter') buscarRota(); });
    destino.addEventListener('input', () => { erro.textContent = ''; });
    const btn = el('button', { class: 'botao-primario', type: 'button', text: 'Ver rotas no Google Maps' });
    btn.addEventListener('click', buscarRota);
    abrirFolha(telaHome, 'Planeje sua viagem', el('div', {},
      el('label', { class: 'campo', for: 'plan-origem', text: 'Origem (deixe vazio para usar onde você está)' }), origem,
      el('label', { class: 'campo', for: 'plan-destino', text: 'Destino' }), destino, erro, btn));
  }

  function abrirPerfil() {
    const campo = el('input', { class: 'entrada', id: 'perfil-nome', autocomplete: 'off', value: nome === 'usuário' ? '' : nome, placeholder: 'Seu nome' });
    const salvar = () => {
      nome = campo.value.trim() || 'usuário'; store.set('nome', nome);
      $('#saudacao').textContent = `Olá, ${nome}!`;
      fecharFolha(telaHome); toast(telaHome, 'Nome atualizado.');
    };
    campo.addEventListener('keydown', e => { if (e.key === 'Enter') salvar(); });
    const btn = el('button', { class: 'botao-primario', type: 'button', text: 'Salvar nome' });
    btn.addEventListener('click', salvar);
    const corpo = el('div', {}, el('label', { class: 'campo', for: 'perfil-nome', text: 'Como podemos chamar você?' }), campo, btn);
    if (favoritos.length) {
      const lim = el('button', { class: 'botao-sec', type: 'button', text: 'Apagar locais favoritos' });
      lim.addEventListener('click', () => {
        if (!confirm('Apagar todos os locais favoritos?')) return;
        favoritos = []; store.set('favoritos', favoritos); atualizarMapa();
        fecharFolha(telaHome); toast(telaHome, 'Favoritos apagados.');
      });
      corpo.append(lim);
    }
    const sair = el('button', { class: 'botao-sec', type: 'button', text: 'Sair da conta' });
    sair.addEventListener('click', () => { fecharFolha(telaHome); window.dispatchEvent(new CustomEvent('emptybus:logout')); });
    corpo.append(sair);
    abrirFolha(telaHome, 'Perfil', corpo);
  }

  const mapa = { pos: { lat: -7.9406, lng: -34.8731 }, consulta: '', satelite: false, paradas: false };
  const iframe = $('#google-map'), campoMapa = $('#mapa-busca');
  const nomeAtual = () => mapa.consulta || 'Minha localização';
  const ehFavorito = () => favoritos.some(f => f.nome === nomeAtual());

  function urlMapa() {
    const p = new URLSearchParams({ hl: 'pt-BR', output: 'embed', z: '16', t: mapa.satelite ? 'k' : 'm' });
    const coord = `${mapa.pos.lat},${mapa.pos.lng}`;
    if (mapa.paradas) {
      p.set('q', mapa.consulta ? `ponto de ônibus perto de ${mapa.consulta}` : 'ponto de ônibus');
      if (!mapa.consulta) p.set('ll', coord);
    } else if (mapa.consulta) {
      p.set('q', mapa.consulta);
    } else {
      p.set('q', coord); p.set('ll', coord);
    }
    return 'https://maps.google.com/maps?' + p;
  }
  function atualizarMapa() {
    const u = urlMapa();
    if (iframe.getAttribute('src') !== u) iframe.src = u;
    campoMapa.value = mapa.consulta;
    $('#btn-paradas').classList.toggle('ativo', mapa.paradas);
    $('#btn-paradas').setAttribute('aria-pressed', mapa.paradas);
    $('#btn-camadas').classList.toggle('ativo', mapa.satelite);
    $('#btn-camadas').setAttribute('aria-pressed', mapa.satelite);
    $('#btn-favoritos').textContent = (ehFavorito() ? '★' : '☆') + ' favoritos';
  }
  function buscarNoMapa(texto) {
    texto = texto.trim(); if (!texto) return;
    mapa.consulta = texto; mapa.paradas = false;
    busca.value = ''; renderBusca();
    ir('mapa'); atualizarMapa();
  }

  on($('#mapa-voltar'), () => ir('home'));
  on($('#mapa-limpar'), () => { mapa.consulta = ''; atualizarMapa(); campoMapa.focus(); });
  campoMapa.addEventListener('keydown', e => { if (e.key === 'Enter') buscarNoMapa(campoMapa.value); });
  $('#btn-camadas').addEventListener('click', () => { mapa.satelite = !mapa.satelite; atualizarMapa(); });
  $('#btn-paradas').addEventListener('click', () => {
    mapa.paradas = !mapa.paradas; atualizarMapa();
    toast(telaMapa, mapa.paradas ? 'Mostrando pontos de ônibus próximos.' : 'Paradas ocultas.');
  });
  $('#btn-localizar').addEventListener('click', () => {
    if (!navigator.geolocation) return toast(telaMapa, 'Seu navegador não tem localização.');
    toast(telaMapa, 'Buscando sua localização…');
    navigator.geolocation.getCurrentPosition(
      p => {
        mapa.pos = { lat: p.coords.latitude, lng: p.coords.longitude };
        mapa.consulta = ''; mapa.paradas = false; atualizarMapa();
        toast(telaMapa, 'Localização atualizada.');
      },
      err => toast(telaMapa, err.code === 1 ? 'Permita o acesso à localização no navegador.' : 'Não foi possível obter a localização.'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });
  $('#btn-favoritos').addEventListener('click', abrirFavoritos);

  function abrirFavoritos() {
    const corpo = el('div');
    const desenhar = refocar => {
      const atual = { nome: nomeAtual(), consulta: mapa.consulta, pos: mapa.pos };
      const tem = ehFavorito();
      const btn = el('button', { class: 'botao-primario', type: 'button', text: tem ? `Remover “${atual.nome}”` : `Salvar “${atual.nome}”` });
      btn.addEventListener('click', () => {
        favoritos = tem ? favoritos.filter(f => f.nome !== atual.nome) : [...favoritos, atual];
        store.set('favoritos', favoritos); atualizarMapa(); desenhar(true);
      });
      const lista = favoritos.length ? favoritos.map(f => {
        const ir_ = el('button', { class: 'item', type: 'button' },
          el('span', { class: 'icone mini', text: '★' }), el('div', { class: 'info' }, el('strong', { text: f.nome })));
        ir_.addEventListener('click', () => {
          mapa.pos = f.pos; mapa.consulta = f.consulta; mapa.paradas = false;
          fecharFolha(telaMapa); atualizarMapa();
        });
        const rm = el('button', { class: 'remover', type: 'button', 'aria-label': 'Remover ' + f.nome, text: '✕' });
        rm.addEventListener('click', () => {
          favoritos = favoritos.filter(x => x.nome !== f.nome);
          store.set('favoritos', favoritos); atualizarMapa(); desenhar(false);
        });
        return el('div', { class: 'fav' }, ir_, rm);
      }) : [el('p', { class: 'vazio', text: 'Você ainda não salvou nenhum local.' })];
      corpo.replaceChildren(btn, ...lista);
      if (refocar) btn.focus();
    };
    desenhar(false);
    abrirFolha(telaMapa, 'Favoritos', corpo);
  }

  /* login: personaliza a saudação e volta para a tela inicial */
  window.addEventListener('emptybus:login', e => {
    nome = String((e.detail && e.detail.nome) || 'usuário').trim().split(/\s+/)[0] || 'usuário';
    store.set('nome', nome);
    $('#saudacao').textContent = `Olá, ${nome}!`;
    ir('home');
  });

  $('#saudacao').textContent = `Olá, ${nome}!`;
  renderProximos();
  atualizarMapa();
})();

(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };

  var USERS_KEY = "emptybus-gmap-users";
  var SESSION_KEY = "emptybus-gmap-session";
  function loadUsers() { try { return JSON.parse(localStorage.getItem(USERS_KEY) || "[]"); } catch (e) { return []; } }
  function saveUsers(l) { try { localStorage.setItem(USERS_KEY, JSON.stringify(l)); } catch (e) {} }
  function setSession(email) { try { localStorage.setItem(SESSION_KEY, email); } catch (e) {} }
  function clearSession() { try { localStorage.removeItem(SESSION_KEY); } catch (e) {} }
  function getSession() { try { return localStorage.getItem(SESSION_KEY); } catch (e) { return null; } }

  function showError(el, msg) { el.textContent = msg; el.classList.add("show"); }
  function hideError(el) { el.classList.remove("show"); el.textContent = ""; }

  function showCard(which) {
    $("loginCard").style.display = which === "login" ? "block" : "none";
    $("cadastroCard").style.display = which === "cadastro" ? "block" : "none";
    hideError($("loginError"));
    hideError($("cadastroError"));
  }

  function showWelcome(email) {
    var u = loadUsers().filter(function (x) { return x.email === email; })[0];
    $("authScreen").style.display = "none";
    $("appScreen").style.display = "block";
    window.dispatchEvent(new CustomEvent("emptybus:login", { detail: { nome: u ? u.nome : email } }));
  }

  $("toCadastro").addEventListener("click", function () { showCard("cadastro"); });
  $("toLogin").addEventListener("click", function () { showCard("login"); });

  function socialLoginPlaceholder(provider) {
    showError($("loginError"), "Login com " + provider + " ainda não está disponível nesta versão de demonstração.");
  }
  $("googleLoginBtn").addEventListener("click", function () { socialLoginPlaceholder("Google"); });
  $("appleLoginBtn").addEventListener("click", function () { socialLoginPlaceholder("Apple"); });

  $("loginForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var errEl = $("loginError"); hideError(errEl);
    var email = $("loginEmail").value.trim().toLowerCase();
    var senha = $("loginSenha").value;
    if (!email || !senha) { showError(errEl, "Preencha e-mail e senha."); return; }
    var user = loadUsers().filter(function (u) { return u.email === email; })[0];
    if (!user || user.senha !== senha) { showError(errEl, "E-mail ou senha incorretos."); return; }
    setSession(email);
    showWelcome(email);
  });

  $("cadastroForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var errEl = $("cadastroError"); hideError(errEl);
    var nome = $("cadNome").value.trim();
    var email = $("cadEmail").value.trim().toLowerCase();
    var senha = $("cadSenha").value;
    var senha2 = $("cadSenha2").value;
    var nasc = $("cadNasc").value;
    if (!nome || !email || !senha || !senha2 || !nasc) { showError(errEl, "Preencha todos os campos."); return; }
    if (senha !== senha2) { showError(errEl, "As senhas não coincidem."); return; }
    if (senha.length < 4) { showError(errEl, "A senha deve ter pelo menos 4 caracteres."); return; }
    var users = loadUsers();
    if (users.some(function (u) { return u.email === email; })) { showError(errEl, "Já existe uma conta com esse e-mail."); return; }
    users.push({ nome: nome, email: email, senha: senha, nasc: nasc });
    saveUsers(users);
    setSession(email);
    showWelcome(email);
  });

  window.addEventListener("emptybus:logout", function () {
    clearSession();
    $("loginForm").reset();
    $("cadastroForm").reset();
    $("appScreen").style.display = "none";
    $("authScreen").style.display = "flex";
    showCard("login");
  });

  var session = getSession();
  if (session && loadUsers().some(function (u) { return u.email === session; })) {
    showWelcome(session);
  }
})();
