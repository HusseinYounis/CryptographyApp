// ============================================================
//  Vigenère Cipher — Interactive Logic
//  E(P_i) = (P_i + K_{i mod n}) mod 26
//  D(C_i) = (C_i - K_{i mod n} + 26) mod 26
// ============================================================

document.addEventListener("DOMContentLoaded", () => {

  // ── Elements ───────────────────────────────────────────────
  const inputText        = document.getElementById("input-text");
  const keyInput         = document.getElementById("key-input");
  const outputText       = document.getElementById("output-text");
  const stepsOutput      = document.getElementById("steps-output");
  const btnRun           = document.getElementById("btn-run");
  const btnClear         = document.getElementById("btn-clear");
  const modeEncrypt      = document.getElementById("mode-encrypt");
  const modeDecrypt      = document.getElementById("mode-decrypt");
  const inputLabel       = document.getElementById("input-label");
  const outputLabel      = document.getElementById("output-label");
  const freqChart        = document.getElementById("freq-chart");
  const squareTable      = document.getElementById("vigenere-square");
  const keyExpansionWrap = document.getElementById("key-expansion-wrap");
  const keyExpansionDiv  = document.getElementById("key-expansion");
  const bruteInput       = document.getElementById("brute-input");
  const btnBrute         = document.getElementById("btn-brute");
  const cryptoOutput     = document.getElementById("crypto-output");

  // Key-letter colour palette (cycles through key positions)
  const KEY_COLORS = ["var(--accent)", "#a78bfa", "var(--warning)", "var(--success)", "#f97316", "#ec4899"];

  let isEncryptMode = true;

  // ── Core Functions ─────────────────────────────────────────
  function sanitizeKey(key) {
    return key.toUpperCase().replace(/[^A-Z]/g, "") || "A";
  }

  function vigenereEncrypt(text, key) {
    const k = sanitizeKey(key);
    let ki = 0;
    return text.split("").map(ch => {
      if (/[a-zA-Z]/.test(ch)) {
        const base = ch === ch.toUpperCase() ? 65 : 97;
        const x    = ch.charCodeAt(0) - base;
        const kx   = k.charCodeAt(ki % k.length) - 65;
        ki++;
        return String.fromCharCode(base + (x + kx) % 26);
      }
      return ch;
    }).join("");
  }

  function vigenereDecrypt(text, key) {
    const k = sanitizeKey(key);
    let ki = 0;
    return text.split("").map(ch => {
      if (/[a-zA-Z]/.test(ch)) {
        const base = ch === ch.toUpperCase() ? 65 : 97;
        const x    = ch.charCodeAt(0) - base;
        const kx   = k.charCodeAt(ki % k.length) - 65;
        ki++;
        return String.fromCharCode(base + ((x - kx + 26) % 26));
      }
      return ch;
    }).join("");
  }

  // ── Build Vigenère Square ─────────────────────────────────
  function buildVigenereSquare() {
    // Row i = key letter i, Col j = plaintext letter j
    // Cell(i,j) = (i+j) mod 26  (cipher letter)
    let html = "<thead><tr><th class='sq-corner'></th>";
    for (let j = 0; j < 26; j++) {
      html += `<th class="sq-header" data-col="${j}">${String.fromCharCode(65 + j)}</th>`;
    }
    html += "</tr></thead><tbody>";

    for (let i = 0; i < 26; i++) {
      html += `<tr><th class="sq-header sq-row-header" data-row="${i}">${String.fromCharCode(65 + i)}</th>`;
      for (let j = 0; j < 26; j++) {
        html += `<td class="sq-cell" data-row="${i}" data-col="${j}">${String.fromCharCode(65 + (i + j) % 26)}</td>`;
      }
      html += "</tr>";
    }
    html += "</tbody>";
    squareTable.innerHTML = html;
  }

  // ── Highlight Square ──────────────────────────────────────
  // plainIdx = column (plain letter 0-25), keyIdx = row (key letter 0-25)
  function highlightSquare(plainIdx, keyIdx) {
    squareTable.querySelectorAll(".sq-hl-row, .sq-hl-col, .sq-hl-cell, .sq-hl-header")
      .forEach(el => el.classList.remove("sq-hl-row", "sq-hl-col", "sq-hl-cell", "sq-hl-header"));

    if (plainIdx < 0 || keyIdx < 0) return;

    // Headers
    squareTable.querySelector(`thead th[data-col="${plainIdx}"]`)?.classList.add("sq-hl-header");
    squareTable.querySelector(`tbody th[data-row="${keyIdx}"]`)?.classList.add("sq-hl-header");

    // Entire row (key) and column (plain) — skip the intersection
    squareTable.querySelectorAll(`td[data-row="${keyIdx}"]`).forEach(td => {
      if (parseInt(td.dataset.col) !== plainIdx) td.classList.add("sq-hl-row");
    });
    squareTable.querySelectorAll(`td[data-col="${plainIdx}"]`).forEach(td => {
      if (parseInt(td.dataset.row) !== keyIdx) td.classList.add("sq-hl-col");
    });

    // Intersection
    const cell = squareTable.querySelector(`td[data-row="${keyIdx}"][data-col="${plainIdx}"]`);
    cell?.classList.add("sq-hl-cell");
    cell?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  // ── Key Expansion Display ─────────────────────────────────
  function buildKeyExpansion(text, key) {
    const k = sanitizeKey(key);
    let html = "";
    let ki = 0;
    let count = 0;

    for (let i = 0; i < text.length; i++) {
      if (/[a-zA-Z]/.test(text[i])) {
        if (count >= 40) { html += `<span style="color:var(--text-muted);">…</span>`; break; }
        const kIdx  = ki % k.length;
        const color = KEY_COLORS[kIdx % KEY_COLORS.length];
        html += `<span style="color:${color};" title="key position ${kIdx + 1}">${k[kIdx]}</span>`;
        ki++; count++;
      }
    }

    if (!html) { keyExpansionWrap.style.display = "none"; return; }
    keyExpansionWrap.style.display = "block";
    keyExpansionDiv.innerHTML = html;
  }

  // ── Step-by-Step Breakdown ────────────────────────────────
  function buildSteps(text, key, encrypt) {
    stepsOutput.innerHTML = "";
    const k = sanitizeKey(key);
    let ki = 0;

    text.split("").forEach((ch, i) => {
      const row = document.createElement("div");
      row.className = "step-row";

      if (/[a-zA-Z]/.test(ch)) {
        const upper  = ch.toUpperCase();
        const x      = upper.charCodeAt(0) - 65;
        const kIdx   = ki % k.length;
        const kLetter= k[kIdx];
        const kx     = kLetter.charCodeAt(0) - 65;
        const kColor = KEY_COLORS[kIdx % KEY_COLORS.length];
        ki++;

        let newPos, formula;
        if (encrypt) {
          newPos  = (x + kx) % 26;
          formula = `(${upper}=${x}) + (${kLetter}=${kx}) = ${x + kx} mod 26 = ${newPos}`;
        } else {
          newPos  = ((x - kx + 26) % 26);
          formula = `(${upper}=${x}) − (${kLetter}=${kx}) + 26 = ${x - kx + 26} mod 26 = ${newPos}`;
        }

        const outChar = ch === ch.toUpperCase()
          ? String.fromCharCode(65 + newPos)
          : String.fromCharCode(97 + newPos);

        // For the Vigenère square: row = key letter, col = plain letter (encrypted)
        // In encrypt mode: plain col = x, key row = kx
        // In decrypt mode: we look up cipher char in key row → plain col = newPos
        const squarePlain = encrypt ? x    : newPos;
        const squareKey   = kx;

        row.classList.add("highlight");
        row.dataset.plainIdx = squarePlain;
        row.dataset.keyIdx   = squareKey;
        row.style.cursor     = "pointer";
        row.title            = "Click to highlight in Vigenère square";

        row.innerHTML = `
          <span style="color:var(--text-muted); min-width:28px; font-size:0.75rem;">#${i + 1}</span>
          <span class="step-char original">${ch.toUpperCase()}</span>
          <span style="display:inline-flex; align-items:center; justify-content:center;
                       width:28px; height:28px; border-radius:5px; font-family:var(--font-mono);
                       font-weight:700; font-size:0.9rem; color:${kColor};
                       background:rgba(255,255,255,0.05); border:1px solid currentColor;"
                title="Key letter">${kLetter}</span>
          <span class="step-arrow">→</span>
          <span class="step-detail">${formula}</span>
          <span class="step-arrow">→</span>
          <span class="step-char shifted">${outChar.toUpperCase()}</span>
        `;

        row.addEventListener("click", () => {
          document.querySelectorAll(".step-row.step-selected").forEach(r => r.classList.remove("step-selected"));
          row.classList.add("step-selected");
          highlightSquare(parseInt(row.dataset.plainIdx), parseInt(row.dataset.keyIdx));
        });
      } else {
        row.innerHTML = `
          <span style="color:var(--text-muted); min-width:28px; font-size:0.75rem;">#${i + 1}</span>
          <span class="step-char original" style="background:rgba(100,116,139,0.1); color:var(--text-muted); border-color:rgba(100,116,139,0.2);">${ch === " " ? "␣" : ch}</span>
          <span style="width:28px; display:inline-block;"></span>
          <span class="step-arrow">→</span>
          <span class="step-detail" style="color:var(--text-muted);">non-alphabetic — unchanged</span>
          <span class="step-arrow">→</span>
          <span class="step-char shifted" style="background:rgba(100,116,139,0.1); color:var(--text-muted); border-color:rgba(100,116,139,0.2);">${ch === " " ? "␣" : ch}</span>
        `;
      }

      stepsOutput.appendChild(row);
    });

    // Auto-highlight the first alpha step
    const first = stepsOutput.querySelector(".step-row.highlight");
    if (first) {
      first.classList.add("step-selected");
      highlightSquare(parseInt(first.dataset.plainIdx), parseInt(first.dataset.keyIdx));
    }
  }

  // ── Frequency Analysis Chart ──────────────────────────────
  function buildFrequencyChart(inputStr, outputStr) {
    const count = str => {
      const f = {};
      for (let i = 0; i < 26; i++) f[String.fromCharCode(65 + i)] = 0;
      str.toUpperCase().split("").forEach(c => { if (/[A-Z]/.test(c)) f[c]++; });
      return f;
    };

    const iF = count(inputStr);
    const oF = count(outputStr);
    const mx = Math.max(1, ...Object.values(iF), ...Object.values(oF));

    let html = `
      <div style="display:flex; gap:0.5rem; margin-bottom:0.75rem;">
        <span style="font-size:0.75rem; color:var(--warning);">■ Input</span>
        <span style="font-size:0.75rem; color:var(--accent);">■ Output</span>
      </div>
      <div style="display:flex; align-items:flex-end; gap:2px; height:100px; border-bottom:1px solid var(--border); padding-bottom:4px;">
    `;
    for (let i = 0; i < 26; i++) {
      const l = String.fromCharCode(65 + i);
      const ih = (iF[l] / mx) * 100;
      const oh = (oF[l] / mx) * 100;
      html += `
        <div style="flex:1; display:flex; flex-direction:column; align-items:center; justify-content:flex-end; height:100%;">
          <div style="display:flex; gap:1px; align-items:flex-end; height:100%;">
            <div style="width:6px; background:var(--warning); border-radius:1px 1px 0 0; height:${ih}%; min-height:${iF[l] ? 2 : 0}px;"></div>
            <div style="width:6px; background:var(--accent);  border-radius:1px 1px 0 0; height:${oh}%; min-height:${oF[l] ? 2 : 0}px;"></div>
          </div>
        </div>
      `;
    }
    html += `</div><div style="display:flex; gap:2px;">`;
    for (let i = 0; i < 26; i++) {
      html += `<div style="flex:1; text-align:center; font-family:var(--font-mono); font-size:0.55rem; color:var(--text-muted); padding-top:3px;">${String.fromCharCode(65 + i)}</div>`;
    }
    html += `</div>`;
    freqChart.innerHTML = html;
  }

  // ── Run Cipher ────────────────────────────────────────────
  function run() {
    const text = inputText.value;
    const key  = keyInput.value;
    const result = isEncryptMode ? vigenereEncrypt(text, key) : vigenereDecrypt(text, key);

    outputText.textContent = result;
    buildKeyExpansion(text, key);
    buildSteps(text, key, isEncryptMode);
    buildFrequencyChart(text, result);
  }

  // ── Cryptanalysis: Index of Coincidence ───────────────────
  function calcIoC(letters) {
    const n = letters.length;
    if (n < 2) return 0;
    const f = new Array(26).fill(0);
    for (const c of letters) f[c.charCodeAt(0) - 65]++;
    return f.reduce((s, v) => s + v * (v - 1), 0) / (n * (n - 1));
  }

  function runCryptanalysis() {
    const cipher  = bruteInput.value.toUpperCase().replace(/[^A-Z]/g, "");
    if (cipher.length < 10) {
      cryptoOutput.innerHTML = `<p style="color:var(--danger); padding:0.75rem 0;">
        ⚠️ Please enter at least 10 ciphertext letters for a meaningful analysis.</p>`;
      return;
    }

    const overallIoC = calcIoC(cipher);

    // Per-key-length average IoC
    const results = [];
    for (let L = 1; L <= 12; L++) {
      const groups = [];
      for (let g = 0; g < L; g++) groups.push("");
      for (let i = 0; i < cipher.length; i++) groups[i % L] += cipher[i];
      const avgIoC = groups.reduce((s, g) => s + (g.length > 1 ? calcIoC(g) : 0), 0) / L;
      results.push({ L, avgIoC });
    }

    const bestL = results.reduce((b, r) =>
      Math.abs(r.avgIoC - 0.0667) < Math.abs(b.avgIoC - 0.0667) ? r : b
    );

    // IoC interpretation
    let iocNote, iocColor;
    if (overallIoC >= 0.060) {
      iocNote  = "Close to English — possible short or no keyword, or coincidence.";
      iocColor = "var(--warning)";
    } else if (overallIoC >= 0.045) {
      iocNote  = "Between random and English — typical of a polyalphabetic cipher.";
      iocColor = "var(--accent)";
    } else {
      iocNote  = "Close to random — long keyword or very good encryption.";
      iocColor = "var(--success)";
    }

    let html = `
      <div style="display:flex; flex-wrap:wrap; gap:1rem; margin-bottom:1.5rem;">
        <div style="flex:1; min-width:200px; padding:1rem; background:var(--bg-secondary);
                    border:1px solid var(--border); border-radius:10px;">
          <div style="font-size:0.72rem; color:var(--text-muted); text-transform:uppercase; letter-spacing:0.05em; margin-bottom:0.4rem;">Letters analysed</div>
          <div style="font-size:1.6rem; font-weight:800; color:var(--text-primary); font-family:var(--font-mono);">${cipher.length}</div>
        </div>
        <div style="flex:1; min-width:200px; padding:1rem; background:var(--bg-secondary);
                    border:1px solid var(--border); border-radius:10px;">
          <div style="font-size:0.72rem; color:var(--text-muted); text-transform:uppercase; letter-spacing:0.05em; margin-bottom:0.4rem;">Overall IoC</div>
          <div style="font-size:1.6rem; font-weight:800; color:${iocColor}; font-family:var(--font-mono);">${overallIoC.toFixed(4)}</div>
          <div style="font-size:0.78rem; color:var(--text-muted); margin-top:0.25rem;">${iocNote}</div>
        </div>
        <div style="flex:1; min-width:200px; padding:1rem; background:var(--bg-secondary);
                    border:1px solid var(--border); border-radius:10px;">
          <div style="font-size:0.72rem; color:var(--text-muted); text-transform:uppercase; letter-spacing:0.05em; margin-bottom:0.4rem;">Estimated key length</div>
          <div style="font-size:1.6rem; font-weight:800; color:var(--success); font-family:var(--font-mono);">${bestL.L}</div>
          <div style="font-size:0.78rem; color:var(--text-muted); margin-top:0.25rem;">avg column IoC = ${bestL.avgIoC.toFixed(4)}</div>
        </div>
      </div>

      <h4 style="font-size:0.9rem; font-weight:700; margin-bottom:0.75rem; color:var(--text-secondary);">
        Average Column IoC by Key Length
      </h4>
    `;

    // IoC bar chart
    const maxIoC = Math.max(0.0667, ...results.map(r => r.avgIoC));
    html += `<div style="display:flex; align-items:flex-end; gap:4px; height:80px;
                          border-bottom:1px solid var(--border); margin-bottom:0.5rem; padding-bottom:4px;">`;
    results.forEach(({ L, avgIoC }) => {
      const h   = Math.round((avgIoC / maxIoC) * 80);
      const isBest = L === bestL.L;
      html += `
        <div style="flex:1; display:flex; flex-direction:column; align-items:center; justify-content:flex-end; height:100%;">
          <div style="width:100%; max-width:28px; border-radius:3px 3px 0 0; height:${h}px;
                      background:${isBest ? "var(--success)" : "rgba(0,212,255,0.3)"};
                      transition:background 0.2s;"
               title="L=${L}, IoC=${avgIoC.toFixed(4)}"></div>
        </div>
      `;
    });
    html += `</div><div style="display:flex; gap:4px; margin-bottom:1.5rem;">`;
    results.forEach(({ L }) => {
      html += `<div style="flex:1; text-align:center; font-size:0.7rem; color:${L === bestL.L ? "var(--success)" : "var(--text-muted)"}; font-family:var(--font-mono);">${L}</div>`;
    });
    html += `</div>`;

    // Detail table
    html += `
      <table class="brute-table">
        <thead>
          <tr>
            <th>Key Length</th>
            <th>Avg Column IoC</th>
            <th>Δ from English (0.0667)</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
    `;
    results.forEach(({ L, avgIoC }) => {
      const dist   = Math.abs(avgIoC - 0.0667);
      const isBest = L === bestL.L;
      html += `
        <tr ${isBest ? 'class="correct"' : ""}>
          <td style="font-weight:700; color:var(--accent);">${L}</td>
          <td style="font-family:var(--font-mono);">${avgIoC.toFixed(4)}</td>
          <td style="font-family:var(--font-mono);">${dist.toFixed(4)}</td>
          <td>${isBest ? "✅ Most likely" : ""}</td>
        </tr>
      `;
    });
    html += `</tbody></table>`;

    html += `
      <div style="margin-top:1.5rem; padding:1rem; background:rgba(0,212,255,0.06);
                  border:1px solid rgba(0,212,255,0.2); border-radius:10px; font-size:0.88rem;">
        <strong style="color:var(--accent);">Next steps to fully crack the cipher:</strong>
        <ol style="color:var(--text-secondary); margin:0.6rem 0 0 1.2rem; line-height:1.9;">
          <li>Split the ciphertext into ${bestL.L} group(s) — chars at positions 0, ${bestL.L}, ${bestL.L * 2}… form group 1, etc.</li>
          <li>Each group is a Caesar cipher. Use chi-squared frequency analysis to find its shift.</li>
          <li>Concatenate the ${bestL.L} shift value(s) as letters — that's the keyword.</li>
          <li>Decrypt with the recovered keyword.</li>
        </ol>
      </div>
    `;

    cryptoOutput.innerHTML = html;
  }

  // ── Event Listeners ───────────────────────────────────────
  inputText.addEventListener("input", run);
  keyInput.addEventListener("input", run);
  btnRun.addEventListener("click", run);

  btnClear.addEventListener("click", () => {
    inputText.value = "";
    outputText.textContent = "";
    stepsOutput.innerHTML = "";
    freqChart.innerHTML = "";
    keyExpansionWrap.style.display = "none";
    highlightSquare(-1, -1);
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

  btnBrute.addEventListener("click", runCryptanalysis);

  // Key input focus styles
  keyInput.addEventListener("focus",  () => { keyInput.style.borderColor = "var(--accent)"; keyInput.style.boxShadow = "0 0 0 3px var(--accent-glow)"; });
  keyInput.addEventListener("blur",   () => { keyInput.style.borderColor = "var(--border)"; keyInput.style.boxShadow = "none"; });

  // ── Tab Switching ─────────────────────────────────────────
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
    });
  });

  // ── Code Language Tab Switching ───────────────────────────
  document.querySelectorAll(".code-tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".code-tab-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".code-block").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`code-${btn.dataset.lang}`).classList.add("active");
    });
  });

  // ── Initial Render ────────────────────────────────────────
  buildVigenereSquare();
  run();
});

// ── Copy Code to Clipboard ────────────────────────────────
function copyCode(lang) {
  const block = document.querySelector(`#code-${lang} pre`);
  const text  = block.innerText;
  navigator.clipboard.writeText(text).then(() => {
    const btn = block.closest(".code-block").querySelector(".copy-btn");
    const orig = btn.textContent;
    btn.textContent = "✅ Copied!";
    setTimeout(() => btn.textContent = orig, 2000);
  });
}
