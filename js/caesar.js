// ============================================================
//  Caesar Cipher — Interactive Logic
// ============================================================

document.addEventListener("DOMContentLoaded", () => {
  // ── Elements ───────────────────────────────────────────────
  const inputText   = document.getElementById("input-text");
  const keySlider   = document.getElementById("key-slider");
  const keyDisplay  = document.getElementById("key-display");
  const outputText  = document.getElementById("output-text");
  const stepsOutput = document.getElementById("steps-output");
  const btnRun      = document.getElementById("btn-run");
  const btnClear    = document.getElementById("btn-clear");
  const modeEncrypt = document.getElementById("mode-encrypt");
  const modeDecrypt = document.getElementById("mode-decrypt");
  const inputLabel  = document.getElementById("input-label");
  const outputLabel = document.getElementById("output-label");
  const alphaPlain  = document.getElementById("alpha-plain");
  const alphaCipher = document.getElementById("alpha-cipher");
  const freqChart   = document.getElementById("freq-chart");

  // Brute force elements
  const bruteInput  = document.getElementById("brute-input");
  const btnBrute    = document.getElementById("btn-brute");
  const bruteTbody  = document.getElementById("brute-tbody");

  let isEncryptMode = true;

  // ── Core Caesar Functions ──────────────────────────────────
  function caesarEncrypt(text, key) {
    return text.split("").map(ch => {
      if (/[a-zA-Z]/.test(ch)) {
        const base = ch === ch.toUpperCase() ? 65 : 97;
        return String.fromCharCode(((ch.charCodeAt(0) - base + key) % 26 + 26) % 26 + base);
      }
      return ch;
    }).join("");
  }

  function caesarDecrypt(text, key) {
    return caesarEncrypt(text, 26 - key);
  }

  // ── Alphabet Mapping Visual ────────────────────────────────
  function buildAlphabetRows(key) {
    alphaPlain.innerHTML  = '<span class="label-cell">Plain</span>';
    alphaCipher.innerHTML = '<span class="label-cell">Cipher</span>';

    for (let i = 0; i < 26; i++) {
      const plainLetter  = String.fromCharCode(65 + i);
      const cipherLetter = String.fromCharCode(65 + (i + key) % 26);

      const pCell = document.createElement("span");
      pCell.className = "alpha-cell";
      pCell.textContent = plainLetter;
      pCell.dataset.index = i;
      alphaPlain.appendChild(pCell);

      const cCell = document.createElement("span");
      cCell.className = "alpha-cell";
      cCell.textContent = cipherLetter;
      cCell.dataset.index = i;
      alphaCipher.appendChild(cCell);
    }
  }

  function highlightMapping(charUpper) {
    if (!/[A-Z]/.test(charUpper)) return;
    const idx = charUpper.charCodeAt(0) - 65;
    document.querySelectorAll(".alpha-cell").forEach(c => c.classList.remove("active"));
    alphaPlain.querySelectorAll(".alpha-cell")[idx]?.classList.add("active");
    alphaCipher.querySelectorAll(".alpha-cell")[idx]?.classList.add("active");
  }

  // ── Step-by-step Breakdown ─────────────────────────────────
  function buildSteps(text, key, encrypt) {
    stepsOutput.innerHTML = "";
    const effectiveKey = encrypt ? key : (26 - key) % 26;
    const direction = encrypt ? "+" : "−";

    text.split("").forEach((ch, i) => {
      const row = document.createElement("div");
      row.className = "step-row";

      if (/[a-zA-Z]/.test(ch)) {
        const upper = ch.toUpperCase();
        const base = 65;
        const pos = upper.charCodeAt(0) - base;
        const newPos = ((pos + effectiveKey) % 26 + 26) % 26;
        const newChar = String.fromCharCode(base + newPos);

        row.classList.add("highlight");
        row.innerHTML = `
          <span style="color:var(--text-muted); min-width:28px; font-size:0.75rem;">#${i + 1}</span>
          <span class="step-char original">${ch.toUpperCase()}</span>
          <span class="step-arrow">→</span>
          <span class="step-detail">pos ${pos} ${direction} ${key} = ${newPos} mod 26</span>
          <span class="step-arrow">→</span>
          <span class="step-char shifted">${ch === ch.toUpperCase() ? newChar : newChar.toLowerCase()}</span>
        `;
      } else {
        row.innerHTML = `
          <span style="color:var(--text-muted); min-width:28px; font-size:0.75rem;">#${i + 1}</span>
          <span class="step-char original" style="background:rgba(100,116,139,0.1); color:var(--text-muted); border-color:rgba(100,116,139,0.2);">${ch === " " ? "␣" : ch}</span>
          <span class="step-arrow">→</span>
          <span class="step-detail" style="color:var(--text-muted);">non-alphabetic — unchanged</span>
          <span class="step-arrow">→</span>
          <span class="step-char shifted" style="background:rgba(100,116,139,0.1); color:var(--text-muted); border-color:rgba(100,116,139,0.2);">${ch === " " ? "␣" : ch}</span>
        `;
      }

      stepsOutput.appendChild(row);
    });
  }

  // ── Frequency Analysis Chart ───────────────────────────────
  function buildFrequencyChart(inputStr, outputStr) {
    const count = (str) => {
      const freq = {};
      for (let i = 0; i < 26; i++) freq[String.fromCharCode(65 + i)] = 0;
      str.toUpperCase().split("").forEach(ch => {
        if (/[A-Z]/.test(ch)) freq[ch]++;
      });
      return freq;
    };

    const inputFreq  = count(inputStr);
    const outputFreq = count(outputStr);
    const maxCount   = Math.max(1, ...Object.values(inputFreq), ...Object.values(outputFreq));

    let html = `
      <div style="display:flex; gap:0.5rem; margin-bottom:0.75rem;">
        <span style="font-size:0.75rem; color:var(--warning);">■ Input</span>
        <span style="font-size:0.75rem; color:var(--accent);">■ Output</span>
      </div>
      <div style="display:flex; align-items:flex-end; gap:2px; height:100px; border-bottom:1px solid var(--border); padding-bottom:4px;">
    `;

    for (let i = 0; i < 26; i++) {
      const letter = String.fromCharCode(65 + i);
      const inH  = (inputFreq[letter]  / maxCount) * 100;
      const outH = (outputFreq[letter] / maxCount) * 100;

      html += `
        <div style="flex:1; display:flex; flex-direction:column; align-items:center; justify-content:flex-end; height:100%;">
          <div style="display:flex; gap:1px; align-items:flex-end; height:100%;">
            <div style="width:6px; background:var(--warning); border-radius:1px 1px 0 0; height:${inH}%; min-height:${inputFreq[letter] ? 2 : 0}px;"></div>
            <div style="width:6px; background:var(--accent); border-radius:1px 1px 0 0; height:${outH}%; min-height:${outputFreq[letter] ? 2 : 0}px;"></div>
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

  // ── Run Cipher ─────────────────────────────────────────────
  function run() {
    const text = inputText.value;
    const key  = parseInt(keySlider.value, 10);
    const result = isEncryptMode ? caesarEncrypt(text, key) : caesarDecrypt(text, key);

    outputText.textContent = result;
    buildAlphabetRows(isEncryptMode ? key : (26 - key) % 26);
    buildSteps(text, key, isEncryptMode);
    buildFrequencyChart(text, result);
  }

  // ── Brute Force ────────────────────────────────────────────
  function runBruteForce() {
    const cipher = bruteInput.value;
    bruteTbody.innerHTML = "";

    for (let k = 0; k <= 25; k++) {
      const decrypted = caesarDecrypt(cipher, k);
      const tr = document.createElement("tr");

      // Simple English word detection to highlight likely result
      const commonWords = ["THE", "AND", "FOR", "ARE", "BUT", "NOT", "YOU", "ALL",
                           "HER", "WAS", "ONE", "OUR", "OUT", "HAS", "HIS", "HOW",
                           "HELLO", "WORLD", "THIS", "THAT", "WITH", "HAVE", "FROM"];
      const upper = decrypted.toUpperCase();
      const isLikely = commonWords.some(w => upper.includes(w));

      if (isLikely) tr.classList.add("correct");

      tr.innerHTML = `<td style="font-weight:700; color:var(--accent);">${k}</td><td>${decrypted}</td>`;
      bruteTbody.appendChild(tr);
    }
  }

  // ── Event Listeners ────────────────────────────────────────
  keySlider.addEventListener("input", () => {
    keyDisplay.textContent = keySlider.value;
    run();
  });

  inputText.addEventListener("input", run);

  btnRun.addEventListener("click", run);

  btnClear.addEventListener("click", () => {
    inputText.value = "";
    outputText.textContent = "";
    stepsOutput.innerHTML = "";
    freqChart.innerHTML = "";
    buildAlphabetRows(parseInt(keySlider.value, 10));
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

  btnBrute.addEventListener("click", runBruteForce);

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

  // ── Alphabet Hover Highlight ───────────────────────────────
  document.querySelectorAll(".alpha-cell").forEach(cell => {
    cell.addEventListener("mouseenter", () => {
      const idx = parseInt(cell.dataset.index);
      document.querySelectorAll(".alpha-cell").forEach(c => c.classList.remove("active"));
      alphaPlain.querySelectorAll(".alpha-cell")[idx]?.classList.add("active");
      alphaCipher.querySelectorAll(".alpha-cell")[idx]?.classList.add("active");
    });
    cell.addEventListener("mouseleave", () => {
      document.querySelectorAll(".alpha-cell").forEach(c => c.classList.remove("active"));
    });
  });

  // ── Initial Run ────────────────────────────────────────────
  buildAlphabetRows(parseInt(keySlider.value, 10));
  run();
  runBruteForce();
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
