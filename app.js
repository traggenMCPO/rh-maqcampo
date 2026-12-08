const CFG = window.MAQCAMPO_RH_CONFIG;
const SESSION_KEY = "maqcampo_rh_session_v1";

const rh = {
  token: "",
  user: null,
  loading: false,
  loginErr: "",
  data: null, // bootstrap from API
  tab: "dashboard",
  vagaFilters: { q: "", status: "Em andamento", uf: "", sort: "recentes" },
  candFilters: { q: "", vaga_id: "", etapa: "", aderencia: "", quick: "ativos", sort: "recentes", viewMode: "table" },
  selectedIds: new Set(),
  admFilter: { q: "", etapa: "Todos", filial: "" },
  selectedReport: "candidaturas",
  lastCandCount: null,
  lastSyncTime: "",
  loginUsers: [],
  gupyImport: { tipo: "candidaturas", filename: "", rows: [], ignorar24m: true, importing: false, result: null },
};

// ===== HELPERS =====
function esc(s) { return String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
function formatDateBR(iso) { if (!iso) return "—"; const p = String(iso).slice(0,10).split("-"); return p.length===3 ? `${p[2]}/${p[1]}/${p[0]}` : iso; }
function daysBetween(d1, d2) { return Math.round((new Date(d2+"T00:00:00") - new Date(d1+"T00:00:00")) / 86400000); }
function todayISO() { return new Date().toISOString().slice(0,10); }
function onlyDigits(s) { return String(s || "").replace(/\D/g, ""); }
function maskPhone(v) {
  const d = onlyDigits(v).slice(0,11);
  if (d.length <= 10) return d.replace(/(\d{2})(\d{4})(\d{0,4})/, "($1) $2-$3").replace(/-$/, "");
  return d.replace(/(\d{2})(\d{5})(\d{0,4})/, "($1) $2-$3").replace(/-$/, "");
}
function maskCPF(v) {
  const d = onlyDigits(v).slice(0,11);
  return d.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}
function initials(name) { const p = String(name||"?").trim().split(/\s+/); return (p[0][0] + (p[p.length-1]?.[0]||"")).toUpperCase(); }
function showToast(msg) { const r = document.getElementById("toastRoot"); r.innerHTML = `<div class="toast">${esc(msg)}</div>`; setTimeout(()=>{ r.innerHTML = ""; }, 3600); }
function getVaga(id) { return (rh.data?.vagas || []).find(v => String(v.id) === String(id)); }
function getCandsByVaga(vid) { return (rh.data?.candidaturas || []).filter(c => String(c.vaga_id) === String(vid)); }
function interpolateTemplate(text, cand, vaga) {
  return String(text || "")
    .replace(/\{\{nome\}\}/g, cand?.nome?.split(" ")[0] || "Candidato(a)")
    .replace(/\{\{vaga\}\}/g, vaga?.titulo || "Vaga Maqcampo")
    .replace(/\{\{filial\}\}/g, vaga?.filial || "Maqcampo")
    .replace(/\{\{etapa\}\}/g, cand?.etapa || "Entrevista")
    .replace(/\{\{recrutador\}\}/g, rh.user?.nome || "RH Maqcampo");
}

// ===== API CALLS =====
async function apiLogin(email, senha) {
  const r = await fetch(`${CFG.LOCAL_API_BASE}/api/rh/login`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, senha }),
  });
  return { status: r.status, data: await r.json().catch(()=>({})) };
}

async function apiBootstrap() {
  if (CFG.MODO === "power_automate") {
    const r = await fetch(CFG.POWER_AUTOMATE.URL_OPERACOES_RH, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-rh-token": CFG.POWER_AUTOMATE.RH_TOKEN },
      body: JSON.stringify({ acao: "listar_tudo_rh", usuario_rh_nome: rh.user?.nome || "RH" }),
    });
    return r.json();
  }
  const r = await fetch(`${CFG.LOCAL_API_BASE}/api/rh/bootstrap`, {
    headers: { "X-RH-Token": rh.token },
  });
  if (r.status === 401) { logout(); throw new Error("Sessão expirada"); }
  return r.json();
}

async function apiOperacao(acao, payload) {
  if (CFG.MODO === "power_automate") {
    const r = await fetch(CFG.POWER_AUTOMATE.URL_OPERACOES_RH, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-rh-token": CFG.POWER_AUTOMATE.RH_TOKEN },
      body: JSON.stringify({ acao, usuario_rh_nome: rh.user?.nome, usuario_rh_email: rh.user?.email, payload }),
    });
    return r.json();
  }
  const r = await fetch(`${CFG.LOCAL_API_BASE}/api/rh/operacoes`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-RH-Token": rh.token },
    body: JSON.stringify({ acao, payload }),
  });
  if (r.status === 401) { logout(); throw new Error("Sessão expirada"); }
  return r.json();
}

// ===== AUTH & BOOT =====
function restoreSession() {
  try {
    const s = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
    if (s && s.token && s.user) { rh.token = s.token; rh.user = s.user; }
  } catch (e) {}
}

async function doLogin(e) {
  e.preventDefault();
  const email = document.getElementById("lgEmail").value.trim();
  const senha = document.getElementById("lgSenha").value.trim();
  rh.loginErr = "";
  try {
    const { data } = await apiLogin(email, senha);
    if (!data.ok) { rh.loginErr = data.erro || "Falha ao autenticar."; render(); return; }
    rh.token = data.token;
    rh.user = data.usuario;
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ token: rh.token, user: rh.user }));
    await refreshData();
  } catch (err) {
    rh.loginErr = "Não foi possível conectar ao servidor central da Maqcampo (porta 8080).";
    render();
  }
}

function logout() {
  rh.token = ""; rh.user = null; rh.data = null;
  sessionStorage.removeItem(SESSION_KEY);
  render();
}

async function refreshData(silent = false) {
  if (!rh.token) { render(); return; }
  if (!silent) { rh.loading = true; render(); }
  try {
    const fresh = await apiBootstrap();
    const prevCount = rh.lastCandCount;
    const newCount = (fresh.candidaturas || []).length;
    rh.data = fresh;
    rh.lastCandCount = newCount;
    rh.lastSyncTime = new Date().toTimeString().slice(0, 5);
    if (silent && prevCount !== null && newCount > prevCount) {
      showToast(`🔔 ${newCount - prevCount} nova(s) candidatura(s) recebida(s)!`);
    }
  } catch (e) {
    if (!silent) showToast("Erro ao sincronizar com a base central.");
  } finally {
    rh.loading = false;
    render();
  }
}

// Auto-sincroniza ao voltar para a aba do RH ou a cada 8s (sem interromper modais abertos)
function isModalOpen() { return !!document.getElementById("modalRoot")?.innerHTML.trim(); }
window.addEventListener("focus", () => { if (rh.token && !isModalOpen()) refreshData(true); });
document.addEventListener("visibilitychange", () => { if (!document.hidden && rh.token && !isModalOpen()) refreshData(true); });
setInterval(() => { if (!document.hidden && rh.token && !isModalOpen()) refreshData(true); }, 8000);

// ===== MAIN RENDER =====
function render() {
  const root = document.getElementById("appRoot");
  if (!rh.token || !rh.user) {
    root.innerHTML = renderLogin();
    return;
  }
  if (rh.loading || !rh.data) {
    root.innerHTML = `<div style="padding:48px;text-align:center;color:var(--ink-soft)">Carregando dados da base central Maqcampo...</div>`;
    return;
  }

  const pubCount = rh.data.vagas.filter(v => v.status === "Em andamento").length;
  const activeCandCount = rh.data.candidaturas.filter(c => c.etapa !== "Não Aprovado" && c.etapa !== "Cancelado/Desistiu").length;
  let content = "";
  if (rh.tab === "dashboard") content = renderDashboard();
  else if (rh.tab === "vagas") content = renderVagas();
  else if (rh.tab === "candidaturas") content = renderCandidaturas();
  else if (rh.tab === "admissao") content = renderAdmissao();
  else if (rh.tab === "templates") content = renderTemplates();
  else if (rh.tab === "relatorios") content = renderRelatorios();
  else if (rh.tab === "migracao") content = renderMigracaoGupy();
  else if (rh.tab === "setup") content = renderSetupEquipe();

  root.innerHTML = `
    <header class="topbar no-print">
      <div class="brand">
        <img src="assets/logo-branca.png" alt="Maqcampo | John Deere">
        <div class="brand-sep"></div>
        <div class="brand-txt">
          <h1>Portal RH · Gestão de R&amp;S</h1>
          <span>Ambiente Interno Restrito ${rh.lastSyncTime ? `· Sincronizado às ${rh.lastSyncTime}` : ""}</span>
        </div>
      </div>
      <div class="top-right">
        <a class="btn btn-dark btn-sm" href="${esc(CFG.PORTAL_CANDIDATO_URL)}" target="_blank">🌱 Portal Candidato ↗</a>
        <button class="btn btn-gold btn-sm" onclick="refreshData(true);showToast('Base sincronizada!')">🔄 Sincronizar</button>
        <span class="badge b-green" style="background:rgba(255,255,255,.14);color:#fff">👤 ${esc(rh.user.nome)} · ${esc(rh.user.perfil)}</span>
        <button class="btn btn-dark btn-sm" onclick="logout()">Sair</button>
      </div>
    </header>
    <div class="rh-shell">
      <aside class="rh-sidebar no-print">
        <div class="rh-nav-label">Recrutamento &amp; Seleção</div>
        <button class="rh-nav-btn ${rh.tab==="dashboard"?"active":""}" onclick="rh.tab='dashboard';render()"><span>📊 Dashboard &amp; KPIs</span></button>
        <button class="rh-nav-btn ${rh.tab==="vagas"?"active":""}" onclick="rh.tab='vagas';render()"><span>💼 Gestão de Vagas</span><span class="rh-nav-count">${pubCount}</span></button>
        <button class="rh-nav-btn ${rh.tab==="candidaturas"?"active":""}" onclick="rh.tab='candidaturas';render()"><span>👥 Candidaturas &amp; IA</span><span class="rh-nav-count">${activeCandCount}</span></button>
        <div class="rh-nav-label">Onboarding</div>
        <button class="rh-nav-btn ${rh.tab==="admissao"?"active":""}" onclick="rh.tab='admissao';render()"><span>📝 Admissão (Metadados)</span><span class="rh-nav-count">${rh.data.admissoes.length}</span></button>
        <div class="rh-nav-label">Operação &amp; Governança</div>
        <button class="rh-nav-btn ${rh.tab==="templates"?"active":""}" onclick="rh.tab='templates';render()"><span>💬 Mensagens Padrão</span><span class="rh-nav-count">${rh.data.templates_msg.length}</span></button>
        <button class="rh-nav-btn ${rh.tab==="relatorios"?"active":""}" onclick="rh.tab='relatorios';render()"><span>📑 Relatórios &amp; LGPD</span></button>
        <div class="rh-nav-label">Administração</div>
        <button class="rh-nav-btn ${rh.tab==="migracao"?"active":""}" onclick="rh.tab='migracao';render()"><span>📥 Migração Gupy</span></button>
        <button class="rh-nav-btn ${rh.tab==="setup"?"active":""}" onclick="rh.tab='setup';render()"><span>⚙️ Equipe &amp; Setup</span></button>
      </aside>
      <main class="rh-main">${content}</main>
    </div>
  `;
}

function renderLogin() {
  const opts = rh.loginUsers.length ? rh.loginUsers : [
    { email: "ramon.rh@maqcampo.com.br", nome: "Ramon N.", perfil: "Analista de R&S" },
    { email: "anapaula.rh@maqcampo.com.br", nome: "Ana Paula M.", perfil: "BP RH" },
    { email: "juliana.dp@maqcampo.com.br", nome: "Juliana S.", perfil: "DP Metadados" },
    { email: "carlos.op@maqcampo.com.br", nome: "Carlos Eduardo", perfil: "Gestor" },
  ];
  return `
    <div class="login-page">
      <div class="login-card">
        <div class="login-head">
          <img src="assets/logo-branca.png" alt="Maqcampo">
          <h1>Portal Interno de RH</h1>
          <p>Acesso restrito a colaboradores @maqcampo.com.br</p>
        </div>
        <form class="login-body" onsubmit="doLogin(event)">
          ${rh.loginErr ? `<div class="alert alert-err">⚠️ ${esc(rh.loginErr)}</div>` : ""}
          <div class="field" style="margin-bottom:12px">
            <label>E-mail Corporativo (Departamento RH / Gestão)</label>
            <select class="select" id="lgEmail">
              ${opts.map(u => `<option value="${esc(u.email)}">${esc(u.email)} (${esc(u.nome)} — ${esc(u.perfil)})</option>`).join("")}
            </select>
          </div>
          <div class="field" style="margin-bottom:18px">
            <label>Senha de Acesso</label>
            <input class="input" type="password" id="lgSenha" value="maqcampo2026">
          </div>
          <button class="btn btn-primary" type="submit" style="width:100%;padding:11px">🔐 Entrar no Portal RH</button>
          <div style="margin-top:14px;font-size:11.5px;color:var(--ink-faint);text-align:center">
            Em produção no SharePoint / Azure AD, esta tela utiliza SSO nativo da Microsoft 365.
          </div>
        </form>
      </div>
    </div>
  `;
}

// --- 1. DASHBOARD ---
function renderDashboard() {
  const today = todayISO();
  const pubVagas = rh.data.vagas.filter(v => v.status === "Em andamento");
  const expiradas = pubVagas.filter(v => v.tipo !== "Banco de Talentos" && v.prazo_contratacao < today);
  const aExpirar = pubVagas.filter(v => v.tipo !== "Banco de Talentos" && v.prazo_contratacao >= today && daysBetween(today, v.prazo_contratacao) <= 15);
  const cands = rh.data.candidaturas;
  const ativos = cands.filter(c => c.etapa !== "Não Aprovado" && c.etapa !== "Cancelado/Desistiu");
  const scores = ativos.map(c => c.aderencia.score);
  const avgScore = scores.length ? Math.round(scores.reduce((a,b)=>a+b,0) / scores.length) : 0;

  const totalC = cands.length;
  const etapasOrdem = ["Cadastro","Testes","Entrevista RH","Entrevista Gestor","Aguardando Retorno do Gestor","Aprovado","Contratação","Finalizado"];
  const rankOf = (et) => { const i = etapasOrdem.indexOf(et); return i < 0 ? -1 : i; };
  const funnel = [
    { label: "Inscritos (Total)", val: totalC },
    { label: "Testes / Entrevista RH", val: ativos.filter(c => rankOf(c.etapa) >= 1).length },
    { label: "Entrevista Gestor", val: ativos.filter(c => rankOf(c.etapa) >= 3).length },
    { label: "Aprovado / Contratação", val: ativos.filter(c => rankOf(c.etapa) >= 5).length },
    { label: "Esteira Admissão", val: rh.data.admissoes.length },
    { label: "Finalizado (Admitido)", val: ativos.filter(c => c.etapa === "Finalizado").length },
  ];
  const byVaga = pubVagas.map(v => ({ v, n: getCandsByVaga(v.id).filter(c=>c.etapa!=="Não Aprovado" && c.etapa!=="Cancelado/Desistiu").length })).sort((a,b)=>b.n-a.n).slice(0,6);
  const maxV = Math.max(1, ...byVaga.map(x=>x.n));
  const pend = ativos.filter(c => c.status === "Em andamento" && c.pareceres.length === 0).slice(0,5);

  return `
    <div class="page-head">
      <div><h2>Olá, ${esc(rh.user.nome)} — Central de R&amp;S</h2><p>Dados em tempo real da base central compartilhada com o site Trabalhe Conosco</p></div>
      <div style="display:flex;gap:8px"><button class="btn" onclick="rh.tab='relatorios';render()">📑 Relatórios</button><button class="btn btn-primary" onclick="openVagaModal()">+ Nova Vaga</button></div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card kpi-accent-green"><div class="kpi-label">Vagas Em Andamento <span>💼</span></div><div class="kpi-val num">${pubVagas.length}</div><div class="kpi-sub">Visíveis no Portal Candidato</div></div>
      <div class="kpi-card kpi-accent-red"><div class="kpi-label">Prazo Contratação Expirado <span>⏰</span></div><div class="kpi-val num" style="color:var(--neg)">${expiradas.length}</div><div class="kpi-sub">${aExpirar.length} a expirar em 15 dias</div></div>
      <div class="kpi-card kpi-accent-blue"><div class="kpi-label">Candidatos Ativos <span>👥</span></div><div class="kpi-val num">${ativos.length}</div><div class="kpi-sub">${totalC - ativos.length} agradecido(s) · Total: ${totalC}</div></div>
      <div class="kpi-card kpi-accent-gold"><div class="kpi-label">Aderência Média <span>✨</span></div><div class="kpi-val num" style="color:var(--g1)">${avgScore}%</div><div class="kpi-sub">${scores.filter(s=>s>=75).length} Alta · ${scores.filter(s=>s>=50&&s<75).length} Média</div></div>
      <div class="kpi-card kpi-accent-green"><div class="kpi-label">Em Admissão (Metadados) <span>📝</span></div><div class="kpi-val num">${rh.data.admissoes.length}</div><div class="kpi-sub">${rh.data.admissoes.filter(a=>a.etapa_admissao==="Admissão concluída").length} finalizadas</div></div>
    </div>

    <div class="dash-grid">
      <div class="card panel">
        <h3>📊 Funil de Recrutamento</h3>
        ${funnel.map(f => { const pct = totalC ? Math.round((f.val/totalC)*100) : 0; return `<div class="funnel-row"><div style="font-size:12.5px;font-weight:600;color:var(--ink-soft)">${esc(f.label)}</div><div class="funnel-bar-bg"><div class="funnel-bar" style="width:${Math.max(8,pct)}%">${f.val}</div></div><div class="num" style="text-align:right;font-weight:700;color:var(--g1)">${pct}%</div></div>`; }).join("")}
      </div>
      <div class="card panel">
        <h3>📍 Candidatos Ativos por Vaga</h3>
        ${byVaga.map(x => `<div style="margin-bottom:11px;cursor:pointer" onclick="rh.tab='candidaturas';rh.candFilters.vaga_id='${esc(x.v.id)}';render()"><div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px"><span style="font-weight:600">${esc(x.v.titulo)}</span><strong class="num">${x.n}</strong></div><div class="bar-track"><div class="bar-fill" style="width:${Math.round((x.n/maxV)*100)}%"></div></div></div>`).join("")}
      </div>
    </div>

    <div class="card panel">
      <h3><span>🔔 Aguardando Triagem / Parecer</span><button class="btn btn-sm" onclick="rh.tab='candidaturas';render()">Ver todos →</button></h3>
      <div class="table-wrap"><table>
        <thead><tr><th>Candidato</th><th>Vaga</th><th>Aderência</th><th>Inscrito em</th><th>Ação</th></tr></thead>
        <tbody>${pend.map(c => { const v = getVaga(c.vaga_id); return `<tr><td><strong>${esc(c.nome)}</strong><div style="font-size:11.5px;color:var(--ink-faint)">${esc(c.cidade)}/${esc(c.uf)} ${c.tem_arquivo_pdf?"· 📄 PDF Real":""}</div></td><td>${esc(v?.titulo||"")}</td><td><span class="score-pill score-${c.aderencia.level}">${c.aderencia.score}% · ${c.aderencia.label}</span></td><td>${formatDateBR(c.data_inscricao)}</td><td><button class="btn btn-primary btn-xs" onclick="openCandidateModal('${esc(c.id)}')">Abrir Ficha</button></td></tr>`; }).join("")}</tbody>
      </table></div>
    </div>
  `;
}

// --- 2. GESTÃO DE VAGAS ---
function renderVagas() {
  const today = todayISO();
  const f = rh.vagaFilters;
  const statusList = rh.data.status_vaga_oficiais || ["Em andamento", "Pausada", "Cancelada", "Admissão Finalizada"];
  const ufs = [...new Set(rh.data.vagas.map(v => v.uf))].sort();
  let list = rh.data.vagas.filter(v => {
    const q = f.q.trim().toLowerCase();
    if (q && !(v.titulo.toLowerCase().includes(q) || v.codigo.toLowerCase().includes(q) || v.filial.toLowerCase().includes(q))) return false;
    if (f.status && v.status !== f.status) return false;
    if (f.uf && v.uf !== f.uf) return false;
    return true;
  });
  if (f.sort === "inscricoes") list.sort((a,b) => getCandsByVaga(b.id).length - getCandsByVaga(a.id).length);
  else if (f.sort === "prazo") list.sort((a,b) => String(a.prazo_contratacao).localeCompare(String(b.prazo_contratacao)));

  return `
    <div class="page-head">
      <div><h2>Gestão de Vagas</h2><p>Vagas com status <strong>Em andamento</strong> ficam visíveis automaticamente no Portal do Candidato</p></div>
      <button class="btn btn-primary" onclick="openVagaModal()">+ Criar vaga (Padrão Gupy)</button>
    </div>

    <div class="quick-pills">
      <button class="qpill ${!f.status?"active":""}" onclick="rh.vagaFilters.status='';render()">Todas (${rh.data.vagas.length})</button>
      ${statusList.map(st => {
        const cnt = rh.data.vagas.filter(v => v.status === st).length;
        return `<button class="qpill ${f.status===st?"active":""}" onclick="rh.vagaFilters.status='${esc(st)}';render()">${esc(st)} (${cnt})</button>`;
      }).join("")}
    </div>

    <div class="card" style="padding:14px;margin-bottom:16px">
      <div class="filter-grid" style="grid-template-columns:2fr 1fr 1fr">
        <div class="field"><label>Buscar vaga ou código</label><input class="input" value="${esc(f.q)}" oninput="rh.vagaFilters.q=this.value;render()" placeholder="Assistente, 12781276..."></div>
        <div class="field"><label>UF</label><select class="select" onchange="rh.vagaFilters.uf=this.value;render()"><option value="">Todas</option>${ufs.map(u=>`<option ${f.uf===u?"selected":""}>${esc(u)}</option>`).join("")}</select></div>
        <div class="field"><label>Ordenar</label><select class="select" onchange="rh.vagaFilters.sort=this.value;render()"><option value="recentes" ${f.sort==="recentes"?"selected":""}>Recentes</option><option value="inscricoes" ${f.sort==="inscricoes"?"selected":""}>Mais inscrições</option><option value="prazo" ${f.sort==="prazo"?"selected":""}>Prazo</option></select></div>
      </div>
    </div>

    <div class="card table-wrap"><table>
      <thead><tr><th>Vaga / Código</th><th style="text-align:center">Posições</th><th style="text-align:center">Candidatos Ativos</th><th>Prazos</th><th>Status da Vaga</th><th>Ações</th></tr></thead>
      <tbody>${list.map(v => {
        const insc = getCandsByVaga(v.id).filter(c => c.etapa !== "Não Aprovado" && c.etapa !== "Cancelado/Desistiu").length;
        const expired = v.tipo !== "Banco de Talentos" && v.status === "Em andamento" && v.prazo_contratacao < today;
        return `<tr>
          <td>
            <div style="display:flex;gap:8px;align-items:flex-start">
              <span style="cursor:pointer" onclick="toggleFav('${esc(v.id)}')">${v.favorita?"⭐":"☆"}</span>
              <div>
                <strong style="cursor:pointer" onclick="rh.tab='candidaturas';rh.candFilters.vaga_id='${esc(v.id)}';render()">${esc(v.titulo)}</strong>
                <div class="mono" style="font-size:11.5px;color:var(--ink-faint)">${esc(v.codigo)} · ${esc(v.filial)}</div>
                ${expired?`<div style="font-size:11.5px;color:var(--neg);font-weight:600">⚠️ Prazo de contratação expirado</div>`:""}
              </div>
            </div>
          </td>
          <td class="num" style="text-align:center;font-weight:700">${String(v.posicoes).padStart(2,"0")}</td>
          <td style="text-align:center"><button class="btn btn-sm" style="font-weight:700;color:var(--g1)" onclick="rh.tab='candidaturas';rh.candFilters.vaga_id='${esc(v.id)}';render()">👥 ${insc}</button></td>
          <td style="font-size:12px;color:var(--ink-soft)"><div>📅 Publicada: ${formatDateBR(v.publicada_em)}</div><div>🎯 Contratação: <strong>${formatDateBR(v.prazo_contratacao)}</strong></div></td>
          <td>
            <select class="inline-select" style="background:${v.status==="Em andamento"?"var(--pos-bg)":v.status==="Pausada"?"var(--warn-bg)":v.status==="Cancelada"?"var(--neg-bg)":"var(--info-bg)"};color:${v.status==="Em andamento"?"var(--pos)":v.status==="Pausada"?"var(--warn)":v.status==="Cancelada"?"var(--neg)":"var(--info)"}" onchange="changeVagaStatus('${esc(v.id)}',this.value)">
              ${statusList.map(st => `<option ${v.status===st?"selected":""}>${esc(st)}</option>`).join("")}
            </select>
          </td>
          <td><div style="display:flex;gap:5px;flex-wrap:wrap">
            <button class="btn btn-xs" onclick="openVagaModal('${esc(v.id)}')">✏️ Editar</button>
            <button class="btn btn-xs" onclick="copyPublicLink('${esc(v.id)}')" title="Copiar link do Portal do Candidato">🔗 Link</button>
          </div></td>
        </tr>`;
      }).join("") || `<tr><td colspan="6" style="text-align:center;padding:28px;color:var(--ink-faint)">Nenhuma vaga neste status. Clique em "Todas" acima para visualizar todas as vagas.</td></tr>`}</tbody>
    </table></div>
  `;
}

function copyPublicLink(id) {
  const url = `${CFG.PORTAL_CANDIDATO_URL}/?vaga=${encodeURIComponent(id)}`;
  navigator.clipboard?.writeText(url).catch(()=>{});
  showToast(`Link público copiado: ${url}`);
}
async function toggleFav(id) { await apiOperacao("toggle_favorita_vaga", { id }); await refreshData(true); }
async function changeVagaStatus(id, status) {
  await apiOperacao("alterar_status_vaga", { id, status });
  showToast(`Vaga movida para status "${status}"!`);
  await refreshData(true);
}

function openVagaModal(vagaId = null) {
  const ex = vagaId ? getVaga(vagaId) : null;
  const statusList = rh.data.status_vaga_oficiais || ["Em andamento", "Pausada", "Cancelada", "Admissão Finalizada"];
  const v = ex ? JSON.parse(JSON.stringify(ex)) : {
    id: String(12970000 + rh.data.vagas.length), codigo: `19309-${12970000 + rh.data.vagas.length}`,
    titulo: "", departamento: "0045 - Pós-Venda Serviços", filial: "Matriz Brasília (SIA)",
    cidade: "Brasília", uf: "DF", endereco: "Brasília, DF", modelo: "Presencial", tipo: "Efetivo (CLT)",
    pcd: true, status: "Em andamento", posicoes: 1, exp_min_anos: 2,
    prazo_inscricoes: "2027-02-15", prazo_contratacao: "2027-02-28",
    descricao: "Essa é uma oportunidade para fazer parte do nosso #TimeDeFeras na Maqcampo | John Deere!",
    responsabilidades: ["Executar atividades conforme padrão técnico Maqcampo | John Deere."],
    requisitos: ["Ensino Médio ou Técnico completo", "Experiência na função"],
    competencias_chave: [{ nome: "Experiência na função", peso: 50 }, { nome: "Conhecimento técnico", peso: 50 }],
    beneficios: [...rh.data.beneficios_padrao],
    etapas: ["Cadastro", "Testes", "Entrevista RH", "Entrevista Gestor", "Aguardando Retorno do Gestor", "Aprovado", "Contratação", "Finalizado"],
  };
  window._vEdit = v;
  document.getElementById("modalRoot").innerHTML = `
    <div class="modal-backdrop">
      <div class="modal modal-lg">
        <div class="modal-head"><h3>${ex?"✏️ Editar Vaga":"➕ Cadastrar Nova Vaga (Padrão Gupy)"}</h3><button class="modal-close" onclick="closeModal()">×</button></div>
        <div class="modal-body"><div class="form-grid">
          <div class="field"><label>Título *</label><input class="input" id="vgTitulo" value="${esc(v.titulo)}" placeholder="Ex: Mecânico Agrícola - Cristalina (GO)"></div>
          <div class="field"><label>Código</label><input class="input mono" id="vgCodigo" value="${esc(v.codigo)}"></div>
          <div class="field"><label>Departamento</label><input class="input" id="vgDept" value="${esc(v.departamento)}"></div>
          <div class="field"><label>Filial</label><input class="input" id="vgFilial" value="${esc(v.filial)}"></div>
          <div class="field"><label>Cidade</label><input class="input" id="vgCidade" value="${esc(v.cidade)}"></div>
          <div class="field"><label>UF</label><select class="select" id="vgUf">${["DF","GO","MG","TO","DF/GO/MG/TO"].map(u=>`<option ${v.uf===u?"selected":""}>${u}</option>`).join("")}</select></div>
          <div class="field"><label>Modelo</label><select class="select" id="vgModelo">${["Presencial","Híbrido","Remoto"].map(m=>`<option ${v.modelo===m?"selected":""}>${m}</option>`).join("")}</select></div>
          <div class="field"><label>Tipo</label><select class="select" id="vgTipo">${["Efetivo (CLT)","Temporário","Jovem Aprendiz","Estágio","Banco de Talentos"].map(t=>`<option ${v.tipo===t?"selected":""}>${t}</option>`).join("")}</select></div>
          <div class="field"><label>Posições</label><input class="input" type="number" min="1" id="vgPos" value="${v.posicoes}"></div>
          <div class="field"><label>Experiência mín. (anos)</label><input class="input" type="number" min="0" id="vgExp" value="${v.exp_min_anos}"></div>
          <div class="field"><label>Prazo Inscrições</label><input class="input" type="date" id="vgReg" value="${esc(v.prazo_inscricoes)}"></div>
          <div class="field"><label>Prazo Contratação</label><input class="input" type="date" id="vgCon" value="${esc(v.prazo_contratacao)}"></div>
          <div class="field"><label>Status da Vaga</label><select class="select" id="vgStatus">${statusList.map(s=>`<option ${v.status===s?"selected":""}>${esc(s)}</option>`).join("")}</select></div>
          <div class="field" style="padding-top:20px"><label style="display:flex;align-items:center;gap:6px;text-transform:none;font-size:13px"><input type="checkbox" id="vgPcd" ${v.pcd?"checked":""}> Elegível PcD</label></div>
          <div class="field form-full"><label>Descrição *</label><textarea class="textarea" id="vgDesc">${esc(v.descricao)}</textarea></div>
          <div class="field form-full"><label>Responsabilidades (1 por linha)</label><textarea class="textarea" id="vgResp">${esc((v.responsabilidades||[]).join("\n"))}</textarea></div>
          <div class="field form-full"><label>Requisitos (1 por linha)</label><textarea class="textarea" id="vgReq">${esc((v.requisitos||[]).join("\n"))}</textarea></div>
          <div class="field form-full"><label>Competências-Chave p/ Aderência IA (1 por linha)</label><textarea class="textarea" style="min-height:66px" id="vgComps">${esc((v.competencias_chave||[]).map(c=>c.nome).join("\n"))}</textarea></div>
          <div class="field form-full"><label>Benefícios (1 por linha)</label><textarea class="textarea" id="vgBenef">${esc((v.beneficios||[]).join("\n"))}</textarea></div>
          <div class="field form-full"><label>Etapas da Esteira (padrão Maqcampo)</label><input class="input" id="vgEtapas" value="${esc((v.etapas||[]).join(", "))}"></div>
        </div></div>
        <div class="modal-foot"><button class="btn" onclick="closeModal()">Cancelar</button><button class="btn btn-primary" onclick="saveVaga()">💾 Salvar na Base Central</button></div>
      </div>
    </div>
  `;
}

async function saveVaga() {
  const v = window._vEdit;
  v.titulo = document.getElementById("vgTitulo").value.trim();
  if (!v.titulo) { alert("Informe o título da vaga."); return; }
  v.codigo = document.getElementById("vgCodigo").value.trim();
  v.departamento = document.getElementById("vgDept").value.trim();
  v.filial = document.getElementById("vgFilial").value.trim();
  v.cidade = document.getElementById("vgCidade").value.trim();
  v.uf = document.getElementById("vgUf").value;
  v.endereco = `${v.cidade}, ${v.uf}`;
  v.modelo = document.getElementById("vgModelo").value;
  v.tipo = document.getElementById("vgTipo").value;
  v.posicoes = Number(document.getElementById("vgPos").value || 1);
  v.exp_min_anos = Number(document.getElementById("vgExp").value || 0);
  v.prazo_inscricoes = document.getElementById("vgReg").value;
  v.prazo_contratacao = document.getElementById("vgCon").value;
  v.status = document.getElementById("vgStatus").value;
  v.pcd = document.getElementById("vgPcd").checked;
  v.descricao = document.getElementById("vgDesc").value.trim();
  v.responsabilidades = document.getElementById("vgResp").value.split("\n").map(s=>s.trim()).filter(Boolean);
  v.requisitos = document.getElementById("vgReq").value.split("\n").map(s=>s.trim()).filter(Boolean);
  v.beneficios = document.getElementById("vgBenef").value.split("\n").map(s=>s.trim()).filter(Boolean);
  const cs = document.getElementById("vgComps").value.split("\n").map(s=>s.trim()).filter(Boolean);
  v.competencias_chave = cs.map(nome => ({ nome, peso: Math.round(100 / Math.max(1, cs.length)) }));
  v.etapas = document.getElementById("vgEtapas").value.split(",").map(s=>s.trim()).filter(Boolean);

  await apiOperacao("salvar_vaga", v);
  closeModal();
  showToast(`Vaga "${v.titulo}" gravada na base central! Já visível no Portal Candidato.`);
  await refreshData(true);
}

// --- 3. CANDIDATURAS & TRIAGEM (NOVA ESTEIRA OBJETIVA) ---
function getEtapasOficiais() {
  return rh.data.etapas_oficiais || [
    "Cadastro", "Testes", "Entrevista RH", "Entrevista Gestor",
    "Aguardando Retorno do Gestor", "Aprovado", "Não Aprovado", "Cancelado/Desistiu", "Contratação", "Finalizado"
  ];
}
function statusBadgeClass(st) {
  if (st === "Aprovado" || st === "Admissão Finalizada") return "b-green";
  if (st === "Reprovado") return "b-red";
  if (st === "Cancelado") return "b-gray";
  return "b-info";
}

function renderCandidaturas() {
  const f = rh.candFilters;
  const today = todayISO();
  const all = rh.data.candidaturas;
  const etapasOf = getEtapasOficiais();
  const isInactive = (c) => c.etapa === "Não Aprovado" || c.etapa === "Cancelado/Desistiu";
  const ativosAll = all.filter(c => !isInactive(c));

  const counts = {
    ativos: ativosAll.length,
    hoje: ativosAll.filter(c => c.data_inscricao === today).length,
    alta: ativosAll.filter(c => c.aderencia.level === "high").length,
    sem_parecer: ativosAll.filter(c => c.status === "Em andamento" && c.pareceres.length === 0).length,
    aprovados: ativosAll.filter(c => c.etapa === "Aprovado" || c.etapa === "Contratação" || c.etapa === "Finalizado").length,
    reprovados: all.filter(c => c.etapa === "Não Aprovado").length,
    cancelados: all.filter(c => c.etapa === "Cancelado/Desistiu").length,
  };

  let list = all.filter(c => {
    const v = getVaga(c.vaga_id);
    const q = f.q.trim().toLowerCase();
    if (q && !(c.nome.toLowerCase().includes(q) || c.cpf.includes(q) || c.cidade.toLowerCase().includes(q) || (v?.titulo||"").toLowerCase().includes(q))) return false;
    if (f.vaga_id && String(c.vaga_id) !== String(f.vaga_id)) return false;
    if (f.etapa && c.etapa !== f.etapa) return false;
    if (f.aderencia && c.aderencia.level !== f.aderencia) return false;

    if (f.quick === "reprovados") {
      if (c.etapa !== "Não Aprovado") return false;
    } else if (f.quick === "cancelados") {
      if (c.etapa !== "Cancelado/Desistiu") return false;
    } else {
      if (isInactive(c) && f.etapa !== c.etapa) return false;
      if (f.quick === "hoje" && c.data_inscricao !== today) return false;
      if (f.quick === "alta" && c.aderencia.level !== "high") return false;
      if (f.quick === "sem_parecer" && !(c.status === "Em andamento" && c.pareceres.length === 0)) return false;
      if (f.quick === "aprovados" && !(c.etapa === "Aprovado" || c.etapa === "Contratação" || c.etapa === "Finalizado")) return false;
    }
    return true;
  });

  if (f.sort === "aderencia") {
    list.sort((a,b) => b.aderencia.score - a.aderencia.score);
  } else {
    list.sort((a,b) => String(b.data_inscricao).localeCompare(String(a.data_inscricao)) || String(b.id).localeCompare(String(a.id)));
  }

  const selVaga = f.vaga_id ? getVaga(f.vaga_id) : null;
  const selCount = rh.selectedIds.size;
  const kanbanEtapas = ["Cadastro", "Testes", "Entrevista RH", "Entrevista Gestor", "Aguardando Retorno do Gestor", "Aprovado", "Contratação", "Finalizado"];

  return `
    <div class="page-head">
      <div><h2>Candidaturas &amp; Triagem</h2><p>Status atualizado automaticamente pela etapa · <strong>Não Aprovado</strong> e <strong>Cancelado/Desistiu</strong> saem da fila ativa</p></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <select class="select" style="width:auto;padding:5px 10px;font-size:12px" onchange="rh.candFilters.sort=this.value;render()">
          <option value="recentes" ${f.sort==="recentes"?"selected":""}>🕒 Mais recentes primeiro</option>
          <option value="aderencia" ${f.sort==="aderencia"?"selected":""}>✨ Maior aderência IA</option>
        </select>
        <button class="btn ${f.viewMode==="table"?"btn-primary":""} btn-sm" onclick="rh.candFilters.viewMode='table';render()">📋 Tabela</button>
        <button class="btn ${f.viewMode==="kanban"?"btn-primary":""} btn-sm" onclick="rh.candFilters.viewMode='kanban';if(!rh.candFilters.vaga_id)rh.candFilters.vaga_id=rh.data.vagas[0]?.id;render()">🗂️ Kanban</button>
      </div>
    </div>

    <div class="quick-pills">
      <button class="qpill ${f.quick==="ativos"?"active":""}" onclick="rh.candFilters.quick='ativos';rh.candFilters.etapa='';render()">📋 Ativos na esteira (${counts.ativos})</button>
      <button class="qpill ${f.quick==="hoje"?"active":""}" onclick="rh.candFilters.quick='hoje';rh.candFilters.etapa='';render()">🆕 Novos hoje (${counts.hoje})</button>
      <button class="qpill ${f.quick==="alta"?"active":""}" onclick="rh.candFilters.quick='alta';rh.candFilters.etapa='';render()">✨ Alta aderência (${counts.alta})</button>
      <button class="qpill ${f.quick==="sem_parecer"?"active":""}" onclick="rh.candFilters.quick='sem_parecer';rh.candFilters.etapa='';render()">⏳ Sem parecer (${counts.sem_parecer})</button>
      <button class="qpill ${f.quick==="aprovados"?"active":""}" onclick="rh.candFilters.quick='aprovados';rh.candFilters.etapa='';render()">✅ Aprovados / Contratação (${counts.aprovados})</button>
      <button class="qpill ${f.quick==="reprovados"?"active":""}" onclick="rh.candFilters.quick='reprovados';rh.candFilters.etapa='';render()">🙏 Não Aprovados (${counts.reprovados})</button>
      <button class="qpill ${f.quick==="cancelados"?"active":""}" onclick="rh.candFilters.quick='cancelados';rh.candFilters.etapa='';render()">🚫 Cancelado/Desistiu (${counts.cancelados})</button>
    </div>

    <div class="card" style="padding:14px;margin-bottom:14px">
      <div class="filter-grid" style="grid-template-columns:1.6fr 1.8fr 1.2fr 1fr">
        <div class="field"><label>Buscar candidato / CPF</label><input class="input" value="${esc(f.q)}" oninput="rh.candFilters.q=this.value;render()" placeholder="Nome, CPF..."></div>
        <div class="field"><label>Vaga</label><select class="select" onchange="rh.candFilters.vaga_id=this.value;render()"><option value="">Todas as vagas (${ativosAll.length} ativos)</option>${rh.data.vagas.map(v=>`<option value="${esc(v.id)}" ${f.vaga_id===v.id?"selected":""}>${esc(v.titulo)} (${getCandsByVaga(v.id).filter(c=>!isInactive(c)).length})</option>`).join("")}</select></div>
        <div class="field"><label>Etapa da Esteira</label><select class="select" onchange="rh.candFilters.etapa=this.value;render()"><option value="">Todas</option>${etapasOf.map(e=>`<option ${f.etapa===e?"selected":""}>${esc(e)}</option>`).join("")}</select></div>
        <div class="field"><label>Aderência</label><select class="select" onchange="rh.candFilters.aderencia=this.value;render()"><option value="">Todas</option><option value="high" ${f.aderencia==="high"?"selected":""}>🟢 Alta (≥75%)</option><option value="mid" ${f.aderencia==="mid"?"selected":""}>🟡 Média</option><option value="low" ${f.aderencia==="low"?"selected":""}>🔴 Baixa</option></select></div>
      </div>
    </div>

    ${selCount > 0 ? `
      <div class="bulk-bar">
        <span>✅ <strong>${selCount}</strong> candidato(s) selecionado(s)</span>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <select class="select" id="bulkEtapa" style="width:auto;padding:5px 9px;font-size:12px">
            <option value="">Mover selecionados para a etapa...</option>
            ${etapasOf.map(et => `<option value="${esc(et)}">${esc(et)}</option>`).join("")}
          </select>
          <button class="btn btn-gold btn-sm" onclick="applyBulkAction()">Aplicar em lote</button>
          <button class="btn btn-dark btn-sm" onclick="rh.selectedIds.clear();render()">Limpar</button>
        </div>
      </div>
    ` : ""}

    ${f.viewMode === "kanban" && selVaga ? `
      <div class="kanban">
        ${kanbanEtapas.map((et, idx) => {
          const cards = list.filter(c => c.etapa === et);
          const nextEt = kanbanEtapas[idx + 1];
          return `<div class="kanban-col">
            <div class="kanban-col-head"><span>${esc(et)}</span><span class="badge b-green">${cards.length}</span></div>
            ${cards.map(c => `<div class="kanban-card" onclick="openCandidateModal('${esc(c.id)}')">
              <div style="display:flex;justify-content:space-between;gap:6px;margin-bottom:5px"><strong style="font-size:13px">${esc(c.nome)}</strong><span class="score-pill score-${c.aderencia.level}" style="font-size:11px;padding:2px 7px">${c.aderencia.score}%</span></div>
              <div style="font-size:11.5px;color:var(--ink-faint);margin-bottom:8px">📍 ${esc(c.cidade)}/${esc(c.uf)} · ${c.experiencia_anos}a exp. ${c.tem_arquivo_pdf?"· 📄 PDF":""}</div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <span style="font-size:11px;color:var(--ink-soft)">💬 ${c.pareceres.length} parecer(es)</span>
                ${nextEt ? `<button class="btn btn-primary btn-xs" onclick="event.stopPropagation();quickMoveStage('${esc(c.id)}','${esc(nextEt).replace(/'/g,"\\'")}')">Avançar →</button>` : `<span class="badge b-green" style="font-size:10px">Finalizado</span>`}
              </div>
            </div>`).join("") || `<div style="font-size:12px;color:var(--ink-faint);text-align:center;padding:12px">Vazio</div>`}
          </div>`;
        }).join("")}
      </div>
    ` : `
      <div class="card table-wrap"><table>
        <thead><tr><th style="width:32px"><input type="checkbox" onchange="toggleSelectAll(this.checked, [${list.map(c=>`'${esc(c.id)}'`).join(",")}])"></th><th>Candidato</th><th>Vaga</th><th>Aderência</th><th>Etapa (status automático)</th><th>Status</th><th>Ações</th></tr></thead>
        <tbody>${list.map(c => {
          const v = getVaga(c.vaga_id);
          const fichaPdfUrl = `${CFG.LOCAL_API_BASE}/api/rh/ficha-pdf/${encodeURIComponent(c.id)}?token=${encodeURIComponent(rh.token)}`;
          return `<tr>
            <td><input type="checkbox" ${rh.selectedIds.has(c.id)?"checked":""} onchange="toggleSelectOne('${esc(c.id)}',this.checked)"></td>
            <td><div style="display:flex;align-items:center;gap:10px"><div class="avatar">${esc(initials(c.nome))}</div><div><strong style="cursor:pointer" onclick="openCandidateModal('${esc(c.id)}')">${esc(c.nome)}</strong> ${c.data_inscricao===today?'<span class="badge b-gold" style="font-size:10px;padding:1px 6px">NOVO</span>':""}<div style="font-size:11.5px;color:var(--ink-faint)"><span class="mono">${esc(c.cpf)}</span> · ${esc(c.cidade)}/${esc(c.uf)} ${c.tem_arquivo_pdf?'<span class="badge b-green" style="font-size:10px;padding:1px 6px">PDF</span>':""} · 💬 ${c.pareceres.length}</div></div></div></td>
            <td><strong>${esc(v?.titulo||"")}</strong><div style="font-size:11.5px;color:var(--ink-faint)">${esc(v?.filial||"")}</div></td>
            <td><span class="score-pill score-${c.aderencia.level}">✨ ${c.aderencia.score}%</span></td>
            <td>
              <select class="inline-select" onchange="quickMoveStage('${esc(c.id)}',this.value)">
                ${etapasOf.map(st => `<option ${st===c.etapa?"selected":""}>${esc(st)}</option>`).join("")}
              </select>
            </td>
            <td><span class="badge ${statusBadgeClass(c.status)}">${esc(c.status)}</span></td>
            <td>
              <div style="display:flex;gap:5px;flex-wrap:wrap">
                <button class="btn btn-primary btn-xs" onclick="openCandidateModal('${esc(c.id)}')">Abrir Ficha</button>
                <a class="btn btn-xs" href="${esc(fichaPdfUrl)}" target="_blank" title="Baixar Ficha do Candidato + Currículo anexado em 1 único PDF">📄 Ficha PDF</a>
              </div>
            </td>
          </tr>`;
        }).join("") || `<tr><td colspan="7" style="text-align:center;padding:28px;color:var(--ink-faint)">Nenhum candidato neste filtro.</td></tr>`}</tbody>
      </table></div>
    `}
  `;
}

function toggleSelectOne(id, checked) { if (checked) rh.selectedIds.add(id); else rh.selectedIds.delete(id); render(); }
function toggleSelectAll(checked, ids) { ids.forEach(id => checked ? rh.selectedIds.add(id) : rh.selectedIds.delete(id)); render(); }
async function quickMoveStage(cid, etapa) {
  const res = await apiOperacao("mover_etapa_candidato", { candidatura_id: cid, etapa });
  if (etapa === "Não Aprovado") {
    showToast("Candidato movido para Não Aprovado e removido da fila ativa.");
  } else if (etapa === "Aprovado" || etapa === "Contratação") {
    showToast(`Candidato em "${etapa}" — abra a ficha para iniciar a Admissão (Metadados).`);
  } else {
    showToast(`Etapa alterada para "${etapa}" (Status: ${res.status}).`);
  }
  await refreshData(true);
}
async function applyBulkAction() {
  const etapa = document.getElementById("bulkEtapa").value;
  if (!etapa) return alert("Selecione uma etapa para mover os candidatos.");
  await apiOperacao("mover_lote_candidatos", { ids: [...rh.selectedIds], etapa });
  rh.selectedIds.clear();
  showToast(`Candidatos movidos para "${etapa}"!`);
  await refreshData(true);
}

let cmState = { id: null, tab: "perfil", tplId: "", msgAssunto: "", msgBody: "", aiLoading: false, selectedEtapa: "", draftNota: 4, draftTxt: "" };
function openCandidateModal(candId, tab = "perfil") {
  const c = rh.data.candidaturas.find(x => x.id === candId);
  if (!c) return;
  const v = getVaga(c.vaga_id);
  let tpl = rh.data.templates_msg[0];
  if (c.etapa === "Não Aprovado") {
    tpl = rh.data.templates_msg.find(t => /negativo|encerramento|agradec/i.test(t.titulo + t.categoria)) || tpl;
  } else if (c.etapa === "Aprovado" || c.etapa === "Contratação") {
    tpl = rh.data.templates_msg.find(t => /aprova|proposta/i.test(t.titulo + t.categoria)) || tpl;
  }
  cmState = {
    id: candId, tab, aiLoading: false,
    tplId: tpl?.id || "",
    msgAssunto: interpolateTemplate(tpl?.assunto || "", c, v),
    msgBody: interpolateTemplate(tpl?.corpo || "", c, v),
    selectedEtapa: c.etapa,
    draftNota: 4,
    draftTxt: "",
  };
  renderCandidateModal();
}

function renderCandidateModal() {
  const c = rh.data.candidaturas.find(x => x.id === cmState.id);
  if (!c) return;
  const v = getVaga(c.vaga_id);
  const ad = c.aderencia;
  const alreadyAdm = rh.data.admissoes.find(a => a.candidatura_id === c.id);
  const fichaPdfUrl = `${CFG.LOCAL_API_BASE}/api/rh/ficha-pdf/${encodeURIComponent(c.id)}?token=${encodeURIComponent(rh.token)}`;
  const isApprovedStage = (c.etapa === "Aprovado" || c.etapa === "Contratação");

  const admissionBanner = isApprovedStage ? `
    <div class="alert alert-ok" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px">
      <div><strong>🎉 Candidato Aprovado (${esc(c.etapa)})!</strong> ${alreadyAdm ? `Já está na esteira de Admissão (${esc(alreadyAdm.etapa_admissao)}).` : "Pronto para iniciar a esteira de Admissão e integração Metadados."}</div>
      ${alreadyAdm
        ? `<button class="btn btn-primary btn-sm" onclick="closeModal();rh.tab='admissao';render()">📝 Acompanhar na Admissão →</button>`
        : `<button class="btn btn-gold btn-sm" onclick="sendAdmissao('${esc(c.id)}')">🚀 Iniciar Admissão (Metadados)</button>`}
    </div>
  ` : "";

  let body = "";
  if (cmState.tab === "perfil") {
    const ia = c.analise_ia;
    body = `
      ${admissionBanner}
      <div style="display:grid;grid-template-columns:1.1fr 1fr;gap:16px">
        <div class="card" style="padding:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
            <h4>👤 Dados &amp; Currículo</h4>
            <a class="btn btn-primary btn-xs" href="${esc(fichaPdfUrl)}" target="_blank">📄 Ficha Completa + Currículo (PDF Único)</a>
          </div>
          <div style="font-size:13px;display:grid;gap:6px;color:var(--ink-soft)">
            <div><strong>CPF:</strong> <span class="mono">${esc(c.cpf)}</span> ${c.pcd?'<span class="badge b-gold">♿ PcD</span>':""}</div>
            <div><strong>E-mail:</strong> ${esc(c.email)}</div>
            <div><strong>WhatsApp Principal:</strong> ${maskPhone(c.whatsapp)}</div>
            ${c.telefone_secundario ? `<div><strong>2º Contato / Recado:</strong> ${maskPhone(c.telefone_secundario)}</div>` : ""}
            <div><strong>Localidade:</strong> ${esc(c.cidade)}/${esc(c.uf)}</div>
            <div><strong>Escolaridade:</strong> ${esc(c.escolaridade)}</div>
            <div><strong>Experiência:</strong> ${c.experiencia_anos} ano(s) · <strong>CNH:</strong> ${esc(c.cnh)} · <strong>Pretensão:</strong> ${esc(c.pretensao)}</div>
            <div><strong>LGPD:</strong> ✅ Aceito em ${esc(c.lgpd?.aceito_em)} (Retenção até ${formatDateBR(c.lgpd?.retencao_ate)})</div>
          </div>
          <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--hair)">
            <div style="font-size:11.5px;font-weight:700;color:var(--ink-soft);margin-bottom:4px">RESUMO PROFISSIONAL</div>
            <p style="font-size:13px">${esc(c.resumo)}</p>
          </div>
        </div>
        <div class="card" style="padding:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
            <h4>🎯 Aderência aos Requisitos</h4>
            <span class="score-pill score-${ad.level}" style="font-size:15px">${ad.score}% · ${ad.label}</span>
          </div>
          <div style="display:grid;gap:7px">
            ${ad.detalhes.map(d => `<div style="display:flex;justify-content:space-between;font-size:12.5px;padding:6px 8px;background:var(--paper);border-radius:6px"><span>${esc(d.requisito)}</span><span class="badge ${d.status==="atende"?"b-green":d.status==="parcial"?"b-warn":"b-red"}">${d.status==="atende"?"✓ Atende":d.status==="parcial"?"~ Parcial":"✗ Gap"}</span></div>`).join("")}
          </div>
          <button class="btn btn-gold btn-sm" style="width:100%;margin-top:12px" onclick="runAnaliseIA('${esc(c.id)}')" ${cmState.aiLoading?"disabled":""}>${cmState.aiLoading?"Analisando com IA...":"✨ Gerar / Atualizar Análise Prévia (Claude IA)"}</button>
          ${ia ? `<div class="ai-box">
            <div style="font-weight:800;font-size:13px;margin-bottom:4px">🤖 ${esc(ia.origem || "Análise IA")}</div>
            <p style="font-size:12.5px;margin-bottom:6px">${esc(ia.resumo_executivo)}</p>
            <div style="font-size:12px;margin-bottom:4px"><strong>✅ Pontos fortes:</strong> ${(ia.pontos_fortes||[]).map(esc).join("; ")}</div>
            <div style="font-size:12px;margin-bottom:6px"><strong>⚠️ Atenção:</strong> ${(ia.gaps_atencao||[]).map(esc).join("; ")}</div>
            <div style="font-size:12px;background:#fff;padding:8px;border-radius:6px;border:1px solid var(--border)"><strong>Perguntas sugeridas:</strong><ul style="margin:4px 0 0 16px">${(ia.perguntas_entrevista||[]).map(q=>`<li>${esc(q)}</li>`).join("")}</ul></div>
          </div>` : ""}
        </div>
      </div>
    `;
  } else if (cmState.tab === "historico") {
    const etapasSel = getEtapasOficiais();
    const selEt = cmState.selectedEtapa || c.etapa;
    body = `
      ${admissionBanner}
      <div style="display:grid;grid-template-columns:1.15fr 1fr;gap:16px">
        <div class="card" style="padding:16px">
          <h4 style="margin-bottom:4px">✍️ Parecer &amp; Etapa (${esc(rh.user.nome)})</h4>
          <p style="font-size:12px;color:var(--ink-faint);margin-bottom:10px">Escolha a etapa no campo abaixo, registre seu parecer e clique em Salvar.</p>
          <div class="form-grid">
            <div class="field">
              <label>Etapa do Candidato</label>
              <select class="select" id="pEtapa" onchange="cmState.selectedEtapa=this.value;renderCandidateModal()">
                ${etapasSel.map(et => `<option value="${esc(et)}" ${selEt===et?"selected":""}>${esc(et)}</option>`).join("")}
              </select>
            </div>
            <div class="field"><label>Avaliação (Nota)</label>
              <select class="select" id="pNota" onchange="cmState.draftNota=Number(this.value)">
                <option value="5" ${cmState.draftNota===5?"selected":""}>⭐⭐⭐⭐⭐ (5 - Excelente)</option>
                <option value="4" ${cmState.draftNota===4?"selected":""}>⭐⭐⭐⭐ (4 - Bom)</option>
                <option value="3" ${cmState.draftNota===3?"selected":""}>⭐⭐⭐ (3 - Regular)</option>
                <option value="2" ${cmState.draftNota===2?"selected":""}>⭐⭐ (2 - Abaixo)</option>
                <option value="1" ${cmState.draftNota===1?"selected":""}>⭐ (1 - Não aderente)</option>
              </select>
            </div>
            <div class="field form-full"><label>Parecer / Observações</label>
              <textarea class="textarea" id="pTxt" oninput="cmState.draftTxt=this.value" placeholder="Escreva suas observações da triagem ou entrevista...">${esc(cmState.draftTxt)}</textarea>
            </div>
          </div>

          <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <button class="btn btn-primary" onclick="decidirEtapa('${esc(c.id)}','${esc(selEt)}',false)">💾 Salvar</button>
            ${selEt === "Aprovado" ? (alreadyAdm
              ? `<button class="btn btn-gold" onclick="closeModal();rh.tab='admissao';render()">📝 Acompanhar na Admissão →</button>`
              : `<button class="btn btn-gold" onclick="decidirEtapa('${esc(c.id)}','Aprovado',true)">🚀 Iniciar Admissão</button>`) : ""}
            ${selEt === "Não Aprovado"
              ? `<button class="btn btn-danger" onclick="decidirEtapa('${esc(c.id)}','Não Aprovado',false,true)">🙏 Agradecer a candidatura</button>` : ""}
          </div>

          <div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--hair)">
            <h4 style="font-size:13.5px;margin-bottom:8px">Pareceres Registrados (${c.pareceres.length})</h4>
            ${c.pareceres.map(p => `<div style="background:var(--paper);border:1px solid var(--border);border-radius:8px;padding:9px;margin-bottom:8px"><div style="display:flex;justify-content:space-between;font-size:12px"><strong>${esc(p.autor)}</strong><span>${"⭐".repeat(p.nota)} · ${esc(p.recomendacao)}</span></div><p style="font-size:12.5px;margin-top:3px">${esc(p.texto)}</p><div style="font-size:11px;color:var(--ink-faint)">${esc(p.data)}</div></div>`).join("") || `<p style="font-size:12.5px;color:var(--ink-faint)">Sem pareceres ainda.</p>`}
          </div>
        </div>
        <div class="card" style="padding:16px">
          <h4 style="margin-bottom:10px">🕒 Linha do Tempo Completa</h4>
          <div class="timeline">${c.historico.map(h => `<div class="tl-item"><div class="tl-meta"><strong>${esc(h.autor)}</strong><span>${esc(h.data)}</span></div><div style="font-size:12.5px;color:var(--ink-soft)">${esc(h.texto)}</div></div>`).join("")}</div>
        </div>
      </div>
    `;
  } else {
    body = `
      <div class="card" style="padding:16px">
        <div class="form-grid">
          <div class="field form-full"><label>Mensagem Padrão (Template)</label>
            <select class="select" onchange="selectTpl(this.value)">${rh.data.templates_msg.map(t=>`<option value="${esc(t.id)}" ${cmState.tplId===t.id?"selected":""}>[${esc(t.categoria)}] ${esc(t.titulo)}</option>`).join("")}</select>
          </div>
          <div class="field form-full"><label>Assunto (E-mail)</label><input class="input" value="${esc(cmState.msgAssunto)}" oninput="cmState.msgAssunto=this.value"></div>
          <div class="field form-full"><label>Mensagem</label><textarea class="textarea" style="min-height:135px" oninput="cmState.msgBody=this.value">${esc(cmState.msgBody)}</textarea></div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">
          <button class="btn btn-wpp" onclick="sendComm('whatsapp')">📱 Enviar WhatsApp (${maskPhone(c.whatsapp)})</button>
          <button class="btn btn-primary" onclick="sendComm('email')">✉️ Enviar E-mail (${esc(c.email)})</button>
        </div>
      </div>
    `;
  }

  document.getElementById("modalRoot").innerHTML = `
    <div class="modal-backdrop">
      <div class="modal modal-lg">
        <div class="modal-head">
          <div>
            <h3>${esc(c.nome)} · <span style="color:var(--gold)">${ad.score}%</span></h3>
            <div style="font-size:12px;color:var(--side-faint)">${esc(v?.titulo||"")} · Etapa: ${esc(c.etapa)} · Status: ${esc(c.status)}</div>
          </div>
          <div style="display:flex;align-items:center;gap:8px">
            <button class="btn btn-danger btn-sm" onclick="removerCandidatura('${esc(c.id)}','${esc(c.nome).replace(/'/g,"\\'")}')">🗑️ Remover dessa vaga</button>
            <button class="modal-close" onclick="closeModal()">×</button>
          </div>
        </div>
        <div class="modal-body">
          <div class="tabs-bar" style="align-items:center">
            <button class="tab-btn ${cmState.tab==="perfil"?"active":""}" onclick="cmState.tab='perfil';renderCandidateModal()">👤 Perfil &amp; Aderência IA</button>
            <button class="tab-btn ${cmState.tab==="historico"?"active":""}" onclick="cmState.tab='historico';renderCandidateModal()">🕒 Histórico, Pareceres &amp; Etapas (${c.pareceres.length})</button>
            <button class="tab-btn ${cmState.tab==="comunicacao"?"active":""}" onclick="cmState.tab='comunicacao';renderCandidateModal()">💬 WhatsApp / E-mail</button>
            <a class="btn btn-gold btn-sm" style="margin-left:auto" href="${esc(fichaPdfUrl)}" target="_blank">📄 Ficha PDF</a>
          </div>
          ${body}
        </div>
      </div>
    </div>
  `;
}

async function removerCandidatura(cid, nome) {
  if (!confirm(`Remover definitivamente a candidatura de "${nome}" desta vaga?\n\nIsso apagará o registro, pareceres e currículo anexado desta vaga (liberando o CPF para nova inscrição).`)) return;
  const res = await apiOperacao("remover_candidatura", { candidatura_id: cid });
  if (res.ok) {
    rh.selectedIds.delete(cid);
    closeModal();
    showToast(`Candidatura de ${nome} removida da vaga.`);
    await refreshData(true);
  } else {
    alert(res.erro || "Não foi possível remover a candidatura.");
  }
}

async function decidirEtapa(cid, novaEtapa, iniciarAdm, abrirAgradecimento = false) {
  const texto = (cmState.draftTxt || document.getElementById("pTxt")?.value || "").trim();
  const nota = Number(cmState.draftNota || document.getElementById("pNota")?.value || 4);
  if (novaEtapa === "Não Aprovado" && !abrirAgradecimento) {
    if (!confirm("Salvar candidato como Não Aprovado? Ele sairá da listagem ativa.")) return;
  }
  const res = await apiOperacao("registrar_decisao_etapa", {
    candidatura_id: cid, etapa: novaEtapa, nota, texto, iniciar_admissao: iniciarAdm,
  });
  cmState.draftTxt = "";
  await refreshData(true);

  if (iniciarAdm) {
    showToast("🎉 Admissão iniciada! Candidato movido para Contratação na esteira de Admissão (Metadados).");
    closeModal();
    rh.tab = "admissao";
    render();
    return;
  }
  if (abrirAgradecimento) {
    showToast("Candidato marcado como Não Aprovado (fora da fila ativa). Envie a mensagem de agradecimento abaixo!");
    openCandidateModal(cid, "comunicacao");
    return;
  }
  if (novaEtapa === "Não Aprovado" || novaEtapa === "Cancelado/Desistiu") {
    showToast(`Candidato marcado como ${novaEtapa} e removido da fila ativa.`);
    closeModal();
    return;
  }
  cmState.selectedEtapa = res.etapa || novaEtapa;
  showToast(`Salvo! Etapa atual: ${cmState.selectedEtapa} (Status: ${res.status}).`);
  renderCandidateModal();
}

async function runAnaliseIA(cid) {
  cmState.aiLoading = true; renderCandidateModal();
  await apiOperacao("analisar_candidato_claude", { candidatura_id: cid });
  cmState.aiLoading = false;
  await refreshData(true);
  renderCandidateModal();
  showToast("Análise prévia de aderência gravada na ficha!");
}
function selectTpl(tid) {
  const c = rh.data.candidaturas.find(x => x.id === cmState.id);
  const v = getVaga(c.vaga_id);
  const t = rh.data.templates_msg.find(x => x.id === tid);
  cmState.tplId = tid;
  cmState.msgAssunto = interpolateTemplate(t?.assunto||"", c, v);
  cmState.msgBody = interpolateTemplate(t?.corpo||"", c, v);
  renderCandidateModal();
}
async function sendComm(canal) {
  const c = rh.data.candidaturas.find(x => x.id === cmState.id);
  const body = cmState.msgBody.trim();
  if (!body) return alert("Escreva a mensagem.");
  await apiOperacao("registrar_comunicacao", { candidatura_id: c.id, canal, mensagem: body });
  if (canal === "whatsapp") window.open(`https://wa.me/55${onlyDigits(c.whatsapp)}?text=${encodeURIComponent(body)}`, "_blank");
  else window.open(`mailto:${encodeURIComponent(c.email)}?subject=${encodeURIComponent(cmState.msgAssunto)}&body=${encodeURIComponent(body)}`, "_blank");
  showToast("Comunicação registrada no histórico!");
  await refreshData(true);
  renderCandidateModal();
}
async function sendAdmissao(cid) {
  await apiOperacao("enviar_para_admissao", { candidatura_id: cid });
  closeModal(); rh.tab = "admissao";
  showToast("Candidato enviado para a esteira de Admissão (Metadados)!");
  await refreshData(true);
}

// --- 4. ADMISSÃO ---
function renderAdmissao() {
  const etapas = ["Todos", ...rh.data.etapas_admissao];
  const f = rh.admFilter;
  const filiais = [...new Set(rh.data.admissoes.map(a => a.filial))].sort();
  const list = rh.data.admissoes.filter(a => {
    const q = f.q.trim().toLowerCase();
    if (q && !(a.nome.toLowerCase().includes(q) || a.cpf.includes(q) || a.vaga_titulo.toLowerCase().includes(q))) return false;
    if (f.etapa !== "Todos" && a.etapa_admissao !== f.etapa) return false;
    if (f.filial && a.filial !== f.filial) return false;
    return true;
  });
  return `
    <div class="page-head">
      <div><h2>Gestão de Admissões</h2><p>Checklist documental e acompanhamento até <strong>Integração Metadados</strong></p></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" onclick="exportMetadadosCSV()">📤 Layout Metadados (CSV)</button><button class="btn" onclick="exportExcel('admissoes')">📥 Excel</button><button class="btn btn-gold" onclick="openNewAdm()">+ Inserir pré-colaborador</button></div>
    </div>
    <div class="stage-tabs">${etapas.map(et => { const n = et==="Todos"?rh.data.admissoes.length:rh.data.admissoes.filter(a=>a.etapa_admissao===et).length; return `<button class="stage-tab ${f.etapa===et?"active":""}" onclick="rh.admFilter.etapa='${esc(et)}';render()">${esc(et)} (${n})</button>`; }).join("")}</div>
    <div class="card" style="padding:14px;margin-bottom:16px"><div class="filter-grid" style="grid-template-columns:2fr 1fr"><div class="field"><label>Buscar por CPF, nome ou vaga</label><input class="input" value="${esc(f.q)}" oninput="rh.admFilter.q=this.value;render()"></div><div class="field"><label>Filial</label><select class="select" onchange="rh.admFilter.filial=this.value;render()"><option value="">Todas</option>${filiais.map(fl=>`<option ${f.filial===fl?"selected":""}>${esc(fl)}</option>`).join("")}</select></div></div></div>
    <div class="card table-wrap"><table>
      <thead><tr><th>Pré-colaborador</th><th>Etapa</th><th>Checklist</th><th>Vaga</th><th>Data Admissão</th><th>Ação</th></tr></thead>
      <tbody>${list.map(a => { const vals = Object.values(a.docs||{}); const done = vals.filter(Boolean).length; const pct = vals.length?Math.round((done/vals.length)*100):0; return `<tr>
        <td><div style="display:flex;align-items:center;gap:10px"><div class="avatar">${esc(initials(a.nome))}</div><div><strong>${esc(a.nome)}</strong><div class="mono" style="font-size:11.5px;color:var(--ink-faint)">${esc(a.cpf)} · ${esc(a.filial)}</div></div></div></td>
        <td><span class="badge ${a.etapa_admissao==="Admissão concluída"?"b-green":"b-gold"}">${esc(a.etapa_admissao)}</span></td>
        <td style="min-width:120px"><div style="font-size:11.5px;margin-bottom:3px">${done}/${vals.length} (${pct}%)</div><div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div></td>
        <td>[${esc(a.vaga_codigo)}] ${esc(a.vaga_titulo)}</td>
        <td>${formatDateBR(a.data_admissao)}</td>
        <td><button class="btn btn-primary btn-xs" onclick="openAdmModal('${esc(a.id)}')">Gerenciar</button></td>
      </tr>`; }).join("")}</tbody>
    </table></div>
  `;
}

function openAdmModal(id) {
  const a = rh.data.admissoes.find(x => x.id === id);
  const labels = { rg_cpf: "RG / CPF", ctps: "CTPS Digital", residencia: "Comprovante de Residência", aso: "ASO Admissional", bancarios: "Dados Bancários", beneficios: "Termo Benefícios (Alelo/Bradesco)", contrato: "Contrato Assinado" };
  document.getElementById("modalRoot").innerHTML = `<div class="modal-backdrop"><div class="modal modal-sm"><div class="modal-head"><h3>📝 ${esc(a.nome)}</h3><button class="modal-close" onclick="closeModal()">×</button></div><div class="modal-body">
    <div class="form-grid" style="margin-bottom:12px">
      <div class="field"><label>Etapa</label><select class="select" id="aEt">${rh.data.etapas_admissao.map(et=>`<option ${a.etapa_admissao===et?"selected":""}>${esc(et)}</option>`).join("")}</select></div>
      <div class="field"><label>Data Admissão</label><input class="input" type="date" id="aDt" value="${esc(a.data_admissao)}"></div>
    </div>
    <div style="font-size:12px;font-weight:700;color:var(--ink-soft);margin-bottom:6px">CHECKLIST &amp; ANEXO PRIVADO DE DOCUMENTOS (DP):</div>
    ${Object.entries(labels).map(([k,l])=>`
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px;background:var(--paper);border:1px solid var(--border);border-radius:6px;margin-bottom:6px">
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:13px"><input type="checkbox" id="ad_${k}" ${a.docs[k]?"checked":""}> ${esc(l)}</label>
        <label class="btn btn-xs" style="cursor:pointer;margin:0">📎 Anexar<input type="file" accept=".pdf,.jpg,.jpeg,.png" style="display:none" onchange="uploadAdmDoc('${esc(a.id)}','${k}',this.files[0])"></label>
      </div>
    `).join("")}
  </div><div class="modal-foot"><button class="btn" onclick="closeModal()">Fechar</button><button class="btn btn-primary" onclick="saveAdm('${esc(a.id)}')">💾 Salvar</button></div></div></div>`;
}
async function uploadAdmDoc(admId, docKey, file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    await apiOperacao("anexar_doc_admissao", { admissao_id: admId, doc_key: docKey, arquivo_nome: file.name, arquivo_base64: reader.result });
    showToast(`Documento "${file.name}" salvo no cofre privado DP!`);
    await refreshData(true);
    openAdmModal(admId);
  };
  reader.readAsDataURL(file);
}
function exportMetadadosCSV() {
  const cols = ["COD_EMPRESA","FILIAL","CPF","NOME_COLABORADOR","CODIGO_VAGA","CARGO","DATA_ADMISSAO","ETAPA_ADMISSAO","DOCS_COMPLETOS"];
  const rows = rh.data.admissoes.map(a => {
    const vals = Object.values(a.docs || {});
    const ok = vals.length && vals.every(Boolean) ? "SIM" : "NAO";
    return ["MAQCAMPO", a.filial, onlyDigits(a.cpf), a.nome, a.vaga_codigo, a.vaga_titulo, a.data_admissao, a.etapa_admissao, ok];
  });
  const csv = [cols, ...rows].map(r=>r.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(";")).join("\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\uFEFF"+csv], {type:"text/csv"})); a.download = `Maqcampo_Layout_Metadados_${todayISO()}.csv`; a.click();
  showToast("Layout CSV para Metadados exportado!");
}
async function saveAdm(id) {
  const a = rh.data.admissoes.find(x => x.id === id);
  const et = document.getElementById("aEt").value;
  if (et === "Cancelado/Desistiu") {
    if (!confirm(`Confirmar "${a.nome}" como Cancelado/Desistiu?\n\nEle será removido da Gestão de Admissões e marcado como Cancelado/Desistiu no histórico.`)) return;
  }
  const docs = {}; Object.keys(a.docs).forEach(k => { docs[k] = !!document.getElementById("ad_"+k)?.checked; });
  const res = await apiOperacao("atualizar_admissao", { id, etapa_admissao: et, data_admissao: document.getElementById("aDt").value, docs });
  closeModal();
  showToast(res.removido_admissao ? "Pré-colaborador removido da esteira de Admissão (Cancelado/Desistiu)." : "Admissão atualizada!");
  await refreshData(true);
}
function openNewAdm() {
  document.getElementById("modalRoot").innerHTML = `<div class="modal-backdrop"><div class="modal modal-sm"><div class="modal-head"><h3>+ Inserir Pré-colaborador</h3><button class="modal-close" onclick="closeModal()">×</button></div><div class="modal-body"><div class="form-grid">
    <div class="field form-full"><label>Nome *</label><input class="input" id="naNome"></div>
    <div class="field"><label>CPF *</label><input class="input mono" id="naCpf" oninput="this.value=maskCPF(this.value)"></div>
    <div class="field"><label>Data Admissão</label><input class="input" type="date" id="naDt" value="${todayISO()}"></div>
    <div class="field form-full"><label>Vaga</label><select class="select" id="naVaga">${rh.data.vagas.map(v=>`<option value="${esc(v.id)}">[${esc(v.codigo)}] ${esc(v.titulo)}</option>`).join("")}</select></div>
  </div></div><div class="modal-foot"><button class="btn" onclick="closeModal()">Cancelar</button><button class="btn btn-primary" onclick="saveNewAdm()">Cadastrar</button></div></div></div>`;
}
async function saveNewAdm() {
  const nome = document.getElementById("naNome").value.trim(), cpf = document.getElementById("naCpf").value.trim();
  if (!nome || onlyDigits(cpf).length !== 11) return alert("Informe nome e CPF completo.");
  await apiOperacao("criar_admissao", { nome, cpf, data_admissao: document.getElementById("naDt").value, vaga_id: document.getElementById("naVaga").value });
  closeModal(); showToast("Pré-colaborador cadastrado!"); await refreshData(true);
}

// --- 5. TEMPLATES ---
function renderTemplates() {
  return `
    <div class="page-head"><div><h2>Mensagens Padrão</h2><p>Variáveis: <code>{{nome}}</code>, <code>{{vaga}}</code>, <code>{{filial}}</code>, <code>{{etapa}}</code>, <code>{{recrutador}}</code></p></div><button class="btn btn-primary" onclick="openTplModal()">+ Novo Modelo</button></div>
    <div class="jobs-grid">${rh.data.templates_msg.map(t => `<div class="card" style="padding:16px;display:flex;flex-direction:column;gap:8px">
      <div><span class="badge b-gold">${esc(t.categoria)}</span> <span class="badge b-green">${esc(t.canal)}</span><h4 style="margin-top:6px">${esc(t.titulo)}</h4></div>
      <div style="background:var(--paper);border:1px solid var(--border);border-radius:6px;padding:10px;font-size:12.5px;white-space:pre-line;flex:1">${esc(t.corpo)}</div>
      <div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn btn-xs" onclick="openTplModal('${esc(t.id)}')">✏️ Editar</button><button class="btn btn-danger btn-xs" onclick="delTpl('${esc(t.id)}')">🗑️</button></div>
    </div>`).join("")}</div>
  `;
}
function openTplModal(tid = null) {
  const t = tid ? rh.data.templates_msg.find(x => x.id === tid) : { id: "", titulo: "", canal: "Ambos", categoria: "Entrevista", assunto: "Maqcampo — {{vaga}}", corpo: "Olá, {{nome}}!\n\n" };
  window._tId = t.id;
  document.getElementById("modalRoot").innerHTML = `<div class="modal-backdrop"><div class="modal modal-sm"><div class="modal-head"><h3>${tid?"✏️ Editar Modelo":"➕ Novo Modelo"}</h3><button class="modal-close" onclick="closeModal()">×</button></div><div class="modal-body"><div class="form-grid">
    <div class="field form-full"><label>Título *</label><input class="input" id="tTit" value="${esc(t.titulo)}"></div>
    <div class="field"><label>Canal</label><select class="select" id="tCan">${["Ambos","WhatsApp","E-mail"].map(c=>`<option ${t.canal===c?"selected":""}>${c}</option>`).join("")}</select></div>
    <div class="field"><label>Categoria</label><select class="select" id="tCat">${["Entrevista","Aprovação","Encerramento","Admissão"].map(c=>`<option ${t.categoria===c?"selected":""}>${c}</option>`).join("")}</select></div>
    <div class="field form-full"><label>Assunto</label><input class="input" id="tAss" value="${esc(t.assunto)}"></div>
    <div class="field form-full"><label>Mensagem *</label><textarea class="textarea" style="min-height:130px" id="tCor">${esc(t.corpo)}</textarea></div>
  </div></div><div class="modal-foot"><button class="btn" onclick="closeModal()">Cancelar</button><button class="btn btn-primary" onclick="saveTpl()">💾 Salvar</button></div></div></div>`;
}
async function saveTpl() {
  const titulo = document.getElementById("tTit").value.trim(), corpo = document.getElementById("tCor").value.trim();
  if (!titulo || !corpo) return alert("Preencha título e mensagem.");
  await apiOperacao("salvar_template", { id: window._tId, titulo, canal: document.getElementById("tCan").value, categoria: document.getElementById("tCat").value, assunto: document.getElementById("tAss").value, corpo });
  closeModal(); showToast("Template salvo na base central!"); await refreshData(true);
}
async function delTpl(id) { if (!confirm("Excluir modelo?")) return; await apiOperacao("excluir_template", { id }); await refreshData(true); }

// --- 6. RELATÓRIOS & LGPD ---
function getReportDS(key) {
  if (key === "vagas") return { title: "Relatório de Vagas — Maqcampo", cols: ["Código","Vaga","Filial","Tipo","Posições","Inscrições","Publicada","Prazo","Status"], rows: rh.data.vagas.map(v=>[v.codigo,v.titulo,v.filial,v.tipo,v.posicoes,getCandsByVaga(v.id).length,formatDateBR(v.publicada_em),formatDateBR(v.prazo_contratacao),v.status]) };
  if (key === "candidaturas") return { title: "Relatório de Candidaturas & Candidatos — Maqcampo", cols: ["Protocolo","Nome","CPF","WhatsApp","E-mail","Cidade/UF","Vaga","Etapa","Aderência","Status","Pareceres","Data","LGPD"], rows: rh.data.candidaturas.map(c=>{ const v=getVaga(c.vaga_id); return [c.id,c.nome,c.cpf,maskPhone(c.whatsapp),c.email,`${c.cidade}/${c.uf}`,v?.titulo||"",c.etapa,`${c.aderencia.score}%`,c.status,c.pareceres.length,formatDateBR(c.data_inscricao),c.lgpd?.aceito_em||""]; }) };
  if (key === "etapas") { const m={}; rh.data.candidaturas.forEach(c=>m[c.etapa]=(m[c.etapa]||0)+1); const tot=Math.max(1,rh.data.candidaturas.length); return { title: "Relatório de Etapas & Funil", cols: ["Etapa","Candidatos","%"], rows: Object.entries(m).sort((a,b)=>b[1]-a[1]).map(([k,n])=>[k,n,`${Math.round((n/tot)*100)}%`]) }; }
  if (key === "admissoes") return { title: "Relatório de Admissões (Metadados)", cols: ["ID","Nome","CPF","Vaga","Filial","Etapa","Data"], rows: rh.data.admissoes.map(a=>[a.id,a.nome,a.cpf,`[${a.vaga_codigo}] ${a.vaga_titulo}`,a.filial,a.etapa_admissao,formatDateBR(a.data_admissao)]) };
  return { title: "Relatório de Governança & Exclusões LGPD", cols: ["ID","Titular","CPF","Solicitado em","Status","Responsável"], rows: rh.data.lgpd_exclusoes.map(e=>[e.id,e.nome,e.cpf_mask,formatDateBR(e.data_solicitacao),e.status,e.responsavel]) };
}
function renderRelatorios() {
  const cards = [
    { key: "candidaturas", icon: "🤝", title: "Candidaturas & Candidatos", desc: "Dados completos, CPF, aderência, etapa e pareceres." },
    { key: "vagas", icon: "💼", title: "Vagas & Prazos", desc: "Posições, SLAs e volume de inscritos." },
    { key: "etapas", icon: "🧭", title: "Etapas & Funil", desc: "Distribuição e conversão por etapa." },
    { key: "admissoes", icon: "📝", title: "Admissões (Metadados)", desc: "Pré-colaboradores e status documental." },
    { key: "lgpd", icon: "🔒", title: "Exclusões & LGPD", desc: "Auditoria de solicitações Art. 18." },
  ];
  const ds = getReportDS(rh.selectedReport);
  return `
    <div class="page-head">
      <div><h2>Relatórios &amp; LGPD</h2><p>Emissão em Excel, CSV ou PDF formatado com a marca Maqcampo</p></div>
      <div style="display:flex;gap:8px" class="no-print"><button class="btn btn-primary" onclick="exportExcel('${rh.selectedReport}')">📊 Excel (.xlsx)</button><button class="btn" onclick="exportCSV('${rh.selectedReport}')">📄 CSV</button><button class="btn btn-gold" onclick="window.print()">🖨️ PDF / Imprimir</button></div>
    </div>
    <div class="reports-grid no-print">${cards.map(c=>`<div class="report-card ${rh.selectedReport===c.key?"active":""}" onclick="rh.selectedReport='${c.key}';render()"><h4>${c.icon} ${esc(c.title)}</h4><p style="font-size:12.5px;color:var(--ink-soft)">${esc(c.desc)}</p></div>`).join("")}</div>
    <div class="card" style="padding:18px">
      <div style="display:flex;align-items:center;gap:12px;border-bottom:2px solid var(--g1);padding-bottom:10px;margin-bottom:14px">
        <img src="assets/logo-preta.png" alt="Maqcampo" style="height:26px">
        <div><h3 style="font-size:15px">${esc(ds.title)}</h3><div style="font-size:11.5px;color:var(--ink-faint)">Emitido em ${formatDateBR(todayISO())} por ${esc(rh.user.nome)} · ${ds.rows.length} registro(s)</div></div>
      </div>
      <div class="table-wrap"><table><thead><tr>${ds.cols.map(c=>`<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${ds.rows.map(r=>`<tr>${r.map(v=>`<td style="font-size:12.5px">${esc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
    </div>
  `;
}
function exportExcel(key) {
  const ds = getReportDS(key);
  if (typeof XLSX === "undefined") return exportCSV(key);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([ds.cols, ...ds.rows]), key.slice(0,31));
  XLSX.writeFile(wb, `Maqcampo_RH_${key}_${todayISO()}.xlsx`);
  showToast("Excel exportado!");
}
function exportCSV(key) {
  const ds = getReportDS(key);
  const csv = [ds.cols, ...ds.rows].map(r=>r.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(";")).join("\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\uFEFF"+csv], {type:"text/csv"})); a.download = `Maqcampo_RH_${key}_${todayISO()}.csv`; a.click();
}

// --- 7. MIGRAÇÃO BASE GUPY (.XLSX / .CSV) ---
function renderMigracaoGupy() {
  const g = rh.gupyImport;
  const totalRows = g.rows.length;
  const infraAlert = totalRows > 4000
    ? `<div class="alert alert-warn">⚠️ <strong>Volume alto detectado (${totalRows} linhas):</strong> Acima de 4.000 registros recomenda-se usar <strong>Banco SQL (PostgreSQL/Azure SQL)</strong> em vez de SharePoint Lists, ou manter apenas últimos 24 meses na base ativa.</div>`
    : (totalRows > 0 ? `<div class="alert alert-ok">✅ <strong>Volume compatível (${totalRows} linhas):</strong> Cabe com folga tanto em SharePoint Lists quanto em Banco SQL.</div>` : "");

  return `
    <div class="page-head">
      <div><h2>📥 Migração da Base Gupy</h2><p>Importe os relatórios exportados da Gupy (.xlsx ou .csv) com diagnóstico automático, trava 1 CPF/vaga e filtro LGPD</p></div>
      <button class="btn btn-gold btn-sm" onclick="downloadGupySample()">📄 Baixar Planilha Modelo Gupy (Teste)</button>
    </div>

    <div class="card" style="padding:18px;margin-bottom:16px">
      <div class="form-grid" style="margin-bottom:14px">
        <div class="field">
          <label>1. Qual relatório da Gupy você está importando?</label>
          <select class="select" onchange="rh.gupyImport.tipo=this.value;rh.gupyImport.result=null;render()">
            <option value="candidaturas" ${g.tipo==="candidaturas"?"selected":""}>🤝 Relatório de Candidaturas / Candidatos</option>
            <option value="vagas" ${g.tipo==="vagas"?"selected":""}>💼 Relatório de Vagas</option>
            <option value="admissoes" ${g.tipo==="admissoes"?"selected":""}>📝 Relatório de Admissões (Pré-colaboradores)</option>
            <option value="lgpd_exclusoes" ${g.tipo==="lgpd_exclusoes"?"selected":""}>🔒 Relatório de Exclusões de Contas (LGPD)</option>
          </select>
        </div>
        <div class="field" style="display:flex;align-items:flex-end;padding-bottom:6px">
          <label style="display:flex;align-items:center;gap:8px;text-transform:none;font-size:13px;cursor:pointer">
            <input type="checkbox" ${g.ignorar24m?"checked":""} onchange="rh.gupyImport.ignorar24m=this.checked;render()">
            🔒 Proteção LGPD: ignorar candidaturas com mais de 24 meses
          </label>
        </div>
      </div>

      <div class="dropzone" onclick="document.getElementById('gupyFileInp').click()">
        <input type="file" id="gupyFileInp" accept=".xlsx,.xls,.csv" style="display:none" onchange="readGupyFile(this.files[0])">
        <div style="font-size:32px;margin-bottom:6px">📊</div>
        <strong>${g.filename ? `Arquivo carregado: ${esc(g.filename)} (${totalRows} linhas)` : "Clique para selecionar o arquivo .xlsx ou .csv exportado da Gupy"}</strong>
        <div style="font-size:12px;color:var(--ink-faint);margin-top:4px">O sistema reconhece automaticamente colunas da Gupy (CPF, Nome, E-mail, Telefone, Código da Vaga, Etapa, Status, Data)</div>
      </div>

      ${infraAlert}

      ${g.result ? `
        <div class="alert alert-ok" style="margin-top:12px">
          ✅ <strong>Importação concluída (${esc(g.result.tipo)}):</strong>
          ${g.result.importados} inserido(s) · ${g.result.duplicados} duplicado(s) bloqueado(s) · ${g.result.ignorados_lgpd} descartado(s) pela regra LGPD 24m · ${g.result.erros} linha(s) incompleta(s).
        </div>
      ` : ""}

      ${totalRows > 0 ? `
        <div style="margin-top:14px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:8px">
            <strong>Prévia das primeiras 5 linhas do arquivo:</strong>
            <button class="btn btn-primary" onclick="runGupyImport()" ${g.importing?"disabled":""}>${g.importing?"Importando...":`📥 Importar ${totalRows} registro(s) para a Base Maqcampo`}</button>
          </div>
          <div class="table-wrap"><table>
            <thead><tr>${Object.keys(g.rows[0]).slice(0,8).map(k=>`<th>${esc(k)}</th>`).join("")}</tr></thead>
            <tbody>${g.rows.slice(0,5).map(r=>`<tr>${Object.keys(g.rows[0]).slice(0,8).map(k=>`<td style="font-size:12px">${esc(r[k])}</td>`).join("")}</tr>`).join("")}</tbody>
          </table></div>
        </div>
      ` : ""}
    </div>
  `;
}

function readGupyFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const wb = XLSX.read(e.target.result, { type: "array" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(ws, { defval: "" });
      rh.gupyImport.filename = file.name;
      rh.gupyImport.rows = rows;
      rh.gupyImport.result = null;
      showToast(`Planilha lida: ${rows.length} linha(s) pronta(s) para diagnóstico.`);
      render();
    } catch (err) {
      alert("Não foi possível ler a planilha. Verifique se é um .xlsx ou .csv válido.");
    }
  };
  reader.readAsArrayBuffer(file);
}

async function runGupyImport() {
  const g = rh.gupyImport;
  if (!g.rows.length) return;
  g.importing = true; render();
  try {
    const res = await apiOperacao("importar_base_gupy", { tipo: g.tipo, linhas: g.rows, ignorar_mais_24_meses: g.ignorar24m });
    g.result = res;
    showToast(`Migração Gupy: ${res.importados} registro(s) importado(s)!`);
    await refreshData(true);
  } finally {
    g.importing = false; render();
  }
}

function downloadGupySample() {
  const cols = ["Código da vaga","Nome da vaga","Nome","CPF","E-mail","WhatsApp","Cidade","Estado","Escolaridade","Etapa","Status","Data de inscrição"];
  const rows = [
    ["19309-12781276","Assistente de Pátio - Brasília/CD","Carlos Alberto Migração","390.533.447-05","carlos.migracao@email.com","61998776655","Brasília","DF","Ensino Médio Completo","Entrevista com o RH","Em andamento","2026-11-28"],
    ["19309-12743917","Consultor Técnico - Cristalina (GO)","Roberto Antigo 2022 (LGPD)","714.287.938-60","roberto.antigo@email.com","61991112222","Cristalina","GO","Técnico em Mecânica","Cadastro","Em andamento","2022-05-10"],
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([cols, ...rows]), "Gupy_Candidaturas");
  XLSX.writeFile(wb, "Modelo_Exportacao_Gupy_Teste.xlsx");
  showToast("Planilha modelo Gupy baixada (1 registro recente + 1 antigo >24m p/ testar LGPD)!");
}

// --- 8. EQUIPE & SETUP DA EMPRESA ---
function renderSetupEquipe() {
  return `
    <div class="page-head">
      <div><h2>⚙️ Setup da Empresa &amp; Equipe RH</h2><p>Controle de acessos do departamento (padrão Setup Gupy) e parâmetros de integração</p></div>
      <button class="btn btn-primary" onclick="openUserModal()">+ Adicionar Usuário RH / Gestor</button>
    </div>

    <div class="dash-grid">
      <div class="card panel">
        <h3>👥 Usuários com Acesso ao Portal RH (${rh.data.equipe_rh.length})</h3>
        <div class="table-wrap"><table>
          <thead><tr><th>Colaborador</th><th>E-mail</th><th>Perfil</th><th>Ação</th></tr></thead>
          <tbody>${rh.data.equipe_rh.map(u => `<tr>
            <td><div style="display:flex;align-items:center;gap:8px"><div class="avatar">${esc(u.iniciais)}</div><strong>${esc(u.nome)}</strong></div></td>
            <td class="mono" style="font-size:12px">${esc(u.email)}</td>
            <td><span class="badge b-green">${esc(u.perfil)}</span></td>
            <td>${u.email===rh.user.email?'<span class="badge b-gray">Você</span>':`<button class="btn btn-danger btn-xs" onclick="delRhUser('${esc(u.email)}')">Remover</button>`}</td>
          </tr>`).join("")}</tbody>
        </table></div>
      </div>

      <div class="card panel">
        <h3>🔗 Integração Site Maqcampo &amp; Infraestrutura</h3>
        <div style="display:grid;gap:10px;font-size:13px;color:var(--ink-soft)">
          <div style="padding:10px;background:var(--paper);border-radius:8px">
            <strong>Modo Atual da Base:</strong> <span class="badge b-green">${esc(CFG.MODO)}</span><br>
            <span style="font-size:12px">Endpoint ativo: <code class="mono">${esc(CFG.MODO==="local_api"?CFG.LOCAL_API_BASE:CFG.POWER_AUTOMATE.URL_OPERACOES_RH)}</code></span>
          </div>
          <div style="padding:10px;background:var(--paper);border-radius:8px">
            <strong>Link "Trabalhe Conosco" (Portal Candidato):</strong><br>
            <code class="mono">${esc(CFG.PORTAL_CANDIDATO_URL)}</code>
            <div style="margin-top:6px"><button class="btn btn-xs" onclick="navigator.clipboard?.writeText('${esc(CFG.PORTAL_CANDIDATO_URL)}');showToast('URL copiada!')">📋 Copiar URL do Portal</button></div>
          </div>
          <div style="padding:10px;background:var(--g9);border:1px solid var(--g7);border-radius:8px">
            <strong>🔒 Governança LGPD &amp; Backup da Base:</strong><br>
            Retenção automática configurada: <strong>24 meses</strong> · Canal DPO: <strong>lgpd@maqcampo.com.br</strong> · Trava de banco ativa: <strong>1 CPF por vaga</strong>.
            <div style="margin-top:8px">
              <a class="btn btn-primary btn-xs" href="${esc(CFG.LOCAL_API_BASE)}/api/rh/backup-zip?token=${encodeURIComponent(rh.token)}" target="_blank">📦 Baixar Backup Completo (Banco + PDFs .zip)</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function openUserModal() {
  document.getElementById("modalRoot").innerHTML = `<div class="modal-backdrop"><div class="modal modal-sm"><div class="modal-head"><h3>+ Novo Usuário do Departamento</h3><button class="modal-close" onclick="closeModal()">×</button></div><div class="modal-body"><div class="form-grid">
    <div class="field form-full"><label>Nome Completo *</label><input class="input" id="uNome" placeholder="Ex: Maria Clara (RH)"></div>
    <div class="field form-full"><label>E-mail Corporativo *</label><input class="input" id="uEmail" placeholder="maria.clara@maqcampo.com.br"></div>
    <div class="field"><label>Perfil de Acesso</label><select class="select" id="uPerf"><option>Analista de R&amp;S</option><option>Business Partner RH</option><option>Departamento Pessoal (Metadados)</option><option>Gestor Requisitante</option><option>Admin RH</option></select></div>
    <div class="field"><label>Senha Inicial</label><input class="input" id="uSen" value="maqcampo2026"></div>
  </div></div><div class="modal-foot"><button class="btn" onclick="closeModal()">Cancelar</button><button class="btn btn-primary" onclick="saveRhUser()">💾 Cadastrar Acesso</button></div></div></div>`;
}
async function saveRhUser() {
  const nome = document.getElementById("uNome").value.trim(), email = document.getElementById("uEmail").value.trim();
  if (!nome || !email.includes("@")) return alert("Informe nome e e-mail corporativo válido.");
  await apiOperacao("salvar_usuario_rh", { nome, email, perfil: document.getElementById("uPerf").value, senha: document.getElementById("uSen").value });
  closeModal(); showToast(`Usuário ${nome} adicionado à equipe RH!`); await refreshData(true);
}
async function delRhUser(email) {
  if (!confirm(`Remover acesso de ${email}?`)) return;
  await apiOperacao("excluir_usuario_rh", { email });
  showToast("Usuário removido."); await refreshData(true);
}

function closeModal() { document.getElementById("modalRoot").innerHTML = ""; }

async function loadLoginUsers() {
  try {
    const r = await fetch(`${CFG.LOCAL_API_BASE}/api/rh/usuarios-login`);
    const d = await r.json();
    if (d.ok && d.usuarios) { rh.loginUsers = d.usuarios; if (!rh.token) render(); }
  } catch (e) {}
}

restoreSession();
loadLoginUsers();
if (rh.token) refreshData(); else render();
