// ============================================================
//  One-Time Pad — Interactive Logic
// ============================================================

document.addEventListener("DOMContentLoaded", () => {
  // ── Elements ───────────────────────────────────────────────
  const inputText    = document.getElementById("input-text");
  const keyTextarea  = document.getElementById("key-input");
  const keyCounter   = document.getElementById("key-counter");
  const keyError     = document.getElementById("key-error");
  const outputText   = document.getElementById("output-text");
  const stepsOutput  = document.getElementById("steps-output");
  const mappingTable = document.getElementById("mapping-table");
  const btnRun       = document.getElementById("btn-run");
  const btnClear     = document.getElementById("btn-clear");
  const btnGenKey    = document.getElementById("btn-gen-key");
  const modeEncrypt  = document.getElementById("mode-encrypt");
  const modeDecrypt  = document.getElementById("mode-decrypt");
  const inputLabel   = document.getElementById("input-label");
  const outputLabel  = document.getElementById("output-label");

  let isEncryptMode = true;

  // ── Helpers ────────────────────────────────────────────────
  /** Strip all non-alpha characters, uppercase */
  function toAlpha(str) {
    return str.toUpperCase().replace(/[^A-Z]/g, "");
  }

  /** Count alpha characters in a string */
  function alphaCount(str) {
    return (str.match(/[a-zA-Z]/g) || []).length;
  }

  /** Generate a cryptographically random alphabetic key of given length */
  function generateRandomKey(len) {
    const arr = new Uint8Array(len);
    crypto.getRandomValues(arr);
    return Array.from(arr, b => String.fromCharCode(65 + (b % 26))).join("");
  }

  // ── Core OTP Functions ─────────────────────────────────────
  function otpEncrypt(text, key) {
    const k = toAlpha(key);
    let ki = 0;
    return text.split("").map(ch => {
      if (/[a-zA-Z]/.test(ch)) {
        const base = ch === ch.toUpperCase() ? 65 : 97;
        const p = ch.toUpperCase().charCodeAt(0) - 65;
        const kv = k.charCodeAt(ki++) - 65;
        return String.fromCharCode(base + (p + kv) % 26);
      }
      return ch;
    }).join("");
  }

  function otpDecrypt(text, key) {
    const k = toAlpha(key);
    let ki = 0;
    return text.split("").map(ch => {
      if (/[a-zA-Z]/.test(ch)) {
        const base = ch === ch.toUpperCase() ? 65 : 97;
        const c = ch.toUpperCase().charCodeAt(0) - 65;
        const kv = k.charCodeAt(ki++) - 65;
        return String.fromCharCode(base + ((c - kv + 26) % 26));
      }
      return ch;
    }).join("");
  }

  // ── Key counter update ─────────────────────────────────────
  function updateKeyCounter() {
    const msgAlpha = alphaCount(inputText.value);
    const keyAlpha = alphaCount(keyTextarea.value);
    keyCounter.textContent = `${keyAlpha} / ${msgAlpha} letters`;
    if (msgAlpha === 0 || keyAlpha >= msgAlpha) {
      keyCounter.style.color = "var(--success)";
    } else {
      keyCounter.style.color = "var(--danger)";
    }
  }

  // ── Validation ─────────────────────────────────────────────
  function validateInputs(text, key) {
    const msgAlpha = alphaCount(text);
    const keyAlpha = alphaCount(key);
    if (!text.trim())         return "Please enter a message.";
    if (!key.trim())          return "Please enter or generate a key.";
    if (keyAlpha < msgAlpha)  return `Key too short — need at least ${msgAlpha} letter${msgAlpha !== 1 ? "s" : ""}, have ${keyAlpha}.`;
    return null;
  }

  // ── Character Mapping Table ────────────────────────────────
  function buildMappingTable(text, key, encrypt) {
    const k = toAlpha(key);
    const MAX_ROWS = 30;
    let rows = "";
    let ki = 0;
    let count = 0;
    let truncated = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (!/[a-zA-Z]/.test(ch)) continue;
      if (count >= MAX_ROWS) { truncated = true; break; }

      const p  = ch.toUpperCase().charCodeAt(0) - 65;
      const kv = k.charCodeAt(ki++) - 65;
      const result = encrypt
        ? (p + kv) % 26
        : ((p - kv + 26) % 26);
      const resultChar = String.fromCharCode(65 + result);
      const op = encrypt ? "+" : "−";

      rows += `
        <tr>
          <td style="color:var(--text-muted); text-align:center;">${count + 1}</td>
          <td><span class="step-char original" style="font-size:0.8rem;">${ch.toUpperCase()}</span></td>
          <td style="color:var(--text-muted); font-size:0.8rem; text-align:center;">${p}</td>
          <td><span class="step-char shifted" style="background:rgba(124,58,237,0.12); border-color:#7c3aed; color:#a78bfa; font-size:0.8rem;">${k[ki - 1]}</span></td>
          <td style="color:var(--text-muted); font-size:0.8rem; text-align:center;">${kv}</td>
          <td style="color:var(--text-secondary); font-size:0.78rem; font-family:var(--font-mono); text-align:center;">${p} ${op} ${kv} = ${result} mod 26</td>
          <td><span class="step-char shifted" style="font-size:0.8rem;">${resultChar}</span></td>
        </tr>`;
      count++;
    }

    let html = `
      <table class="brute-table" style="width:100%; table-layout:auto;">
        <thead>
          <tr>
            <th style="width:36px;">#</th>
            <th>Plain</th>
            <th>Pos</th>
            <th>Key</th>
            <th>Pos</th>
            <th>Formula</th>
            <th>Cipher</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>`;
    if (truncated) {
      html += `<p style="font-size:0.78rem; color:var(--text-muted); margin-top:0.5rem; text-align:center;">
        … showing first ${MAX_ROWS} of ${alphaCount(text)} characters</p>`;
    }
    mappingTable.innerHTML = html;
  }

  // ── Step-by-step Breakdown ─────────────────────────────────
  function buildSteps(text, key, encrypt) {
    stepsOutput.innerHTML = "";
    const k = toAlpha(key);
    const msgAlpha = alphaCount(text);
    const usedKey  = k.slice(0, msgAlpha);

    let html = `
      <div class="rf-steps-encrypt">
        <p class="rf-step-desc">Message has <strong>${msgAlpha}</strong> alphabetic character${msgAlpha !== 1 ? "s" : ""}. The first <strong>${msgAlpha}</strong> letters of the key are consumed (one per plaintext letter):</p>
        <div class="step-row" style="flex-wrap:wrap; gap:0.4rem; align-items:center;">
          <span style="color:var(--text-muted); font-size:0.82rem; min-width:70px;">Key used:</span>`;

    for (let i = 0; i < usedKey.length; i++) {
      html += `<span class="step-char shifted" style="background:rgba(124,58,237,0.12); border-color:#7c3aed; color:#a78bfa; font-size:0.75rem;">${usedKey[i]}</span>`;
    }

    html += `</div>`;
    html += `<p class="rf-step-desc" style="margin-top:1rem;">Each alphabetic character is processed with its key letter using <code>E(x) = (x ${encrypt ? "+" : "−"} k) mod 26</code>. Non-alphabetic characters (spaces, punctuation) are copied unchanged and consume <strong>no</strong> key letter.</p>`;

    // Show first few character computations inline
    let ki = 0;
    let shown = 0;
    const INLINE = 6;
    for (let i = 0; i < text.length && shown < INLINE; i++) {
      const ch = text[i];
      if (!/[a-zA-Z]/.test(ch)) continue;
      const p   = ch.toUpperCase().charCodeAt(0) - 65;
      const kv  = k.charCodeAt(ki++) - 65;
      const res = encrypt ? (p + kv) % 26 : ((p - kv + 26) % 26);
      const op  = encrypt ? "+" : "−";
      html += `
        <div class="step-row highlight">
          <span style="color:var(--text-muted); min-width:28px; font-size:0.75rem;">#${shown + 1}</span>
          <span class="step-char original">${ch.toUpperCase()}</span>
          <span class="step-arrow">→</span>
          <span class="step-detail">pos ${p} ${op} key(${k[ki-1]})=${kv} = ${res} mod 26</span>
          <span class="step-arrow">→</span>
          <span class="step-char shifted">${String.fromCharCode(65 + res)}</span>
        </div>`;
      shown++;
    }
    if (alphaCount(text) > INLINE) {
      html += `<p style="font-size:0.78rem; color:var(--text-muted); margin-top:0.4rem;">… see the full table above for all characters.</p>`;
    }
    html += `</div>`;
    stepsOutput.innerHTML = html;
  }

  // ── Run Cipher ─────────────────────────────────────────────
  function run() {
    const text = inputText.value;
    const key  = keyTextarea.value;

    updateKeyCounter();

    const err = validateInputs(text, key);
    if (err) {
      keyError.textContent   = err;
      keyError.style.display = "block";
      outputText.textContent = "";
      mappingTable.innerHTML = "";
      stepsOutput.innerHTML  = "";
      return;
    }
    keyError.style.display = "none";

    const result = isEncryptMode
      ? otpEncrypt(text, key)
      : otpDecrypt(text, key);

    outputText.textContent = result;
    buildMappingTable(text, key, isEncryptMode);
    buildSteps(text, key, isEncryptMode);
  }

  // ── Generate Random Key ────────────────────────────────────
  btnGenKey.addEventListener("click", () => {
    const needed = alphaCount(inputText.value) || 16;
    keyTextarea.value = generateRandomKey(needed);
    updateKeyCounter();
    run();
  });

  // ── Event Listeners ────────────────────────────────────────
  inputText.addEventListener("input",   () => { updateKeyCounter(); run(); });
  keyTextarea.addEventListener("input", run);
  btnRun.addEventListener("click",      run);

  btnClear.addEventListener("click", () => {
    inputText.value        = "";
    keyTextarea.value      = "";
    outputText.textContent = "";
    stepsOutput.innerHTML  = "";
    mappingTable.innerHTML = "";
    keyError.style.display = "none";
    keyCounter.textContent = "0 / 0 letters";
    keyCounter.style.color = "var(--text-muted)";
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

  // ── Initial state ──────────────────────────────────────────
  updateKeyCounter();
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
