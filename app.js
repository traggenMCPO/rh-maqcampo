const CFG = window.MAQCAMPO_RH_CONFIG;
const SESSION_KEY = "maqcampo_rh_session_v1";

const rh = {
  token: "",
  user: null,
  loading: false,
  loginErr: "",
  data: null,
  tab: "dashboard",
  vagaFilters: { q: "", unidade: "", status: "Em andamento", uf: "", sort: "recentes" },
  candFilters: { q: "", vaga_id: "", etapa: "", aderencia: "", quick: "ativos", sort: "recentes", viewMode: "table" },
  selectedIds: new Set(),
  admFilter: { q: "", etapa: "Todos", filial: "" },
  selectedReport: "candidaturas",
  lastCandCount: null,
  lastSyncTime: "",
  loginUsers: [],
  gupyImport: { tipo: "candidaturas", filename: "", rows: [], ignorar24m: true, importing: false, result: null },
};

// ===== ICONES SVG LINEARES (PADRAO SAAS CORPORATIVO, ZERO EMOJIS) =====
const IC = {
  dashboard: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>`,
  briefcase: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>`,
  users: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  clipboard: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/></svg>`,
  message: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
  barChart: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`,
  upload: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`,
  settings: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  fileText: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
  clock: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  plus: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  refresh: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`,
  external: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`,
  edit: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
  trash: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>`,
  link: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
  download: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  printer: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>`,
  shield: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  star: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  starFill: `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  chevronRight: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`,
  close: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  sparkles: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z"/></svg>`,
  mail: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>`,
  phone: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
  user: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
  columns: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="5" height="18" rx="1"/><rect x="10" y="3" width="5" height="12" rx="1"/><rect x="17" y="3" width="4" height="15" rx="1"/></svg>`,
  table: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="9" x2="9" y2="21"/></svg>`,
  paperclip: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>`,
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
function getEtapasOficiais() {
  return rh.data.etapas_oficiais || [
    "Cadastro", "Testes", "Entrevista RH", "Entrevista Gestor",
    "Aguardando Retorno do Gestor", "Aprovado", "Não Aprovado", "Cancelado/Desistiu", "Contratação", "Finalizado"
  ];
}
function getUnidadesNegocio() {
  return rh.data?.unidades_negocio || ["Máquinas", "Irrigação", "Fazendas"];
}
function unitBadgeClass(u) {
  if (u === "Irrigação") return "b-unit-irrigacao";
  if (u === "Fazendas") return "b-unit-fazendas";
  return "b-unit-maquinas";
}
function statusBadgeClass(st) {
  if (st === "Aprovado" || st === "Admissão Finalizada") return "b-green";
  if (st === "Reprovado") return "b-red";
  if (st === "Cancelado") return "b-gray";
  return "b-info";
}

// ===== API =====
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
  const r = await fetch(`${CFG.LOCAL_API_BASE}/api/rh/bootstrap`, { headers: { "X-RH-Token": rh.token } });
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
    method: "POST", headers: { "Content-Type": "application/json", "X-RH-Token": rh.token },
    body: JSON.stringify({ acao, payload }),
  });
  if (r.status === 401) { logout(); throw new Error("Sessão expirada"); }
  return r.json();
}

// ===== AUTH & SYNC =====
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
    rh.token = data.token; rh.user = data.usuario;
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ token: rh.token, user: rh.user }));
    await refreshData();
  } catch (err) {
    rh.loginErr = "Não foi possível conectar ao servidor central. Aguarde alguns segundos e tente novamente.";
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
      showToast(`${newCount - prevCount} nova(s) candidatura(s) recebida(s).`);
    }
  } catch (e) {
    if (!silent) showToast("Erro ao sincronizar com a base central.");
  } finally {
    rh.loading = false; render();
  }
}
function isModalOpen() { return !!document.getElementById("modalRoot")?.innerHTML.trim(); }
window.addEventListener("focus", () => { if (rh.token && !isModalOpen()) refreshData(true); });
document.addEventListener("visibilitychange", () => { if (!document.hidden && rh.token && !isModalOpen()) refreshData(true); });
setInterval(() => { if (!document.hidden && rh.token && !isModalOpen()) refreshData(true); }, 10000);

// ===== MAIN RENDER =====
function render() {
  const root = document.getElementById("appRoot");
  if (!rh.token || !rh.user) { root.innerHTML = renderLogin(); return; }
  if (rh.loading || !rh.data) { root.innerHTML = `<div style="padding:56px;text-align:center;color:var(--ink-2)">Carregando dados da base central...</div>`; return; }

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

  const isRS = ["dashboard","vagas","candidaturas","templates"].includes(rh.tab);

  root.innerHTML = `
    <header class="topbar no-print">
      <div class="top-left">
        <div class="brand" onclick="rh.tab='dashboard';render()">
          <img src="logo-maqcampo-verde.png" alt="Grupo Maqcampo">
          <div class="brand-sep"></div>
          <span class="brand-sub">Gente &amp; Gestão</span>
        </div>
        <nav class="top-nav">
          <button class="top-nav-btn ${isRS?"active":""}" onclick="rh.tab='vagas';render()">Recrutamento e Seleção</button>
          <button class="top-nav-btn ${rh.tab==="admissao"?"active":""}" onclick="rh.tab='admissao';render()">Admissão</button>
          <button class="top-nav-btn ${rh.tab==="relatorios"?"active":""}" onclick="rh.tab='relatorios';render()">Relatórios</button>
          <button class="top-nav-btn ${rh.tab==="migracao"?"active":""}" onclick="rh.tab='migracao';render()">Migração Gupy</button>
          <button class="top-nav-btn ${rh.tab==="setup"?"active":""}" onclick="rh.tab='setup';render()">Setup</button>
        </nav>
      </div>
      <div class="top-right">
        ${rh.lastSyncTime ? `<span class="sync-pill"><span class="sync-dot"></span>Atualizado ${rh.lastSyncTime}</span>` : ""}
        <button class="btn btn-sm" onclick="refreshData(true);showToast('Base sincronizada.')" title="Atualizar dados">${IC.refresh}</button>
        <a class="btn btn-sm" href="${esc(CFG.PORTAL_CANDIDATO_URL)}" target="_blank"><span>Portal Candidato</span>${IC.external}</a>
        <div class="user-chip" title="${esc(rh.user.email)}">
          <span class="user-chip-avatar">${esc(rh.user.iniciais)}</span>
          <span class="user-chip-txt">${esc(rh.user.nome)}</span>
        </div>
        <button class="btn btn-ghost btn-sm" onclick="logout()">Sair</button>
      </div>
    </header>

    <div class="rh-shell">
      <aside class="rh-sidebar no-print">
        <div class="rh-nav-label">Recrutamento e Seleção</div>
        <button class="rh-nav-btn ${rh.tab==="dashboard"?"active":""}" onclick="rh.tab='dashboard';render()"><span class="nav-l">${IC.dashboard}<span>Visão Geral</span></span></button>
        <button class="rh-nav-btn ${rh.tab==="vagas"?"active":""}" onclick="rh.tab='vagas';render()"><span class="nav-l">${IC.briefcase}<span>Gestão de Vagas</span></span><span class="rh-nav-count">${pubCount}</span></button>
        <button class="rh-nav-btn ${rh.tab==="candidaturas"?"active":""}" onclick="rh.tab='candidaturas';render()"><span class="nav-l">${IC.users}<span>Candidaturas</span></span><span class="rh-nav-count">${activeCandCount}</span></button>

        <div class="rh-nav-label">Onboarding</div>
        <button class="rh-nav-btn ${rh.tab==="admissao"?"active":""}" onclick="rh.tab='admissao';render()"><span class="nav-l">${IC.clipboard}<span>Admissão</span></span><span class="rh-nav-count">${rh.data.admissoes.length}</span></button>

        <div class="rh-nav-label">Operação e Governança</div>
        <button class="rh-nav-btn ${rh.tab==="templates"?"active":""}" onclick="rh.tab='templates';render()"><span class="nav-l">${IC.message}<span>Mensagens Padrão</span></span><span class="rh-nav-count">${rh.data.templates_msg.length}</span></button>
        <button class="rh-nav-btn ${rh.tab==="relatorios"?"active":""}" onclick="rh.tab='relatorios';render()"><span class="nav-l">${IC.barChart}<span>Relatórios e LGPD</span></span></button>

        <div class="rh-nav-label">Administração</div>
        <button class="rh-nav-btn ${rh.tab==="migracao"?"active":""}" onclick="rh.tab='migracao';render()"><span class="nav-l">${IC.upload}<span>Migração Gupy</span></span></button>
        <button class="rh-nav-btn ${rh.tab==="setup"?"active":""}" onclick="rh.tab='setup';render()"><span class="nav-l">${IC.settings}<span>Setup da Empresa</span></span></button>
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
          <img src="logo-maqcampo-branca.png" alt="Grupo Maqcampo">
          <h1>Portal Interno de RH</h1>
          <p>Acesso restrito a colaboradores @maqcampo.com.br</p>
        </div>
        <form class="login-body" onsubmit="doLogin(event)">
          ${rh.loginErr ? `<div class="alert alert-err">${esc(rh.loginErr)}</div>` : ""}
          <div class="field" style="margin-bottom:14px">
            <label>E-mail Corporativo</label>
            <select class="select" id="lgEmail">
              ${opts.map(u => `<option value="${esc(u.email)}">${esc(u.email)} (${esc(u.nome)} — ${esc(u.perfil)})</option>`).join("")}
            </select>
          </div>
          <div class="field" style="margin-bottom:20px">
            <label>Senha de Acesso</label>
            <input class="input" type="password" id="lgSenha" value="maqcampo2026">
          </div>
          <button class="btn btn-primary" type="submit" style="width:100%;padding:11px">Entrar no Portal RH</button>
          <div style="margin-top:16px;font-size:11.5px;color:var(--ink-3);text-align:center">
            Ambiente de gestão de Recrutamento, Seleção e Admissão · Grupo Maqcampo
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
  const rankOf = (et) => etapasOrdem.indexOf(et);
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
  const pend = ativos.filter(c => c.status === "Em andamento" && c.pareceres.length === 0).slice(0,6);

  return `
    <div class="page-head">
      <div><h2>Olá, ${esc(rh.user.nome)}</h2><p>Resumo operacional de Recrutamento, Seleção e Admissão</p></div>
      <div style="display:flex;gap:10px">
        <button class="btn" onclick="rh.tab='relatorios';render()">${IC.barChart}<span>Relatórios</span></button>
        <button class="btn btn-primary" onclick="openVagaModal()">${IC.plus}<span>Criar vaga</span></button>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Prazo de contratação expirado</span><span class="kpi-ico">${IC.clock}</span></div>
        <div class="kpi-bottom"><span class="kpi-val-pill is-red num">${expiradas.length}</span><button class="kpi-link" onclick="rh.tab='vagas';render()">Ver vagas</button></div>
        <div class="kpi-sub">${aExpirar.length} vaga(s) a expirar em 15 dias</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Vagas em andamento</span><span class="kpi-ico">${IC.briefcase}</span></div>
        <div class="kpi-bottom"><span class="kpi-val-pill is-green num">${pubVagas.length}</span><button class="kpi-link" onclick="rh.tab='vagas';render()">Gerenciar</button></div>
        <div class="kpi-sub">Ativas no Portal do Candidato</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Candidatos ativos na esteira</span><span class="kpi-ico">${IC.users}</span></div>
        <div class="kpi-bottom"><span class="kpi-val-pill num">${ativos.length}</span><button class="kpi-link" onclick="rh.tab='candidaturas';render()">Triagem</button></div>
        <div class="kpi-sub">Aderência média: ${avgScore}% · Total base: ${totalC}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Em processo de admissão</span><span class="kpi-ico">${IC.clipboard}</span></div>
        <div class="kpi-bottom"><span class="kpi-val-pill is-gold num">${rh.data.admissoes.length}</span><button class="kpi-link" onclick="rh.tab='admissao';render()">Ver admissões</button></div>
        <div class="kpi-sub">${rh.data.admissoes.filter(a=>a.etapa_admissao==="Admissão concluída").length} concluídas (Metadados)</div>
      </div>
    </div>

    <div class="dash-grid">
      <div class="card panel">
        <div class="panel-head"><h3>Funil de Recrutamento</h3><span class="badge b-gray">Tempo real</span></div>
        ${funnel.map(f => { const pct = totalC ? Math.round((f.val/totalC)*100) : 0; return `<div class="funnel-row"><div style="font-size:13px;font-weight:500;color:var(--ink-2)">${esc(f.label)}</div><div class="funnel-bar-bg"><div class="funnel-bar" style="width:${Math.max(8,pct)}%">${f.val}</div></div><div class="num" style="text-align:right;font-weight:700;font-size:13px;color:var(--brand-green)">${pct}%</div></div>`; }).join("")}
      </div>
      <div class="card panel">
        <div class="panel-head"><h3>Candidatos Ativos por Vaga</h3><button class="kpi-link" onclick="rh.tab='vagas';render()">Todas as vagas</button></div>
        ${byVaga.map(x => `<div style="margin-bottom:13px;cursor:pointer" onclick="rh.tab='candidaturas';rh.candFilters.vaga_id='${esc(x.v.id)}';render()"><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:5px"><span style="font-weight:600;color:var(--ink)">${esc(x.v.titulo)}</span><strong class="num" style="color:var(--ink-2)">${x.n}</strong></div><div class="bar-track"><div class="bar-fill" style="width:${Math.round((x.n/maxV)*100)}%"></div></div></div>`).join("")}
      </div>
    </div>

    <div class="card panel">
      <div class="panel-head"><h3>Pendências de triagem (sem parecer registrado)</h3><button class="btn btn-sm" onclick="rh.tab='candidaturas';rh.candFilters.quick='sem_parecer';render()">Ver fila completa</button></div>
      <div class="table-wrap"><table>
        <thead><tr><th>Candidato</th><th>Vaga</th><th>Aderência</th><th>Inscrito em</th><th>Ação</th></tr></thead>
        <tbody>${pend.map(c => { const v = getVaga(c.vaga_id); return `<tr><td><strong>${esc(c.nome)}</strong><div style="font-size:12px;color:var(--ink-3)">${esc(c.cidade)}/${esc(c.uf)}${c.tem_arquivo_pdf?" · Currículo PDF":""}</div></td><td>${esc(v?.titulo||"")}</td><td><span class="score-pill score-${c.aderencia.level}">${c.aderencia.score}% · ${c.aderencia.label}</span></td><td>${formatDateBR(c.data_inscricao)}</td><td><button class="btn btn-primary btn-xs" onclick="openCandidateModal('${esc(c.id)}')">Abrir ficha</button></td></tr>`; }).join("") || `<tr><td colspan="5" style="text-align:center;padding:28px;color:var(--ink-3)">Nenhuma pendência no momento.</td></tr>`}</tbody>
      </table></div>
    </div>
  `;
}

// --- 2. GESTAO DE VAGAS ---
function renderVagas() {
  const today = todayISO();
  const f = rh.vagaFilters;
  const statusList = rh.data.status_vaga_oficiais || ["Em andamento", "Pausada", "Cancelada", "Admissão Finalizada"];
  const unidadesList = getUnidadesNegocio();
  const ufs = [...new Set(rh.data.vagas.map(v => v.uf))].sort();
  let list = rh.data.vagas.filter(v => {
    const q = f.q.trim().toLowerCase();
    if (q && !(v.titulo.toLowerCase().includes(q) || v.codigo.toLowerCase().includes(q) || v.filial.toLowerCase().includes(q) || (v.unidade_negocio||"").toLowerCase().includes(q))) return false;
    if (f.unidade && (v.unidade_negocio || "Máquinas") !== f.unidade) return false;
    if (f.status && v.status !== f.status) return false;
    if (f.uf && v.uf !== f.uf) return false;
    return true;
  });
  if (f.sort === "inscricoes") list.sort((a,b) => getCandsByVaga(b.id).length - getCandsByVaga(a.id).length);
  else if (f.sort === "prazo") list.sort((a,b) => String(a.prazo_contratacao).localeCompare(String(b.prazo_contratacao)));

  const pubVagas = rh.data.vagas.filter(v => v.status === "Em andamento");
  const expiradas = pubVagas.filter(v => v.tipo !== "Banco de Talentos" && v.prazo_contratacao < today).length;
  const aExpirar = pubVagas.filter(v => v.tipo !== "Banco de Talentos" && v.prazo_contratacao >= today && daysBetween(today, v.prazo_contratacao) <= 15).length;

  return `
    <div class="page-head">
      <div><h2>Gestão de vagas</h2><p>Vagas com status <strong>Em andamento</strong> ficam automaticamente visíveis no Portal do Candidato</p></div>
      <button class="btn btn-primary" onclick="openVagaModal()">${IC.plus}<span>Criar vaga</span></button>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Prazo de contratação expirado</span></div><div class="kpi-bottom"><span class="kpi-val-pill is-red num">${expiradas}</span><span class="kpi-sub">Vagas vencidas</span></div></div>
      <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Prazo a expirar (15 dias)</span></div><div class="kpi-bottom"><span class="kpi-val-pill is-gold num">${aExpirar}</span><span class="kpi-sub">Atenção RH</span></div></div>
      <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Vagas em andamento</span></div><div class="kpi-bottom"><span class="kpi-val-pill is-green num">${pubVagas.length}</span><span class="kpi-sub">Publicadas</span></div></div>
      <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Total de vagas na base</span></div><div class="kpi-bottom"><span class="kpi-val-pill num">${rh.data.vagas.length}</span><span class="kpi-sub">Todos os status</span></div></div>
    </div>

    <div class="quick-pills">
      <button class="qpill ${!f.status?"active":""}" onclick="rh.vagaFilters.status='';render()">Todas (${rh.data.vagas.length})</button>
      ${statusList.map(st => {
        const cnt = rh.data.vagas.filter(v => v.status === st).length;
        return `<button class="qpill ${f.status===st?"active":""}" onclick="rh.vagaFilters.status='${esc(st)}';render()">${esc(st)} (${cnt})</button>`;
      }).join("")}
    </div>

    <div class="card filter-bar">
      <div class="filter-grid" style="grid-template-columns:2fr 1.1fr .9fr 1.1fr">
        <div class="field"><label>Buscar vaga por nome ou código</label><input class="input" value="${esc(f.q)}" oninput="rh.vagaFilters.q=this.value;render()" placeholder="Assistente, 12781276, Cristalina..."></div>
        <div class="field"><label>Unidade de Negócio</label><select class="select" onchange="rh.vagaFilters.unidade=this.value;render()"><option value="">Todas</option>${unidadesList.map(u=>`<option value="${esc(u)}" ${f.unidade===u?"selected":""}>${esc(u)}</option>`).join("")}</select></div>
        <div class="field"><label>Estado (UF)</label><select class="select" onchange="rh.vagaFilters.uf=this.value;render()"><option value="">Todos</option>${ufs.map(u=>`<option ${f.uf===u?"selected":""}>${esc(u)}</option>`).join("")}</select></div>
        <div class="field"><label>Ordenar por</label><select class="select" onchange="rh.vagaFilters.sort=this.value;render()"><option value="recentes" ${f.sort==="recentes"?"selected":""}>Mais recentes</option><option value="inscricoes" ${f.sort==="inscricoes"?"selected":""}>Mais inscrições</option><option value="prazo" ${f.sort==="prazo"?"selected":""}>Prazo de contratação</option></select></div>
      </div>
    </div>

    <div class="card table-wrap"><table>
      <thead><tr><th>Nome da vaga</th><th style="text-align:center">Posições</th><th style="text-align:center">Inscrições</th><th>Informações</th><th>Status</th><th>Ações</th></tr></thead>
      <tbody>${list.map(v => {
        const insc = getCandsByVaga(v.id).filter(c => c.etapa !== "Não Aprovado" && c.etapa !== "Cancelado/Desistiu").length;
        const expired = v.tipo !== "Banco de Talentos" && v.status === "Em andamento" && v.prazo_contratacao < today;
        return `<tr>
          <td>
            <div style="display:flex;gap:10px;align-items:flex-start">
              <button class="star-btn ${v.favorita?"is-fav":""}" onclick="toggleFav('${esc(v.id)}')" title="Favoritar">${v.favorita?IC.starFill:IC.star}</button>
              <div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                  <strong style="cursor:pointer" onclick="rh.tab='candidaturas';rh.candFilters.vaga_id='${esc(v.id)}';render()">${esc(v.titulo)}</strong>
                  <span class="badge ${unitBadgeClass(v.unidade_negocio || "Máquinas")}" style="font-size:11px;padding:2px 8px">${esc(v.unidade_negocio || "Máquinas")}</span>
                </div>
                <div class="mono" style="color:var(--ink-3);margin-top:2px">${esc(v.codigo)} · ${esc(v.filial)}</div>
                ${expired?`<div style="font-size:12px;color:var(--neg);font-weight:600;margin-top:3px">Prazo de contratação expirado</div>`:""}
              </div>
            </div>
          </td>
          <td class="num" style="text-align:center;font-weight:600">${String(v.posicoes).padStart(2,"0")}</td>
          <td style="text-align:center"><button class="btn btn-sm" style="font-weight:700;color:var(--brand-green)" onclick="rh.tab='candidaturas';rh.candFilters.vaga_id='${esc(v.id)}';render()">${insc}</button></td>
          <td style="font-size:12.5px;color:var(--ink-2)"><div>Publicada em ${formatDateBR(v.publicada_em)}</div><div>Contratação até <strong>${formatDateBR(v.prazo_contratacao)}</strong></div></td>
          <td>
            <select class="inline-select" onchange="changeVagaStatus('${esc(v.id)}',this.value)">
              ${statusList.map(st => `<option ${v.status===st?"selected":""}>${esc(st)}</option>`).join("")}
            </select>
          </td>
          <td><div style="display:flex;gap:6px">
            <button class="btn btn-xs" onclick="openVagaModal('${esc(v.id)}')">${IC.edit}<span>Editar</span></button>
            <button class="btn btn-xs" onclick="copyPublicLink('${esc(v.id)}')" title="Copiar link público da vaga">${IC.link}<span>Link</span></button>
          </div></td>
        </tr>`;
      }).join("") || `<tr><td colspan="6" style="text-align:center;padding:32px;color:var(--ink-3)">Nenhuma vaga neste status. Selecione "Todas" acima para visualizar todas as vagas.</td></tr>`}</tbody>
    </table></div>
  `;
}

function copyPublicLink(id) {
  const base = CFG.PORTAL_CANDIDATO_URL.replace(/\/$/, "");
  const url = `${base}/?vaga=${encodeURIComponent(id)}`;
  navigator.clipboard?.writeText(url).catch(()=>{});
  showToast(`Link copiado: ${url}`);
}
async function toggleFav(id) { await apiOperacao("toggle_favorita_vaga", { id }); await refreshData(true); }
async function changeVagaStatus(id, status) {
  await apiOperacao("alterar_status_vaga", { id, status });
  showToast(`Vaga atualizada para "${status}".`);
  await refreshData(true);
}

function openVagaModal(vagaId = null) {
  const ex = vagaId ? getVaga(vagaId) : null;
  const statusList = rh.data.status_vaga_oficiais || ["Em andamento", "Pausada", "Cancelada", "Admissão Finalizada"];
  const unidadesList = getUnidadesNegocio();
  const v = ex ? JSON.parse(JSON.stringify(ex)) : {
    id: String(12970000 + rh.data.vagas.length), codigo: `19309-${12970000 + rh.data.vagas.length}`,
    titulo: "", unidade_negocio: "", departamento: "0045 - Pós-Venda Serviços", filial: "Matriz Brasília (SIA)",
    cidade: "Brasília", uf: "DF", endereco: "Brasília, DF", modelo: "Presencial", tipo: "Efetivo (CLT)",
    pcd: true, status: "Em andamento", posicoes: 1, exp_min_anos: 2,
    prazo_inscricoes: "2027-02-15", prazo_contratacao: "2027-02-28",
    descricao: "Essa é uma oportunidade para fazer parte do nosso #TimeDeFeras no Grupo Maqcampo.",
    responsabilidades: ["Executar atividades conforme padrão técnico do Grupo Maqcampo."],
    requisitos: ["Ensino Médio ou Técnico completo", "Experiência na função"],
    competencias_chave: [{ nome: "Experiência na função", peso: 50 }, { nome: "Conhecimento técnico", peso: 50 }],
    beneficios: [...rh.data.beneficios_padrao],
    etapas: ["Cadastro", "Testes", "Entrevista RH", "Entrevista Gestor", "Aguardando Retorno do Gestor", "Aprovado", "Contratação", "Finalizado"],
  };
  window._vEdit = v;
  document.getElementById("modalRoot").innerHTML = `
    <div class="modal-backdrop">
      <div class="modal modal-lg">
        <div class="modal-head">
          <div><h3>${ex?"Editar vaga":"Cadastrar nova vaga"}</h3><div class="modal-head-sub">Padrão de publicação do Portal de Carreiras · Grupo Maqcampo</div></div>
          <button class="modal-close" onclick="closeModal()">${IC.close}</button>
        </div>
        <div class="modal-body"><div class="form-grid">
          <div class="field"><label>Título *</label><input class="input" id="vgTitulo" value="${esc(v.titulo)}" placeholder="Ex: Mecânico Agrícola - Cristalina (GO)"></div>
          <div class="field">
            <label>Unidade de Negócio *</label>
            <select class="select" id="vgUnidade" required>
              <option value="" ${!v.unidade_negocio?"selected":""}>Selecione a unidade (obrigatório)...</option>
              ${unidadesList.map(u=>`<option value="${esc(u)}" ${v.unidade_negocio===u?"selected":""}>${esc(u)}</option>`).join("")}
            </select>
          </div>
          <div class="field"><label>Código</label><input class="input mono" id="vgCodigo" value="${esc(v.codigo)}"></div>
          <div class="field"><label>Departamento</label><input class="input" id="vgDept" value="${esc(v.departamento)}"></div>
          <div class="field"><label>Filial</label><input class="input" id="vgFilial" value="${esc(v.filial)}"></div>
          <div class="field"><label>Cidade</label><input class="input" id="vgCidade" value="${esc(v.cidade)}"></div>
          <div class="field"><label>UF</label><select class="select" id="vgUf">${["DF","GO","MG","TO","DF/GO/MG/TO"].map(u=>`<option ${v.uf===u?"selected":""}>${u}</option>`).join("")}</select></div>
          <div class="field"><label>Modelo</label><select class="select" id="vgModelo">${["Presencial","Híbrido","Remoto"].map(m=>`<option ${v.modelo===m?"selected":""}>${m}</option>`).join("")}</select></div>
          <div class="field"><label>Tipo</label><select class="select" id="vgTipo">${["Efetivo (CLT)","Temporário","Jovem Aprendiz","Estágio","Banco de Talentos"].map(t=>`<option ${v.tipo===t?"selected":""}>${t}</option>`).join("")}</select></div>
          <div class="field"><label>Posições</label><input class="input" type="number" min="1" id="vgPos" value="${v.posicoes}"></div>
          <div class="field"><label>Experiência mínima (anos)</label><input class="input" type="number" min="0" id="vgExp" value="${v.exp_min_anos}"></div>
          <div class="field"><label>Prazo de inscrições</label><input class="input" type="date" id="vgReg" value="${esc(v.prazo_inscricoes)}"></div>
          <div class="field"><label>Prazo de contratação</label><input class="input" type="date" id="vgCon" value="${esc(v.prazo_contratacao)}"></div>
          <div class="field"><label>Status da vaga</label><select class="select" id="vgStatus">${statusList.map(s=>`<option ${v.status===s?"selected":""}>${esc(s)}</option>`).join("")}</select></div>
          <div class="field" style="padding-top:24px"><label style="display:flex;align-items:center;gap:7px;font-size:13px;font-weight:500"><input type="checkbox" id="vgPcd" ${v.pcd?"checked":""}> Elegível para PcD</label></div>
          <div class="field form-full"><label>Descrição *</label><textarea class="textarea" id="vgDesc">${esc(v.descricao)}</textarea></div>
          <div class="field form-full"><label>Responsabilidades (1 por linha)</label><textarea class="textarea" id="vgResp">${esc((v.responsabilidades||[]).join("\n"))}</textarea></div>
          <div class="field form-full"><label>Requisitos (1 por linha)</label><textarea class="textarea" id="vgReq">${esc((v.requisitos||[]).join("\n"))}</textarea></div>
          <div class="field form-full"><label>Competências-chave para cálculo de aderência (1 por linha)</label><textarea class="textarea" style="min-height:68px" id="vgComps">${esc((v.competencias_chave||[]).map(c=>c.nome).join("\n"))}</textarea></div>
          <div class="field form-full"><label>Benefícios (1 por linha)</label><textarea class="textarea" id="vgBenef">${esc((v.beneficios||[]).join("\n"))}</textarea></div>
          <div class="field form-full"><label>Etapas da esteira</label><input class="input" id="vgEtapas" value="${esc((v.etapas||[]).join(", "))}"></div>
        </div></div>
        <div class="modal-foot"><button class="btn" onclick="closeModal()">Cancelar</button><button class="btn btn-primary" onclick="saveVaga()">Salvar vaga</button></div>
      </div>
    </div>
  `;
}

async function saveVaga() {
  const v = window._vEdit;
  v.titulo = document.getElementById("vgTitulo").value.trim();
  if (!v.titulo) { alert("Informe o título da vaga."); return; }
  v.unidade_negocio = document.getElementById("vgUnidade").value;
  if (!v.unidade_negocio) { alert("Selecione a Unidade de Negócio da vaga (Máquinas, Irrigação ou Fazendas)."); document.getElementById("vgUnidade").focus(); return; }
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

  const res = await apiOperacao("salvar_vaga", v);
  if (res && res.ok === false) { alert(res.erro || "Não foi possível salvar a vaga."); return; }
  closeModal();
  showToast(`Vaga "${v.titulo}" (${v.unidade_negocio}) salva.`);
  await refreshData(true);
}

// --- 3. CANDIDATURAS & TRIAGEM ---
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

    if (f.quick === "reprovados") { if (c.etapa !== "Não Aprovado") return false; }
    else if (f.quick === "cancelados") { if (c.etapa !== "Cancelado/Desistiu") return false; }
    else {
      if (isInactive(c) && f.etapa !== c.etapa) return false;
      if (f.quick === "hoje" && c.data_inscricao !== today) return false;
      if (f.quick === "alta" && c.aderencia.level !== "high") return false;
      if (f.quick === "sem_parecer" && !(c.status === "Em andamento" && c.pareceres.length === 0)) return false;
      if (f.quick === "aprovados" && !(c.etapa === "Aprovado" || c.etapa === "Contratação" || c.etapa === "Finalizado")) return false;
    }
    return true;
  });

  if (f.sort === "aderencia") list.sort((a,b) => b.aderencia.score - a.aderencia.score);
  else list.sort((a,b) => String(b.data_inscricao).localeCompare(String(a.data_inscricao)) || String(b.id).localeCompare(String(a.id)));

  const selVaga = f.vaga_id ? getVaga(f.vaga_id) : null;
  const selCount = rh.selectedIds.size;
  const kanbanEtapas = ["Cadastro", "Testes", "Entrevista RH", "Entrevista Gestor", "Aguardando Retorno do Gestor", "Aprovado", "Contratação", "Finalizado"];

  return `
    <div class="page-head">
      <div><h2>Candidaturas e triagem</h2><p>Status atualizado automaticamente pela etapa · Perfis em Não Aprovado ou Cancelado/Desistiu saem da fila ativa</p></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <select class="select" style="width:auto;padding:6px 10px;font-size:12.5px" onchange="rh.candFilters.sort=this.value;render()">
          <option value="recentes" ${f.sort==="recentes"?"selected":""}>Mais recentes</option>
          <option value="aderencia" ${f.sort==="aderencia"?"selected":""}>Maior aderência</option>
        </select>
        <button class="btn ${f.viewMode==="table"?"btn-primary":""} btn-sm" onclick="rh.candFilters.viewMode='table';render()">${IC.table}<span>Tabela</span></button>
        <button class="btn ${f.viewMode==="kanban"?"btn-primary":""} btn-sm" onclick="rh.candFilters.viewMode='kanban';if(!rh.candFilters.vaga_id)rh.candFilters.vaga_id=rh.data.vagas[0]?.id;render()">${IC.columns}<span>Kanban</span></button>
      </div>
    </div>

    <div class="quick-pills">
      <button class="qpill ${f.quick==="ativos"?"active":""}" onclick="rh.candFilters.quick='ativos';rh.candFilters.etapa='';render()">Ativos (${counts.ativos})</button>
      <button class="qpill ${f.quick==="hoje"?"active":""}" onclick="rh.candFilters.quick='hoje';rh.candFilters.etapa='';render()">Novos hoje (${counts.hoje})</button>
      <button class="qpill ${f.quick==="alta"?"active":""}" onclick="rh.candFilters.quick='alta';rh.candFilters.etapa='';render()">Alta aderência (${counts.alta})</button>
      <button class="qpill ${f.quick==="sem_parecer"?"active":""}" onclick="rh.candFilters.quick='sem_parecer';rh.candFilters.etapa='';render()">Sem parecer (${counts.sem_parecer})</button>
      <button class="qpill ${f.quick==="aprovados"?"active":""}" onclick="rh.candFilters.quick='aprovados';rh.candFilters.etapa='';render()">Aprovados (${counts.aprovados})</button>
      <button class="qpill ${f.quick==="reprovados"?"active":""}" onclick="rh.candFilters.quick='reprovados';rh.candFilters.etapa='';render()">Não Aprovados (${counts.reprovados})</button>
      <button class="qpill ${f.quick==="cancelados"?"active":""}" onclick="rh.candFilters.quick='cancelados';rh.candFilters.etapa='';render()">Cancelado/Desistiu (${counts.cancelados})</button>
    </div>

    <div class="card filter-bar">
      <div class="filter-grid" style="grid-template-columns:1.6fr 1.8fr 1.2fr 1fr">
        <div class="field"><label>Buscar candidato ou CPF</label><input class="input" value="${esc(f.q)}" oninput="rh.candFilters.q=this.value;render()" placeholder="Nome, CPF ou cidade..."></div>
        <div class="field"><label>Vaga</label><select class="select" onchange="rh.candFilters.vaga_id=this.value;render()"><option value="">Todas as vagas (${ativosAll.length} ativos)</option>${rh.data.vagas.map(v=>`<option value="${esc(v.id)}" ${f.vaga_id===v.id?"selected":""}>${esc(v.titulo)} (${getCandsByVaga(v.id).filter(c=>!isInactive(c)).length})</option>`).join("")}</select></div>
        <div class="field"><label>Etapa</label><select class="select" onchange="rh.candFilters.etapa=this.value;render()"><option value="">Todas</option>${etapasOf.map(e=>`<option ${f.etapa===e?"selected":""}>${esc(e)}</option>`).join("")}</select></div>
        <div class="field"><label>Aderência</label><select class="select" onchange="rh.candFilters.aderencia=this.value;render()"><option value="">Todas</option><option value="high" ${f.aderencia==="high"?"selected":""}>Alta (≥ 75%)</option><option value="mid" ${f.aderencia==="mid"?"selected":""}>Média (50–74%)</option><option value="low" ${f.aderencia==="low"?"selected":""}>Baixa (&lt; 50%)</option></select></div>
      </div>
    </div>

    ${selCount > 0 ? `
      <div class="bulk-bar">
        <span><strong>${selCount}</strong> candidato(s) selecionado(s)</span>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <select class="select" id="bulkEtapa" style="width:auto;padding:5px 10px;font-size:12.5px">
            <option value="">Mover selecionados para...</option>
            ${etapasOf.map(et => `<option value="${esc(et)}">${esc(et)}</option>`).join("")}
          </select>
          <button class="btn btn-gold btn-sm" onclick="applyBulkAction()">Aplicar em lote</button>
          <button class="btn btn-sm" style="background:rgba(255,255,255,.12);border-color:rgba(255,255,255,.25);color:#fff" onclick="rh.selectedIds.clear();render()">Limpar</button>
        </div>
      </div>
    ` : ""}

    ${f.viewMode === "kanban" && selVaga ? `
      <div class="kanban">
        ${kanbanEtapas.map((et, idx) => {
          const cards = list.filter(c => c.etapa === et);
          const nextEt = kanbanEtapas[idx + 1];
          return `<div class="kanban-col">
            <div class="kanban-col-head"><span>${esc(et)}</span><span class="badge b-gray">${cards.length}</span></div>
            ${cards.map(c => `<div class="kanban-card" onclick="openCandidateModal('${esc(c.id)}')">
              <div style="display:flex;justify-content:space-between;gap:6px;margin-bottom:6px"><strong style="font-size:13px">${esc(c.nome)}</strong><span class="score-pill score-${c.aderencia.level}" style="font-size:11px;padding:2px 7px">${c.aderencia.score}%</span></div>
              <div style="font-size:12px;color:var(--ink-3);margin-bottom:10px">${esc(c.cidade)}/${esc(c.uf)} · ${c.experiencia_anos}a exp.${c.tem_arquivo_pdf?" · PDF":""}</div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <span style="font-size:11.5px;color:var(--ink-2)">${c.pareceres.length} parecer(es)</span>
                ${nextEt ? `<button class="btn btn-primary btn-xs" onclick="event.stopPropagation();quickMoveStage('${esc(c.id)}','${esc(nextEt).replace(/'/g,"\\'")}')">Avançar</button>` : `<span class="badge b-green" style="font-size:10.5px">Finalizado</span>`}
              </div>
            </div>`).join("") || `<div style="font-size:12px;color:var(--ink-3);text-align:center;padding:16px">Sem candidatos</div>`}
          </div>`;
        }).join("")}
      </div>
    ` : `
      <div class="card table-wrap"><table>
        <thead><tr><th style="width:36px"><input type="checkbox" onchange="toggleSelectAll(this.checked, [${list.map(c=>`'${esc(c.id)}'`).join(",")}])"></th><th>Candidato</th><th>Vaga</th><th>Aderência</th><th>Etapa</th><th>Status</th><th>Ações</th></tr></thead>
        <tbody>${list.map(c => {
          const v = getVaga(c.vaga_id);
          const fichaPdfUrl = `${CFG.LOCAL_API_BASE}/api/rh/ficha-pdf/${encodeURIComponent(c.id)}?token=${encodeURIComponent(rh.token)}`;
          return `<tr>
            <td><input type="checkbox" ${rh.selectedIds.has(c.id)?"checked":""} onchange="toggleSelectOne('${esc(c.id)}',this.checked)"></td>
            <td>
              <div style="display:flex;align-items:center;gap:11px">
                <div class="avatar">${esc(initials(c.nome))}</div>
                <div>
                  <strong style="cursor:pointer" onclick="openCandidateModal('${esc(c.id)}')">${esc(c.nome)}</strong>
                  ${c.data_inscricao===today?'<span class="badge b-gold" style="font-size:10.5px;padding:1px 7px;margin-left:4px">Novo</span>':""}
                  <div style="font-size:12px;color:var(--ink-3);margin-top:1px"><span class="mono">${esc(c.cpf)}</span> · ${esc(c.cidade)}/${esc(c.uf)}${c.tem_arquivo_pdf?' · PDF':""} · ${c.pareceres.length} parecer(es)</div>
                </div>
              </div>
            </td>
            <td><strong style="font-size:13px">${esc(v?.titulo||"")}</strong><div style="font-size:12px;color:var(--ink-3);display:flex;align-items:center;gap:6px;margin-top:2px"><span class="badge ${unitBadgeClass(v?.unidade_negocio||"Máquinas")}" style="font-size:10.5px;padding:1px 7px">${esc(v?.unidade_negocio||"Máquinas")}</span><span>${esc(v?.filial||"")}</span></div></td>
            <td><span class="score-pill score-${c.aderencia.level}">${c.aderencia.score}%</span></td>
            <td>
              <select class="inline-select" onchange="quickMoveStage('${esc(c.id)}',this.value)">
                ${etapasOf.map(st => `<option ${st===c.etapa?"selected":""}>${esc(st)}</option>`).join("")}
              </select>
            </td>
            <td><span class="badge ${statusBadgeClass(c.status)}">${esc(c.status)}</span></td>
            <td>
              <div style="display:flex;gap:6px">
                <button class="btn btn-primary btn-xs" onclick="openCandidateModal('${esc(c.id)}')">Abrir ficha</button>
                <a class="btn btn-xs" href="${esc(fichaPdfUrl)}" target="_blank">${IC.fileText}<span>PDF</span></a>
              </div>
            </td>
          </tr>`;
        }).join("") || `<tr><td colspan="7" style="text-align:center;padding:32px;color:var(--ink-3)">Nenhum candidato encontrado neste filtro.</td></tr>`}</tbody>
      </table></div>
    `}
  `;
}

function toggleSelectOne(id, checked) { if (checked) rh.selectedIds.add(id); else rh.selectedIds.delete(id); render(); }
function toggleSelectAll(checked, ids) { ids.forEach(id => checked ? rh.selectedIds.add(id) : rh.selectedIds.delete(id)); render(); }
async function quickMoveStage(cid, etapa) {
  const res = await apiOperacao("mover_etapa_candidato", { candidatura_id: cid, etapa });
  if (etapa === "Não Aprovado" || etapa === "Cancelado/Desistiu") showToast(`Candidato movido para ${etapa} e removido da fila ativa.`);
  else showToast(`Etapa alterada para "${etapa}" (Status: ${res.status}).`);
  await refreshData(true);
}
async function applyBulkAction() {
  const etapa = document.getElementById("bulkEtapa").value;
  if (!etapa) return alert("Selecione uma etapa para mover os candidatos.");
  await apiOperacao("mover_lote_candidatos", { ids: [...rh.selectedIds], etapa });
  rh.selectedIds.clear();
  showToast(`Candidatos movidos para "${etapa}".`);
  await refreshData(true);
}

// ===== FICHA DO CANDIDATO =====
let cmState = {
  id: null, tab: "perfil", tplId: "", msgAssunto: "", msgBody: "", aiLoading: false,
  selectedEtapa: "", draftNota: 4, draftTxt: "",
  iaDecisao: "validado", iaNota: 4, iaRec: "Recomendo", iaObs: "", iaRegParecer: true,
};
function openCandidateModal(candId, tab = "perfil") {
  const c = rh.data.candidaturas.find(x => x.id === candId);
  if (!c) return;
  const v = getVaga(c.vaga_id);
  let tpl = rh.data.templates_msg[0];
  if (c.etapa === "Não Aprovado") tpl = rh.data.templates_msg.find(t => /negativo|encerramento|agradec/i.test(t.titulo + t.categoria)) || tpl;
  else if (c.etapa === "Aprovado" || c.etapa === "Contratação") tpl = rh.data.templates_msg.find(t => /aprova|proposta/i.test(t.titulo + t.categoria)) || tpl;
  const ia = c.analise_ia;
  const avH = ia?.avaliacao_humana || {};
  const defaultNota = avH.nota_rh || (ia?.score_aderencia >= 75 ? 5 : ia?.score_aderencia >= 55 ? 4 : 3);
  const defaultRec = avH.recomendacao_rh || (ia?.score_aderencia >= 75 ? "Recomendo" : ia?.score_aderencia >= 50 ? "Em avaliação" : "Não recomendo");
  cmState = {
    id: candId, tab, aiLoading: false,
    tplId: tpl?.id || "",
    msgAssunto: interpolateTemplate(tpl?.assunto || "", c, v),
    msgBody: interpolateTemplate(tpl?.corpo || "", c, v),
    selectedEtapa: c.etapa, draftNota: 4, draftTxt: "",
    iaDecisao: avH.status && avH.status !== "pendente" ? avH.status : "validado",
    iaNota: defaultNota,
    iaRec: defaultRec,
    iaObs: avH.observacao_rh || ia?.resumo_executivo || "",
    iaRegParecer: true,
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
    <div class="alert alert-ok" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
      <div><strong>Candidato aprovado (${esc(c.etapa)}).</strong> ${alreadyAdm ? `Já encaminhado à Gestão de Admissões (${esc(alreadyAdm.etapa_admissao)}).` : "Pronto para iniciar a esteira de Admissão e integração Metadados."}</div>
      ${alreadyAdm
        ? `<button class="btn btn-primary btn-sm" onclick="closeModal();rh.tab='admissao';render()">Abrir na Admissão</button>`
        : `<button class="btn btn-gold btn-sm" onclick="sendAdmissao('${esc(c.id)}')">Iniciar Admissão</button>`}
    </div>
  ` : "";

  const ia = c.analise_ia;
  const avH = ia?.avaliacao_humana || null;
  const iaStatus = avH?.status || (ia ? "pendente" : "nao_gerada");
  const iaConfig = rh.data.ia_config || { motor_ativo: "Motor Local + Leitura de Currículo", llm_ativa: false };

  let body = "";
  if (cmState.tab === "perfil") {
    const iaBadge = !ia
      ? `<span class="badge b-gray">Parecer prévio IA não gerado</span>`
      : (iaStatus === "pendente"
        ? `<span class="badge b-warn">Parecer IA pendente de avaliação humana</span>`
        : (iaStatus === "desconsiderado"
          ? `<span class="badge b-gray">Parecer IA desconsiderado por ${esc(avH.avaliado_por)}</span>`
          : `<span class="badge b-green">Parecer IA validado por ${esc(avH.avaliado_por)}</span>`));
    body = `
      ${admissionBanner}
      <div class="cards-grid-2">
        <div class="card" style="padding:18px 20px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:14px">
            <h4 style="font-size:15px">Dados e Currículo</h4>
            <a class="btn btn-primary btn-xs" href="${esc(fichaPdfUrl)}" target="_blank">${IC.fileText}<span>Ficha + Currículo PDF</span></a>
          </div>
          <div style="font-size:13.5px;display:grid;gap:7px;color:var(--ink-2)">
            <div><strong>CPF:</strong> <span class="mono">${esc(c.cpf)}</span> ${c.pcd?'<span class="badge b-gold">PcD</span>':""}</div>
            <div><strong>E-mail:</strong> ${esc(c.email)}</div>
            <div><strong>WhatsApp principal:</strong> ${maskPhone(c.whatsapp)}</div>
            ${c.telefone_secundario ? `<div><strong>Segundo contato:</strong> ${maskPhone(c.telefone_secundario)}</div>` : ""}
            <div><strong>Localidade:</strong> ${esc(c.cidade)}/${esc(c.uf)}</div>
            <div><strong>Escolaridade:</strong> ${esc(c.escolaridade)}</div>
            <div><strong>Experiência:</strong> ${c.experiencia_anos} ano(s) · <strong>CNH:</strong> ${esc(c.cnh)}</div>
            <div><strong>Pretensão salarial:</strong> ${esc(c.pretensao)}</div>
            <div><strong>Currículo anexado:</strong> ${c.tem_arquivo_pdf ? `<span class="badge b-green">${esc(c.curriculo_nome || "Arquivo anexado")}</span>` : `<span class="badge b-gray">Sem arquivo físico anexado</span>`}</div>
            <div><strong>Consentimento LGPD:</strong> Aceito em ${esc(c.lgpd?.aceito_em)} (Retenção até ${formatDateBR(c.lgpd?.retencao_ate)})</div>
          </div>
          <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--divider)">
            <div style="font-size:11.5px;font-weight:700;color:var(--ink-3);text-transform:uppercase;margin-bottom:5px">Resumo profissional preenchido</div>
            <p style="font-size:13.5px;color:var(--ink)">${esc(c.resumo)}</p>
          </div>
        </div>
        <div class="card" style="padding:18px 20px;display:flex;flex-direction:column">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <h4 style="font-size:15px">Aderência aos Requisitos</h4>
            <span class="score-pill score-${ad.level}" style="font-size:13.5px">${ad.score}% · ${ad.label}</span>
          </div>
          <div style="display:grid;gap:7px">
            ${ad.detalhes.map(d => `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12.5px;padding:7px 10px;background:var(--surface-subtle);border:1px solid var(--divider);border-radius:7px"><span>${esc(d.requisito)}</span><span class="badge ${d.status==="atende"?"b-green":d.status==="parcial"?"b-warn":"b-red"}">${d.status==="atende"?"Atende":d.status==="parcial"?"Parcial":"Gap"}</span></div>`).join("")}
          </div>
          <div class="ai-box" style="margin-top:auto;padding-top:14px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
              <strong style="font-size:13px;color:var(--ink)">Parecer Prévio IA + Análise Curricular</strong>
              ${iaBadge}
            </div>
            <p style="font-size:12.5px;color:var(--ink-2);margin-bottom:12px">
              ${ia ? esc(ia.resumo_executivo) : `Avalia os dados preenchidos no formulário e o texto extraído do currículo anexado usando ${esc(iaConfig.motor_ativo)}, gerando um parecer prévio sujeito à avaliação humana.`}
            </p>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button class="btn btn-gold btn-sm" onclick="runAnaliseIA('${esc(c.id)}')" ${cmState.aiLoading?"disabled":""}>${IC.sparkles}<span>${cmState.aiLoading?"Analisando currículo e perfil...":(ia?"Regerar parecer prévio (IA)":"Gerar parecer prévio (IA)")}</span></button>
              ${ia ? `<button class="btn btn-primary btn-sm" onclick="cmState.tab='ia';renderCandidateModal()">Abrir parecer e avaliação humana</button>` : ""}
            </div>
          </div>
        </div>
      </div>
    `;
  } else if (cmState.tab === "ia") {
    const leitura = ia?.leitura_curriculo || {};
    let govBanner = "";
    if (ia) {
      if (iaStatus === "pendente") {
        govBanner = `<div class="alert alert-warn"><strong>Aguardando avaliação humana obrigatória:</strong> Este parecer prévio foi gerado por IA (${esc(ia.origem)}) como apoio à triagem. Revise as evidências abaixo e registre a validação humana do RH antes de tomar decisões de contratação.</div>`;
      } else if (iaStatus === "validado" || iaStatus === "ajustado") {
        govBanner = `<div class="alert alert-ok"><strong>Avaliação humana concluída (${iaStatus==="validado"?"Validado":"Validado com ajustes"}):</strong> Assinado por <strong>${esc(avH.avaliado_por)}</strong> em ${esc(avH.avaliado_em)} · Nota ${avH.nota_rh}/5 · ${esc(avH.recomendacao_rh)}.</div>`;
      } else if (iaStatus === "desconsiderado") {
        govBanner = `<div class="alert alert-info"><strong>Análise da IA desconsiderada pelo RH:</strong> Registrado por <strong>${esc(avH.avaliado_por)}</strong> em ${esc(avH.avaliado_em)}.</div>`;
      }
    }
    const scoreIA = ia?.score_aderencia ?? ad.score;
    const lvlIA = scoreIA >= 75 ? "high" : (scoreIA >= 50 ? "mid" : "low");

    body = `
      ${admissionBanner}
      <div class="card" style="padding:16px 20px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <strong style="font-size:14.5px">Análise Curricular e Parecer Prévio (IA)</strong>
            <span class="badge ${iaConfig.llm_ativa?"b-green":"b-gray"}">Motor: ${esc(ia?.origem || iaConfig.motor_ativo)}</span>
            ${ia ? `<span class="badge ${leitura.lido?"b-green":"b-warn"}">${leitura.lido ? `Currículo ${esc(leitura.tipo)} lido (${leitura.caracteres} chars)` : esc(leitura.tipo || "Sem anexo")}</span>` : ""}
          </div>
          <div style="font-size:12px;color:var(--ink-3);margin-top:4px">
            LGPD: CPF, e-mail e telefones omitidos automaticamente antes de consultar LLMs externas · Decisão final sempre humana.
            ${!iaConfig.llm_ativa ? ` <a href="#" onclick="event.preventDefault();closeModal();rh.tab='setup';render()" style="font-weight:600;text-decoration:underline">Configurar chave Gemini gratuita / Claude / ChatGPT no Setup</a>` : ""}
          </div>
        </div>
        <button class="btn btn-gold btn-sm" onclick="runAnaliseIA('${esc(c.id)}')" ${cmState.aiLoading?"disabled":""}>${IC.sparkles}<span>${cmState.aiLoading?"Analisando formulário e currículo...":(ia?"Atualizar parecer prévio (IA)":"Gerar parecer prévio (IA)")}</span></button>
      </div>

      ${!ia ? `
        <div class="card" style="padding:36px 24px;text-align:center">
          <h4 style="font-size:16px;margin-bottom:8px">Nenhum parecer prévio gerado ainda</h4>
          <p style="font-size:13.5px;color:var(--ink-2);max-width:560px;margin:0 auto 18px">
            Ao clicar no botão abaixo, a IA analisa todos os campos preenchidos pelo candidato no formulário, extrai e lê o conteúdo completo do currículo anexado (PDF/DOCX), cruza com os requisitos da vaga <strong>${esc(v?.titulo||"")}</strong> e prepara um parecer prévio para sua avaliação humana.
          </p>
          <button class="btn btn-primary" onclick="runAnaliseIA('${esc(c.id)}')" ${cmState.aiLoading?"disabled":""}>${IC.sparkles}<span>${cmState.aiLoading?"Analisando...":"Gerar parecer prévio agora"}</span></button>
        </div>
      ` : `
        ${govBanner}
        ${ia.aviso_llm ? `<div class="alert alert-info" style="font-size:12.5px"><strong>Nota do motor:</strong> ${esc(ia.aviso_llm)}</div>` : ""}

        <div class="ia-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px">
            <h4 style="margin:0">1. Síntese Executiva e Recomendação Prévia</h4>
            <span class="score-pill score-${lvlIA}" style="font-size:13.5px">${scoreIA}% · Aderência ${esc(ia.classificacao || "")}</span>
          </div>
          <p style="font-size:13.5px;color:var(--ink);line-height:1.6;margin-bottom:10px">${esc(ia.resumo_executivo)}</p>
          <div style="font-size:12.5px;color:var(--ink-2);padding:10px 12px;background:var(--surface-subtle);border:1px solid var(--border);border-radius:8px">
            <strong>Recomendação orientativa da IA:</strong> ${esc(ia.veredito_sugerido)}
          </div>
        </div>

        <div class="ia-card">
          <h4>2. Análise Curricular Prévia e Cruzamento (Formulário × Currículo)</h4>
          <div style="font-size:12px;color:var(--ink-3);margin-bottom:10px">${esc(leitura.aviso || "")}</div>
          <div class="cards-grid-2" style="gap:12px">
            <div style="background:var(--surface-subtle);border:1px solid var(--border);border-radius:8px;padding:12px 14px">
              <div style="font-size:11.5px;font-weight:700;color:var(--ink-3);text-transform:uppercase;margin-bottom:5px">Leitura do Currículo Anexado</div>
              <p style="font-size:13px;color:var(--ink-2);line-height:1.55">${esc(ia.resumo_curriculo || "Análise baseada nos dados estruturados informados pelo candidato.")}</p>
            </div>
            <div style="background:var(--surface-subtle);border:1px solid var(--border);border-radius:8px;padding:12px 14px">
              <div style="font-size:11.5px;font-weight:700;color:var(--ink-3);text-transform:uppercase;margin-bottom:5px">Consistência Formulário × Currículo</div>
              <p style="font-size:13px;color:var(--ink-2);line-height:1.55">${esc(ia.consistencia_formulario_curriculo || "Dados consistentes para validação em entrevista.")}</p>
            </div>
          </div>
        </div>

        <div class="cards-grid-2" style="margin-bottom:14px">
          <div class="ia-card" style="margin-bottom:0">
            <h4 style="color:var(--pos)">3. Pontos Fortes Identificados</h4>
            <ul style="margin:0 0 0 18px;font-size:13px;color:var(--ink-2);display:grid;gap:6px">
              ${(ia.pontos_fortes||[]).map(x=>`<li>${esc(x)}</li>`).join("")}
            </ul>
          </div>
          <div class="ia-card" style="margin-bottom:0">
            <h4 style="color:var(--warn)">4. Pontos de Atenção (Gaps a Validar)</h4>
            <ul style="margin:0 0 0 18px;font-size:13px;color:var(--ink-2);display:grid;gap:6px">
              ${(ia.gaps_atencao||[]).map(x=>`<li>${esc(x)}</li>`).join("")}
            </ul>
          </div>
        </div>

        <div class="ia-card">
          <h4>5. Roteiro de Perguntas Sugeridas para Entrevista</h4>
          <ol style="margin:0 0 0 18px;font-size:13px;color:var(--ink-2);display:grid;gap:6px">
            ${(ia.perguntas_entrevista||[]).map(q=>`<li>${esc(q)}</li>`).join("")}
          </ol>
        </div>

        <div class="ia-human-box">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px">
            <div>
              <h4 style="font-size:15px;color:var(--brand-dark)">Avaliação Humana do Recrutador (Obrigatória)</h4>
              <div style="font-size:12.5px;color:var(--ink-2)">Assinado por <strong>${esc(rh.user.nome)}</strong> (${esc(rh.user.perfil)}) · Revise, ajuste se necessário e valide oficialmente o parecer prévio.</div>
            </div>
            <span class="badge ${iaStatus==="pendente"?"b-warn":(iaStatus==="desconsiderado"?"b-gray":"b-green")}">
              ${iaStatus==="pendente"?"Pendente de validação":(iaStatus==="desconsiderado"?"Desconsiderado":"Validado pelo RH")}
            </span>
          </div>
          <div class="form-grid">
            <div class="field">
              <label>Decisão sobre o parecer prévio da IA *</label>
              <select class="select" id="iaDecisao" onchange="cmState.iaDecisao=this.value">
                <option value="validado" ${cmState.iaDecisao==="validado"?"selected":""}>Validar parecer prévio da IA (concordo)</option>
                <option value="ajustado" ${cmState.iaDecisao==="ajustado"?"selected":""}>Validar com ajustes do recrutador</option>
                <option value="desconsiderado" ${cmState.iaDecisao==="desconsiderado"?"selected":""}>Desconsiderar parecer da IA (divergência técnica)</option>
              </select>
            </div>
            <div class="field">
              <label>Nota do Recrutador *</label>
              <select class="select" id="iaNota" onchange="cmState.iaNota=Number(this.value)">
                <option value="5" ${cmState.iaNota===5?"selected":""}>5 / 5 — Excelente aderência</option>
                <option value="4" ${cmState.iaNota===4?"selected":""}>4 / 5 — Boa aderência</option>
                <option value="3" ${cmState.iaNota===3?"selected":""}>3 / 5 — Regular / pontos a explorar</option>
                <option value="2" ${cmState.iaNota===2?"selected":""}>2 / 5 — Abaixo do esperado</option>
                <option value="1" ${cmState.iaNota===1?"selected":""}>1 / 5 — Não aderente à vaga</option>
              </select>
            </div>
            <div class="field form-full">
              <label>Recomendação oficial do RH</label>
              <select class="select" id="iaRec" onchange="cmState.iaRec=this.value">
                <option value="Recomendo" ${cmState.iaRec==="Recomendo"?"selected":""}>Recomendo avançar no processo</option>
                <option value="Em avaliação" ${cmState.iaRec==="Em avaliação"?"selected":""}>Em avaliação / aprofundar na entrevista</option>
                <option value="Não recomendo" ${cmState.iaRec==="Não recomendo"?"selected":""}>Não recomendo para esta vaga</option>
              </select>
            </div>
            <div class="field form-full">
              <label>Parecer oficial validado / Observações do Recrutador *</label>
              <textarea class="textarea" id="iaObs" style="min-height:100px" oninput="cmState.iaObs=this.value" placeholder="Revise ou complemente o texto do parecer prévio antes de confirmar...">${esc(cmState.iaObs)}</textarea>
            </div>
            <div class="field form-full">
              <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:500;cursor:pointer">
                <input type="checkbox" id="iaRegPar" ${cmState.iaRegParecer?"checked":""} onchange="cmState.iaRegParecer=this.checked">
                Registrar também na aba "Histórico, Pareceres e Etapas" e na Ficha PDF do candidato
              </label>
            </div>
          </div>
          <div style="margin-top:14px;display:flex;justify-content:flex-end;gap:10px">
            <button class="btn btn-primary" onclick="confirmarAvaliacaoHumanaIA('${esc(c.id)}')">${IC.check}<span>Confirmar avaliação humana</span></button>
          </div>
        </div>
      `}
    `;
  } else if (cmState.tab === "historico") {
    const etapasSel = getEtapasOficiais();
    const selEt = cmState.selectedEtapa || c.etapa;
    body = `
      ${admissionBanner}
      <div class="cards-grid-2">
        <div class="card" style="padding:18px 20px">
          <h4 style="font-size:15px;margin-bottom:4px">Parecer e movimentação de etapa</h4>
          <p style="font-size:12.5px;color:var(--ink-3);margin-bottom:14px">Assinado por ${esc(rh.user.nome)} · O status é definido automaticamente pela etapa.</p>
          <div class="form-grid">
            <div class="field">
              <label>Etapa do candidato</label>
              <select class="select" id="pEtapa" onchange="cmState.selectedEtapa=this.value;renderCandidateModal()">
                ${etapasSel.map(et => `<option value="${esc(et)}" ${selEt===et?"selected":""}>${esc(et)}</option>`).join("")}
              </select>
            </div>
            <div class="field"><label>Avaliação (Nota)</label>
              <select class="select" id="pNota" onchange="cmState.draftNota=Number(this.value)">
                <option value="5" ${cmState.draftNota===5?"selected":""}>5 / 5 — Excelente</option>
                <option value="4" ${cmState.draftNota===4?"selected":""}>4 / 5 — Bom</option>
                <option value="3" ${cmState.draftNota===3?"selected":""}>3 / 5 — Regular</option>
                <option value="2" ${cmState.draftNota===2?"selected":""}>2 / 5 — Abaixo do esperado</option>
                <option value="1" ${cmState.draftNota===1?"selected":""}>1 / 5 — Não aderente</option>
              </select>
            </div>
            <div class="field form-full"><label>Parecer / Observações</label>
              <textarea class="textarea" id="pTxt" oninput="cmState.draftTxt=this.value" placeholder="Registre percepções técnicas, comportamento e aderência à vaga...">${esc(cmState.draftTxt)}</textarea>
            </div>
          </div>

          <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <button class="btn btn-primary" onclick="decidirEtapa('${esc(c.id)}','${esc(selEt)}',false)">Salvar</button>
            ${selEt === "Aprovado" ? (alreadyAdm
              ? `<button class="btn btn-gold" onclick="closeModal();rh.tab='admissao';render()">Abrir na Admissão</button>`
              : `<button class="btn btn-gold" onclick="decidirEtapa('${esc(c.id)}','Aprovado',true)">Iniciar Admissão</button>`) : ""}
            ${selEt === "Não Aprovado"
              ? `<button class="btn btn-danger" onclick="decidirEtapa('${esc(c.id)}','Não Aprovado',false,true)">Agradecer a candidatura</button>` : ""}
          </div>

          <div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--divider)">
            <h4 style="font-size:13.5px;margin-bottom:10px">Pareceres registrados (${c.pareceres.length})</h4>
            ${c.pareceres.map(p => `<div style="background:var(--surface-subtle);border:1px solid var(--border);border-radius:8px;padding:10px 12px;margin-bottom:8px"><div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px"><strong>${esc(p.autor)}</strong><span class="badge b-gray">Nota ${p.nota}/5 · ${esc(p.recomendacao)}</span></div><p style="font-size:13px;color:var(--ink-2)">${esc(p.texto)}</p><div style="font-size:11px;color:var(--ink-3);margin-top:4px">${esc(p.data)}</div></div>`).join("") || `<p style="font-size:13px;color:var(--ink-3)">Nenhum parecer registrado ainda.</p>`}
          </div>
        </div>
        <div class="card" style="padding:18px 20px">
          <h4 style="font-size:15px;margin-bottom:14px">Linha do tempo</h4>
          <div class="timeline">${c.historico.map(h => `<div class="tl-item"><div class="tl-meta"><strong>${esc(h.autor)}</strong><span>${esc(h.data)}</span></div><div style="font-size:12.5px;color:var(--ink-2)">${esc(h.texto)}</div></div>`).join("")}</div>
        </div>
      </div>
    `;
  } else {
    body = `
      <div class="card" style="padding:20px">
        <div class="form-grid">
          <div class="field form-full"><label>Mensagem padrão (Template)</label>
            <select class="select" onchange="selectTpl(this.value)">${rh.data.templates_msg.map(t=>`<option value="${esc(t.id)}" ${cmState.tplId===t.id?"selected":""}>[${esc(t.categoria)}] ${esc(t.titulo)}</option>`).join("")}</select>
          </div>
          <div class="field form-full"><label>Assunto (E-mail)</label><input class="input" value="${esc(cmState.msgAssunto)}" oninput="cmState.msgAssunto=this.value"></div>
          <div class="field form-full"><label>Mensagem</label><textarea class="textarea" style="min-height:145px" oninput="cmState.msgBody=this.value">${esc(cmState.msgBody)}</textarea></div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">
          <button class="btn btn-wpp" onclick="sendComm('whatsapp')">${IC.phone}<span>Enviar WhatsApp (${maskPhone(c.whatsapp)})</span></button>
          <button class="btn btn-primary" onclick="sendComm('email')">${IC.mail}<span>Enviar E-mail (${esc(c.email)})</span></button>
        </div>
      </div>
    `;
  }

  document.getElementById("modalRoot").innerHTML = `
    <div class="modal-backdrop">
      <div class="modal modal-lg">
        <div class="modal-head">
          <div>
            <h3>${esc(c.nome)} <span class="score-pill score-${ad.level}" style="margin-left:8px;vertical-align:middle">${ad.score}% aderência</span></h3>
            <div class="modal-head-sub">${esc(v?.titulo||"")} · Etapa: ${esc(c.etapa)} · Status: ${esc(c.status)}</div>
          </div>
          <div style="display:flex;align-items:center;gap:8px">
            <button class="btn btn-danger btn-sm" onclick="removerCandidatura('${esc(c.id)}','${esc(c.nome).replace(/'/g,"\\'")}')">${IC.trash}<span>Remover dessa vaga</span></button>
            <button class="modal-close" onclick="closeModal()">${IC.close}</button>
          </div>
        </div>
        <div class="modal-body">
          <div class="tabs-bar">
            <button class="tab-btn ${cmState.tab==="perfil"?"active":""}" onclick="cmState.tab='perfil';renderCandidateModal()">${IC.user}<span>Perfil e Aderência</span></button>
            <button class="tab-btn ${cmState.tab==="ia"?"active":""}" onclick="cmState.tab='ia';renderCandidateModal()">${IC.sparkles}<span>Parecer Prévio IA</span>${ia ? `<span class="ia-dot ${iaStatus==="pendente"?"ia-dot-warn":(iaStatus==="desconsiderado"?"ia-dot-gray":"ia-dot-ok")}"></span>` : ""}</button>
            <button class="tab-btn ${cmState.tab==="historico"?"active":""}" onclick="cmState.tab='historico';renderCandidateModal()">${IC.clock}<span>Histórico, Pareceres e Etapas (${c.pareceres.length})</span></button>
            <button class="tab-btn ${cmState.tab==="comunicacao"?"active":""}" onclick="cmState.tab='comunicacao';renderCandidateModal()">${IC.message}<span>WhatsApp / E-mail</span></button>
            <a class="btn btn-gold btn-sm" style="margin-left:auto" href="${esc(fichaPdfUrl)}" target="_blank">${IC.fileText}<span>Ficha PDF</span></a>
          </div>
          ${body}
        </div>
      </div>
    </div>
  `;
}

async function removerCandidatura(cid, nome) {
  if (!confirm(`Remover definitivamente a candidatura de "${nome}" desta vaga?\n\nIsso apagará o registro, pareceres e currículo anexado desta vaga.`)) return;
  const res = await apiOperacao("remover_candidatura", { candidatura_id: cid });
  if (res.ok) { rh.selectedIds.delete(cid); closeModal(); showToast(`Candidatura de ${nome} removida.`); await refreshData(true); }
  else alert(res.erro || "Não foi possível remover.");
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
    showToast("Admissão iniciada. Candidato encaminhado para Gestão de Admissões.");
    closeModal(); rh.tab = "admissao"; render(); return;
  }
  if (abrirAgradecimento) {
    showToast("Candidato marcado como Não Aprovado. Mensagem de agradecimento pronta abaixo.");
    openCandidateModal(cid, "comunicacao"); return;
  }
  if (novaEtapa === "Não Aprovado" || novaEtapa === "Cancelado/Desistiu") {
    showToast(`Candidato movido para ${novaEtapa} e removido da fila ativa.`);
    closeModal(); return;
  }
  cmState.selectedEtapa = res.etapa || novaEtapa;
  showToast(`Salvo. Etapa: ${cmState.selectedEtapa} (${res.status}).`);
  renderCandidateModal();
}

async function runAnaliseIA(cid) {
  cmState.aiLoading = true; cmState.tab = "ia"; renderCandidateModal();
  const res = await apiOperacao("analisar_candidato_claude", { candidatura_id: cid });
  cmState.aiLoading = false;
  await refreshData(true);
  const ia = res?.analise;
  if (ia) {
    cmState.iaDecisao = "validado";
    cmState.iaNota = ia.score_aderencia >= 75 ? 5 : ia.score_aderencia >= 55 ? 4 : 3;
    cmState.iaRec = ia.score_aderencia >= 75 ? "Recomendo" : ia.score_aderencia >= 50 ? "Em avaliação" : "Não recomendo";
    cmState.iaObs = ia.resumo_executivo || "";
  }
  renderCandidateModal();
  showToast(ia?.usou_llm ? `Parecer prévio gerado via ${ia.origem}. Aguardando avaliação humana.` : "Parecer prévio gerado (leitura curricular + aderência). Aguardando avaliação humana.");
}

async function confirmarAvaliacaoHumanaIA(cid) {
  const decisao = document.getElementById("iaDecisao")?.value || cmState.iaDecisao;
  const nota = Number(document.getElementById("iaNota")?.value || cmState.iaNota || 4);
  const recomendacao = document.getElementById("iaRec")?.value || cmState.iaRec;
  const texto_parecer = (document.getElementById("iaObs")?.value || cmState.iaObs || "").trim();
  const registrar_como_parecer = !!document.getElementById("iaRegPar")?.checked;
  if (!texto_parecer) { alert("Informe o texto do parecer validado ou a justificativa da avaliação humana."); return; }

  const res = await apiOperacao("avaliar_parecer_ia", {
    candidatura_id: cid, decisao, nota, recomendacao, texto_parecer, registrar_como_parecer,
  });
  if (res && res.ok === false) { alert(res.erro || "Não foi possível registrar a avaliação humana."); return; }
  await refreshData(true);
  renderCandidateModal();
  showToast("Avaliação humana registrada e assinada no histórico do candidato.");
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
  showToast("Comunicação registrada no histórico.");
  await refreshData(true); renderCandidateModal();
}
async function sendAdmissao(cid) {
  await apiOperacao("enviar_para_admissao", { candidatura_id: cid });
  closeModal(); rh.tab = "admissao";
  showToast("Candidato encaminhado para Gestão de Admissões.");
  await refreshData(true);
}

// --- 4. GESTAO DE ADMISSOES (PADRAO TELA 2 GUPY) ---
function renderAdmissao() {
  const etapas = ["Todos", ...rh.data.etapas_admissao.filter(e => e !== "Cancelado/Desistiu")];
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
      <div><h2>Gestão de admissões</h2><p>Acompanhamento documental de pré-colaboradores até a integração com o Metadados</p></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn" onclick="exportMetadadosCSV()">${IC.download}<span>Layout Metadados (CSV)</span></button>
        <button class="btn" onclick="exportExcel('admissoes')">${IC.download}<span>Exportar Excel</span></button>
        <button class="btn btn-primary" onclick="openNewAdm()">${IC.plus}<span>Inserir pré-colaborador</span></button>
      </div>
    </div>

    <div class="stage-tabs">
      ${etapas.map(et => {
        const n = et==="Todos" ? rh.data.admissoes.length : rh.data.admissoes.filter(a=>a.etapa_admissao===et).length;
        return `<button class="stage-tab ${f.etapa===et?"active":""}" onclick="rh.admFilter.etapa='${esc(et)}';render()">${esc(et)} (${n})</button>`;
      }).join("")}
    </div>

    <div class="card filter-bar"><div class="filter-grid" style="grid-template-columns:2fr 1fr">
      <div class="field"><label>Busque por CPF, nome, código ou nome da vaga</label><input class="input" value="${esc(f.q)}" oninput="rh.admFilter.q=this.value;render()" placeholder="Digite para filtrar..."></div>
      <div class="field"><label>Filial</label><select class="select" onchange="rh.admFilter.filial=this.value;render()"><option value="">Todas as filiais</option>${filiais.map(fl=>`<option ${f.filial===fl?"selected":""}>${esc(fl)}</option>`).join("")}</select></div>
    </div></div>

    <div class="card table-wrap"><table>
      <thead><tr><th>Pré-colaborador</th><th>Etapa de admissão</th><th>Documentação</th><th>Código e nome da vaga</th><th>Data de admissão</th><th>Ação</th></tr></thead>
      <tbody>${list.map(a => {
        const vals = Object.values(a.docs||{}); const done = vals.filter(Boolean).length; const pct = vals.length?Math.round((done/vals.length)*100):0;
        return `<tr>
          <td><div style="display:flex;align-items:center;gap:11px"><div class="avatar">${esc(initials(a.nome))}</div><div><strong>${esc(a.nome)}</strong><div class="mono" style="color:var(--ink-3)">${esc(a.cpf)} · ${esc(a.filial)}</div></div></div></td>
          <td><span class="badge ${a.etapa_admissao==="Admissão concluída"?"b-green":a.etapa_admissao.includes("Metadados")||a.etapa_admissao.includes("confirmada")?"b-info":"b-gold"}">${esc(a.etapa_admissao)}</span></td>
          <td style="min-width:130px"><div style="font-size:12px;color:var(--ink-2);margin-bottom:4px;font-weight:600">${done}/${vals.length} (${pct}%)</div><div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div></td>
          <td><span class="mono" style="color:var(--ink-3)">[${esc(a.vaga_codigo)}]</span> ${esc(a.vaga_titulo)}</td>
          <td class="num">${formatDateBR(a.data_admissao)}</td>
          <td><button class="btn btn-primary btn-xs" onclick="openAdmModal('${esc(a.id)}')">Gerenciar</button></td>
        </tr>`;
      }).join("") || `<tr><td colspan="6" style="text-align:center;padding:30px;color:var(--ink-3)">Nenhum pré-colaborador nesta etapa.</td></tr>`}</tbody>
    </table></div>
  `;
}

function openAdmModal(id) {
  const a = rh.data.admissoes.find(x => x.id === id);
  const labels = { rg_cpf: "RG / CPF", ctps: "CTPS Digital", residencia: "Comprovante de Residência", aso: "ASO Admissional", bancarios: "Dados Bancários", beneficios: "Termo Benefícios (Alelo/Bradesco)", contrato: "Contrato Assinado" };
  document.getElementById("modalRoot").innerHTML = `<div class="modal-backdrop"><div class="modal modal-sm"><div class="modal-head"><div><h3>${esc(a.nome)}</h3><div class="modal-head-sub">[${esc(a.vaga_codigo)}] ${esc(a.vaga_titulo)}</div></div><button class="modal-close" onclick="closeModal()">${IC.close}</button></div><div class="modal-body">
    <div class="form-grid" style="margin-bottom:16px">
      <div class="field"><label>Etapa de admissão</label><select class="select" id="aEt">${rh.data.etapas_admissao.map(et=>`<option ${a.etapa_admissao===et?"selected":""}>${esc(et)}</option>`).join("")}</select></div>
      <div class="field"><label>Data prevista de admissão</label><input class="input" type="date" id="aDt" value="${esc(a.data_admissao)}"></div>
    </div>
    <div style="font-size:11.5px;font-weight:700;color:var(--ink-3);text-transform:uppercase;margin-bottom:8px">Checklist e anexo privado de documentos</div>
    ${Object.entries(labels).map(([k,l])=>`
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 11px;background:var(--surface-subtle);border:1px solid var(--border);border-radius:8px;margin-bottom:7px">
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:13px"><input type="checkbox" id="ad_${k}" ${a.docs[k]?"checked":""}> ${esc(l)}</label>
        <label class="btn btn-xs" style="cursor:pointer;margin:0">${IC.paperclip}<span>Anexar</span><input type="file" accept=".pdf,.jpg,.jpeg,.png" style="display:none" onchange="uploadAdmDoc('${esc(a.id)}','${k}',this.files[0])"></label>
      </div>
    `).join("")}
  </div><div class="modal-foot"><button class="btn" onclick="closeModal()">Fechar</button><button class="btn btn-primary" onclick="saveAdm('${esc(a.id)}')">Salvar admissão</button></div></div></div>`;
}
async function uploadAdmDoc(admId, docKey, file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    await apiOperacao("anexar_doc_admissao", { admissao_id: admId, doc_key: docKey, arquivo_nome: file.name, arquivo_base64: reader.result });
    showToast(`Documento "${file.name}" anexado.`);
    await refreshData(true); openAdmModal(admId);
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
  showToast("Layout CSV para Metadados exportado.");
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
  showToast(res.removido_admissao ? "Pré-colaborador removido da esteira (Cancelado/Desistiu)." : "Admissão atualizada.");
  await refreshData(true);
}
function openNewAdm() {
  document.getElementById("modalRoot").innerHTML = `<div class="modal-backdrop"><div class="modal modal-sm"><div class="modal-head"><h3>Inserir pré-colaborador</h3><button class="modal-close" onclick="closeModal()">${IC.close}</button></div><div class="modal-body"><div class="form-grid">
    <div class="field form-full"><label>Nome completo *</label><input class="input" id="naNome"></div>
    <div class="field"><label>CPF *</label><input class="input mono" id="naCpf" oninput="this.value=maskCPF(this.value)" placeholder="000.000.000-00"></div>
    <div class="field"><label>Data prevista</label><input class="input" type="date" id="naDt" value="${todayISO()}"></div>
    <div class="field form-full"><label>Vaga</label><select class="select" id="naVaga">${rh.data.vagas.map(v=>`<option value="${esc(v.id)}">[${esc(v.codigo)}] ${esc(v.titulo)}</option>`).join("")}</select></div>
  </div></div><div class="modal-foot"><button class="btn" onclick="closeModal()">Cancelar</button><button class="btn btn-primary" onclick="saveNewAdm()">Cadastrar</button></div></div></div>`;
}
async function saveNewAdm() {
  const nome = document.getElementById("naNome").value.trim(), cpf = document.getElementById("naCpf").value.trim();
  if (!nome || onlyDigits(cpf).length !== 11) return alert("Informe nome e CPF completo.");
  await apiOperacao("criar_admissao", { nome, cpf, data_admissao: document.getElementById("naDt").value, vaga_id: document.getElementById("naVaga").value });
  closeModal(); showToast("Pré-colaborador cadastrado."); await refreshData(true);
}

// --- 5. MENSAGENS PADRAO ---
function renderTemplates() {
  return `
    <div class="page-head">
      <div><h2>Mensagens padrão</h2><p>Modelos reutilizáveis para WhatsApp e E-mail · Variáveis: <code class="mono">{{nome}}</code>, <code class="mono">{{vaga}}</code>, <code class="mono">{{filial}}</code>, <code class="mono">{{etapa}}</code>, <code class="mono">{{recrutador}}</code></p></div>
      <button class="btn btn-primary" onclick="openTplModal()">${IC.plus}<span>Novo modelo</span></button>
    </div>
    <div class="cards-grid-2">${rh.data.templates_msg.map(t => `<div class="card" style="padding:20px;display:flex;flex-direction:column;gap:10px">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
        <div><h4 style="font-size:15px;margin-bottom:5px">${esc(t.titulo)}</h4><div style="display:flex;gap:6px"><span class="badge b-gold">${esc(t.categoria)}</span><span class="badge b-green">${esc(t.canal)}</span></div></div>
        <div style="display:flex;gap:5px"><button class="btn btn-xs" onclick="openTplModal('${esc(t.id)}')">${IC.edit}</button><button class="btn btn-danger btn-xs" onclick="delTpl('${esc(t.id)}')">${IC.trash}</button></div>
      </div>
      <div style="font-size:12px;color:var(--ink-3)"><strong>Assunto:</strong> ${esc(t.assunto)}</div>
      <div style="background:var(--surface-subtle);border:1px solid var(--border);border-radius:8px;padding:12px;font-size:13px;color:var(--ink-2);white-space:pre-line;flex:1">${esc(t.corpo)}</div>
    </div>`).join("")}</div>
  `;
}
function openTplModal(tid = null) {
  const t = tid ? rh.data.templates_msg.find(x => x.id === tid) : { id: "", titulo: "", canal: "Ambos", categoria: "Entrevista", assunto: "Maqcampo — {{vaga}}", corpo: "Olá, {{nome}}!\n\n" };
  window._tId = t.id;
  document.getElementById("modalRoot").innerHTML = `<div class="modal-backdrop"><div class="modal modal-sm"><div class="modal-head"><h3>${tid?"Editar modelo":"Novo modelo de mensagem"}</h3><button class="modal-close" onclick="closeModal()">${IC.close}</button></div><div class="modal-body"><div class="form-grid">
    <div class="field form-full"><label>Título *</label><input class="input" id="tTit" value="${esc(t.titulo)}"></div>
    <div class="field"><label>Canal</label><select class="select" id="tCan">${["Ambos","WhatsApp","E-mail"].map(c=>`<option ${t.canal===c?"selected":""}>${c}</option>`).join("")}</select></div>
    <div class="field"><label>Categoria</label><select class="select" id="tCat">${["Entrevista","Aprovação","Encerramento","Admissão"].map(c=>`<option ${t.categoria===c?"selected":""}>${c}</option>`).join("")}</select></div>
    <div class="field form-full"><label>Assunto (E-mail)</label><input class="input" id="tAss" value="${esc(t.assunto)}"></div>
    <div class="field form-full"><label>Corpo da mensagem *</label><textarea class="textarea" style="min-height:135px" id="tCor">${esc(t.corpo)}</textarea></div>
  </div></div><div class="modal-foot"><button class="btn" onclick="closeModal()">Cancelar</button><button class="btn btn-primary" onclick="saveTpl()">Salvar modelo</button></div></div></div>`;
}
async function saveTpl() {
  const titulo = document.getElementById("tTit").value.trim(), corpo = document.getElementById("tCor").value.trim();
  if (!titulo || !corpo) return alert("Preencha título e mensagem.");
  await apiOperacao("salvar_template", { id: window._tId, titulo, canal: document.getElementById("tCan").value, categoria: document.getElementById("tCat").value, assunto: document.getElementById("tAss").value, corpo });
  closeModal(); showToast("Modelo salvo."); await refreshData(true);
}
async function delTpl(id) { if (!confirm("Excluir modelo?")) return; await apiOperacao("excluir_template", { id }); await refreshData(true); }

// --- 6. RELATORIOS & LGPD (PADRAO TELA 5 GUPY) ---
function getReportDS(key) {
  if (key === "vagas") return { title: "Relatório de Vagas — Grupo Maqcampo", cols: ["Código","Unidade de Negócio","Vaga","Filial","Tipo","Posições","Inscrições","Publicada","Prazo","Status"], rows: rh.data.vagas.map(v=>[v.codigo,v.unidade_negocio||"Máquinas",v.titulo,v.filial,v.tipo,v.posicoes,getCandsByVaga(v.id).length,formatDateBR(v.publicada_em),formatDateBR(v.prazo_contratacao),v.status]) };
  if (key === "candidaturas") return { title: "Relatório de Candidaturas e Candidatos — Grupo Maqcampo", cols: ["Protocolo","Nome","CPF","WhatsApp","2º Contato","E-mail","Cidade/UF","Unidade de Negócio","Vaga","Etapa","Aderência","Status","Pareceres","Data","LGPD"], rows: rh.data.candidaturas.map(c=>{ const v=getVaga(c.vaga_id); return [c.id,c.nome,c.cpf,maskPhone(c.whatsapp),c.telefone_secundario?maskPhone(c.telefone_secundario):"",c.email,`${c.cidade}/${c.uf}`,v?.unidade_negocio||"Máquinas",v?.titulo||"",c.etapa,`${c.aderencia.score}%`,c.status,c.pareceres.length,formatDateBR(c.data_inscricao),c.lgpd?.aceito_em||""]; }) };
  if (key === "etapas") { const m={}; rh.data.candidaturas.forEach(c=>m[c.etapa]=(m[c.etapa]||0)+1); const tot=Math.max(1,rh.data.candidaturas.length); return { title: "Relatório de Etapas e Funil", cols: ["Etapa","Candidatos","%"], rows: Object.entries(m).sort((a,b)=>b[1]-a[1]).map(([k,n])=>[k,n,`${Math.round((n/tot)*100)}%`]) }; }
  if (key === "admissoes") return { title: "Relatório de Admissões (Metadados)", cols: ["ID","Nome","CPF","Vaga","Filial","Etapa","Data"], rows: rh.data.admissoes.map(a=>[a.id,a.nome,a.cpf,`[${a.vaga_codigo}] ${a.vaga_titulo}`,a.filial,a.etapa_admissao,formatDateBR(a.data_admissao)]) };
  return { title: "Relatório de Governança e Exclusões LGPD", cols: ["ID","Titular","CPF","Solicitado em","Status","Responsável"], rows: rh.data.lgpd_exclusoes.map(e=>[e.id,e.nome,e.cpf_mask,formatDateBR(e.data_solicitacao),e.status,e.responsavel]) };
}
function renderRelatorios() {
  const cards = [
    { key: "vagas", ico: IC.briefcase, title: "Vagas", desc: "Informações gerais sobre vagas, prazos de contratação e volume de inscritos." },
    { key: "candidaturas", ico: IC.users, title: "Candidaturas", desc: "Informações sobre pessoas candidatas inscritas, contatos, aderência e pareceres." },
    { key: "etapas", ico: IC.barChart, title: "Etapas", desc: "Distribuição do funil de seleção por etapa da esteira." },
    { key: "admissoes", ico: IC.clipboard, title: "Admissões (Metadados)", desc: "Pré-colaboradores, progresso documental e datas de entrada." },
    { key: "lgpd", ico: IC.shield, title: "Exclusão de contas e LGPD", desc: "Registro de solicitações de eliminação de dados conforme Art. 18 da LGPD." },
  ];
  const ds = getReportDS(rh.selectedReport);
  return `
    <div class="page-head">
      <div><h2>Relatórios</h2><p>Selecione uma categoria para visualizar e exportar em Excel, CSV ou PDF formatado</p></div>
      <div style="display:flex;gap:8px" class="no-print">
        <button class="btn btn-primary" onclick="exportExcel('${rh.selectedReport}')">${IC.download}<span>Excel (.xlsx)</span></button>
        <button class="btn" onclick="exportCSV('${rh.selectedReport}')">${IC.download}<span>CSV</span></button>
        <button class="btn" onclick="window.print()">${IC.printer}<span>Imprimir / PDF</span></button>
      </div>
    </div>
    <div class="cards-grid-3 no-print">
      ${cards.map(c=>`
        <div class="report-card ${rh.selectedReport===c.key?"active":""}" onclick="rh.selectedReport='${c.key}';render()">
          <div>
            <div class="report-card-ico">${c.ico}</div>
            <h4>${esc(c.title)}</h4>
            <p>${esc(c.desc)}</p>
          </div>
          <span style="color:var(--ink-3);margin-top:4px">${IC.chevronRight}</span>
        </div>
      `).join("")}
    </div>
    <div class="card" style="padding:22px">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid var(--border);padding-bottom:14px;margin-bottom:16px;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:14px">
          <img src="logo-maqcampo-verde.png" alt="Grupo Maqcampo" style="height:26px">
          <div><h3 style="font-size:15.5px">${esc(ds.title)}</h3><div style="font-size:12px;color:var(--ink-3)">Emitido em ${formatDateBR(todayISO())} por ${esc(rh.user.nome)} · ${ds.rows.length} registro(s)</div></div>
        </div>
        <span class="badge b-green">Base atualizada</span>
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
  showToast("Relatório Excel exportado.");
}
function exportCSV(key) {
  const ds = getReportDS(key);
  const csv = [ds.cols, ...ds.rows].map(r=>r.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(";")).join("\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\uFEFF"+csv], {type:"text/csv"})); a.download = `Maqcampo_RH_${key}_${todayISO()}.csv`; a.click();
}

// --- 7. MIGRACAO GUPY ---
function renderMigracaoGupy() {
  const g = rh.gupyImport;
  const totalRows = g.rows.length;
  const infraAlert = totalRows > 4000
    ? `<div class="alert alert-warn" style="margin-top:14px"><strong>Volume elevado (${totalRows} linhas):</strong> Acima de 4.000 registros recomenda-se manter apenas os últimos 24 meses na base ativa ou migrar para banco PostgreSQL/Azure SQL.</div>`
    : (totalRows > 0 ? `<div class="alert alert-ok" style="margin-top:14px"><strong>Volume validado (${totalRows} linhas):</strong> Pronto para importação com verificação automática de duplicidade (1 CPF por vaga).</div>` : "");

  return `
    <div class="page-head">
      <div><h2>Migração da base Gupy</h2><p>Importe relatórios exportados da Gupy (.xlsx ou .csv) com validação automática de LGPD e duplicidades</p></div>
      <button class="btn" onclick="downloadGupySample()">${IC.download}<span>Baixar planilha modelo</span></button>
    </div>
    <div class="card" style="padding:22px">
      <div class="form-grid" style="margin-bottom:16px">
        <div class="field">
          <label>Tipo de relatório Gupy</label>
          <select class="select" onchange="rh.gupyImport.tipo=this.value;rh.gupyImport.result=null;render()">
            <option value="candidaturas" ${g.tipo==="candidaturas"?"selected":""}>Relatório de Candidaturas / Candidatos</option>
            <option value="vagas" ${g.tipo==="vagas"?"selected":""}>Relatório de Vagas</option>
            <option value="admissoes" ${g.tipo==="admissoes"?"selected":""}>Relatório de Admissões</option>
            <option value="lgpd_exclusoes" ${g.tipo==="lgpd_exclusoes"?"selected":""}>Relatório de Exclusões LGPD</option>
          </select>
        </div>
        <div class="field" style="display:flex;align-items:flex-end;padding-bottom:8px">
          <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:500;cursor:pointer">
            <input type="checkbox" ${g.ignorar24m?"checked":""} onchange="rh.gupyImport.ignorar24m=this.checked;render()">
            Proteção LGPD: ignorar candidaturas com mais de 24 meses
          </label>
        </div>
      </div>

      <div class="dropzone" onclick="document.getElementById('gupyFileInp').click()">
        <input type="file" id="gupyFileInp" accept=".xlsx,.xls,.csv" style="display:none" onchange="readGupyFile(this.files[0])">
        <div style="width:42px;height:42px;border-radius:10px;background:var(--brand-soft);color:var(--brand-green);margin:0 auto 10px;display:flex;align-items:center;justify-content:center">${IC.upload}</div>
        <strong>${g.filename ? `${esc(g.filename)} (${totalRows} linhas carregadas)` : "Clique para selecionar o arquivo .xlsx ou .csv exportado da Gupy"}</strong>
        <div style="font-size:12.5px;color:var(--ink-3);margin-top:4px">Mapeamento automático de CPF, Nome, E-mail, Telefone, Código da Vaga, Etapa, Status e Data</div>
      </div>

      ${infraAlert}
      ${g.result ? `<div class="alert alert-ok" style="margin-top:14px"><strong>Importação concluída (${esc(g.result.tipo)}):</strong> ${g.result.importados} inserido(s) · ${g.result.duplicados} duplicado(s) · ${g.result.ignorados_lgpd} descartado(s) pela regra LGPD 24m · ${g.result.erros} linha(s) incompleta(s).</div>` : ""}

      ${totalRows > 0 ? `
        <div style="margin-top:18px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px">
            <strong>Prévia das 5 primeiras linhas</strong>
            <button class="btn btn-primary" onclick="runGupyImport()" ${g.importing?"disabled":""}>${g.importing?"Importando...":`Importar ${totalRows} registro(s)`}</button>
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
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
      rh.gupyImport.filename = file.name; rh.gupyImport.rows = rows; rh.gupyImport.result = null;
      showToast(`Planilha lida (${rows.length} linhas).`); render();
    } catch (err) { alert("Arquivo inválido. Use .xlsx ou .csv."); }
  };
  reader.readAsArrayBuffer(file);
}
async function runGupyImport() {
  const g = rh.gupyImport; if (!g.rows.length) return;
  g.importing = true; render();
  try {
    g.result = await apiOperacao("importar_base_gupy", { tipo: g.tipo, linhas: g.rows, ignorar_mais_24_meses: g.ignorar24m });
    showToast(`Importação concluída: ${g.result.importados} registro(s).`);
    await refreshData(true);
  } finally { g.importing = false; render(); }
}
function downloadGupySample() {
  const cols = ["Código da vaga","Nome da vaga","Nome","CPF","E-mail","WhatsApp","Cidade","Estado","Escolaridade","Etapa","Status","Data de inscrição"];
  const rows = [
    ["19309-12781276","Assistente de Pátio - Brasília/CD","Carlos Alberto Migração","390.533.447-05","carlos.migracao@email.com","61998776655","Brasília","DF","Ensino Médio Completo","Entrevista RH","Em andamento","2026-11-28"],
    ["19309-12743917","Consultor Técnico - Cristalina (GO)","Roberto Antigo 2022","714.287.938-60","roberto.antigo@email.com","61991112222","Cristalina","GO","Técnico em Mecânica","Cadastro","Em andamento","2022-05-10"],
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([cols, ...rows]), "Gupy_Candidaturas");
  XLSX.writeFile(wb, "Modelo_Exportacao_Gupy_Teste.xlsx");
  showToast("Planilha modelo baixada.");
}

// --- 8. SETUP DA EMPRESA & EQUIPE ---
function renderSetupEquipe() {
  const ia = rh.data.ia_config || {
    provider: "auto", motor_ativo: "Motor Local + Leitura de Currículo", llm_ativa: false,
    gemini_configurada: false, gemini_mask: "", gemini_model: "gemini-3.5-flash-lite",
    claude_configurada: false, claude_mask: "", claude_model: "claude-sonnet-4-20250514",
    openai_configurada: false, openai_mask: "", openai_model: "gpt-4o-mini",
  };
  return `
    <div class="page-head">
      <div><h2>Setup da empresa</h2><p>Gerencie acessos do departamento de RH, motor de IA (Gemini / Claude / ChatGPT), integração e backup da base</p></div>
      <button class="btn btn-primary" onclick="openUserModal()">${IC.plus}<span>Adicionar usuário</span></button>
    </div>

    <div class="dash-grid">
      <div class="card panel">
        <div class="panel-head"><h3>Usuários do departamento (${rh.data.equipe_rh.length})</h3></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Colaborador</th><th>E-mail</th><th>Perfil</th><th>Ação</th></tr></thead>
          <tbody>${rh.data.equipe_rh.map(u => `<tr>
            <td><div style="display:flex;align-items:center;gap:10px"><div class="avatar">${esc(u.iniciais)}</div><strong>${esc(u.nome)}</strong></div></td>
            <td class="mono">${esc(u.email)}</td>
            <td><span class="badge b-green">${esc(u.perfil)}</span></td>
            <td>${u.email===rh.user.email?'<span class="badge b-gray">Sessão atual</span>':`<button class="btn btn-danger btn-xs" onclick="delRhUser('${esc(u.email)}')">Remover</button>`}</td>
          </tr>`).join("")}</tbody>
        </table></div>
      </div>

      <div class="card panel">
        <div class="panel-head"><h3>Integração e Governança</h3></div>
        <div style="display:grid;gap:12px;font-size:13px;color:var(--ink-2)">
          <div style="padding:14px;background:var(--surface-subtle);border:1px solid var(--border);border-radius:10px">
            <div style="font-size:11.5px;font-weight:700;color:var(--ink-3);text-transform:uppercase;margin-bottom:4px">API Conectada</div>
            <div class="mono" style="color:var(--ink)">${esc(CFG.MODO==="local_api"?CFG.LOCAL_API_BASE:CFG.POWER_AUTOMATE.URL_OPERACOES_RH)}</div>
          </div>
          <div style="padding:14px;background:var(--surface-subtle);border:1px solid var(--border);border-radius:10px">
            <div style="font-size:11.5px;font-weight:700;color:var(--ink-3);text-transform:uppercase;margin-bottom:4px">Portal Público do Candidato</div>
            <div class="mono" style="color:var(--ink);margin-bottom:8px">${esc(CFG.PORTAL_CANDIDATO_URL)}</div>
            <button class="btn btn-xs" onclick="navigator.clipboard?.writeText('${esc(CFG.PORTAL_CANDIDATO_URL)}');showToast('URL copiada.')">${IC.link}<span>Copiar link</span></button>
          </div>
          <div style="padding:14px;background:var(--brand-soft);border:1px solid var(--brand-border);border-radius:10px">
            <div style="font-size:12px;font-weight:700;color:var(--brand-dark);margin-bottom:4px">Governança LGPD e Backup</div>
            <div style="margin-bottom:10px">Retenção: <strong>24 meses</strong> · DPO: <strong>lgpd@maqcampo.com.br</strong> · Trava ativa: <strong>1 CPF por vaga</strong>.</div>
            <a class="btn btn-primary btn-xs" href="${esc(CFG.LOCAL_API_BASE)}/api/rh/backup-zip?token=${encodeURIComponent(rh.token)}" target="_blank">${IC.download}<span>Baixar backup completo (Banco + PDFs .zip)</span></a>
          </div>
        </div>
      </div>
    </div>

    <div class="card panel" style="margin-top:20px">
      <div class="panel-head">
        <div>
          <h3>Motor de IA para Parecer Prévio e Análise Curricular</h3>
          <p style="font-size:12.5px;color:var(--ink-3);margin-top:2px">Conecte Google Gemini (gratuito), Claude ou ChatGPT. CPF, e-mail e telefones são omitidos antes do envio e todos os pareceres exigem avaliação humana obrigatória.</p>
        </div>
        <span class="badge ${ia.llm_ativa?"b-green":"b-warn"}">Ativo: ${esc(ia.motor_ativo)}</span>
      </div>

      <div class="field" style="margin-bottom:16px">
        <label>Provedor de IA utilizado na geração do parecer prévio</label>
        <select class="select" id="cfgIaProv">
          <option value="auto" ${ia.provider==="auto"?"selected":""}>Automático (Gemini → Claude → ChatGPT → Motor Local)</option>
          <option value="gemini" ${ia.provider==="gemini"?"selected":""}>Google Gemini (Recomendado — plano gratuito disponível)</option>
          <option value="claude" ${ia.provider==="claude"?"selected":""}>Claude — Anthropic</option>
          <option value="openai" ${ia.provider==="openai"?"selected":""}>ChatGPT — OpenAI</option>
          <option value="local" ${ia.provider==="local"?"selected":""}>Apenas Motor Local (sem chamadas externas)</option>
        </select>
      </div>

      <div class="cards-grid-3" style="margin-bottom:16px">
        <div class="card" style="padding:16px;background:var(--brand-soft);border-color:var(--brand-border);box-shadow:none">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:10px;flex-wrap:wrap">
            <strong style="font-size:14px;color:var(--brand-dark)">Google Gemini</strong>
            <span class="badge ${ia.gemini_configurada?"b-green":"b-gold"}">${ia.gemini_configurada ? `Configurada (${esc(ia.gemini_mask)})` : "Gratuito"}</span>
          </div>
          <div class="field" style="margin-bottom:10px">
            <label>Chave API Gemini (aistudio.google.com/apikey)</label>
            <input class="input mono" type="password" id="cfgGeminiKey" placeholder="AQ... ou AIzaSy...">
          </div>
          <div class="field">
            <label>Modelo Gemini</label>
            <select class="select" id="cfgGeminiModel">
              ${["gemini-3.5-flash-lite","gemini-flash-lite-latest","gemini-3.5-flash"].map(m=>`<option value="${m}" ${ia.gemini_model===m?"selected":""}>${m}</option>`).join("")}
            </select>
          </div>
        </div>

        <div class="card" style="padding:16px;background:var(--surface-subtle);box-shadow:none">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:10px;flex-wrap:wrap">
            <strong style="font-size:14px">Claude (Anthropic)</strong>
            <span class="badge ${ia.claude_configurada?"b-green":"b-gray"}">${ia.claude_configurada ? `Configurada (${esc(ia.claude_mask)})` : "Opcional"}</span>
          </div>
          <div class="field" style="margin-bottom:10px">
            <label>Chave API Claude</label>
            <input class="input mono" type="password" id="cfgClaudeKey" placeholder="sk-ant-api03-...">
          </div>
          <div class="field">
            <label>Modelo Claude</label>
            <select class="select" id="cfgClaudeModel">
              ${["claude-sonnet-4-20250514","claude-3-5-sonnet-latest","claude-3-5-haiku-latest"].map(m=>`<option value="${m}" ${ia.claude_model===m?"selected":""}>${m}</option>`).join("")}
            </select>
          </div>
        </div>

        <div class="card" style="padding:16px;background:var(--surface-subtle);box-shadow:none">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:10px;flex-wrap:wrap">
            <strong style="font-size:14px">ChatGPT (OpenAI)</strong>
            <span class="badge ${ia.openai_configurada?"b-green":"b-gray"}">${ia.openai_configurada ? `Configurada (${esc(ia.openai_mask)})` : "Opcional"}</span>
          </div>
          <div class="field" style="margin-bottom:10px">
            <label>Chave API OpenAI</label>
            <input class="input mono" type="password" id="cfgOpenaiKey" placeholder="sk-proj-...">
          </div>
          <div class="field">
            <label>Modelo ChatGPT</label>
            <select class="select" id="cfgOpenaiModel">
              ${["gpt-4o-mini","gpt-4o","gpt-4.1-mini"].map(m=>`<option value="${m}" ${ia.openai_model===m?"selected":""}>${m}</option>`).join("")}
            </select>
          </div>
        </div>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <div style="font-size:12px;color:var(--ink-3)">No Render (nuvem): cadastre <code class="mono">GEMINI_API_KEY</code> em <strong>Render → Environment</strong> para a chave permanecer ativa após reinícios.</div>
        <div style="display:flex;gap:8px">
          <button class="btn" onclick="testarConfigIA()">${IC.sparkles}<span>Testar conexão IA</span></button>
          <button class="btn btn-primary" onclick="salvarConfigIA()">Salvar configuração de IA</button>
        </div>
      </div>
    </div>
  `;
}

async function salvarConfigIA() {
  const payload = {
    provider: document.getElementById("cfgIaProv").value,
    gemini_model: document.getElementById("cfgGeminiModel").value,
    claude_model: document.getElementById("cfgClaudeModel").value,
    openai_model: document.getElementById("cfgOpenaiModel").value,
  };
  const gk = document.getElementById("cfgGeminiKey").value.trim();
  const ck = document.getElementById("cfgClaudeKey").value.trim();
  const ok = document.getElementById("cfgOpenaiKey").value.trim();
  if (gk) payload.gemini_api_key = gk;
  if (ck) payload.claude_api_key = ck;
  if (ok) payload.openai_api_key = ok;
  const res = await apiOperacao("salvar_config_ia", payload);
  if (res && res.ok) {
    showToast(`Configuração salva. Motor ativo: ${res.ia_config?.motor_ativo || "OK"}.`);
    await refreshData(true);
  } else {
    alert(res?.erro || "Erro ao salvar configuração de IA.");
  }
}

async function testarConfigIA() {
  const prov = document.getElementById("cfgIaProv").value;
  showToast("Testando conexão com o motor de IA...");
  const res = await apiOperacao("testar_conexao_ia", { provider: prov });
  if (res && res.ok) alert(res.mensagem || "Conexão validada com sucesso.");
  else alert(res?.erro || "Falha ao conectar com a LLM.");
}

function openUserModal() {
  document.getElementById("modalRoot").innerHTML = `<div class="modal-backdrop"><div class="modal modal-sm"><div class="modal-head"><h3>Novo usuário do departamento</h3><button class="modal-close" onclick="closeModal()">${IC.close}</button></div><div class="modal-body"><div class="form-grid">
    <div class="field form-full"><label>Nome completo *</label><input class="input" id="uNome" placeholder="Ex: Maria Clara"></div>
    <div class="field form-full"><label>E-mail corporativo *</label><input class="input" id="uEmail" placeholder="maria.clara@maqcampo.com.br"></div>
    <div class="field"><label>Perfil de acesso</label><select class="select" id="uPerf"><option>Analista de R&amp;S</option><option>Business Partner RH</option><option>Departamento Pessoal (Metadados)</option><option>Gestor Requisitante</option><option>Admin RH</option></select></div>
    <div class="field"><label>Senha inicial</label><input class="input" id="uSen" value="maqcampo2026"></div>
  </div></div><div class="modal-foot"><button class="btn" onclick="closeModal()">Cancelar</button><button class="btn btn-primary" onclick="saveRhUser()">Cadastrar acesso</button></div></div></div>`;
}
async function saveRhUser() {
  const nome = document.getElementById("uNome").value.trim(), email = document.getElementById("uEmail").value.trim();
  if (!nome || !email.includes("@")) return alert("Informe nome e e-mail corporativo válido.");
  await apiOperacao("salvar_usuario_rh", { nome, email, perfil: document.getElementById("uPerf").value, senha: document.getElementById("uSen").value });
  closeModal(); showToast(`Usuário ${nome} cadastrado.`); await refreshData(true);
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
