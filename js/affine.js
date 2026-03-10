// ============================================================
//  Affine Cipher — Interactive Logic
//  E(x) = (a*x + b) mod 26
//  D(x) = a_inv * (x - b) mod 26
// ============================================================

document.addEventListener("DOMContentLoaded", () => {
  // ── Valid 'a' values (coprime with 26) ─────────────────────
  const VALID_A = [1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25];

  // Precomputed modular inverses mod 26 for each valid a
  const MOD_INVERSE = { 1:1, 3:9, 5:21, 7:15, 9:3, 11:19, 15:7, 17:23, 19:11, 21:5, 23:17, 25:25 };

  // ── Elements ───────────────────────────────────────────────
  const inputText   = document.getElementById("input-text");
  const keyBSlider  = document.getElementById("key-b-slider");
  const keyBDisplay = document.getElementById("key-b-display");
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
  const aButtons    = document.getElementById("a-buttons");
  const keyWarning  = document.getElementById("key-warning");

  // Brute force elements
  const bruteInput  = document.getElementById("brute-input");
  const btnBrute    = document.getElementById("btn-brute");
  const bruteTbody  = document.getElementById("brute-tbody");

  let isEncryptMode = true;
  let selectedA = 5;

  // ── Build 'a' key selector buttons ─────────────────────────
  function buildAButtons() {
    aButtons.innerHTML = "";
    VALID_A.forEach(val => {
      const btn = document.createElement("button");
      btn.className = "btn btn-secondary" + (val === selectedA ? " active" : "");
      btn.style.cssText = "padding:0.35rem 0.75rem; font-family:var(--font-mono); font-size:0.85rem;";
      if (val === selectedA) {
        btn.style.background = "var(--accent)";
        btn.style.color = "var(--bg-primary)";
        btn.style.borderColor = "var(--accent)";
      }
      btn.textContent = val;
      btn.addEventListener("click", () => {
        selectedA = val;
        buildAButtons();
        run();
      });
      aButtons.appendChild(btn);
    });
  }

  // ── Core Affine Functions ──────────────────────────────────
  function affineEncrypt(text, a, b) {
    return text.split("").map(ch => {
      if (/[a-zA-Z]/.test(ch)) {
        const base = ch === ch.toUpperCase() ? 65 : 97;
        const x = ch.charCodeAt(0) - base;
        return String.fromCharCode(base + ((a * x + b) % 26 + 26) % 26);
      }
      return ch;
    }).join("");
  }

  function affineDecrypt(text, a, b) {
    const aInv = MOD_INVERSE[a];
    return text.split("").map(ch => {
      if (/[a-zA-Z]/.test(ch)) {
        const base = ch === ch.toUpperCase() ? 65 : 97;
        const x = ch.charCodeAt(0) - base;
        return String.fromCharCode(base + ((aInv * (x - b)) % 26 + 26) % 26);
      }
      return ch;
    }).join("");
  }

  // ── Alphabet Mapping Visual ────────────────────────────────
  function buildAlphabetRows(a, b) {
    alphaPlain.innerHTML  = '<span class="label-cell">Plain</span>';
    alphaCipher.innerHTML = '<span class="label-cell">Cipher</span>';

    for (let i = 0; i < 26; i++) {
      const plainLetter  = String.fromCharCode(65 + i);
      const cipherIndex  = ((a * i + b) % 26 + 26) % 26;
      const cipherLetter = String.fromCharCode(65 + cipherIndex);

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

    // Re-attach hover listeners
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
  }

  // ── Step-by-step Breakdown ─────────────────────────────────
  function buildSteps(text, a, b, encrypt) {
    stepsOutput.innerHTML = "";
    const aInv = MOD_INVERSE[a];

    text.split("").forEach((ch, i) => {
      const row = document.createElement("div");
      row.className = "step-row";

      if (/[a-zA-Z]/.test(ch)) {
        const upper   = ch.toUpperCase();
        const x       = upper.charCodeAt(0) - 65;
        let newPos, formula;

        if (encrypt) {
          newPos  = ((a * x + b) % 26 + 26) % 26;
          formula = `(${a}·${x} + ${b}) mod 26 = ${(a * x + b)} mod 26 = ${newPos}`;
        } else {
          newPos  = ((aInv * (x - b)) % 26 + 26) % 26;
          formula = `${aInv}·(${x} − ${b}) mod 26 = ${aInv * (x - b)} mod 26 = ${newPos}`;
        }

        const newChar = String.fromCharCode(65 + newPos);
        const outChar = ch === ch.toUpperCase() ? newChar : newChar.toLowerCase();

        row.classList.add("highlight");
        row.innerHTML = `
          <span style="color:var(--text-muted); min-width:28px; font-size:0.75rem;">#${i + 1}</span>
          <span class="step-char original">${ch.toUpperCase()}</span>
          <span class="step-arrow">→</span>
          <span class="step-detail">${formula}</span>
          <span class="step-arrow">→</span>
          <span class="step-char shifted">${outChar}</span>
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
      const inH    = (inputFreq[letter]  / maxCount) * 100;
      const outH   = (outputFreq[letter] / maxCount) * 100;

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
    const a    = selectedA;
    const b    = parseInt(keyBSlider.value, 10);

    // Validate a (should always be valid from our buttons, but guard anyway)
    if (!VALID_A.includes(a)) {
      keyWarning.style.display = "block";
      outputText.textContent = "";
      return;
    }
    keyWarning.style.display = "none";

    const result = isEncryptMode ? affineEncrypt(text, a, b) : affineDecrypt(text, a, b);

    outputText.textContent = result;
    buildAlphabetRows(a, b);
    buildSteps(text, a, b, isEncryptMode);
    buildFrequencyChart(text, result);
  }

  // ── Brute Force ────────────────────────────────────────────
  function runBruteForce() {
    const cipher = bruteInput.value;
    bruteTbody.innerHTML = "";

    const commonWords = ["THE", "AND", "FOR", "ARE", "BUT", "NOT", "YOU", "ALL",
                         "HER", "WAS", "ONE", "OUR", "OUT", "HAS", "HIS", "HOW",
                         "HELLO", "WORLD", "THIS", "THAT", "WITH", "HAVE", "FROM"];

    VALID_A.forEach(a => {
      for (let b = 0; b < 26; b++) {
        const decrypted = affineDecrypt(cipher, a, b);
        const upper     = decrypted.toUpperCase();
        const isLikely  = commonWords.some(w => upper.includes(w));

        const tr = document.createElement("tr");
        if (isLikely) tr.classList.add("correct");
        tr.innerHTML = `
          <td style="font-weight:700; color:var(--accent);">${a}</td>
          <td style="color:var(--warning);">${b}</td>
          <td>${decrypted}</td>
        `;
        bruteTbody.appendChild(tr);
      }
    });
  }

  // ── Event Listeners ────────────────────────────────────────
  keyBSlider.addEventListener("input", () => {
    keyBDisplay.textContent = keyBSlider.value;
    run();
  });

  inputText.addEventListener("input", run);
  btnRun.addEventListener("click", run);

  btnClear.addEventListener("click", () => {
    inputText.value = "";
    outputText.textContent = "";
    stepsOutput.innerHTML = "";
    freqChart.innerHTML = "";
    buildAlphabetRows(selectedA, parseInt(keyBSlider.value, 10));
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

  // ── Initial Render ─────────────────────────────────────────
  buildAButtons();
  buildAlphabetRows(selectedA, parseInt(keyBSlider.value, 10));
  run();
  runBruteForce();
});

// ── Copy Code to Clipboard ─────────────────────────────────
function copyCode(lang) {
  const block = document.querySelector(`#code-${lang} pre`);
  const text  = block.innerText;
  navigator.clipboard.writeText(text).then(() => {
    const btn = block.closest(".code-block").querySelector(".copy-btn");
    const original = btn.textContent;
    btn.textContent = "✅ Copied!";
    setTimeout(() => btn.textContent = original, 2000);
  });
}
