const appState = {
  payload: null,
  activeView: "overview",
  busy: false,
  evidenceById: new Map(),
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
}

function shortTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? "—" : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

const EVENT_LABELS = {
  "workspace.bundle.loaded": "Sample documents loaded",
  "document.ingested": "Document added",
  "agent.run.started": "Analysis started",
  "model.route.selected": "AI model chosen",
  "tool.execution.completed": "Calculation completed",
  "agent.findings.verified": "Findings verified",
  "artifact.bundle.created": "Report created",
};

function humanizeEventType(type) {
  return EVENT_LABELS[type] || type.replaceAll(".", " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function routeStatusLabel(status) {
  return status === "ready" ? "ready" : "backup mode";
}

function ledgerHeadLabel(head) {
  return head === "GENESIS" ? "not started" : head;
}

const VIEW_LABELS = {
  overview: "Operations",
  evidence: "Documents",
  deliverables: "Reports",
  governance: "Privacy & Security",
};

async function api(path, options = {}) {
  const response = await fetch(path, options);
  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json") ? await response.json() : null;
  if (!response.ok) {
    throw new Error(payload?.detail || `Request failed (${response.status})`);
  }
  return payload;
}

function showToast(message, error = false) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.toggle("error", error);
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 3200);
}

function setBusy(busy) {
  appState.busy = busy;
  $("#load-demo-button").disabled = busy;
  $("#reset-button").disabled = busy;
  $("#file-upload").disabled = busy;
  const documents = appState.payload?.workspace?.documents || [];
  $("#run-button").disabled = busy || documents.length === 0;
  updateActionEmphasis();
}

function updateActionEmphasis() {
  const documents = appState.payload?.workspace?.documents || [];
  const hasRun = !!latestRun();
  const runButton = $("#run-button");
  const demoButton = $("#load-demo-button");
  const hint = $("#actions-hint");
  if (documents.length === 0) {
    runButton.classList.remove("primary-button");
    runButton.classList.add("ghost-button");
    demoButton.classList.remove("ghost-button", "text-button");
    demoButton.classList.add("primary-button");
    hint.textContent = "Start with the sample documents below, or upload your own on the Documents page.";
  } else {
    runButton.classList.remove("ghost-button");
    runButton.classList.add("primary-button");
    demoButton.classList.remove("primary-button");
    demoButton.classList.add("ghost-button");
    hint.textContent = hasRun
      ? "Done — see your results below, or run it again anytime."
      : "Ready! Click \"Run inspection agent\" to analyze your documents.";
  }
}

function updateStepsGuide() {
  const documents = appState.payload?.workspace?.documents || [];
  const hasRun = !!latestRun();
  const step1 = document.querySelector('.step-item[data-step="1"]');
  const step2 = document.querySelector('.step-item[data-step="2"]');
  const step3 = document.querySelector('.step-item[data-step="3"]');
  [step1, step2, step3].forEach((item) => item.classList.remove("active", "done"));
  if (documents.length === 0) {
    step1.classList.add("active");
  } else if (!hasRun) {
    step1.classList.add("done");
    step2.classList.add("active");
  } else {
    step1.classList.add("done");
    step2.classList.add("done");
    step3.classList.add("active", "done");
  }
}

function activateView(view) {
  appState.activeView = view;
  $$(".nav-item").forEach((item) => item.classList.toggle("active", item.dataset.view === view));
  $$(".view").forEach((item) => item.classList.toggle("active", item.id === `view-${view}`));
  $("#view-label").textContent = VIEW_LABELS[view] || view;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function latestRun() {
  return appState.payload?.workspace?.runs?.[0] || null;
}

function render(payload) {
  appState.payload = payload;
  const workspace = payload.workspace;
  const sovereignty = payload.sovereignty;
  const run = workspace.runs?.[0] || null;
  appState.evidenceById.clear();
  (run?.evidence || []).forEach((item) => appState.evidenceById.set(item.id, item));

  renderSovereignty(sovereignty);
  renderDocuments(workspace.documents);
  renderRun(run);
  renderArtifacts(run?.artifacts || []);
  renderAudit(workspace.audit_events || [], sovereignty);

  $("#nav-doc-count").textContent = workspace.documents.length;
  $("#stat-documents").textContent = workspace.documents.length;
  $("#stat-supported").textContent = run ? run.metrics.supported_findings : "—";
  $("#run-button").disabled = appState.busy || workspace.documents.length === 0;
  updateStepsGuide();
  updateActionEmphasis();
}

const POLICY_LABELS = {
  "application-guard": "App checks itself",
  "gateway-blocked": "Blocked at the network gateway",
  "os-blocked": "Blocked by the operating system",
};

function renderSovereignty(status) {
  const observed = status.observed_external_connections;
  $("#external-count").textContent = observed == null ? "N/A" : observed;
  $("#proof-count").textContent = status.application_external_requests;
  $("#gov-outbound").textContent = status.application_external_requests;
  $("#dns-value").textContent = status.dns_requests;
  $("#policy-value").textContent = POLICY_LABELS[status.egress_policy] || status.egress_policy.replaceAll("-", " ");
  $("#ledger-valid").textContent = status.ledger_valid ? "Verified" : "Broken";
  $("#ledger-valid").style.color = status.ledger_valid ? "var(--mint)" : "var(--red)";
  $("#ledger-short").textContent = `Activity log · ${ledgerHeadLabel(status.ledger_head)}`;
  $("#side-security-status").textContent = status.enforcement === "enforced" ? "Network locked down" : "Monitoring";
  $("#scope-note").textContent = status.scope_note;
  $("#governance-mode").textContent = status.enforcement === "enforced" ? "Locked down" : "Monitoring";
  $("#firewall-control").textContent = status.enforcement === "enforced" ? "Network is fully locked down" : "Network-level proof needs the full setup";
  $("#network-pill").title = `Requests sent to the internet: ${status.application_external_requests}; observed outside connections: ${observed ?? "unavailable"}`;
}

function documentIcon(category) {
  if (category.includes("SOP")) return "SOP";
  if (category.includes("Inspection")) return "PDF";
  if (category.includes("drawing")) return "P&ID";
  if (category.includes("Sensor")) return "CSV";
  if (category.includes("image")) return "IMG";
  return "DOC";
}

function renderDocuments(documents) {
  const container = $("#document-grid");
  if (!documents.length) {
    container.innerHTML = `<div class="empty-state"><div><strong>No documents yet</strong><span>Try the sample documents, or upload your own files to get started.</span></div></div>`;
    $("#evidence-panel").classList.add("hidden");
    return;
  }
  container.innerHTML = documents.map((document) => `
    <article class="document-card">
      <div class="doc-icon">${escapeHtml(documentIcon(document.category))}</div>
      <h3 title="${escapeHtml(document.name)}">${escapeHtml(document.name)}</h3>
      <p>${escapeHtml(document.category)} · ${escapeHtml(document.parser)}</p>
      <div class="doc-meta"><span>${formatBytes(document.size_bytes)}</span><span>${Math.round(document.parser_confidence * 100)}% confidence</span></div>
      <div class="doc-tags">${document.equipment_tags.slice(0, 3).map((tag) => `<span>${escapeHtml(tag)}</span>`).join("")}</div>
    </article>
  `).join("");
  renderEvidence(latestRun()?.evidence || []);
}

function renderEvidence(evidence) {
  const panel = $("#evidence-panel");
  if (!evidence.length) {
    panel.classList.add("hidden");
    return;
  }
  panel.classList.remove("hidden");
  $("#evidence-count").textContent = `${evidence.length} item${evidence.length === 1 ? "" : "s"}`;
  $("#evidence-list").innerHTML = evidence.map((item) => `
    <div class="evidence-row" data-evidence-id="${escapeHtml(item.id)}" tabindex="0">
      <b>${escapeHtml(item.id)}</b>
      <p>${escapeHtml(item.text)}</p>
      <span>P${item.page} · ${Math.round(item.confidence * 100)}%</span>
    </div>
  `).join("");
}

function renderRun(run) {
  const results = $("#run-results");
  if (!run) {
    results.classList.add("hidden");
    return;
  }
  results.classList.remove("hidden");
  $("#findings-list").innerHTML = run.findings.map((finding) => `
    <article class="finding-card" data-severity="${escapeHtml(finding.severity)}">
      <i class="severity-bar"></i>
      <div class="finding-body">
        <div class="finding-head">
          <span class="severity-label">${escapeHtml(finding.severity.toUpperCase())}</span>
          <h3>${escapeHtml(finding.title)}</h3>
          <span class="confidence">${Math.round(finding.confidence * 100)}% confidence</span>
        </div>
        <p>${escapeHtml(finding.observation)}</p>
        <span class="evidence-label">Evidence</span>
        <div class="evidence-chips">
          ${finding.evidence_ids.map((id) => `<button class="evidence-chip" data-evidence-id="${escapeHtml(id)}">${escapeHtml(id)}</button>`).join("")}
        </div>
      </div>
    </article>
  `).join("");

  $("#routes-list").innerHTML = run.routes.map((route) => `
    <article class="route-card">
      <div class="route-top"><h3>${escapeHtml(route.selected_profile)}</h3><span class="route-status ${route.runtime_status}">${escapeHtml(routeStatusLabel(route.runtime_status))}</span></div>
      <span class="route-model">${escapeHtml(route.active_executor)}</span>
      <div class="route-reason">Preferred: ${escapeHtml(route.preferred_model)}<br />${escapeHtml(route.reasons[0])}</div>
      <div class="score-track"><i style="width:${Math.round(route.score * 100)}%"></i></div>
    </article>
  `).join("");

  $("#timeline-list").innerHTML = run.steps.map((step, index) => `
    <article class="timeline-item">
      <div class="timeline-dot">${index + 1}</div>
      <h4>${escapeHtml(step.title)}</h4>
      <p>${escapeHtml(step.tool || step.detail)}</p>
    </article>
  `).join("");
  $("#run-duration").textContent = `${(run.metrics.duration_ms / 1000).toFixed(2)} s · ${run.steps.length} bounded steps`;
  renderEvidence(run.evidence);
}

function artifactExtension(name) {
  return name.split(".").pop().toUpperCase();
}

function renderArtifacts(artifacts) {
  const container = $("#artifact-grid");
  if (!artifacts.length) {
    container.innerHTML = `<div class="empty-state"><div><strong>No reports yet</strong><span>Run the inspection on the Operations page to create your first report.</span></div></div>`;
    return;
  }
  container.innerHTML = artifacts.map((artifact) => `
    <article class="artifact-card">
      <div class="artifact-icon">${escapeHtml(artifactExtension(artifact.name))}</div>
      <h3>${escapeHtml(artifact.name)}</h3>
      <p>${escapeHtml(artifact.description)}</p>
      <div class="artifact-meta"><span>${formatBytes(artifact.size_bytes)}</span><span>SHA ${escapeHtml(artifact.sha256.slice(0, 10))}</span></div>
      <a class="primary-button" href="${escapeHtml(artifact.download_url)}"><span>Download verified file</span><b>↓</b></a>
    </article>
  `).join("");
}

function renderAudit(events, sovereignty) {
  $("#audit-head").textContent = ledgerHeadLabel(sovereignty.ledger_head);
  const table = $("#audit-table");
  const rows = events.slice().reverse();
  table.innerHTML = `
    <div class="audit-row header"><span>#</span><span>Time</span><span>What happened</span><span>Proof code</span></div>
    ${rows.map((event) => `
      <div class="audit-row">
        <span>#${String(event.sequence).padStart(3, "0")}</span>
        <span>${escapeHtml(shortTime(event.timestamp))}</span>
        <span class="event-type">${escapeHtml(humanizeEventType(event.type))}<small>${escapeHtml(Object.values(event.details || {}).slice(0, 2).join(" · ").slice(0, 100))}</small></span>
        <code>${escapeHtml(event.hash.slice(0, 12))}</code>
      </div>
    `).join("") || `<div class="empty-state"><div><strong>No activity yet</strong><span>Every action will be recorded here automatically.</span></div></div>`}
  `;
}

function openEvidence(id) {
  const evidence = appState.evidenceById.get(id);
  if (!evidence) return;
  $("#dialog-title").textContent = evidence.document_name;
  $("#dialog-meta").textContent = `Page ${evidence.page} · ${Math.round(evidence.confidence * 100)}% confidence · ${evidence.id}`;
  $("#dialog-text").textContent = evidence.text;
  const [x, y, width, height] = evidence.bbox;
  const region = $("#bbox-region");
  region.style.left = `${Math.min(90, x * 100)}%`;
  region.style.top = `${Math.min(82, y * 100)}%`;
  region.style.width = `${Math.max(8, Math.min(95, width * 100))}%`;
  region.style.height = `${Math.max(12, Math.min(80, height * 100))}%`;
  const source = appState.payload.workspace.documents.find((document) => document.id === evidence.document_id);
  const link = $("#dialog-source-link");
  if (source) {
    link.href = `/api/documents/${encodeURIComponent(source.id)}/content#page=${evidence.page}`;
    link.classList.remove("hidden");
  } else {
    link.classList.add("hidden");
  }
  $("#evidence-dialog").showModal();
}

async function loadState() {
  try {
    render(await api("/api/state"));
  } catch (error) {
    showToast(error.message, true);
  }
}

async function loadDemo() {
  if (appState.busy) return;
  setBusy(true);
  const button = $("#load-demo-button");
  const original = button.innerHTML;
  button.textContent = "Reading documents…";
  try {
    const payload = await api("/api/demo/load", { method: "POST" });
    render(payload);
    showToast("5 sample documents loaded — everything stays on this computer.");
  } catch (error) {
    showToast(error.message, true);
  } finally {
    button.innerHTML = original;
    setBusy(false);
  }
}

async function animateProgress() {
  const phases = [
    [14, "Reading your documents"],
    [34, "Finding supporting evidence"],
    [55, "Checking safety rules"],
    [76, "Checking sensor readings"],
    [92, "Creating your report"],
    [100, "Saving a secure record"],
  ];
  for (const [percent, label] of phases) {
    $("#progress-label").textContent = label;
    $("#progress-percent").textContent = `${percent}%`;
    $("#progress-bar").style.width = `${percent}%`;
    await new Promise((resolve) => setTimeout(resolve, 360));
  }
}

async function runWorkflow() {
  if (appState.busy || !appState.payload?.workspace?.documents?.length) return;
  setBusy(true);
  $("#run-progress").classList.remove("hidden");
  $("#run-results").classList.add("hidden");
  try {
    const [result] = await Promise.all([api("/api/runs", { method: "POST" }), animateProgress()]);
    const fresh = await api("/api/state");
    render(fresh);
    showToast(`Done! Found ${result.run.findings.length} verified finding${result.run.findings.length === 1 ? "" : "s"} and created ${result.run.artifacts.length} report file${result.run.artifacts.length === 1 ? "" : "s"}.`);
    $("#run-results").scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    showToast(error.message, true);
    $("#run-results").classList.toggle("hidden", !latestRun());
  } finally {
    $("#run-progress").classList.add("hidden");
    setBusy(false);
  }
}

async function resetWorkspace() {
  if (appState.busy || !window.confirm("Start over? This clears your documents, results and downloaded files.")) return;
  setBusy(true);
  try {
    render(await api("/api/workspace/reset", { method: "POST" }));
    activateView("overview");
    showToast("Started over — all data cleared.");
  } catch (error) {
    showToast(error.message, true);
  } finally {
    setBusy(false);
  }
}

async function uploadFiles(event) {
  const files = [...event.target.files];
  if (!files.length || appState.busy) return;
  setBusy(true);
  const body = new FormData();
  files.forEach((file) => body.append("files", file));
  try {
    render(await api("/api/documents", { method: "POST", body }));
    showToast(`${files.length} file${files.length === 1 ? "" : "s"} uploaded and processed.`);
  } catch (error) {
    showToast(error.message, true);
  } finally {
    event.target.value = "";
    setBusy(false);
  }
}

document.addEventListener("click", (event) => {
  const nav = event.target.closest("[data-view]");
  if (nav) activateView(nav.dataset.view);
  const viewLink = event.target.closest("[data-view-link]");
  if (viewLink) activateView(viewLink.dataset.viewLink);
  const evidence = event.target.closest("[data-evidence-id]");
  if (evidence) openEvidence(evidence.dataset.evidenceId);
});

document.addEventListener("keydown", (event) => {
  const evidence = event.target.closest?.(".evidence-row[data-evidence-id]");
  if (evidence && (event.key === "Enter" || event.key === " ")) openEvidence(evidence.dataset.evidenceId);
});

$("#load-demo-button").addEventListener("click", loadDemo);
$("#run-button").addEventListener("click", runWorkflow);
$("#reset-button").addEventListener("click", resetWorkspace);
$("#refresh-button").addEventListener("click", loadState);
$("#file-upload").addEventListener("change", uploadFiles);
$(".dialog-close").addEventListener("click", () => $("#evidence-dialog").close());
$("#evidence-dialog").addEventListener("click", (event) => {
  if (event.target === $("#evidence-dialog")) $("#evidence-dialog").close();
});

loadState();
setInterval(async () => {
  if (appState.busy || document.hidden) return;
  try {
    const status = await api("/api/sovereignty");
    renderSovereignty(status);
  } catch (_) {
    // The visible health state stays at the last verified observation.
  }
}, 10000);

