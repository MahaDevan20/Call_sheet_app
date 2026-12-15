import {
  decode,
  encode,
  sortByTime,
  validateCastMember,
  validateScene,
  validateSheet,
} from "./sheet.js";

const STORAGE_KEY = "call_sheet_draft_v1";
const $ = (id) => document.getElementById(id);
const emptyDraft = () => ({ v: 1, date: "", location: "", generalCall: "", scenes: [], cast: [] });

let draft = loadDraft();
let currentShared = null;

function loadDraft() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return parsed && typeof parsed === "object" ? { ...emptyDraft(), ...parsed } : emptyDraft();
  } catch {
    return emptyDraft();
  }
}

function saveDraft() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
}

function hasSavedContent() {
  const s = loadDraft();
  return Boolean(s.date || s.location || s.generalCall || s.scenes.length || s.cast.length);
}

function renderEditableRows(container, items, fields, onRemove) {
  container.replaceChildren();
  items.forEach((item, index) => {
    const row = document.createElement("div");
    row.className = "edit-row";
    fields.forEach(([key, type, label]) => {
      const input = document.createElement("input");
      input.type = type;
      input.value = item[key] || "";
      input.setAttribute("aria-label", label);
      input.addEventListener("input", () => {
        item[key] = input.value;
        saveDraft();
      });
      row.append(input);
    });
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-remove";
    btn.textContent = "Remove";
    btn.addEventListener("click", () => onRemove(index));
    row.append(btn);
    container.append(row);
  });
}

function renderEditor() {
  $("shoot-date").value = draft.date;
  $("shoot-location").value = draft.location;
  $("general-call").value = draft.generalCall;

  const removeAt = (list) => (index) => {
    list.splice(index, 1);
    saveDraft();
    renderEditor();
  };

  renderEditableRows(
    $("cast-list"),
    draft.cast,
    [["name", "text", "Cast name"], ["character", "text", "Character"], ["callTime", "time", "Call time"]],
    removeAt(draft.cast)
  );
  renderEditableRows(
    $("scenes-list"),
    draft.scenes,
    [["number", "text", "Scene number"], ["description", "text", "Scene description"], ["time", "time", "Scene time"]],
    removeAt(draft.scenes)
  );
}

function renderSheetList(ul, items, timeKey, emptyText, formatLabel) {
  ul.replaceChildren();
  const sorted = sortByTime(items, timeKey);
  if (!sorted.length) {
    const li = document.createElement("li");
    li.textContent = emptyText;
    ul.append(li);
    return;
  }
  sorted.forEach((item) => {
    const li = document.createElement("li");
    const time = document.createElement("span");
    time.className = "item-time";
    time.textContent = item[timeKey];
    const info = document.createElement("span");
    info.textContent = formatLabel(item);
    li.append(time, info);
    ul.append(li);
  });
}

function renderSheet(data) {
  $("view-date").textContent = data.date;
  $("view-location").textContent = data.location;
  $("view-call").textContent = data.generalCall;
  renderSheetList($("view-cast"), data.cast, "callTime", "No cast listed.", (c) => `${c.name} — ${c.character}`);
  renderSheetList($("view-scenes"), data.scenes, "time", "No scenes listed.", (s) => `Sc. ${s.number}: ${s.description}`);
}

function renderRoute() {
  $("copy-confirm").hidden = true;
  if (location.hash.startsWith("#s=")) {
    $("editor-view").hidden = true;
    $("sheet-view").hidden = false;
    const decoded = decode(location.hash.slice(3));
    const check = validateSheet(decoded);
    const valid = Boolean(decoded && check.valid);
    currentShared = valid ? decoded : null;
    $("sheet-error").hidden = valid;
    $("sheet-content").hidden = !valid;
    if (valid) renderSheet(decoded);
  } else {
    currentShared = null;
    $("sheet-view").hidden = true;
    $("editor-view").hidden = false;
    renderEditor();
  }
}

function validateEditorDraft() {
  const check = validateSheet(draft);
  $("editor-error").textContent = check.valid ? "" : check.errors.join(" ");
  return check.valid;
}

function bindField(id, key) {
  $(id).addEventListener("input", (e) => {
    draft[key] = e.target.value;
    saveDraft();
  });
}
bindField("shoot-date", "date");
bindField("shoot-location", "location");
bindField("general-call", "generalCall");

function bindAddForm(formId, errorId, readItem, validateFn, targetList) {
  $(formId).addEventListener("submit", (e) => {
    e.preventDefault();
    const item = readItem();
    const check = validateFn(item);
    $(errorId).textContent = check.valid ? "" : check.errors.join(" ");
    if (!check.valid) return;
    targetList.push(item);
    saveDraft();
    e.target.reset();
    renderEditor();
  });
}

bindAddForm(
  "add-cast-form",
  "cast-error",
  () => ({ name: $("cast-name").value.trim(), character: $("cast-character").value.trim(), callTime: $("cast-time").value }),
  validateCastMember,
  draft.cast
);
bindAddForm(
  "add-scene-form",
  "scene-error",
  () => ({ number: $("scene-number").value.trim(), description: $("scene-desc").value.trim(), time: $("scene-time").value }),
  validateScene,
  draft.scenes
);

$("btn-preview").addEventListener("click", () => {
  if (validateEditorDraft()) location.hash = `#s=${encode(draft)}`;
});

$("btn-share").addEventListener("click", async () => {
  $("share-status").textContent = "";
  if (!validateEditorDraft()) return;
  const url = new URL(`#s=${encode(draft)}`, location.href).href;
  if (navigator.share) {
    try {
      await navigator.share({ title: `Call Sheet — ${draft.date}`, url });
      return;
    } catch (err) {
      if (err.name === "AbortError") return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    $("share-status").textContent = "Link copied";
  } catch {
    $("share-status").textContent = url;
  }
});

$("btn-print-editor").addEventListener("click", () => {
  if (!validateEditorDraft()) return;
  renderSheet(draft);
  $("sheet-error").hidden = true;
  $("sheet-content").hidden = false;
  window.print();
});

$("btn-clear").addEventListener("click", () => {
  draft = emptyDraft();
  localStorage.removeItem(STORAGE_KEY);
  ["editor-error", "cast-error", "scene-error", "share-status"].forEach((id) => ($(id).textContent = ""));
  renderEditor();
});

$("btn-print-sheet").addEventListener("click", () => window.print());
$("btn-open-editor").addEventListener("click", () => { location.hash = ""; });

function applyCopyToDraft() {
  if (!currentShared) return;
  draft = structuredClone(currentShared);
  saveDraft();
  location.hash = "";
}

$("btn-edit-copy").addEventListener("click", () => {
  if (hasSavedContent()) $("copy-confirm").hidden = false;
  else applyCopyToDraft();
});
$("btn-confirm-replace").addEventListener("click", applyCopyToDraft);
$("btn-cancel-replace").addEventListener("click", () => { $("copy-confirm").hidden = true; });

window.addEventListener("hashchange", renderRoute);
renderRoute();
