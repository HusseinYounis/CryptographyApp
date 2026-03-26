// ============================================================
//  Rail Fence Cipher — Interactive Logic
// ============================================================

document.addEventListener("DOMContentLoaded", () => {
  // ── Elements ───────────────────────────────────────────────
  const inputText    = document.getElementById("input-text");
  const railsSlider  = document.getElementById("rails-slider");
  const railsDisplay = document.getElementById("rails-display");
  const outputText   = document.getElementById("output-text");
  const stepsOutput  = document.getElementById("steps-output");
  const zigzagGrid   = document.getElementById("zigzag-grid");
  const btnRun       = document.getElementById("btn-run");
  const btnClear     = document.getElementById("btn-clear");
  const modeEncrypt  = document.getElementById("mode-encrypt");
  const modeDecrypt  = document.getElementById("mode-decrypt");
  const inputLabel   = document.getElementById("input-label");
  const outputLabel  = document.getElementById("output-label");

  let isEncryptMode = true;

  // Rail colour palette (one per rail, up to 10)
  const RAIL_COLORS = [
    "var(--accent)",          // rail 0 — cyan
    "#f59e0b",                // rail 1 — amber
    "#10b981",                // rail 2 — emerald
    "#ec4899",                // rail 3 — pink
    "#8b5cf6",                // rail 4 — purple
    "#f97316",                // rail 5 — orange
    "#06b6d4",                // rail 6 — sky
    "#84cc16",                // rail 7 — lime
    "#e11d48",                // rail 8 — rose
    "#6366f1",                // rail 9 — indigo
  ];

  // ── Core Rail Fence Functions ──────────────────────────────

  /**
   * Returns the rail index for each character position as an ordered array.
   */
  function buildPattern(len, numRails) {
    const pattern = [];
    if (numRails === 1) {
      for (let i = 0; i < len; i++) pattern.push(0);
      return pattern;
    }
    let rail = 0;
    let direction = 1;
    for (let i = 0; i < len; i++) {
      pattern.push(rail);
      if (rail === 0) direction = 1;
      else if (rail === numRails - 1) direction = -1;
      rail += direction;
    }
    return pattern;
  }

  function railFenceEncrypt(text, numRails) {
    if (numRails < 2 || numRails >= text.length) return text;
    const pattern = buildPattern(text.length, numRails);
    const rails = Array.from({ length: numRails }, () => []);
    for (let i = 0; i < text.length; i++) {
      rails[pattern[i]].push(text[i]);
    }
    return rails.map(r => r.join("")).join("");
  }

  function railFenceDecrypt(cipher, numRails) {
    if (numRails < 2 || numRails >= cipher.length) return cipher;
    const len = cipher.length;
    const pattern = buildPattern(len, numRails);

    // Count chars per rail
    const railLen = new Array(numRails).fill(0);
    for (const r of pattern) railLen[r]++;

    // Split cipher into rails
    const rails = [];
    let pos = 0;
    for (let r = 0; r < numRails; r++) {
      rails.push(cipher.slice(pos, pos + railLen[r]).split(""));
      pos += railLen[r];
    }

    // Read off in zigzag order
    const railIdx = new Array(numRails).fill(0);
    let result = "";
    for (let i = 0; i < len; i++) {
      const r = pattern[i];
      result += rails[r][railIdx[r]++];
    }
    return result;
  }

  // ── Zigzag Visual Grid ─────────────────────────────────────
  function buildZigzagGrid(text, numRails) {
    const pattern = buildPattern(text.length, numRails);
    const maxCols = Math.min(text.length, 60); // cap display width

    // Build 2D grid
    const grid = Array.from({ length: numRails }, () => Array(maxCols).fill(null));
    for (let i = 0; i < Math.min(text.length, maxCols); i++) {
      grid[pattern[i]][i] = text[i];
    }

    let html = '<div class="rf-grid-wrap">';
    // Rail labels
    html += '<div class="rf-rail-labels">';
    for (let r = 0; r < numRails; r++) {
      html += `<div class="rf-rail-label" style="color:${RAIL_COLORS[r]}">R${r}</div>`;
    }
    html += '</div>';

    // Grid columns
    html += '<div class="rf-grid-scroll"><div class="rf-grid-inner">';
    for (let r = 0; r < numRails; r++) {
      html += `<div class="rf-grid-row">`;
      for (let c = 0; c < maxCols; c++) {
        const ch = grid[r][c];
        if (ch !== null) {
          html += `<div class="rf-cell filled" style="background:${RAIL_COLORS[r]}22; border-color:${RAIL_COLORS[r]}; color:${RAIL_COLORS[r]};">${ch === " " ? "␣" : ch}</div>`;
        } else {
          html += `<div class="rf-cell empty"><span class="rf-dot">·</span></div>`;
        }
      }
      if (text.length > maxCols) {
        html += `<div class="rf-cell" style="color:var(--text-muted); font-size:0.7rem; align-self:center;">…</div>`;
      }
      html += `</div>`;
    }
    html += '</div></div>';

    // Diagonal connector lines (SVG overlay hint caption)
    html += `<p class="rf-caption">Characters placed in a zigzag pattern across ${numRails} rails. Reading row-by-row gives the ciphertext.</p>`;
    html += '</div>';

    zigzagGrid.innerHTML = html;
  }

  // ── Step-by-step Breakdown ─────────────────────────────────
  function buildSteps(text, numRails, encrypt) {
    stepsOutput.innerHTML = "";
    const pattern = buildPattern(text.length, numRails);

    // Group characters by rail
    const railContents = Array.from({ length: numRails }, () => []);
    for (let i = 0; i < text.length; i++) {
      railContents[pattern[i]].push({ ch: text[i], pos: i });
    }

    if (encrypt) {
      // Show rail grouping, then concatenation
      const container = document.createElement("div");
      container.className = "rf-steps-encrypt";

      let html = `<p class="rf-step-desc">Step 1 — Distribute characters across ${numRails} rails following the zigzag pattern:</p>`;
      for (let r = 0; r < numRails; r++) {
        const content = railContents[r].map(item =>
          `<span class="step-char shifted" style="background:${RAIL_COLORS[r]}22; border-color:${RAIL_COLORS[r]}; color:${RAIL_COLORS[r]};">${item.ch === " " ? "␣" : item.ch}</span>`
        ).join(" ");
        html += `<div class="step-row rail-step"><span class="rf-rail-badge" style="background:${RAIL_COLORS[r]}22; color:${RAIL_COLORS[r]}; border-color:${RAIL_COLORS[r]};">Rail ${r}</span> ${content}</div>`;
      }

      let cipherOrder = "";
      for (let r = 0; r < numRails; r++) {
        cipherOrder += railContents[r].map(item => item.ch === " " ? "␣" : item.ch).join("");
      }
      html += `<p class="rf-step-desc" style="margin-top:1.25rem;">Step 2 — Read rails from top to bottom:</p>`;
      html += `<div class="step-row"><span class="step-char original">Result</span><span class="step-arrow">→</span><span style="font-family:var(--font-mono); color:var(--accent); letter-spacing:0.05em;">${cipherOrder}</span></div>`;

      container.innerHTML = html;
      stepsOutput.appendChild(container);
    } else {
      // Decrypt: show how figure out rail lengths, fill, then read zigzag
      const len = text.length;
      const railLen = new Array(numRails).fill(0);
      for (const r of pattern) railLen[r]++;

      const container = document.createElement("div");
      container.className = "rf-steps-decrypt";

      let html = `<p class="rf-step-desc">Step 1 — Calculate characters per rail for ${len} characters, ${numRails} rails:</p>`;
      for (let r = 0; r < numRails; r++) {
        html += `<div class="step-row"><span class="rf-rail-badge" style="background:${RAIL_COLORS[r]}22; color:${RAIL_COLORS[r]}; border-color:${RAIL_COLORS[r]};">Rail ${r}</span><span class="step-detail">${railLen[r]} character${railLen[r] !== 1 ? "s" : ""}</span></div>`;
      }

      // Split cipher into rails
      const rails = [];
      let pos = 0;
      for (let r = 0; r < numRails; r++) {
        rails.push(text.slice(pos, pos + railLen[r]));
        pos += railLen[r];
      }
      html += `<p class="rf-step-desc" style="margin-top:1.25rem;">Step 2 — Assign segments of ciphertext to each rail:</p>`;
      for (let r = 0; r < numRails; r++) {
        const cells = rails[r].split("").map(ch =>
          `<span class="step-char shifted" style="background:${RAIL_COLORS[r]}22; border-color:${RAIL_COLORS[r]}; color:${RAIL_COLORS[r]};">${ch === " " ? "␣" : ch}</span>`
        ).join(" ");
        html += `<div class="step-row rail-step"><span class="rf-rail-badge" style="background:${RAIL_COLORS[r]}22; color:${RAIL_COLORS[r]}; border-color:${RAIL_COLORS[r]};">Rail ${r}</span> ${cells || '<span style="color:var(--text-muted);font-size:0.8rem;">(empty)</span>'}</div>`;
      }
      html += `<p class="rf-step-desc" style="margin-top:1.25rem;">Step 3 — Read characters back in zigzag order to recover plaintext.</p>`;

      container.innerHTML = html;
      stepsOutput.appendChild(container);
    }
  }

  // ── Run Cipher ─────────────────────────────────────────────
  function run() {
    const text = inputText.value;
    const numRails = parseInt(railsSlider.value, 10);

    if (!text.trim()) {
      outputText.textContent = "";
      zigzagGrid.innerHTML = "";
      stepsOutput.innerHTML = "";
      return;
    }

    const result = isEncryptMode
      ? railFenceEncrypt(text, numRails)
      : railFenceDecrypt(text, numRails);

    outputText.textContent = result;

    // Use plaintext for visualization (encrypt: show input; decrypt: show decrypted)
    const vizText = isEncryptMode ? text : result;
    buildZigzagGrid(vizText, numRails);
    buildSteps(isEncryptMode ? text : text, numRails, isEncryptMode);
  }

  // ── Event Listeners ────────────────────────────────────────
  railsSlider.addEventListener("input", () => {
    railsDisplay.textContent = railsSlider.value;
    run();
  });

  inputText.addEventListener("input", run);
  btnRun.addEventListener("click", run);

  btnClear.addEventListener("click", () => {
    inputText.value = "";
    outputText.textContent = "";
    stepsOutput.innerHTML = "";
    zigzagGrid.innerHTML = "";
  });

  modeEncrypt.addEventListener("click", () => {
    isEncryptMode = true;
    modeEncrypt.classList.add("active");
    modeDecrypt.classList.remove("active");
    inputLabel.textContent = "Plaintext";
    outputLabel.textContent = "Ciphertext";
    run();
  });

  modeDecrypt.addEventListener("click", () => {
    isEncryptMode = false;
    modeDecrypt.classList.add("active");
    modeEncrypt.classList.remove("active");
    inputLabel.textContent = "Ciphertext";
    outputLabel.textContent = "Plaintext";
    run();
  });

  // ── Tab Switching ──────────────────────────────────────────
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
    });
  });

  // ── Code Language Tab Switching ────────────────────────────
  document.querySelectorAll(".code-tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".code-tab-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".code-block").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`code-${btn.dataset.lang}`).classList.add("active");
    });
  });

  // ── Initial Run ────────────────────────────────────────────
  run();
});

// ── Copy Code to Clipboard ─────────────────────────────────
function copyCode(lang) {
  const block = document.querySelector(`#code-${lang} pre`);
  const text = block.innerText;
  navigator.clipboard.writeText(text).then(() => {
    const btn = block.closest(".code-block").querySelector(".copy-btn");
    const original = btn.textContent;
    btn.textContent = "✅ Copied!";
    setTimeout(() => btn.textContent = original, 2000);
  });
}
