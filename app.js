const GITHUB_USER = "A-Graterol";
const EXCLUDED_REPOS = new Set(["A-Graterol", "A-Graterol.github.io", "para-valeria"]);
const REPOS_CACHE_KEY = "agraterol_repos_cache_v4";
const CACHE_TTL_MS = 15 * 60 * 1000;

const REPO_LOGOS = {
  "Valkyrie-PC": "assets/valkyrie-logo.png",
  "AetherDesk-App": "assets/aetherdesk-logo.jpg",
  "AntiCord": "assets/anticord-logo.jpg",
  "SVP": "assets/svp-logo.png",
  "CRM-NOTAS": "assets/crm-logo.png",
  "finanzas-pro-ve": "assets/finanzas-logo.jpg",
};

// Muestras visuales (apps públicas + muestras no funcionales de sistemas privados/homelab)
const SHOWCASES = [
  {
    id: "aetherdesk",
    title: "AetherDesk",
    badge: "APP PÚBLICA · ESCRITORIO REMOTO",
    isPrivate: false,
    logo: "assets/aetherdesk-logo.jpg",
    preview: "assets/aetherdesk-preview.jpg",
    description: "Escritorio remoto rápido, privado y gratuito para Windows y Móvil (PWA) con bridge nativo en C# y relay WebRTC en Docker.",
    stack: ["Electron", "WebRTC", "C#", "Docker", "PWA"],
    repoUrl: "https://github.com/A-Graterol/AetherDesk-App",
    note: "Cliente multiplataforma · Lanzamientos públicos en GitHub",
  },
  {
    id: "anticord",
    title: "AntiCord",
    badge: "APP PÚBLICA · VOZ & STREAMING",
    isPrivate: false,
    logo: "assets/anticord-logo.jpg",
    preview: "assets/anticord-preview.jpg",
    description: "Plataforma de comunicación en tiempo real con chat, canales de voz WebRTC, streaming 4K y soundboard sin paywalls.",
    stack: ["WebRTC", "Electron", "React", "Python"],
    repoUrl: "https://github.com/A-Graterol/AntiCord",
    note: "v1.0.0 Beta Pública",
  },
  {
    id: "homelab",
    title: "Aetherion Homelab & JARVIS NOC",
    badge: "SERVIDOR PRIVADO · SOLO MUESTRA",
    isPrivate: true,
    logo: "assets/homelab-logo.jpg",
    preview: "assets/homelab-preview.jpg",
    description: "Panel de monitoreo para servidor Ubuntu, salud de contenedores Docker, estado de Cloudflare Tunnel y automatización proactiva.",
    stack: ["Ubuntu Server", "Docker", "Cloudflare Tunnel", "Python", "Systemd"],
    repoUrl: "",
    note: "Sistema interno privado — Captura demostrativa sin endpoints ni IPs reales",
  },
  {
    id: "valkyrie",
    title: "Valkyrie-PC",
    badge: "APP PÚBLICA · SUITE WINDOWS RUST",
    isPrivate: false,
    logo: "assets/valkyrie-logo.png",
    preview: "assets/valkyrie-preview.jpg",
    description: "Suite universal todo-en-uno para Windows 10/11 en Rust + WebView2: telemetría AMD/NVIDIA/Intel, Gaming Boost, Mini-HUD, limpieza profunda, escudo de privacidad, speedtest, control móvil LAN con PIN y analizador BSOD.",
    stack: ["Rust", "WebView2", "Win32 API", "JavaScript", "Inno Setup"],
    repoUrl: "https://github.com/A-Graterol/Valkyrie-PC",
    note: "v10.5.0 Pro · SHA-256/HTTP/Clipboard 100% Rust nativo + 9/9 cargo test + Onboarding v2 + GitHub Actions CI/CD · ES/EN/PT",
  },
  {
    id: "crm-notas",
    title: "CRM-NOTAS",
    badge: "APP PÚBLICA · FULL-STACK SQLITE",
    isPrivate: false,
    logo: "assets/crm-logo.png",
    preview: "assets/crm-preview.png",
    description: "Gestor de notas en Node.js, Express y SQLite con búsqueda en tiempo real, prioridades, exportación JSON/Markdown y tema dual.",
    stack: ["Node.js", "Express", "SQLite", "HTML5", "CSS3"],
    repoUrl: "https://github.com/A-Graterol/CRM-NOTAS",
    note: "Captura real de la interfaz",
  },
  {
    id: "svp-security",
    title: "SVP & Security AG",
    badge: "REDES & AUDITORÍA",
    isPrivate: false,
    logo: "assets/svp-logo.png",
    preview: "assets/security-ag-logo.png",
    description: "SVP (Sistema Virtual de Puertos) en Python/Flask con perfiles MikroTik/Web/DB, evaluación de riesgo y exportación PDF/JSON/CSV.",
    stack: ["Python", "Flask", "SQLite", "Networking", "ReportLab"],
    repoUrl: "https://github.com/A-Graterol/SVP",
    note: "Escáner concurrente con ThreadPoolExecutor",
  },
];

let allRepos = [];
let allIdeas = [];
let activeFilter = "all";

const showcaseGrid = document.getElementById("showcaseGrid");
const projectsGrid = document.getElementById("projectsGrid");
const ideasGrid = document.getElementById("ideasGrid");
const syncStatus = document.getElementById("syncStatus");
const metricRepos = document.getElementById("metricRepos");
const metricIdeas = document.getElementById("metricIdeas");

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function classifyRepo(repo) {
  const hay = `${repo.name} ${repo.description || ""} ${(repo.topics || []).join(" ")} ${repo.language || ""}`.toLowerCase();
  if (/(ia|ai|llm|agent|jarvis|auto|bot)/.test(hay)) return "ia";
  if (/(svp|network|port-scanner|mikrotik|ftth|docker|ssh|cyber|infra|proxy)/.test(hay)) return "redes";
  if (/(valkyrie|rust|webview2|aetherdesk|anticord|electron|desktop|windows|csharp|webrtc|pwa)/.test(hay)) return "desktop";
  return "web";
}

function formatDate(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("es-ES", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
}

function renderShowcases() {
  showcaseGrid.innerHTML = SHOWCASES.map(
    (item) => `
    <article class="glass-card showcase-card">
      <div class="showcase-media">
        <img class="preview-img" src="${escapeHtml(item.preview)}" alt="Vista previa de ${escapeHtml(item.title)}" loading="lazy" />
        <img class="showcase-logo-badge" src="${escapeHtml(item.logo)}" alt="Logo ${escapeHtml(item.title)}" />
        <span class="showcase-type-pill ${item.isPrivate ? "private" : ""}">${item.isPrivate ? "Muestra Privada" : "Público"}</span>
      </div>
      <div class="showcase-body">
        <div>
          <span class="eyebrow mono">${escapeHtml(item.badge)}</span>
          <h3 class="card-title">${escapeHtml(item.title)}</h3>
          <p class="card-desc" style="margin-top:0.45rem;">${escapeHtml(item.description)}</p>
          <div class="tags" style="margin-top:0.8rem;">
            ${item.stack.map((s) => `<span class="tag">${escapeHtml(s)}</span>`).join("")}
          </div>
        </div>
        <div class="showcase-actions">
          <button class="btn btn-glass btn-sm preview-open-btn" data-id="${escapeHtml(item.id)}" type="button">
            Ampliar Muestra
          </button>
          ${
            item.repoUrl
              ? `<a class="card-link mono" href="${escapeHtml(item.repoUrl)}" target="_blank" rel="noopener noreferrer">GitHub &rarr;</a>`
              : `<span class="mono muted" style="font-size:0.75rem;">Solo Visualización</span>`
          }
        </div>
      </div>
    </article>`
  ).join("");

  showcaseGrid.querySelectorAll(".preview-open-btn").forEach((btn) => {
    btn.addEventListener("click", () => openPreviewModal(btn.dataset.id));
  });
}

function renderRepos() {
  if (activeFilter === "ideas") {
    projectsGrid.innerHTML = `<div class="glass-card skeleton-card">Filtro activo: <strong>Ideas / Lab</strong>. Revisa la sección inferior de Laboratorio de Ideas.</div>`;
    return;
  }

  const filtered = allRepos.filter((repo) => {
    if (activeFilter === "all") return true;
    return classifyRepo(repo) === activeFilter;
  });

  if (!filtered.length) {
    projectsGrid.innerHTML = `<div class="glass-card skeleton-card">No hay repositorios públicos en esta categoría todavía.</div>`;
    return;
  }

  projectsGrid.innerHTML = filtered
    .map((repo) => {
      const lang = repo.language || (repo.topics?.includes("electron") ? "Electron" : "Multi-Stack");
      const topics = (repo.topics || []).slice(0, 5);
      const logo = REPO_LOGOS[repo.name];
      return `
        <article class="glass-card project-card">
          <div>
            <div class="card-top">
              <div class="repo-brand">
                ${logo ? `<img class="repo-logo-sm" src="${escapeHtml(logo)}" alt="Logo ${escapeHtml(repo.name)}" />` : ""}
                <h3 class="card-title">${escapeHtml(repo.name)}</h3>
              </div>
              <span class="lang-pill">${escapeHtml(lang)}</span>
            </div>
            <p class="card-desc" style="margin-top:0.55rem;">
              ${escapeHtml(repo.description || "Proyecto técnico en GitHub.")}
            </p>
            ${
              topics.length
                ? `<div class="tags" style="margin-top:0.85rem;">${topics
                    .map((t) => `<span class="tag">#${escapeHtml(t)}</span>`)
                    .join("")}</div>`
                : ""
            }
          </div>
          <div class="card-footer">
            <span class="mono">Act: ${escapeHtml(formatDate(repo.updated_at))}</span>
            <a class="card-link" href="${escapeHtml(repo.html_url)}" target="_blank" rel="noopener noreferrer">
              Ver repositorio &rarr;
            </a>
          </div>
        </article>
      `;
    })
    .join("");
}

function statusClass(status) {
  const s = (status || "").toLowerCase();
  if (s.includes("desarrollo")) return "status-desarrollo";
  if (s.includes("prototipo")) return "status-prototipo";
  return "status-concepto";
}

function ideaMatchesFilter(idea) {
  if (activeFilter === "all" || activeFilter === "ideas") return true;
  const cat = (idea.category || "").toLowerCase();
  if (activeFilter === "ia") return cat.includes("ia") || cat.includes("auto");
  if (activeFilter === "redes") return cat.includes("red") || cat.includes("infra");
  if (activeFilter === "desktop") return cat.includes("escritorio") || cat.includes("desktop");
  return true;
}

function renderIdeas() {
  const filtered = allIdeas.filter(ideaMatchesFilter);
  if (!filtered.length) {
    ideasGrid.innerHTML = `<div class="glass-card skeleton-card">No hay ideas registradas en esta categoría.</div>`;
    return;
  }

  ideasGrid.innerHTML = filtered
    .map(
      (idea) => `
      <article class="glass-card idea-card">
        <div>
          <div class="card-top">
            <h3 class="card-title">${escapeHtml(idea.title)}</h3>
            <span class="status-pill ${statusClass(idea.status)}">${escapeHtml(idea.status)}</span>
          </div>
          <p class="eyebrow mono" style="margin-top:0.35rem;">${escapeHtml(idea.category)}</p>
          <p class="card-desc" style="margin-top:0.45rem;">${escapeHtml(idea.description)}</p>
          <div class="arch-box" style="margin-top:0.85rem;">
            <strong>ARQUITECTURA PROPUESTA</strong>
            ${escapeHtml(idea.architecture)}
          </div>
          <div class="tags" style="margin-top:0.85rem;">
            ${(idea.stack || []).map((s) => `<span class="tag">${escapeHtml(s)}</span>`).join("")}
          </div>
        </div>
        <div class="card-footer">
          <span class="mono">${escapeHtml(idea.createdAt || "2026")}</span>
          <span class="mono muted">AI Lab Draft</span>
        </div>
      </article>
    `
    )
    .join("");
}

async function loadGitHubRepos() {
  try {
    const cachedRaw = localStorage.getItem(REPOS_CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (Date.now() - cached.ts < CACHE_TTL_MS && Array.isArray(cached.data)) {
        allRepos = cached.data;
        metricRepos.textContent = String(allRepos.length);
        syncStatus.textContent = `GitHub API · ${allRepos.length} repos`;
        renderRepos();
        return;
      }
    }

    const res = await fetch(`https://api.github.com/users/${GITHUB_USER}/repos?sort=updated&per_page=100`, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    allRepos = data
      .filter((r) => !r.fork && !r.archived && !EXCLUDED_REPOS.has(r.name))
      .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));

    localStorage.setItem(REPOS_CACHE_KEY, JSON.stringify({ ts: Date.now(), data: allRepos }));
    metricRepos.textContent = String(allRepos.length);
    syncStatus.textContent = `Sincronizado · ${allRepos.length} repos públicos`;
    renderRepos();
  } catch (err) {
    syncStatus.textContent = "Sin conexión en vivo con GitHub API";
    projectsGrid.innerHTML = `<div class="glass-card skeleton-card">No se pudo consultar la API de GitHub (${escapeHtml(err.message)}). Visita <a class="card-link" href="https://github.com/${GITHUB_USER}" target="_blank" rel="noopener noreferrer">github.com/${GITHUB_USER}</a>.</div>`;
  }
}

async function loadIdeas() {
  try {
    const res = await fetch("data/ideas.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    allIdeas = await res.json();
    metricIdeas.textContent = String(allIdeas.length);
    renderIdeas();
    updateJsonPreview();
  } catch (err) {
    ideasGrid.innerHTML = `<div class="glass-card skeleton-card">No se pudo cargar data/ideas.json (${escapeHtml(err.message)}).</div>`;
  }
}

// Filters
document.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeFilter = btn.dataset.filter;
    renderRepos();
    renderIdeas();
  });
});

// Preview Lightbox Modal
const previewModal = document.getElementById("previewModal");
const closePreviewBtn = document.getElementById("closePreviewBtn");

function openPreviewModal(id) {
  const item = SHOWCASES.find((s) => s.id === id);
  if (!item) return;
  document.getElementById("previewLogo").src = item.logo;
  document.getElementById("previewBadge").textContent = item.badge;
  document.getElementById("previewTitle").textContent = item.title;
  document.getElementById("previewImg").src = item.preview;
  document.getElementById("previewDesc").textContent = item.description;
  document.getElementById("previewTags").innerHTML = item.stack.map((s) => `<span class="tag">${escapeHtml(s)}</span>`).join("");
  document.getElementById("previewNote").textContent = item.note;
  const repoBtn = document.getElementById("previewRepoLink");
  if (item.repoUrl) {
    repoBtn.href = item.repoUrl;
    repoBtn.style.display = "inline-flex";
  } else {
    repoBtn.style.display = "none";
  }
  previewModal.classList.add("open");
  previewModal.setAttribute("aria-hidden", "false");
}

function closePreviewModal() {
  previewModal.classList.remove("open");
  previewModal.setAttribute("aria-hidden", "true");
}

closePreviewBtn.addEventListener("click", closePreviewModal);
previewModal.addEventListener("click", (e) => {
  if (e.target === previewModal) closePreviewModal();
});

// Private Idea JSON Generator Modal (solo accesible vía Alt+I o Ctrl+Shift+L)
const ideaModal = document.getElementById("ideaModal");
const closeBtn = document.getElementById("closeIdeaModalBtn");
const ideaForm = document.getElementById("ideaForm");
const jsonPreview = document.getElementById("jsonPreview");
const copyJsonBtn = document.getElementById("copyJsonBtn");
const downloadJsonBtn = document.getElementById("downloadJsonBtn");
const copyFeedback = document.getElementById("copyFeedback");

let generatedList = [];

function openIdeaModal() {
  ideaModal.classList.add("open");
  ideaModal.setAttribute("aria-hidden", "false");
  updateJsonPreview();
}

function closeIdeaModal() {
  ideaModal.classList.remove("open");
  ideaModal.setAttribute("aria-hidden", "true");
}

function buildIdeaFromForm() {
  const title = document.getElementById("ideaTitle").value.trim();
  const category = document.getElementById("ideaCategory").value;
  const status = document.getElementById("ideaStatus").value;
  const stackRaw = document.getElementById("ideaStack").value;
  const description = document.getElementById("ideaDescription").value.trim();
  const architecture = document.getElementById("ideaArchitecture").value.trim();

  if (!title && !description) return null;

  return {
    id:
      title
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || `idea-${Date.now()}`,
    title: title || "Nueva Idea",
    category,
    status,
    description,
    architecture,
    stack: stackRaw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    createdAt: new Date().toISOString().slice(0, 10),
  };
}

function updateJsonPreview() {
  const draft = buildIdeaFromForm();
  generatedList = draft ? [draft, ...allIdeas] : [...allIdeas];
  jsonPreview.textContent = JSON.stringify(generatedList, null, 2);
}

closeBtn.addEventListener("click", closeIdeaModal);
ideaModal.addEventListener("click", (e) => {
  if (e.target === ideaModal) closeIdeaModal();
});

document.addEventListener("keydown", (e) => {
  if ((e.altKey && e.key.toLowerCase() === "i") || (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "l")) {
    e.preventDefault();
    openIdeaModal();
  } else if (e.key === "Escape") {
    if (previewModal.classList.contains("open")) closePreviewModal();
    if (ideaModal.classList.contains("open")) closeIdeaModal();
  }
});

// Disparadores privados adicionales (sin botones visibles para visitantes)
document.querySelector(".brand-dot")?.addEventListener("dblclick", (e) => {
  e.preventDefault();
  openIdeaModal();
});
document.getElementById("secretLabTrigger")?.addEventListener("click", (e) => {
  if (e.shiftKey) openIdeaModal();
});
if (new URLSearchParams(window.location.search).get("lab") === "1" || window.location.hash === "#lab") {
  window.addEventListener("load", openIdeaModal);
}

// Consola interactiva en el Hero
const terminalOutput = document.getElementById("terminalOutput");
const terminalForm = document.getElementById("terminalForm");
const terminalInput = document.getElementById("terminalInput");

function runTerminalCmd(cmdRaw) {
  const cmd = (cmdRaw || "").trim().toLowerCase();
  const reposCount = allRepos.length || "5";
  const ideasCount = allIdeas.length || "4";
  const responses = {
    whoami: `<span class="t-cmd">$ whoami --profile</span>\n<span class="t-key">name</span>     : Andrés Graterol (A-Graterol)\n<span class="t-key">role</span>     : TSU Análisis y Diseño de Sistemas\n<span class="t-key">focus</span>    : Redes FTTH/MikroTik · Desktop · AI Ops`,
    infra: `<span class="t-cmd">$ infra --stack</span>\n<span class="t-key">network</span>  : FTTH · MikroTik RouterOS · SNMP\n<span class="t-key">servers</span>  : Ubuntu Server · Docker · Systemd\n<span class="t-key">edge</span>     : Nginx · Cloudflare Tunnel (Zero Trust)`,
    apps: `<span class="t-cmd">$ ls ./apps --featured</span>\n<span class="t-ok">●</span> Valkyrie-PC     (Rust + WebView2 + Win32 API)\n<span class="t-ok">●</span> AetherDesk-App  (Electron + C# + WebRTC)\n<span class="t-ok">●</span> AntiCord        (WebRTC + React + Python)\n<span class="t-ok">●</span> SVP             (Python + Flask + Risk Audit)\n<span class="t-ok">●</span> CRM-NOTAS       (Node.js + Express + SQLite)`,
    status: `<span class="t-cmd">$ status --portfolio</span>\n<span class="t-ok">●</span> public_repos : ${reposCount} sincronizados\n<span class="t-ok">●</span> ai_lab_ideas : ${ideasCount} activas\n<span class="t-ok">●</span> showcases    : Apps &amp; Homelab (solo vista)`,
    help: `<span class="t-cmd">$ help</span>\nComandos disponibles: <span class="t-key">whoami</span>, <span class="t-key">infra</span>, <span class="t-key">apps</span>, <span class="t-key">status</span>, <span class="t-key">clear</span>`,
  };
  if (cmd === "clear") {
    terminalOutput.innerHTML = `<code><span class="t-cmd">$ _</span></code>`;
    return;
  }
  const html = responses[cmd] || `<span class="t-cmd">$ ${escapeHtml(cmd)}</span>\nComando no reconocido. Escribe <span class="t-key">help</span>.`;
  terminalOutput.innerHTML = `<code>${html}</code>`;
  document.querySelectorAll(".t-tab").forEach((t) => t.classList.toggle("active", t.dataset.tcmd === cmd));
}

document.querySelectorAll(".t-tab").forEach((tab) => {
  tab.addEventListener("click", () => runTerminalCmd(tab.dataset.tcmd));
});
terminalForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  runTerminalCmd(terminalInput.value);
  terminalInput.value = "";
});

ideaForm.addEventListener("submit", (e) => {
  e.preventDefault();
  updateJsonPreview();
  copyFeedback.textContent = "Bloque generado";
  setTimeout(() => (copyFeedback.textContent = ""), 2500);
});

copyJsonBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(jsonPreview.textContent);
    copyFeedback.textContent = "Copiado al portapapeles";
    setTimeout(() => (copyFeedback.textContent = ""), 2500);
  } catch {
    copyFeedback.textContent = "No se pudo copiar automáticamente";
  }
});

downloadJsonBtn.addEventListener("click", () => {
  const blob = new Blob([jsonPreview.textContent], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "ideas.json";
  a.click();
  URL.revokeObjectURL(url);
});

renderShowcases();
loadGitHubRepos();
loadIdeas();
