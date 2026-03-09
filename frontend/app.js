const KEYS = {
  session: "sp_session_v2",
};

const API_BASE = "/api";

const appEl = document.getElementById("app");
const toastHost = document.getElementById("toastHost");
const sessionBtn = document.getElementById("sessionBtn");
document.getElementById("year").textContent = String(new Date().getFullYear());

function safeText(s) {
  if (s == null) return "";
  return String(s);
}

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === "class") node.className = v;
    else if (k === "dataset") Object.assign(node.dataset, v);
    else if (k === "style") Object.assign(node.style, v);
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2), v);
    else if (v === true) node.setAttribute(k, "");
    else if (v === false || v == null) continue;
    else node.setAttribute(k, String(v));
  }
  for (const c of children.flat()) {
    if (c == null) continue;
    if (typeof c === "string") node.appendChild(document.createTextNode(c));
    else node.appendChild(c);
  }
  return node;
}

function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function render(node) {
  clear(appEl);
  appEl.appendChild(node);
  appEl.focus();
}

function toast(title, msg) {
  const t = el(
    "div",
    { class: "toast", role: "status" },
    el("div", { class: "toast__title" }, safeText(title)),
    el("div", { class: "toast__msg" }, safeText(msg))
  );
  toastHost.appendChild(t);
  setTimeout(() => t.remove(), 4200);
}

function loadSession() {
  try {
    const raw = localStorage.getItem(KEYS.session);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveSession(s) {
  localStorage.setItem(KEYS.session, JSON.stringify(s));
  syncTopbar();
}

function clearSession() {
  localStorage.removeItem(KEYS.session);
  syncTopbar();
}

function syncTopbar() {
  const s = loadSession();
  if (!s) {
    sessionBtn.hidden = true;
    sessionBtn.onclick = null;
    return;
  }
  sessionBtn.hidden = false;
  sessionBtn.textContent = `Logout (${s.role === "admin" ? "Admin" : s.userId})`;
  sessionBtn.onclick = () => {
    clearSession();
    toast("Logged out", "Session cleared.");
    navigate("#/");
  };
}

function navigate(hash) {
  if (location.hash === hash) route();
  else location.hash = hash;
}

function badgeForRisk(riskLabel) {
  const r = (riskLabel || "").toLowerCase();
  if (r.includes("low")) return el("span", { class: "badge badge--good" }, "Low Risk");
  if (r.includes("medium")) return el("span", { class: "badge badge--warn" }, "Medium Risk");
  if (r.includes("high")) return el("span", { class: "badge badge--bad" }, "High Risk");
  return el("span", { class: "badge" }, safeText(riskLabel || "—"));
}

function todayISO() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function fmtPct(n) {
  if (!Number.isFinite(n)) return "—";
  return `${Math.round(n * 100)}%`;
}

function calcAttendanceRate(records) {
  if (!records || records.length === 0) return null;
  const present = records.filter((r) => r.status === "Present").length;
  return present / records.length;
}

function renderLoading(title = "Loading…", subtitle = "Please wait.") {
  render(el("div", { class: "card" }, el("h2", {}, title), el("p", { class: "muted" }, subtitle)));
}

async function apiRequest(path, { method = "GET", body = undefined, auth = true } = {}) {
  const s = loadSession();
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth && s?.token) headers.Authorization = `Bearer ${s.token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const isJson = (res.headers.get("content-type") || "").includes("application/json");
  const payload = isJson ? await res.json().catch(() => null) : await res.text().catch(() => "");
  if (!res.ok) {
    const msg = typeof payload === "object" && payload && payload.detail ? payload.detail : `Request failed (${res.status})`;
    const err = new Error(msg);
    err.status = res.status;
    err.payload = payload;
    throw err;
  }
  return payload;
}

function requireRole(role, renderFn) {
  const s = loadSession();
  if (!s) {
    toast("Login required", "Please login to continue.");
    navigate("#/");
    return;
  }
  if (s.role !== role) {
    toast("Access denied", "That page is not available for your account.");
    navigate("#/");
    return;
  }
  renderFn(s);
}

function renderLanding() {
  const s = loadSession();

  render(
    el(
      "div",
      { class: "grid" },
      el(
        "section",
        { class: "hero" },
        el(
          "div",
          { class: "hero__top" },
          el(
            "div",
            {},
            el("h1", {}, "Welcome"),
            el("p", { class: "muted" }, "Choose how you want to login. Students can only view data and add their own attendance.")
          ),
          el(
            "div",
            { class: "pillRow" },
            el("span", { class: "pill" }, "FastAPI + SQL Server"),
            el("span", { class: "pill" }, "Role-based dashboards"),
            el("span", { class: "pill" }, "Audit logging")
          )
        ),
        el(
          "div",
          { class: "grid grid--2" },
          el(
            "div",
            { class: "card" },
            el("h2", {}, "Student Login"),
            el("p", { class: "muted" }, "Read-only dashboard + add attendance for yourself."),
            el("button", { class: "btn btn--primary btn--block", type: "button", onclick: () => navigate("#/login/student") }, "Continue as Student")
          ),
          el(
            "div",
            { class: "card" },
            el("h2", {}, "Admin Login"),
            el("p", { class: "muted" }, "Full access to add/edit/delete students and attendance."),
            el("button", { class: "btn btn--primary btn--block", type: "button", onclick: () => navigate("#/login/admin") }, "Continue as Admin")
          )
        )
      ),
      el(
        "div",
        { class: "card card--soft" },
        el("h3", {}, "Demo credentials (seeded in DB on first run)"),
        el(
          "div",
          { class: "grid grid--2" },
          el("div", {}, el("div", { class: "muted" }, "Student"), el("div", { class: "mono" }, "ID: S1001"), el("div", { class: "mono" }, "Password: student123")),
          el("div", {}, el("div", { class: "muted" }, "Admin"), el("div", { class: "mono" }, "ID: A001"), el("div", { class: "mono" }, "Password: admin123"))
        ),
        el("hr", { class: "hr" }),
        s
          ? el("button", { class: "btn btn--sm", type: "button", onclick: () => navigate(s.role === "admin" ? "#/admin" : "#/student") }, "Go to my dashboard")
          : el("p", { class: "muted" }, "Start by logging in.")
      )
    )
  );
}

function renderStudentLogin() {
  const form = el(
    "form",
    {
      class: "form",
      onsubmit: async (e) => {
        e.preventDefault();
        const id = e.target.elements.studentId.value.trim().toUpperCase();
        const pw = e.target.elements.password.value;
        try {
          const res = await apiRequest("/auth/student/login", { method: "POST", body: { student_id: id, password: pw }, auth: false });
          saveSession({ role: "student", userId: id, token: res.access_token, loginAt: Date.now() });
          toast("Welcome", `Logged in as ${id}.`);
          navigate("#/student");
        } catch (err) {
          toast("Login failed", err.message || "Invalid credentials.");
        }
      },
    },
    el("div", { class: "field" }, el("label", { for: "studentId" }, "Student ID"), el("input", { id: "studentId", name: "studentId", placeholder: "e.g. S1001", autocomplete: "username", required: true })),
    el("div", { class: "field" }, el("label", { for: "password" }, "Password"), el("input", { id: "password", name: "password", type: "password", placeholder: "Your password", autocomplete: "current-password", required: true })),
    el("div", { class: "btnRow" }, el("button", { class: "btn btn--primary btn--block", type: "submit" }, "Login"), el("button", { class: "btn btn--ghost btn--block", type: "button", onclick: () => navigate("#/") }, "Back")),
    el("div", { class: "help" }, "Demo: ID ", el("span", { class: "mono" }, "S1001"), " / Password ", el("span", { class: "mono" }, "student123"))
  );

  render(
    el(
      "div",
      { class: "split" },
      el("section", { class: "card" }, el("h2", {}, "Student Login"), el("p", { class: "muted" }, "Students can only view their dashboard and add attendance for themselves."), form),
      el(
        "aside",
        { class: "card card--soft" },
        el("h3", {}, "Student permissions"),
        el("ul", { class: "muted" }, el("li", {}, "View profile & performance indicators"), el("li", {}, "View attendance history"), el("li", {}, "Add attendance for self (no edits)"))
      )
    )
  );
}

function renderAdminLogin() {
  const form = el(
    "form",
    {
      class: "form",
      onsubmit: async (e) => {
        e.preventDefault();
        const id = e.target.elements.adminId.value.trim().toUpperCase();
        const pw = e.target.elements.password.value;
        try {
          const res = await apiRequest("/auth/admin/login", { method: "POST", body: { admin_id: id, password: pw }, auth: false });
          saveSession({ role: "admin", userId: id, token: res.access_token, loginAt: Date.now() });
          toast("Welcome", "Logged in as admin.");
          navigate("#/admin");
        } catch (err) {
          toast("Login failed", err.message || "Invalid credentials.");
        }
      },
    },
    el("div", { class: "field" }, el("label", { for: "adminId" }, "Admin ID"), el("input", { id: "adminId", name: "adminId", placeholder: "e.g. A001", autocomplete: "username", required: true })),
    el("div", { class: "field" }, el("label", { for: "password" }, "Password"), el("input", { id: "password", name: "password", type: "password", placeholder: "Admin password", autocomplete: "current-password", required: true })),
    el("div", { class: "btnRow" }, el("button", { class: "btn btn--primary btn--block", type: "submit" }, "Login"), el("button", { class: "btn btn--ghost btn--block", type: "button", onclick: () => navigate("#/") }, "Back")),
    el("div", { class: "help" }, "Demo: ID ", el("span", { class: "mono" }, "A001"), " / Password ", el("span", { class: "mono" }, "admin123"))
  );

  render(el("div", { class: "split" }, el("section", { class: "card" }, el("h2", {}, "Admin Login"), el("p", { class: "muted" }, "Admins can add/edit/delete students and attendance records."), form), el("aside", { class: "card card--soft" }, el("h3", {}, "Admin permissions"), el("ul", { class: "muted" }, el("li", {}, "Full CRUD on students"), el("li", {}, "Full CRUD on attendance"), el("li", {}, "Audit log available")))));
}

async function renderStudentDashboard() {
  renderLoading("Loading dashboard…", "Fetching your profile and attendance.");
  const session = loadSession();
  try {
    const [me, attendance] = await Promise.all([apiRequest("/students/me"), apiRequest("/attendance/me")]);
    const rate = calcAttendanceRate(attendance);
    const last = attendance?.[0]?.date || "—";

    const addForm = el(
      "form",
      {
        class: "form",
        onsubmit: async (e) => {
          e.preventDefault();
          const date = e.target.elements.date.value;
          const status = e.target.elements.status.value;
          try {
            await apiRequest("/attendance/me", { method: "POST", body: { date, status } });
            toast("Saved", "Your attendance was added.");
            route();
          } catch (err) {
            toast("Unable to save", err.message || "Could not add attendance.");
          }
        },
      },
      el("div", { class: "field" }, el("label", { for: "date" }, "Date"), el("input", { id: "date", name: "date", type: "date", value: todayISO(), required: true })),
      el("div", { class: "field" }, el("label", { for: "status" }, "Status"), el("select", { id: "status", name: "status", required: true }, el("option", { value: "Present" }, "Present"), el("option", { value: "Absent" }, "Absent"))),
      el("button", { class: "btn btn--primary btn--block", type: "submit" }, "Add attendance (self)")
    );

    const table = el(
      "div",
      { class: "tableWrap" },
      el(
        "table",
        {},
        el("thead", {}, el("tr", {}, el("th", {}, "Date"), el("th", {}, "Status"), el("th", {}, "Added by"))),
        el(
          "tbody",
          {},
          ...(attendance.length
            ? attendance.map((r) =>
                el(
                  "tr",
                  {},
                  el("td", { class: "nowrap mono" }, r.date),
                  el("td", {}, r.status === "Present" ? el("span", { class: "badge badge--good" }, "Present") : el("span", { class: "badge badge--bad" }, "Absent")),
                  el("td", {}, r.created_by_role === "admin" ? `Admin (${r.created_by_id || "—"})` : "Student (self)")
                )
              )
            : [el("tr", {}, el("td", { colspan: "3", class: "muted" }, "No attendance records yet."))])
        )
      )
    );

    render(
      el(
        "div",
        { class: "grid" },
        el(
          "section",
          { class: "card" },
          el("div", { class: "toolbar" }, el("div", { class: "toolbar__left" }, el("h2", {}, "Student Dashboard"), el("span", { class: "badge" }, session.userId), badgeForRisk(me.risk_label)), el("div", { class: "toolbar__right" }, el("button", { class: "btn btn--ghost btn--sm", type: "button", onclick: () => navigate("#/") }, "Home"))),
          el("p", { class: "muted" }, "Read-only view of your data. You can only add attendance for yourself."),
          el(
            "div",
            { class: "kpiRow" },
            el("div", { class: "kpi" }, el("div", { class: "kpi__label" }, "Name"), el("div", { class: "kpi__value" }, me.full_name)),
            el("div", { class: "kpi" }, el("div", { class: "kpi__label" }, "Department / Year"), el("div", { class: "kpi__value" }, `${me.department} • ${me.study_year}`)),
            el("div", { class: "kpi" }, el("div", { class: "kpi__label" }, "GPA"), el("div", { class: "kpi__value" }, safeText(me.gpa ?? "—"))),
            el("div", { class: "kpi" }, el("div", { class: "kpi__label" }, "Attendance rate"), el("div", { class: "kpi__value" }, fmtPct(rate)), el("div", { class: "kpi__hint" }, `Last: ${last}`))
          )
        ),
        el("div", { class: "split" }, el("section", { class: "card" }, el("h2", {}, "Attendance history"), el("p", { class: "muted" }, "Students cannot edit or delete entries."), table), el("aside", { class: "card" }, el("h2", {}, "Add attendance"), el("p", { class: "muted" }, "Add attendance for a date that does not already exist."), addForm))
      )
    );
  } catch (err) {
    if (err.status === 401) {
      clearSession();
      toast("Session expired", "Please login again.");
      navigate("#/");
      return;
    }
    render(el("div", { class: "card" }, el("h2", {}, "Could not load dashboard"), el("p", { class: "muted" }, err.message || "Unknown error"), el("button", { class: "btn btn--primary", type: "button", onclick: () => route() }, "Retry")));
  }
}

async function renderAdminDashboard() {
  renderLoading("Loading admin…", "Fetching students list.");
  try {
    const students = await apiRequest("/students");
    const url = new URL(location.href);
    const tab = (url.hash.includes("?") ? new URLSearchParams(url.hash.split("?")[1]).get("tab") : null) || "students";
    const selectedStudentId = (url.hash.includes("?") ? new URLSearchParams(url.hash.split("?")[1]).get("student") : null) || (students[0]?.student_id || "");

    const tabBtn = (id, label) =>
      el(
        "button",
        {
          class: `btn btn--sm ${tab === id ? "btn--primary" : "btn--ghost"}`,
          type: "button",
          onclick: () => navigate(`#/admin?tab=${encodeURIComponent(id)}&student=${encodeURIComponent(selectedStudentId)}`),
        },
        label
      );

    const header = el(
      "section",
      { class: "card" },
      el("div", { class: "toolbar" }, el("div", { class: "toolbar__left" }, el("h2", {}, "Admin Dashboard"), el("span", { class: "badge" }, "Full access")), el("div", { class: "toolbar__right" }, el("button", { class: "btn btn--ghost btn--sm", type: "button", onclick: () => navigate("#/") }, "Home"))),
      el("p", { class: "muted" }, "Manage students and attendance (SQL Server)."),
      el("div", { class: "btnRow" }, tabBtn("students", "Students"), tabBtn("attendance", "Attendance"), tabBtn("audit", "Audit log"))
    );

    const body =
      tab === "attendance"
        ? await renderAdminAttendancePanel(students, selectedStudentId)
        : tab === "audit"
          ? await renderAdminAuditPanel()
          : renderAdminStudentsPanel(students, selectedStudentId);

    render(el("div", { class: "grid" }, header, body));
  } catch (err) {
    if (err.status === 401) {
      clearSession();
      toast("Session expired", "Please login again.");
      navigate("#/");
      return;
    }
    render(el("div", { class: "card" }, el("h2", {}, "Could not load admin"), el("p", { class: "muted" }, err.message || "Unknown error"), el("button", { class: "btn btn--primary", type: "button", onclick: () => route() }, "Retry")));
  }
}

function renderAdminStudentsPanel(students, selectedStudentId) {
  const state = { q: "", selectedId: selectedStudentId, mode: "view" }; // view | edit | add
  const wrap = el("section", { class: "card" });

  function setHashStudent(id) {
    navigate(`#/admin?tab=students&student=${encodeURIComponent(id)}`);
  }

  async function refresh() {
    route();
  }

  function renderEditor(mode, student) {
    const s =
      student || ({ student_id: "", full_name: "", department: "CSE", study_year: "Final Year", gpa: 3.0, risk_label: "Low" });

    const deleteBtn =
      mode === "edit"
        ? el(
            "button",
            {
              class: "btn btn--danger",
              type: "button",
              onclick: async () => {
                const ok = confirm(`Delete student ${student.student_id}? This also deletes attendance.`);
                if (!ok) return;
                try {
                  await apiRequest(`/students/${encodeURIComponent(student.student_id)}`, { method: "DELETE" });
                  toast("Deleted", `Student ${student.student_id} removed.`);
                  navigate("#/admin?tab=students");
                  await refresh();
                } catch (err) {
                  toast("Unable to delete", err.message || "Request failed.");
                }
              },
            },
            "Delete"
          )
        : null;

    const form = el(
      "form",
      {
        class: "form",
        onsubmit: async (e) => {
          e.preventDefault();
          const data = Object.fromEntries(new FormData(e.target).entries());
          const payload = {
            student_id: safeText(data.student_id).trim().toUpperCase(),
            full_name: safeText(data.full_name).trim(),
            password: safeText(data.password || ""),
            department: safeText(data.department).trim(),
            study_year: safeText(data.study_year).trim(),
            gpa: data.gpa === "" ? null : Number(data.gpa),
            risk_label: safeText(data.risk_label),
          };
          try {
            if (mode === "add") {
              await apiRequest("/students", { method: "POST", body: payload });
              toast("Saved", `Student ${payload.student_id} created.`);
              setHashStudent(payload.student_id);
            } else {
              const updateBody = { ...payload };
              delete updateBody.student_id;
              if (!updateBody.password) delete updateBody.password;
              await apiRequest(`/students/${encodeURIComponent(student.student_id)}`, { method: "PUT", body: updateBody });
              toast("Saved", `Student ${student.student_id} updated.`);
              setHashStudent(student.student_id);
            }
            await refresh();
          } catch (err) {
            toast("Unable to save", err.message || "Request failed.");
          }
        },
      },
      el(
        "div",
        { class: "field" },
        el("label", { for: "student_id" }, "Student ID"),
        el("input", { id: "student_id", name: "student_id", value: s.student_id, required: true, ...(mode === "edit" ? { readonly: true } : {}) })
      ),
      el("div", { class: "field" }, el("label", { for: "full_name" }, "Full name"), el("input", { id: "full_name", name: "full_name", value: s.full_name, required: true })),
      el(
        "div",
        { class: "field" },
        el("label", { for: "password" }, mode === "add" ? "Initial password" : "New password (optional)"),
        el("input", { id: "password", name: "password", type: "password", value: "", placeholder: mode === "add" ? "Set password" : "Leave empty to keep existing" })
      ),
      el(
        "div",
        { class: "grid grid--2" },
        el("div", { class: "field" }, el("label", { for: "department" }, "Department"), el("input", { id: "department", name: "department", value: s.department, required: true })),
        el("div", { class: "field" }, el("label", { for: "study_year" }, "Year"), el("input", { id: "study_year", name: "study_year", value: s.study_year, required: true }))
      ),
      el(
        "div",
        { class: "grid grid--2" },
        el("div", { class: "field" }, el("label", { for: "gpa" }, "GPA (0–4)"), el("input", { id: "gpa", name: "gpa", type: "number", step: "0.01", min: "0", max: "4", value: s.gpa ?? "" })),
        el(
          "div",
          { class: "field" },
          el("label", { for: "risk_label" }, "Risk"),
          el(
            "select",
            { id: "risk_label", name: "risk_label" },
            el("option", { value: "Low", selected: s.risk_label === "Low" }, "Low"),
            el("option", { value: "Medium", selected: s.risk_label === "Medium" }, "Medium"),
            el("option", { value: "High", selected: s.risk_label === "High" }, "High")
          )
        )
      ),
      el(
        "div",
        { class: "btnRow" },
        el("button", { class: "btn btn--primary", type: "submit" }, mode === "add" ? "Create" : "Save changes"),
        el("button", { class: "btn btn--ghost", type: "button", onclick: () => setHashStudent(state.selectedId) }, "Cancel"),
        deleteBtn
      )
    );

    return el("div", { class: "card card--soft" }, el("h2", {}, mode === "add" ? "Add student" : "Edit student"), form);
  }

  function renderInner() {
    clear(wrap);
    const filtered = students.filter((s) => {
      const q = state.q.trim().toLowerCase();
      if (!q) return true;
      return (
        s.student_id.toLowerCase().includes(q) ||
        s.full_name.toLowerCase().includes(q) ||
        safeText(s.department).toLowerCase().includes(q) ||
        safeText(s.study_year).toLowerCase().includes(q)
      );
    });
    const selected = students.find((s) => s.student_id === state.selectedId) || students[0] || null;

    const list = el(
      "div",
      { class: "card card--soft" },
      el("div", { class: "toolbar" }, el("div", { class: "toolbar__left" }, el("h2", {}, "Students")), el("div", { class: "toolbar__right" }, el("button", { class: "btn btn--primary btn--sm", type: "button", onclick: () => (state.mode = "add", renderInner()) }, "+ Add student"))),
      el("div", { class: "field" }, el("label", { for: "q" }, "Search"), el("input", { id: "q", name: "q", placeholder: "Search by ID, name, department…", value: state.q, oninput: (e) => (state.q = e.target.value, renderInner()) })),
      el(
        "div",
        { class: "tableWrap" },
        el(
          "table",
          {},
          el("thead", {}, el("tr", {}, el("th", {}, "ID"), el("th", {}, "Name"), el("th", {}, "Dept"), el("th", {}, "Year"), el("th", {}, "GPA"), el("th", {}, "Risk"), el("th", {}, "Actions"))),
          el(
            "tbody",
            {},
            ...(filtered.length
              ? filtered.map((s) =>
                  el(
                    "tr",
                    {},
                    el("td", { class: "mono nowrap" }, s.student_id),
                    el("td", {}, s.full_name),
                    el("td", {}, s.department),
                    el("td", {}, s.study_year),
                    el("td", {}, safeText(s.gpa ?? "—")),
                    el("td", {}, badgeForRisk(s.risk_label)),
                    el(
                      "td",
                      {},
                      el(
                        "div",
                        { class: "btnRow" },
                        el("button", { class: `btn btn--sm ${s.student_id === state.selectedId ? "btn--primary" : ""}`, type: "button", onclick: () => (state.selectedId = s.student_id, state.mode = "view", setHashStudent(s.student_id)) }, "Open"),
                        el("button", { class: "btn btn--ghost btn--sm", type: "button", onclick: () => (state.selectedId = s.student_id, state.mode = "edit", setHashStudent(s.student_id)) }, "Edit")
                      )
                    )
                  )
                )
              : [el("tr", {}, el("td", { colspan: "7", class: "muted" }, "No matches."))])
          )
        )
      )
    );

    let detail;
    if (state.mode === "add") detail = renderEditor("add");
    else if (!selected) detail = el("div", { class: "card card--soft" }, el("h2", {}, "No students"), el("p", { class: "muted" }, "Add a student to get started."));
    else if (state.mode === "edit") detail = renderEditor("edit", selected);
    else {
      detail = el(
        "div",
        { class: "card card--soft" },
        el("div", { class: "toolbar" }, el("div", { class: "toolbar__left" }, el("h2", {}, "Student details"), el("span", { class: "badge mono" }, selected.student_id), badgeForRisk(selected.risk_label)), el("div", { class: "toolbar__right" }, el("button", { class: "btn btn--ghost btn--sm", type: "button", onclick: () => (state.mode = "edit", renderInner()) }, "Edit"), el("button", { class: "btn btn--sm", type: "button", onclick: () => navigate(`#/admin?tab=attendance&student=${encodeURIComponent(selected.student_id)}`) }, "Manage attendance"))),
        el("div", { class: "kpiRow" }, el("div", { class: "kpi" }, el("div", { class: "kpi__label" }, "Name"), el("div", { class: "kpi__value" }, selected.full_name)), el("div", { class: "kpi" }, el("div", { class: "kpi__label" }, "Department"), el("div", { class: "kpi__value" }, selected.department)), el("div", { class: "kpi" }, el("div", { class: "kpi__label" }, "Year"), el("div", { class: "kpi__value" }, selected.study_year)), el("div", { class: "kpi" }, el("div", { class: "kpi__label" }, "GPA"), el("div", { class: "kpi__value" }, safeText(selected.gpa ?? "—"))))
      );
    }

    wrap.appendChild(el("div", { class: "split" }, list, detail));
  }

  renderInner();
  return wrap;
}

async function renderAdminAttendancePanel(students, selectedStudentId) {
  const wrap = el("section", { class: "card" });
  const state = { studentId: selectedStudentId || students[0]?.student_id || "", editingId: "" };

  async function loadAttendance(studentId) {
    return await apiRequest(`/attendance?student_id=${encodeURIComponent(studentId)}`);
  }

  async function renderInner() {
    clear(wrap);
    if (!state.studentId) {
      wrap.appendChild(el("div", { class: "card card--soft" }, el("h2", {}, "No students"), el("p", { class: "muted" }, "Add a student first.")));
      return;
    }

    const attendance = await loadAttendance(state.studentId);
    const st = students.find((s) => s.student_id === state.studentId);

    const picker = el(
      "div",
      { class: "field" },
      el("label", { for: "studentPick" }, "Select student"),
      el(
        "select",
        {
          id: "studentPick",
          name: "studentPick",
          value: state.studentId,
          onchange: (e) => {
            state.studentId = e.target.value;
            state.editingId = "";
            navigate(`#/admin?tab=attendance&student=${encodeURIComponent(state.studentId)}`);
          },
        },
        ...students.map((s) => el("option", { value: s.student_id, selected: s.student_id === state.studentId }, `${s.student_id} — ${s.full_name}`))
      )
    );

    const addForm = el(
      "form",
      {
        class: "form",
        onsubmit: async (e) => {
          e.preventDefault();
          const date = e.target.elements.date.value;
          const status = e.target.elements.status.value;
          try {
            await apiRequest("/attendance", { method: "POST", body: { student_id: state.studentId, date, status } });
            toast("Saved", "Attendance entry added.");
            await renderInner();
          } catch (err) {
            toast("Unable to save", err.message || "Request failed.");
          }
        },
      },
      el(
        "div",
        { class: "grid grid--2" },
        el("div", { class: "field" }, el("label", { for: "date" }, "Date"), el("input", { id: "date", name: "date", type: "date", value: todayISO(), required: true })),
        el("div", { class: "field" }, el("label", { for: "status" }, "Status"), el("select", { id: "status", name: "status" }, el("option", { value: "Present" }, "Present"), el("option", { value: "Absent" }, "Absent")))
      ),
      el("button", { class: "btn btn--primary btn--block", type: "submit" }, "Add attendance (admin)")
    );

    const table = el(
      "div",
      { class: "tableWrap" },
      el(
        "table",
        {},
        el("thead", {}, el("tr", {}, el("th", {}, "Date"), el("th", {}, "Status"), el("th", {}, "Actions"))),
        el(
          "tbody",
          {},
          ...(attendance.length
            ? attendance.map((r) => {
                const isEditing = state.editingId === r.attendance_id;
                if (!isEditing) {
                  return el(
                    "tr",
                    {},
                    el("td", { class: "mono nowrap" }, r.date),
                    el("td", {}, r.status === "Present" ? el("span", { class: "badge badge--good" }, "Present") : el("span", { class: "badge badge--bad" }, "Absent")),
                    el(
                      "td",
                      {},
                      el(
                        "div",
                        { class: "btnRow" },
                        el("button", { class: "btn btn--ghost btn--sm", type: "button", onclick: () => (state.editingId = r.attendance_id, renderInner()) }, "Edit"),
                        el("button", { class: "btn btn--danger btn--sm", type: "button", onclick: async () => {
                          const ok = confirm(`Delete attendance entry on ${r.date}?`);
                          if (!ok) return;
                          try {
                            await apiRequest(`/attendance/${encodeURIComponent(r.attendance_id)}`, { method: "DELETE" });
                            toast("Deleted", "Attendance entry removed.");
                            await renderInner();
                          } catch (err) {
                            toast("Unable to delete", err.message || "Request failed.");
                          }
                        } }, "Delete")
                      )
                    )
                  );
                }

                const editRow = el(
                  "tr",
                  {},
                  el("td", {}, el("input", { type: "date", value: r.date, name: "date" })),
                  el("td", {}, el("select", { name: "status" }, el("option", { value: "Present", selected: r.status === "Present" }, "Present"), el("option", { value: "Absent", selected: r.status === "Absent" }, "Absent"))),
                  el(
                    "td",
                    {},
                    el(
                      "div",
                      { class: "btnRow" },
                      el("button", { class: "btn btn--primary btn--sm", type: "button", onclick: async () => {
                        const date = editRow.querySelector('input[name="date"]').value;
                        const status = editRow.querySelector('select[name="status"]').value;
                        try {
                          await apiRequest(`/attendance/${encodeURIComponent(r.attendance_id)}`, { method: "PUT", body: { date, status } });
                          state.editingId = "";
                          toast("Saved", "Attendance entry updated.");
                          await renderInner();
                        } catch (err) {
                          toast("Unable to save", err.message || "Request failed.");
                        }
                      } }, "Save"),
                      el("button", { class: "btn btn--ghost btn--sm", type: "button", onclick: () => (state.editingId = "", renderInner()) }, "Cancel")
                    )
                  )
                );
                return editRow;
              })
            : [el("tr", {}, el("td", { colspan: "3", class: "muted" }, "No attendance records for this student."))])
        )
      )
    );

    wrap.appendChild(el("div", { class: "split" }, el("div", { class: "card card--soft" }, el("h2", {}, "Attendance manager"), picker, el("p", { class: "muted" }, st ? `Managing: ${st.full_name}` : "Student not found."), table), el("div", { class: "card card--soft" }, el("h2", {}, "Add entry"), el("p", { class: "muted" }, "Admins can add/edit/delete attendance."), addForm)));
  }

  await renderInner();
  return wrap;
}

async function renderAdminAuditPanel() {
  const wrap = el("section", { class: "card" });
  renderLoading("Loading audit log…", "Fetching latest changes.");
  try {
    const rows = await apiRequest("/admin/audit?limit=200");
    const table = el(
      "div",
      { class: "tableWrap" },
      el(
        "table",
        {},
        el("thead", {}, el("tr", {}, el("th", {}, "Time"), el("th", {}, "Actor"), el("th", {}, "Action"), el("th", {}, "Entity"), el("th", {}, "EntityId"))),
        el(
          "tbody",
          {},
          ...(rows.length
            ? rows.map((r) =>
                el(
                  "tr",
                  {},
                  el("td", { class: "mono nowrap" }, safeText(r.CreatedAt)),
                  el("td", {}, `${r.ActorRole}${r.ActorId ? ` (${r.ActorId})` : ""}`),
                  el("td", {}, el("span", { class: "badge" }, safeText(r.Action))),
                  el("td", {}, safeText(r.Entity)),
                  el("td", { class: "mono" }, safeText(r.EntityId || "—"))
                )
              )
            : [el("tr", {}, el("td", { colspan: "5", class: "muted" }, "No audit events yet."))])
        )
      )
    );
    wrap.appendChild(el("div", { class: "card card--soft" }, el("h2", {}, "Audit log"), el("p", { class: "muted" }, "This records every create/update/delete/login action from the dashboards."), table));
    return wrap;
  } catch (err) {
    return el("div", { class: "card" }, el("h2", {}, "Could not load audit"), el("p", { class: "muted" }, err.message || "Unknown error"));
  }
}

function route() {
  syncTopbar();
  const raw = (location.hash || "#/").slice(1);
  const path = raw.split("?")[0] || "/";

  if (path === "/") return renderLanding();
  if (path === "/login/student") return renderStudentLogin();
  if (path === "/login/admin") return renderAdminLogin();
  if (path === "/student") return requireRole("student", () => renderStudentDashboard());
  if (path === "/admin") return requireRole("admin", () => renderAdminDashboard());

  render(el("div", { class: "card" }, el("h2", {}, "Page not found"), el("p", { class: "muted" }, "That route doesn’t exist."), el("button", { class: "btn btn--primary", type: "button", onclick: () => navigate("#/") }, "Go home")));
}

syncTopbar();
window.addEventListener("hashchange", route);
route();

