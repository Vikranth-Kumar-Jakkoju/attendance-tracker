/**
 * Module 3: Attendance Tracker Application Behaviour
 *
 * Manages application state, localStorage persistence, form validation,
 * target percentage updates, subject card rendering, and event handling.
 * Relies on global calculation functions from logic.js:
 * - percent(a, h)
 * - canSkip(a, h, t)
 * - mustAttend(a, h, t)
 */

(function initAttendanceTracker() {
  "use strict";

  var STORAGE_KEY = "attendance-v1";
  var DEFAULT_TARGET = 75;

  /**
   * Returns a fresh default state object.
   *
   * @returns {{target: number, subjects: Array}}
   */
  function createDefaultState() {
    return {
      target: DEFAULT_TARGET,
      subjects: []
    };
  }

  /**
   * Checks whether a value is a non-negative whole number.
   *
   * @param {*} value
   * @returns {boolean}
   */
  function isNonNegativeWholeNumber(value) {
    return typeof value === "number" && Number.isInteger(value) && value >= 0;
  }

  /**
   * Checks whether a target value is a whole number between 1 and 99.
   *
   * @param {*} value
   * @returns {boolean}
   */
  function isValidTarget(value) {
    return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 99;
  }

  /**
   * Validates a single subject entry from stored state.
   *
   * @param {*} subject
   * @returns {boolean}
   */
  function isValidSubject(subject) {
    if (!subject || typeof subject !== "object") {
      return false;
    }
    if (typeof subject.id !== "string" || subject.id.trim().length === 0) {
      return false;
    }
    if (typeof subject.name !== "string" || subject.name.trim().length === 0) {
      return false;
    }
    if (!isNonNegativeWholeNumber(subject.attended) || !isNonNegativeWholeNumber(subject.held)) {
      return false;
    }
    return subject.attended <= subject.held;
  }

  /**
   * Loads and validates state from localStorage.
   * Returns a fresh empty state with target 75 if missing, corrupt, or invalid.
   *
   * @returns {{target: number, subjects: Array}}
   */
  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return createDefaultState();
      }

      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") {
        return createDefaultState();
      }

      if (!isValidTarget(parsed.target) || !Array.isArray(parsed.subjects)) {
        return createDefaultState();
      }

      for (var i = 0; i < parsed.subjects.length; i++) {
        if (!isValidSubject(parsed.subjects[i])) {
          return createDefaultState();
        }
      }

      return {
        target: parsed.target,
        subjects: parsed.subjects.map(function (s) {
          return {
            id: s.id,
            name: s.name.trim(),
            attended: s.attended,
            held: s.held
          };
        })
      };
    } catch (err) {
      return createDefaultState();
    }
  }

  /**
   * Persists the complete state to localStorage inside a try/catch block.
   *
   * @param {{target: number, subjects: Array}} currentState
   */
  function saveState(currentState) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(currentState));
    } catch (err) {
      // Storage unavailable (e.g. private mode or quota exceeded); continue in-memory.
    }
  }

  /**
   * Generates a unique ID using crypto.randomUUID when available, with a fallback.
   *
   * @returns {string}
   */
  function generateId() {
    if (typeof window.crypto !== "undefined" && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "sub-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  /**
   * Parses a raw string input into a non-negative whole number, or returns null.
   *
   * @param {string} raw
   * @returns {number|null}
   */
  function parseWholeNumberInput(raw) {
    var trimmed = String(raw).trim();
    if (!/^\d+$/.test(trimmed)) {
      return null;
    }
    var num = Number(trimmed);
    return Number.isSafeInteger(num) ? num : null;
  }

  /**
   * Formats a percentage number cleanly up to 2 decimal places without trailing zeros.
   *
   * @param {number} value
   * @returns {string}
   */
  function formatPercent(value) {
    return Number(value.toFixed(2)) + "%";
  }

  /**
   * Formats a percentage rounded to one decimal place (e.g. "73.2%").
   *
   * @param {number} value
   * @returns {string}
   */
  function formatProjectedPercent(value) {
    return value.toFixed(1) + "%";
  }

  /**
   * Returns the in-memory hypothetical counts for a subject, defaulting to 0/0.
   *
   * @param {string} subjectId
   * @returns {{attend: number, miss: number}}
   */
  function getWhatIfState(subjectId) {
    if (!whatIfBySubjectId[subjectId]) {
      whatIfBySubjectId[subjectId] = { attend: 0, miss: 0 };
    }
    return whatIfBySubjectId[subjectId];
  }

  /**
   * Updates only the What-if Attendance Planner preview inside a subject card.
   * Does not mutate actual attendance state or localStorage.
   *
   * @param {HTMLElement} card
   * @param {{id: string, attended: number, held: number}} subject
   */
  function updateWhatIfPreview(card, subject) {
    var whatIf = getWhatIfState(subject.id);
    var plannerEl = card.querySelector('[data-field="whatif-planner"]');
    var countsEl = card.querySelector('[data-field="whatif-counts"]');
    var statusEl = card.querySelector('[data-field="whatif-status"]');
    var percentageEl = card.querySelector('[data-field="whatif-percentage"]');
    var progressBarEl = card.querySelector('[data-field="whatif-progress-bar"]');
    var progressFillEl = card.querySelector('[data-field="whatif-progress-fill"]');

    var projAttended = subject.attended + whatIf.attend;
    var projHeld = subject.held + whatIf.attend + whatIf.miss;
    var projPct = percent(projAttended, projHeld);

    countsEl.textContent = "Projected: " + projAttended + " / " + projHeld + " classes";
    plannerEl.classList.remove("is-healthy", "is-below-target");

    if (projPct === null) {
      percentageEl.textContent = "No classes yet";
      statusEl.textContent = "No classes";
      statusEl.className = "status-badge status-neutral";
      progressFillEl.style.width = "0%";
      progressBarEl.setAttribute("aria-valuenow", "0");
      return;
    }

    var clamped = clampPercent(projPct);
    var meetsTarget = 100 * projAttended >= state.target * projHeld;

    percentageEl.textContent = formatProjectedPercent(projPct);
    progressFillEl.style.width = clamped + "%";
    progressBarEl.setAttribute("aria-valuenow", String(Math.round(clamped)));

    if (meetsTarget) {
      plannerEl.classList.add("is-healthy");
      statusEl.textContent = "On Track";
      statusEl.className = "status-badge status-healthy";
    } else {
      plannerEl.classList.add("is-below-target");
      statusEl.textContent = "Below Target";
      statusEl.className = "status-badge status-below";
    }
  }

  /**
   * Finds a subject in state by its ID.
   *
   * @param {string} subjectId
   * @returns {object|null}
   */
  function findSubjectById(subjectId) {
    for (var i = 0; i < state.subjects.length; i++) {
      if (state.subjects[i].id === subjectId) {
        return state.subjects[i];
      }
    }
    return null;
  }

  /**
   * Clamps a percentage value to the [0, 100] range for progress bars.
   *
   * @param {number} value
   * @returns {number}
   */
  function clampPercent(value) {
    return Math.max(0, Math.min(100, value));
  }

  // DOM References
  var targetInput = document.getElementById("target-input");
  var overallSummary = document.querySelector(".overall-summary");
  var overallPercentage = document.getElementById("overall-percentage");
  var overallCounts = document.getElementById("overall-counts");
  var overallStatus = document.getElementById("overall-status");
  var overallProgressBar = document.getElementById("overall-progress-bar");
  var overallProgressFill = document.getElementById("overall-progress-fill");

  var addSubjectForm = document.getElementById("add-subject-form");
  var subjectNameInput = document.getElementById("subject-name");
  var attendedInput = document.getElementById("attended");
  var heldInput = document.getElementById("held");
  var formError = document.getElementById("form-error");

  var emptyState = document.getElementById("empty-state");
  var subjectsList = document.getElementById("subjects-list");
  var cardTemplate = document.getElementById("subject-card-template");
  var exportCsvBtn = document.getElementById("export-csv-btn");
  var exportFeedback = document.getElementById("export-feedback");

  var state = loadState();
  // Ephemeral in-memory hypothetical inputs keyed by subject.id (never saved to localStorage).
  var whatIfBySubjectId = {};

  /**
   * Displays a validation error message in #form-error.
   *
   * @param {string} message
   */
  function showFormError(message) {
    formError.textContent = message;
    formError.hidden = false;
  }

  /**
   * Clears and hides #form-error.
   */
  function clearFormError() {
    formError.textContent = "";
    formError.hidden = true;
  }

  /**
   * Updates the overall attendance summary section.
   */
  function renderOverall() {
    var totalAttended = 0;
    var totalHeld = 0;

    for (var i = 0; i < state.subjects.length; i++) {
      totalAttended += state.subjects[i].attended;
      totalHeld += state.subjects[i].held;
    }

    var overallPct = percent(totalAttended, totalHeld);

    overallSummary.classList.remove("is-healthy", "is-below-target");

    if (overallPct === null) {
      overallPercentage.textContent = "--%";
      overallCounts.textContent = "0 / 0 classes attended";
      overallStatus.textContent = "No classes";
      overallStatus.className = "status-badge status-neutral";
      overallProgressFill.style.width = "0%";
      overallProgressBar.setAttribute("aria-valuenow", "0");
      return;
    }

    var clamped = clampPercent(overallPct);
    var meetsTarget = 100 * totalAttended >= state.target * totalHeld;

    overallPercentage.textContent = formatPercent(overallPct);
    overallCounts.textContent = totalAttended + " / " + totalHeld + " classes attended";
    overallProgressFill.style.width = clamped + "%";
    overallProgressBar.setAttribute("aria-valuenow", String(Math.round(clamped)));

    if (meetsTarget) {
      overallSummary.classList.add("is-healthy");
      overallStatus.textContent = "On Track";
      overallStatus.className = "status-badge status-healthy";
    } else {
      overallSummary.classList.add("is-below-target");
      overallStatus.textContent = "Below Target";
      overallStatus.className = "status-badge status-below";
    }
  }

  /**
   * Renders all subject cards and toggles the empty state.
   */
  function renderSubjects() {
    while (subjectsList.firstChild) {
      subjectsList.removeChild(subjectsList.firstChild);
    }

    if (state.subjects.length === 0) {
      emptyState.hidden = false;
      subjectsList.hidden = true;
      exportCsvBtn.disabled = true;
      return;
    }

    emptyState.hidden = true;
    subjectsList.hidden = false;
    exportCsvBtn.disabled = false;

    var fragment = document.createDocumentFragment();

    for (var i = 0; i < state.subjects.length; i++) {
      var subject = state.subjects[i];
      var clone = cardTemplate.content.cloneNode(true);
      var card = clone.querySelector(".subject-card");

      var nameEl = card.querySelector('[data-field="name"]');
      var countsEl = card.querySelector('[data-field="counts"]');
      var statusEl = card.querySelector('[data-field="status"]');
      var percentageEl = card.querySelector('[data-field="percentage"]');
      var progressBarEl = card.querySelector('[data-field="progress-bar"]');
      var progressFillEl = card.querySelector('[data-field="progress-fill"]');
      var targetMarkerEl = card.querySelector('[data-field="target-marker"]');
      var targetLegendTextEl = card.querySelector('[data-field="target-legend-text"]');
      var adviceEl = card.querySelector('[data-field="advice"]');
      var deleteBtn = card.querySelector('[data-action="delete"]');
      var attendLabel = card.querySelector('[data-field="whatif-attend-label"]');
      var missLabel = card.querySelector('[data-field="whatif-miss-label"]');
      var attendInput = card.querySelector('[data-whatif="attend"]');
      var missInput = card.querySelector('[data-whatif="miss"]');

      card.dataset.id = subject.id;
      nameEl.textContent = subject.name;
      countsEl.textContent = subject.attended + " / " + subject.held + " classes";
      deleteBtn.setAttribute("aria-label", "Delete " + subject.name);
      targetMarkerEl.style.left = state.target + "%";
      targetLegendTextEl.textContent = "Target: " + state.target + "%";

      var attendInputId = "whatif-attend-" + subject.id;
      var missInputId = "whatif-miss-" + subject.id;
      attendInput.id = attendInputId;
      attendLabel.setAttribute("for", attendInputId);
      missInput.id = missInputId;
      missLabel.setAttribute("for", missInputId);

      var whatIf = getWhatIfState(subject.id);
      attendInput.value = String(whatIf.attend);
      missInput.value = String(whatIf.miss);

      var pct = percent(subject.attended, subject.held);

      if (pct === null) {
        percentageEl.textContent = "No classes yet";
        statusEl.textContent = "No classes";
        statusEl.className = "status-badge status-neutral";
        adviceEl.textContent = "No classes yet";
        progressFillEl.style.width = "0%";
        progressBarEl.setAttribute("aria-valuenow", "0");
        progressBarEl.setAttribute(
          "aria-label",
          subject.name + " attendance: No classes yet, target " + state.target + "%"
        );
      } else {
        var clamped = clampPercent(pct);
        var meetsTarget = 100 * subject.attended >= state.target * subject.held;
        var formattedPct = formatPercent(pct);

        percentageEl.textContent = formattedPct;
        progressFillEl.style.width = clamped + "%";
        progressBarEl.setAttribute("aria-valuenow", String(Math.round(clamped)));
        progressBarEl.setAttribute(
          "aria-label",
          subject.name + " attendance: " + formattedPct + ", target " + state.target + "%"
        );

        if (meetsTarget) {
          card.classList.add("is-healthy");
          statusEl.textContent = "On Track";
          statusEl.className = "status-badge status-healthy";
          adviceEl.textContent = "You can skip " + canSkip(subject.attended, subject.held, state.target) + " classes";
        } else {
          card.classList.add("is-below-target");
          statusEl.textContent = "Below Target";
          statusEl.className = "status-badge status-below";
          adviceEl.textContent = "Attend the next " + mustAttend(subject.attended, subject.held, state.target) + " classes";
        }
      }

      updateWhatIfPreview(card, subject);

      fragment.appendChild(clone);
    }

    subjectsList.appendChild(fragment);
  }

  /**
   * Synchronizes the UI with the current state.
   */
  function render() {
    if (document.activeElement !== targetInput) {
      targetInput.value = String(state.target);
    }
    renderOverall();
    renderSubjects();
  }

  // Target percentage input handlers
  targetInput.addEventListener("input", function () {
    var parsedTarget = parseWholeNumberInput(targetInput.value);
    if (parsedTarget !== null && isValidTarget(parsedTarget)) {
      state.target = parsedTarget;
      saveState(state);
      renderOverall();
      renderSubjects();
    }
  });

  targetInput.addEventListener("change", function () {
    var parsedTarget = parseWholeNumberInput(targetInput.value);
    if (parsedTarget === null || !isValidTarget(parsedTarget)) {
      targetInput.value = String(state.target);
    }
  });

  // Add Subject form submission
  addSubjectForm.addEventListener("submit", function (event) {
    event.preventDefault();

    var name = subjectNameInput.value.trim();
    if (!name) {
      showFormError("Please enter a subject name.");
      subjectNameInput.focus();
      return;
    }

    var attended = parseWholeNumberInput(attendedInput.value);
    if (attended === null) {
      showFormError("Classes attended must be a whole number (0 or greater).");
      attendedInput.focus();
      return;
    }

    var held = parseWholeNumberInput(heldInput.value);
    if (held === null) {
      showFormError("Total classes held must be a whole number (0 or greater).");
      heldInput.focus();
      return;
    }

    if (attended > held) {
      showFormError("Classes attended cannot exceed total classes held.");
      attendedInput.focus();
      return;
    }

    clearFormError();

    state.subjects.push({
      id: generateId(),
      name: name,
      attended: attended,
      held: held
    });

    saveState(state);
    render();
    addSubjectForm.reset();
    subjectNameInput.focus();
  });

  // Clear form error as the user edits inputs
  addSubjectForm.addEventListener("input", function () {
    if (!formError.hidden) {
      clearFormError();
    }
  });

  // Event delegation for Present, Absent, and Delete buttons
  subjectsList.addEventListener("click", function (event) {
    var actionBtn = event.target.closest("[data-action]");
    if (!actionBtn) {
      return;
    }

    var card = actionBtn.closest(".subject-card");
    if (!card) {
      return;
    }

    var subjectId = card.dataset.id;
    var subjectIndex = -1;
    for (var i = 0; i < state.subjects.length; i++) {
      if (state.subjects[i].id === subjectId) {
        subjectIndex = i;
        break;
      }
    }

    if (subjectIndex === -1) {
      return;
    }

    var action = actionBtn.dataset.action;
    var subject = state.subjects[subjectIndex];

    if (action === "present") {
      subject.attended += 1;
      subject.held += 1;
      saveState(state);
      render();
    } else if (action === "absent") {
      subject.held += 1;
      saveState(state);
      render();
    } else if (action === "delete") {
      if (window.confirm('Delete "' + subject.name + '"?')) {
        delete whatIfBySubjectId[subjectId];
        state.subjects.splice(subjectIndex, 1);
        saveState(state);
        render();
      }
    }
  });

  /**
   * Validates a hypothetical input field without mutating actual attendance or localStorage.
   *
   * @param {HTMLInputElement} inputEl
   * @param {HTMLElement} card
   * @param {object} subject
   * @param {boolean} commitOnInvalid - When true (on change/blur), restores last valid value.
   */
  function handleWhatIfInput(inputEl, card, subject, commitOnInvalid) {
    var field = inputEl.dataset.whatif;
    if (field !== "attend" && field !== "miss") {
      return;
    }

    var whatIf = getWhatIfState(subject.id);
    var errorEl = card.querySelector('[data-field="whatif-error"]');
    var raw = inputEl.value;
    var hasBadInput = Boolean(inputEl.validity && inputEl.validity.badInput);
    var parsed = parseWholeNumberInput(raw);

    if (!hasBadInput && raw.trim() === "") {
      whatIf[field] = 0;
      inputEl.classList.remove("is-invalid");
      inputEl.removeAttribute("aria-invalid");
      if (commitOnInvalid) {
        inputEl.value = "0";
      }
      if (!card.querySelector('[data-whatif].is-invalid')) {
        errorEl.textContent = "";
        errorEl.hidden = true;
      }
      updateWhatIfPreview(card, subject);
      return;
    }

    if (hasBadInput || parsed === null) {
      if (commitOnInvalid) {
        inputEl.value = String(whatIf[field]);
        inputEl.classList.remove("is-invalid");
        inputEl.removeAttribute("aria-invalid");
        if (!card.querySelector('[data-whatif].is-invalid')) {
          errorEl.textContent = "";
          errorEl.hidden = true;
        }
      } else {
        inputEl.classList.add("is-invalid");
        inputEl.setAttribute("aria-invalid", "true");
        errorEl.textContent = "Enter whole numbers (0 or greater) only.";
        errorEl.hidden = false;
      }
      return;
    }

    whatIf[field] = parsed;
    inputEl.classList.remove("is-invalid");
    inputEl.removeAttribute("aria-invalid");
    if (!card.querySelector('[data-whatif].is-invalid')) {
      errorEl.textContent = "";
      errorEl.hidden = true;
    }
    updateWhatIfPreview(card, subject);
  }

  // Event delegation for hypothetical planner inputs
  subjectsList.addEventListener("input", function (event) {
    var inputEl = event.target.closest("[data-whatif]");
    if (!inputEl) {
      return;
    }
    var card = inputEl.closest(".subject-card");
    if (!card) {
      return;
    }
    var subject = findSubjectById(card.dataset.id);
    if (!subject) {
      return;
    }
    handleWhatIfInput(inputEl, card, subject, false);
  });

  subjectsList.addEventListener("change", function (event) {
    var inputEl = event.target.closest("[data-whatif]");
    if (!inputEl) {
      return;
    }
    var card = inputEl.closest(".subject-card");
    if (!card) {
      return;
    }
    var subject = findSubjectById(card.dataset.id);
    if (!subject) {
      return;
    }
    handleWhatIfInput(inputEl, card, subject, true);
  });

  /**
   * Escapes a subject name for CSV output and protects against spreadsheet formula injection.
   *
   * @param {string} name
   * @returns {string}
   */
  function formatCsvName(name) {
    var safeName = String(name);
    if (/^[=+\-@]/.test(safeName)) {
      safeName = "'" + safeName;
    }
    return '"' + safeName.replace(/"/g, '""') + '"';
  }

  /**
   * Builds a CSV string with columns: name,attended,held,percentage.
   * Uses only actual attendance records and never mutates state or localStorage.
   *
   * @param {Array} subjects
   * @returns {string}
   */
  function buildAttendanceCsv(subjects) {
    var lines = ["name,attended,held,percentage"];

    for (var i = 0; i < subjects.length; i++) {
      var subject = subjects[i];
      var pct = percent(subject.attended, subject.held);
      var pctCell = pct === null ? "" : pct.toFixed(2);

      lines.push([
        formatCsvName(subject.name),
        String(subject.attended),
        String(subject.held),
        pctCell
      ].join(","));
    }

    return lines.join("\r\n");
  }

  /**
   * Shows an inline feedback message for CSV export errors.
   *
   * @param {string} message
   */
  function showExportFeedback(message) {
    exportFeedback.textContent = message;
    exportFeedback.hidden = false;
  }

  /**
   * Clears any inline CSV export feedback message.
   */
  function clearExportFeedback() {
    exportFeedback.textContent = "";
    exportFeedback.hidden = true;
  }

  /**
   * Downloads the current subject attendance records as attendance-report.csv.
   */
  function exportAttendanceCsv() {
    if (state.subjects.length === 0) {
      showExportFeedback("Add at least one subject before exporting.");
      return;
    }

    try {
      var csvContent = buildAttendanceCsv(state.subjects);
      var blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var link = document.createElement("a");
      link.href = url;
      link.download = "attendance-report.csv";
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 100);
      clearExportFeedback();
    } catch (err) {
      showExportFeedback("Unable to export CSV in this browser.");
    }
  }

  exportCsvBtn.addEventListener("click", exportAttendanceCsv);

  // Initial render on page load
  render();
})();
