// ============================================================
//  Columnar Transposition Cipher — Interactive Logic
// ============================================================

document.addEventListener("DOMContentLoaded", () => {
  // ── Elements ───────────────────────────────────────────────
  const inputText   = document.getElementById("input-text");
  const keyInput    = document.getElementById("key-input");
  const keyError    = document.getElementById("key-error");
  const outputText  = document.getElementById("output-text");
  const stepsOutput = document.getElementById("steps-output");
  const gridViz     = document.getElementById("grid-viz");
  const btnRun      = document.getElementById("btn-run");
  const btnClear    = document.getElementById("btn-clear");
  const modeEncrypt = document.getElementById("mode-encrypt");
  const modeDecrypt = document.getElementById("mode-decrypt");
  const inputLabel  = document.getElementById("input-label");
  const outputLabel = document.getElementById("output-label");

  let isEncryptMode = true;

  // One colour per column rank (up to 10 columns)
  const COL_COLORS = [
    "#00d4ff", "#f59e0b", "#10b981", "#ec4899",
    "#8b5cf6", "#f97316", "#06b6d4", "#84cc16",
    "#e11d48", "#6366f1",
  ];

  // ── Key Utilities ──────────────────────────────────────────

  /** Returns physical column indices in sorted (read) order.
   *  Ties are broken by original position (stable sort). */
  function getKeyOrder(key) {
    return key.toUpperCase().split("")
      .map((ch, i) => ({ ch, i }))
      .sort((a, b) => a.ch.localeCompare(b.ch) || a.i - b.i)
      .map(item => item.i);
  }

  /** ranks[physCol] = 0-based read rank */
  function getColRanks(key) {
    const order = getKeyOrder(key);
    const ranks = new Array(key.length);
    order.forEach((physCol, rank) => { ranks[physCol] = rank; });
    return ranks;
  }

  // ── Core Cipher Functions ──────────────────────────────────

  /**
   * Number of characters in physical column `col` when the message
   * has `textLen` characters and `keyLen` columns.
   *   - cols 0 … fullColCount-1  →  numRows chars  (they have a char in the last row)
   *   - cols fullColCount … end  →  numRows-1 chars (last row cell is empty)
   */
  function colHeight(col, textLen, keyLen) {
    const numRows      = Math.ceil(textLen / keyLen);
    const fullColCount = textLen % keyLen === 0 ? keyLen : textLen % keyLen;
    return col < fullColCount ? numRows : numRows - 1;
  }

  function columnarEncrypt(text, key) {
    const keyLen = key.length;
    if (keyLen < 2 || keyLen >= text.length) return text;

    const order = getKeyOrder(key);
    let cipher = "";
    for (const col of order) {
      const h = colHeight(col, text.length, keyLen);
      for (let row = 0; row < h; row++) {
        cipher += text[row * keyLen + col];
      }
    }
    return cipher;
  }

  function columnarDecrypt(cipher, key) {
    const keyLen = key.length;
    if (keyLen < 2 || keyLen >= cipher.length) return cipher;

    const numRows      = Math.ceil(cipher.length / keyLen);
    const fullColCount = cipher.length % keyLen === 0 ? keyLen : cipher.length % keyLen;
    const order        = getKeyOrder(key);

    // Assign ciphertext segments to physical columns
    const cols = {};
    let pos = 0;
    for (const physCol of order) {
      const h = colHeight(physCol, cipher.length, keyLen);
      cols[physCol] = cipher.slice(pos, pos + h).split("");
      pos += h;
    }

    // Read row by row
    const colIdx = {};
    for (let c = 0; c < keyLen; c++) colIdx[c] = 0;

    let plain = "";
    for (let row = 0; row < numRows; row++) {
      for (let col = 0; col < keyLen; col++) {
        if (row < numRows - 1 || col < fullColCount) {
          plain += cols[col][colIdx[col]++];
        }
      }
    }
    return plain;
  }

  // ── Grid Visualization ─────────────────────────────────────
  function buildGridViz(plainText, key) {
    const keyLen      = key.length;
    const keyUpper    = key.toUpperCase();
    const numRows     = Math.ceil(plainText.length / keyLen);
    const fullColCount = plainText.length % keyLen === 0 ? keyLen : plainText.length % keyLen;
    const ranks       = getColRanks(key);

    let html = '<div class="ct-grid-wrap"><div class="ct-grid-scroll"><table class="ct-table">';

    // Column headers: key letter + rank badge
    html += "<thead><tr><th class=\"ct-row-label\">Row</th>";
    for (let c = 0; c < keyLen; c++) {
      const rank  = ranks[c];
      const color = COL_COLORS[rank % COL_COLORS.length];
      html += `<th class="ct-col-header" style="color:${color}; border-bottom:2px solid ${color};">
        <div class="ct-key-letter">${keyUpper[c]}</div>
        <div class="ct-key-rank" style="background:${color}22; border:1px solid ${color}; color:${color};">→${rank + 1}</div>
      </th>`;
    }
    html += "</tr></thead><tbody>";

    // Data rows
    for (let row = 0; row < numRows; row++) {
      html += `<tr><td class="ct-row-label">${row + 1}</td>`;
      for (let col = 0; col < keyLen; col++) {
        const idx   = row * keyLen + col;
        const rank  = ranks[col];
        const color = COL_COLORS[rank % COL_COLORS.length];
        if (idx < plainText.length) {
          const ch = plainText[idx];
          html += `<td class="ct-cell filled" style="background:${color}18; border:1.5px solid ${color}55; color:${color};">${ch === " " ? "␣" : ch.toUpperCase()}</td>`;
        } else {
          html += `<td class="ct-cell empty">—</td>`;
        }
      }
      html += "</tr>";
    }
    html += "</tbody>";

    // Footer: read-order label per column
    html += "<tfoot><tr><td class=\"ct-row-label\" style=\"font-size:0.7rem;\">Read</td>";
    for (let c = 0; c < keyLen; c++) {
      const rank  = ranks[c];
      const color = COL_COLORS[rank % COL_COLORS.length];
      html += `<td class="ct-cell" style="font-family:var(--font-mono); font-size:0.72rem; font-weight:700; color:${color}; text-align:center;">Col ${rank + 1}</td>`;
    }
    html += "</tr></tfoot></table></div>";
    html += `<p class="ct-caption">→ rank shows each column's read order (sorted key). Empty cells (—) are unfilled padding positions.</p></div>`;
    gridViz.innerHTML = html;
  }

  // ── Step-by-Step Breakdown ─────────────────────────────────
  function buildSteps(text, key, encrypt) {
    const keyLen       = key.length;
    const keyUpper     = key.toUpperCase();
    const order        = getKeyOrder(key);
    const ranks        = getColRanks(key);
    const numRows      = Math.ceil(text.length / keyLen);
    const fullColCount = text.length % keyLen === 0 ? keyLen : text.length % keyLen;
    let html           = "";

    if (encrypt) {
      // Step 1 — write rows
      html += `<p class="ct-step-desc">Step 1 — Write the plaintext in rows of <strong>${keyLen}</strong> characters (one per column):</p>`;
      for (let row = 0; row < numRows; row++) {
        const cells = [];
        for (let col = 0; col < keyLen; col++) {
          const idx = row * keyLen + col;
          cells.push(idx < text.length
            ? `<span class="step-char original">${text[idx] === " " ? "␣" : text[idx].toUpperCase()}</span>`
            : `<span class="step-char original" style="opacity:0.3; border-style:dashed;">—</span>`);
        }
        html += `<div class="step-row"><span style="color:var(--text-muted);min-width:52px;font-size:0.8rem;">Row ${row + 1}:</span>${cells.join(" ")}</div>`;
      }

      // Step 2 — sorted key order
      html += `<p class="ct-step-desc" style="margin-top:1.25rem;">Step 2 — Sort key letters alphabetically to determine column read order:</p>`;
      html += `<div class="step-row" style="flex-wrap:wrap;gap:0.6rem;">`;
      const sorted = keyUpper.split("").map((ch, i) => ({ ch, i, rank: ranks[i] })).sort((a, b) => a.rank - b.rank);
      for (const { ch, i, rank } of sorted) {
        const color = COL_COLORS[rank % COL_COLORS.length];
        html += `<span style="display:inline-flex;flex-direction:column;align-items:center;gap:3px;">
          <span class="step-char shifted" style="background:${color}22;border-color:${color};color:${color};">${ch}</span>
          <span style="font-size:0.65rem;color:${color};font-family:var(--font-mono);">C${i + 1}→${rank + 1}</span>
        </span>`;
      }
      html += `</div>`;

      // Step 3 — read each column
      html += `<p class="ct-step-desc" style="margin-top:1.25rem;">Step 3 — Read columns top-to-bottom in sorted order to form ciphertext:</p>`;
      for (let step = 0; step < keyLen; step++) {
        const physCol = order[step];
        const h       = colHeight(physCol, text.length, keyLen);
        const color   = COL_COLORS[step % COL_COLORS.length];
        const chars   = [];
        for (let row = 0; row < h; row++) {
          const ch = text[row * keyLen + physCol];
          chars.push(`<span class="step-char shifted" style="background:${color}22;border-color:${color};color:${color};">${ch === " " ? "␣" : ch.toUpperCase()}</span>`);
        }
        html += `<div class="step-row" style="flex-wrap:wrap;gap:0.5rem;align-items:center;">
          <span class="rf-rail-badge" style="background:${color}22;color:${color};border-color:${color};">Col ${step + 1} (${keyUpper[physCol]})</span>
          ${chars.join(" ")}
        </div>`;
      }
    } else {
      // Decrypt steps
      html += `<p class="ct-step-desc">Step 1 — Determine how many characters belong to each column (some columns may be shorter if the message didn't fill the last row):</p>`;
      for (let step = 0; step < keyLen; step++) {
        const physCol = order[step];
        const h       = colHeight(physCol, text.length, keyLen);
        const color   = COL_COLORS[step % COL_COLORS.length];
        html += `<div class="step-row"><span class="rf-rail-badge" style="background:${color}22;color:${color};border-color:${color};">Col ${step + 1} (${keyUpper[physCol]})</span><span class="step-detail">${h} character${h !== 1 ? "s" : ""}</span></div>`;
      }

      html += `<p class="ct-step-desc" style="margin-top:1.25rem;">Step 2 — Split the ciphertext into column segments in sorted key order:</p>`;
      let pos = 0;
      for (let step = 0; step < keyLen; step++) {
        const physCol = order[step];
        const h       = colHeight(physCol, text.length, keyLen);
        const color   = COL_COLORS[step % COL_COLORS.length];
        const segment = text.slice(pos, pos + h);
        pos += h;
        const cells   = segment.split("").map(ch =>
          `<span class="step-char shifted" style="background:${color}22;border-color:${color};color:${color};">${ch === " " ? "␣" : ch.toUpperCase()}</span>`
        ).join(" ");
        html += `<div class="step-row" style="flex-wrap:wrap;gap:0.5rem;align-items:center;">
          <span class="rf-rail-badge" style="background:${color}22;color:${color};border-color:${color};">Col ${step + 1} (${keyUpper[physCol]})</span>
          ${cells || "<span style='color:var(--text-muted);font-size:0.8rem;'>(empty)</span>"}
        </div>`;
      }

      html += `<p class="ct-step-desc" style="margin-top:1.25rem;">Step 3 — Place each segment back into its physical column and read the grid row by row to recover the plaintext.</p>`;
    }

    stepsOutput.innerHTML = `<div class="rf-steps-encrypt">${html}</div>`;
  }

  // ── Validation ─────────────────────────────────────────────
  function validateKey(key) {
    if (key.length < 2)           return "Key must be at least 2 characters.";
    if (!/^[a-zA-Z]+$/.test(key)) return "Key must contain letters only.";
    return null;
  }

  // ── Run Cipher ─────────────────────────────────────────────
  function run() {
    const text = inputText.value;
    const key  = keyInput.value.trim();

    const err = validateKey(key);
    if (err) {
      keyError.textContent   = err;
      keyError.style.display = "block";
      outputText.textContent = "";
      gridViz.innerHTML      = "";
      stepsOutput.innerHTML  = "";
      return;
    }
    keyError.style.display = "none";

    if (!text) {
      outputText.textContent = "";
      gridViz.innerHTML      = "";
      stepsOutput.innerHTML  = "";
      return;
    }

    const result = isEncryptMode
      ? columnarEncrypt(text, key)
      : columnarDecrypt(text, key);

    outputText.textContent = result;

    const plainForViz = isEncryptMode ? text : result;
    buildGridViz(plainForViz, key);
    buildSteps(text, key, isEncryptMode);
  }

  // ── Event Listeners ────────────────────────────────────────
  keyInput.addEventListener("input",  run);
  inputText.addEventListener("input", run);
  btnRun.addEventListener("click",    run);

  btnClear.addEventListener("click", () => {
    inputText.value        = "";
    outputText.textContent = "";
    stepsOutput.innerHTML  = "";
    gridViz.innerHTML      = "";
    keyError.style.display = "none";
  });

  modeEncrypt.addEventListener("click", () => {
    isEncryptMode = true;
    modeEncrypt.classList.add("active");
    modeDecrypt.classList.remove("active");
    inputLabel.textContent  = "Plaintext";
    outputLabel.textContent = "Ciphertext";
    run();
  });

  modeDecrypt.addEventListener("click", () => {
    isEncryptMode = false;
    modeDecrypt.classList.add("active");
    modeEncrypt.classList.remove("active");
    inputLabel.textContent  = "Ciphertext";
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
  const text  = block.innerText;
  navigator.clipboard.writeText(text).then(() => {
    const btn      = block.closest(".code-block").querySelector(".copy-btn");
    const original = btn.textContent;
    btn.textContent = "✅ Copied!";
    setTimeout(() => btn.textContent = original, 2000);
  });
}
