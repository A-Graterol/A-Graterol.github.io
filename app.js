const GITHUB_USER = "A-Graterol";
const EXCLUDED_REPOS = new Set(["A-Graterol", "A-Graterol.github.io"]);
const REPOS_CACHE_KEY = "agraterol_repos_cache_v1";
const CACHE_TTL_MS = 15 * 60 * 1000;

let allRepos = [];
let allIdeas = [];
let activeFilter = "all";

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
  if (/(aetherdesk|anticord|electron|desktop|windows|csharp|webrtc|pwa)/.test(hay)) return "desktop";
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
      return `
        <article class="glass-card project-card">
          <div>
            <div class="card-top">
              <h3 class="card-title">${escapeHtml(repo.name)}</h3>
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
        syncStatus.textContent = `GitHub API · ${allRepos.length} repos (caché)`;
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

// Idea JSON Generator Modal
const ideaModal = document.getElementById("ideaModal");
const openBtns = [document.getElementById("openIdeaModalBtn"), document.getElementById("openIdeaModalBtn2")];
const closeBtn = document.getElementById("closeIdeaModalBtn");
const ideaForm = document.getElementById("ideaForm");
const jsonPreview = document.getElementById("jsonPreview");
const copyJsonBtn = document.getElementById("copyJsonBtn");
const downloadJsonBtn = document.getElementById("downloadJsonBtn");
const copyFeedback = document.getElementById("copyFeedback");

let generatedList = [];

function openModal() {
  ideaModal.classList.add("open");
  ideaModal.setAttribute("aria-hidden", "false");
  updateJsonPreview();
}

function closeModal() {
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
    id: title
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

openBtns.forEach((b) => b && b.addEventListener("click", openModal));
closeBtn.addEventListener("click", closeModal);
ideaModal.addEventListener("click", (e) => {
  if (e.target === ideaModal) closeModal();
});

document.addEventListener("keydown", (e) => {
  if (e.altKey && e.key.toLowerCase() === "i") {
    e.preventDefault();
    openModal();
  } else if (e.key === "Escape" && ideaModal.classList.contains("open")) {
    closeModal();
  }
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

loadGitHubRepos();
loadIdeas();
