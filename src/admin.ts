export function renderAdminPage(options: { authenticated: boolean; configured: boolean }): string {
	const { authenticated, configured } = options;

	return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>CEMC Admin — Content Editor</title>
<style>
  :root {
    --bg: #f5f5f5;
    --surface: #ffffff;
    --border: #d4d4d4;
    --text: #0a0a0a;
    --muted: #525252;
    --primary: #000000;
    --primary-dark: #262626;
    --navy: #000000;
    --danger: #b91c1c;
    --success: #171717;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    background: var(--bg);
    color: var(--text);
    line-height: 1.45;
  }
  .auth-wrap {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
  }
  .auth-card {
    width: 100%;
    max-width: 420px;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 28px;
    box-shadow: 0 8px 28px rgba(15, 23, 42, 0.08);
  }
  .auth-card h1 { margin: 0 0 8px; font-size: 22px; color: var(--navy); }
  .auth-card p { margin: 0 0 20px; color: var(--muted); font-size: 14px; }
  label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px; color: var(--navy); }
  input[type="text"], input[type="password"], input[type="number"], textarea, select {
    width: 100%;
    padding: 9px 11px;
    border: 1px solid var(--border);
    border-radius: 7px;
    font: inherit;
    font-size: 14px;
    background: #fff;
    color: var(--text);
  }
  textarea { min-height: 74px; resize: vertical; }
  input:focus, textarea:focus, select:focus {
    outline: 2px solid rgba(0, 0, 0, 0.25);
    border-color: var(--primary);
  }
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 9px 15px;
    border-radius: 7px;
    border: 1px solid transparent;
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    text-decoration: none;
  }
  .btn-primary { background: var(--primary); color: #ffffff; }
  .btn-primary:hover { background: var(--primary-dark); color: #ffffff; }
  .btn-navy { background: var(--navy); color: #fff; }
  .btn-outline { background: #fff; border-color: var(--border); color: var(--text); }
  .btn-outline:hover { background: #f8fafc; }
  .btn-danger { background: #fff5f5; border-color: #fecaca; color: var(--danger); }
  .btn-danger:hover { background: var(--danger); color: #fff; }
  .topbar {
    background: var(--navy);
    color: #fff;
    padding: 12px 20px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .topbar-brand { font-weight: 700; font-size: 16px; display: flex; align-items: center; gap: 10px; }
  .badge { background: rgba(255, 255, 255, 0.16); color: #dbeafe; padding: 3px 8px; border-radius: 999px; font-size: 11px; }
  .topbar-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .topbar a.link-pill {
    color: #e2e8f0;
    text-decoration: none;
    font-size: 12px;
    padding: 5px 10px;
    border-radius: 6px;
    background: rgba(255,255,255,0.08);
  }
  .topbar a.link-pill:hover { background: rgba(255,255,255,0.18); color: #fff; }
  .layout {
    max-width: 1220px;
    margin: 22px auto;
    padding: 0 16px 60px;
    display: grid;
    grid-template-columns: 230px 1fr;
    gap: 20px;
  }
  @media (max-width: 860px) {
    .layout { grid-template-columns: 1fr; }
  }
  .sidebar {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 10px;
    height: fit-content;
  }
  .tab-btn {
    width: 100%;
    text-align: left;
    padding: 10px 12px;
    border: none;
    background: transparent;
    border-radius: 7px;
    font: inherit;
    font-size: 14px;
    font-weight: 600;
    color: var(--muted);
    cursor: pointer;
    margin-bottom: 4px;
  }
  .tab-btn.active { background: #000000; color: #ffffff; }
  .tab-btn:hover:not(.active) { background: #f5f5f5; color: var(--text); }
  .panel {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 20px;
  }
  .panel-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 18px;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--border);
  }
  .panel-header h2 { margin: 0; font-size: 19px; color: var(--navy); }
  .subhead { margin: 20px 0 12px; font-size: 14px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); border-bottom: 1px solid #eef2f6; padding-bottom: 6px; }
  .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; }
  .item-card {
    border: 1px solid var(--border);
    border-radius: 9px;
    padding: 16px;
    margin-bottom: 14px;
    background: #fcfdff;
  }
  .item-card-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 12px; }
  .field { margin-bottom: 12px; }
  .error-msg { color: var(--danger); font-size: 13px; margin-top: 8px; }
  .toast {
    position: fixed;
    right: 20px;
    bottom: 20px;
    background: var(--navy);
    color: #fff;
    padding: 11px 16px;
    border-radius: 8px;
    font-size: 13px;
    font-weight: 600;
    box-shadow: 0 8px 24px rgba(0,0,0,0.2);
    z-index: 9999;
    display: none;
  }
  .toast.ok { background: var(--success); }
  .toast.err { background: var(--danger); }
</style>
</head>
<body>
${!authenticated ? renderAuthScreen(configured) : renderDashboardShell()}
<div id="toast" class="toast"></div>
</body>
</html>`;
}

function renderAuthScreen(configured: boolean): string {
	return `<div class="auth-wrap">
  <div class="auth-card">
    <h1>${configured ? "CEMC Admin Login" : "Initial Admin Setup"}</h1>
    <p>${
			configured
				? "সাইন-ইন করে ওয়েবসাইটের সব টেক্সট, কোর্স, প্রাইসিং ও কন্টাক্ট তথ্য এডিট করুন।"
				: "প্রথমবার ব্যবহারের জন্য একটি অ্যাডমিন পাসওয়ার্ড সেট করুন (কমপক্ষে ৬ অক্ষর)।"
		}</p>
    <form id="auth-form">
      <div class="field">
        <label for="password">Password</label>
        <input id="password" type="password" required minlength="6" autocomplete="${configured ? "current-password" : "new-password"}">
      </div>
      ${
				configured
					? ""
					: `<div class="field">
        <label for="confirm-password">Confirm Password</label>
        <input id="confirm-password" type="password" required minlength="6" autocomplete="new-password">
      </div>`
			}
      <button class="btn btn-primary" style="width:100%;margin-top:6px" type="submit">${
				configured ? "Sign In" : "Set Password & Enter Editor"
			}</button>
      <div id="auth-error" class="error-msg"></div>
    </form>
    <div style="margin-top:16px;text-align:center">
      <a href="/" style="font-size:13px;color:#607085;text-decoration:none">&larr; Back to Website</a>
    </div>
  </div>
</div>
<script>
const isSetup = ${configured ? "false" : "true"};
document.getElementById("auth-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errEl = document.getElementById("auth-error");
  errEl.textContent = "";
  const password = document.getElementById("password").value;
  if (isSetup) {
    const confirm = document.getElementById("confirm-password").value;
    if (password !== confirm) {
      errEl.textContent = "Passwords do not match.";
      return;
    }
  }
  const endpoint = isSetup ? "/api/admin/setup" : "/api/admin/login";
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    errEl.textContent = data.error || "Authentication failed";
    return;
  }
  window.location.reload();
});
</script>`;
}

function renderDashboardShell(): string {
	return `<div class="topbar">
  <div class="topbar-brand">
    <span>CEMC Site Editor</span>
    <span class="badge">Edge Cache + Supabase + D1</span>
  </div>
  <div class="topbar-actions">
    <a class="link-pill" href="/" target="_blank">Home</a>
    <a class="link-pill" href="/services" target="_blank">Services</a>
    <a class="link-pill" href="/pricing" target="_blank">Pricing</a>
    <a class="link-pill" href="/books" target="_blank">Books</a>
    <a class="link-pill" href="/contact" target="_blank">Contact</a>
    <a class="link-pill" href="/tutorial" target="_blank">Tutorial</a>
    <button class="btn btn-outline" id="btn-sync" type="button">Sync D1 &rarr; Supabase</button>
    <button class="btn btn-outline" id="btn-change-pw" type="button">Password</button>
    <button class="btn btn-outline" id="btn-reset" type="button">Reset Defaults</button>
    <button class="btn btn-danger" id="btn-logout" type="button">Logout</button>
  </div>
</div>

<div class="layout">
  <aside class="sidebar">
    <button class="tab-btn active" data-tab="settings">Site Texts &amp; Headings</button>
    <button class="tab-btn" data-tab="nav_links">Navbar Links</button>
    <button class="tab-btn" data-tab="services">Services / Courses</button>
    <button class="tab-btn" data-tab="pricing_plans">Pricing Plans</button>
    <button class="tab-btn" data-tab="books">Books &amp; PDFs</button>
    <button class="tab-btn" data-tab="contact_items">Contact Branches</button>
    <button class="tab-btn" data-tab="tutorials">Video Tutorials</button>
    <button class="tab-btn" data-tab="testimonials">Testimonials</button>
  </aside>

  <main class="panel" id="editor-panel">
    <p>Loading D1 content...</p>
  </main>
</div>

<script>
let state = null;
let currentTab = "settings";

function showToast(msg, ok = true) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.className = "toast " + (ok ? "ok" : "err");
  el.style.display = "block";
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => { el.style.display = "none"; }, 2600);
}

async function api(url, method = "GET", body = null) {
  const opts = { method, headers: {} };
  if (body !== null) {
    opts.headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(url, opts);
  if (res.status === 401) {
    window.location.reload();
    return null;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "className") node.className = v;
    else if (k === "textContent") node.textContent = v;
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
    else node.setAttribute(k, String(v));
  }
  for (const child of Array.isArray(children) ? children : [children]) {
    if (child == null) continue;
    node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}

function fieldInput(labelText, value, onInput, type = "text", options = null) {
  const wrap = el("div", { className: "field" });
  wrap.appendChild(el("label", { textContent: labelText }));
  let input;
  if (type === "textarea") {
    input = el("textarea");
    input.value = value ?? "";
    input.addEventListener("input", () => onInput(input.value));
  } else if (type === "select" && options) {
    input = el("select");
    for (const [optVal, optLabel] of options) {
      const opt = el("option", { value: optVal, textContent: optLabel });
      if (String(value ?? "") === String(optVal)) opt.selected = true;
      input.appendChild(opt);
    }
    input.addEventListener("change", () => onInput(input.value));
  } else {
    input = el("input", { type });
    input.value = value ?? "";
    input.addEventListener("input", () => onInput(type === "number" ? Number(input.value) : input.value));
  }
  wrap.appendChild(input);
  return wrap;
}

function renderHybridBanner(panel) {
  const h = state && state.hybrid;
  if (!h) return;
  const parts = [
    h.edgeCacheEnabled ? "Edge Cache: Active" : "Edge Cache: Direct",
    h.supabaseReadConfigured ? "Supabase Reads: Connected" : "Supabase Reads: Off",
    h.supabaseWriteConfigured
      ? (h.d1SyncPending ? "2-Way Sync: Pending" : "2-Way Sync: Active")
      : "2-Way Sync: D1 Local Only (set SUPABASE_SECRET_KEY in Cloudflare Secrets to push writes)",
  ];
  const bar = el("div", {
    style: "background:#f5f5f5;border:1px solid #d4d4d4;border-radius:8px;padding:10px 14px;margin-bottom:16px;font-size:12px;font-weight:600;color:#171717;",
    textContent: parts.join("  |  ")
  });
  panel.appendChild(bar);
}

async function reloadState() {
  state = await api("/api/admin/content");
  renderCurrentTab();
}

function showWriteToast(res, label) {
  if (res && res.syncedToSupabase) showToast(label + " (D1 + Supabase synced, Edge Cache purged)");
  else if (res && res.syncError) showToast(label + " in D1 (Supabase sync warning: " + res.syncError + ")", false);
  else showToast(label + " in D1 (Edge Cache purged)");
}

function renderSettingsTab(panel) {
  const dirty = {};
  const draft = { ...state.settings };
  const saveAll = async () => {
    const keys = Object.keys(dirty);
    if (!keys.length) {
      showToast("No modified settings to save.");
      return;
    }
    try {
      const res = await api("/api/admin/settings", "PUT", { settings: dirty });
      showWriteToast(res, "Settings saved");
      await reloadState();
    } catch (e) { showToast(e.message, false); }
  };

  panel.appendChild(el("div", { className: "panel-header" }, [
    el("h2", { textContent: "Site Texts, Headings & Footer" }),
    el("button", { className: "btn btn-primary", textContent: "Save All Changes", onClick: saveAll })
  ]));

  const groups = [
    ["hero", "Home Page Hero Banner"],
    ["general", "General & SEO"],
    ["headings", "Page Banners & Section Headings"],
    ["testimonials", "Testimonials Section Headings"],
    ["footer", "Footer & Copyrights"],
  ];

  for (const [cat, heading] of groups) {
    const rows = state.settingRows.filter(r => r.category === cat);
    if (!rows.length) continue;
    panel.appendChild(el("h3", { className: "subhead", textContent: heading }));
    const grid = el("div", { className: "grid-2" });
    for (const row of rows) {
      const isLong = row.value.length > 80 || row.key.includes("text") || row.key.includes("description");
      grid.appendChild(fieldInput(row.label, draft[row.key], val => {
        draft[row.key] = val;
        dirty[row.key] = val;
      }, isLong ? "textarea" : "text"));
    }
    panel.appendChild(grid);
  }

  panel.appendChild(el("div", { style: "margin-top:16px;display:flex;justify-content:flex-end" }, [
    el("button", { className: "btn btn-primary", textContent: "Save All Changes", onClick: saveAll })
  ]));
}

function renderCrudTab(panel, config) {
  const items = state[config.stateKey];
  panel.appendChild(el("div", { className: "panel-header" }, [
    el("h2", { textContent: config.title }),
    el("button", {
      className: "btn btn-primary",
      textContent: "+ Add " + config.singular,
      onClick: () => {
        const blank = { ...config.blank };
        items.push(blank);
        renderCurrentTab();
      }
    })
  ]));

  for (const item of items) {
    const draft = { ...item };
    const card = el("div", { className: "item-card" });
    const grid = el("div", { className: "grid-2" });
    for (const f of config.fields) {
      grid.appendChild(fieldInput(f.label, draft[f.key], v => { draft[f.key] = v; }, f.type || "text", f.options));
    }
    card.appendChild(grid);

    const actions = el("div", { className: "item-card-actions" });
    if (draft.id) {
      actions.appendChild(el("button", {
        className: "btn btn-danger",
        textContent: "Delete",
        onClick: async () => {
          if (!confirm("Delete this item?")) return;
          try {
            const res = await api("/api/admin/items/" + config.table + "/" + draft.id, "DELETE");
            showWriteToast(res, "Deleted");
            await reloadState();
          } catch (e) { showToast(e.message, false); }
        }
      }));
    }
    actions.appendChild(el("button", {
      className: "btn btn-navy",
      textContent: draft.id ? "Save Item" : "Create Item",
      onClick: async () => {
        try {
          const res = await api("/api/admin/items/" + config.table, "POST", draft);
          showWriteToast(res, "Item saved");
          await reloadState();
        } catch (e) { showToast(e.message, false); }
      }
    }));
    card.appendChild(actions);
    panel.appendChild(card);
  }
}

const CRUD_CONFIGS = {
  nav_links: {
    title: "Navigation Links",
    singular: "Nav Link",
    stateKey: "navLinks",
    table: "nav_links",
    blank: { label: "New Link", href: "#", match_page: "", sort_order: 10, is_active: 1 },
    fields: [
      { key: "label", label: "Label" },
      { key: "href", label: "URL / Target" },
      { key: "match_page", label: "Active Page Slug", type: "select", options: [["", "(External / None)"],["index","index"],["services","services"],["pricing","pricing"],["books","books"],["contact","contact"],["tutorial","tutorial"]] },
      { key: "sort_order", label: "Sort Order", type: "number" },
      { key: "is_active", label: "Visible", type: "select", options: [[1,"Yes"],[0,"Hidden"]] },
    ]
  },
  services: {
    title: "Services & Courses",
    singular: "Course",
    stateKey: "services",
    table: "services",
    blank: { title: "New Course", image_url: "/images/blog_1.jpg", line1: "SUBJECTS", line2: "", rating: "4.5", meta_schedule: "WEEKLY 3 DAYS CLASS", meta_duration: "CLASS DURATION- 1 HOUR", meta_fee: "MONTHLY FEES-3000TK", sort_order: 10 },
    fields: [
      { key: "title", label: "Course Title" },
      { key: "image_url", label: "Image Path / URL" },
      { key: "line1", label: "Subjects Line 1" },
      { key: "line2", label: "Subjects Line 2" },
      { key: "rating", label: "Rating" },
      { key: "meta_schedule", label: "Schedule Line" },
      { key: "meta_duration", label: "Duration Line" },
      { key: "meta_fee", label: "Monthly Fee Line" },
      { key: "sort_order", label: "Sort Order", type: "number" },
    ]
  },
  pricing_plans: {
    title: "Pricing Plans",
    singular: "Plan",
    stateKey: "pricingPlans",
    table: "pricing_plans",
    blank: { title: "NEW PLAN", price: "TK3000", period: "PER MONTH/PER SUBJECT", target_group: "CLASS-X", subjects_note: "ALL SUBJECTS AVAILABLE", color_theme: "pink", sort_order: 10 },
    fields: [
      { key: "title", label: "Plan Title" },
      { key: "price", label: "Price Label" },
      { key: "period", label: "Billing Period" },
      { key: "target_group", label: "Class / Level" },
      { key: "subjects_note", label: "Subjects Note" },
      { key: "color_theme", label: "Card Theme", type: "select", options: [["","Black"],["pink","Charcoal"],["orange","Dark Gray"]] },
      { key: "sort_order", label: "Sort Order", type: "number" },
    ]
  },
  books: {
    title: "Books & PDF Downloads",
    singular: "Book",
    stateKey: "books",
    table: "books",
    blank: { category: "igcse", title: "NEW BOOK", subtitle: "CAMBRIDGE IGCSE", cover_url: "/images/limestone-O-A-level-coaching-01912131773-o-level-math-book.png", download_url: "#", cta_text: "click to download", sort_order: 20 },
    fields: [
      { key: "category", label: "Section", type: "select", options: [["igcse","IGCSE Cambridge"],["alevel","A Level Cambridge"],["edexcel","Edexcel"]] },
      { key: "title", label: "Book Title" },
      { key: "subtitle", label: "Subtitle / Level" },
      { key: "cover_url", label: "Cover Image Path / URL" },
      { key: "download_url", label: "PDF Download URL" },
      { key: "cta_text", label: "Hover CTA Text" },
      { key: "sort_order", label: "Sort Order", type: "number" },
    ]
  },
  contact_items: {
    title: "Contact Branches & Info",
    singular: "Contact Block",
    stateKey: "contactItems",
    table: "contact_items",
    blank: { heading: "New Branch:", detail: "Address and phone", link_href: "", sort_order: 10 },
    fields: [
      { key: "heading", label: "Heading" },
      { key: "detail", label: "Address / Phone / Email Text", type: "textarea" },
      { key: "link_href", label: "Optional Link (mailto: / tel:)" },
      { key: "sort_order", label: "Sort Order", type: "number" },
    ]
  },
  tutorials: {
    title: "Video Tutorials",
    singular: "Tutorial",
    stateKey: "tutorials",
    table: "tutorials",
    blank: { category: "MATHS", title: "NEW TUTORIAL", embed_url: "https://www.youtube-nocookie.com/embed/", sort_order: 10 },
    fields: [
      { key: "category", label: "Category" },
      { key: "title", label: "Video Title" },
      { key: "embed_url", label: "YouTube Link or Embed URL" },
      { key: "sort_order", label: "Sort Order", type: "number" },
    ]
  },
  testimonials: {
    title: "Student Testimonials",
    singular: "Testimonial",
    stateKey: "testimonials",
    table: "testimonials",
    blank: { page_scope: "pricing", name: "Student Name", headline: "Wonderful Support!", quote: "Review text...", avatar_url: "/images/testi_01.png", sort_order: 10 },
    fields: [
      { key: "page_scope", label: "Page", type: "select", options: [["pricing","Pricing Page"],["books","Books Page"]] },
      { key: "name", label: "Student Name" },
      { key: "headline", label: "Quote Headline" },
      { key: "avatar_url", label: "Avatar Image Path" },
      { key: "quote", label: "Quote Body", type: "textarea" },
      { key: "sort_order", label: "Sort Order", type: "number" },
    ]
  }
};

function renderCurrentTab() {
  if (!state) return;
  const panel = document.getElementById("editor-panel");
  panel.innerHTML = "";
  renderHybridBanner(panel);
  if (currentTab === "settings") renderSettingsTab(panel);
  else renderCrudTab(panel, CRUD_CONFIGS[currentTab]);
}

document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    currentTab = btn.dataset.tab;
    renderCurrentTab();
  });
});

document.getElementById("btn-sync").addEventListener("click", async () => {
  try {
    await api("/api/admin/sync", "POST");
    showToast("D1 content synced to Supabase and Edge Cache purged!");
    await reloadState();
  } catch (e) { showToast(e.message, false); }
});

document.getElementById("btn-logout").addEventListener("click", async () => {
  await api("/api/admin/logout", "POST");
  window.location.reload();
});

document.getElementById("btn-reset").addEventListener("click", async () => {
  if (!confirm("Reset all texts, courses, pricing, books, contacts, and tutorials back to defaults?")) return;
  try {
    const res = await api("/api/admin/reset", "POST");
    showWriteToast(res, "Defaults restored");
    await reloadState();
  } catch (e) { showToast(e.message, false); }
});

document.getElementById("btn-change-pw").addEventListener("click", async () => {
  const newPassword = prompt("Enter new admin password (minimum 6 characters):");
  if (!newPassword) return;
  if (newPassword.length < 6) {
    showToast("Password must be at least 6 characters", false);
    return;
  }
  try {
    await api("/api/admin/password", "PUT", { password: newPassword });
    showToast("Password updated!");
  } catch (e) { showToast(e.message, false); }
});

reloadState().catch(e => showToast(e.message, false));
</script>`;
}
