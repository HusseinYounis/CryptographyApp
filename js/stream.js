// ============================================================
//  Stream Cipher — RC4-style PRNG + Nonce + HMAC-SHA256 MAC
//  Educational simulation using Web Crypto API
// ============================================================

document.addEventListener("DOMContentLoaded", () => {

  // ── Elements ───────────────────────────────────────────────
  const inputText    = document.getElementById("input-text");
  const keyInput     = document.getElementById("key-input");
  const keyError     = document.getElementById("key-error");
  const nonceDisplay = document.getElementById("nonce-display");
  const btnGenNonce  = document.getElementById("btn-gen-nonce");
  const outputText   = document.getElementById("output-text");
  const macDisplay   = document.getElementById("mac-display");
  const macStatus    = document.getElementById("mac-status");
  const stepsOutput  = document.getElementById("steps-output");
  const keystreamViz = document.getElementById("keystream-viz");
  const btnRun       = document.getElementById("btn-run");
  const btnClear     = document.getElementById("btn-clear");
  const modeEncrypt  = document.getElementById("mode-encrypt");
  const modeDecrypt  = document.getElementById("mode-decrypt");
  const inputLabel   = document.getElementById("input-label");
  const outputLabel  = document.getElementById("output-label");
  const macInput     = document.getElementById("mac-input");
  const tamperBtn    = document.getElementById("btn-tamper");
  const tamperNote   = document.getElementById("tamper-note");

  let isEncryptMode = true;
  let currentNonce  = generateNonce();    // 8-byte nonce as hex string
  let lastMAC       = "";                 // hex MAC from last encrypt
  let lastCipher    = "";                 // hex ciphertext from last encrypt

  // ── Utility ────────────────────────────────────────────────
  function toHex(bytes) {
    return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
  }
  function fromHex(hex) {
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < bytes.length; i++)
      bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    return bytes;
  }
  function generateNonce() {
    const b = new Uint8Array(8);
    crypto.getRandomValues(b);
    return toHex(b);
  }
  function strToBytes(str) {
    return new TextEncoder().encode(str);
  }
  function bytesToStr(bytes) {
    return new TextDecoder().decode(bytes);
  }

  // ── RC4 (educational PRNG – NOT production-safe) ──────────
  // Key is combined with nonce: key || nonce bytes
  function rc4KeyStream(keyBytes, length) {
    const S = Array.from({ length: 256 }, (_, i) => i);
    let j = 0;
    for (let i = 0; i < 256; i++) {
      j = (j + S[i] + keyBytes[i % keyBytes.length]) & 0xff;
      [S[i], S[j]] = [S[j], S[i]];
    }
    const stream = new Uint8Array(length);
    let a = 0, b = 0;
    for (let k = 0; k < length; k++) {
      a = (a + 1) & 0xff;
      b = (b + S[a]) & 0xff;
      [S[a], S[b]] = [S[b], S[a]];
      stream[k] = S[(S[a] + S[b]) & 0xff];
    }
    return stream;
  }

  function makeKeyMaterial(keyStr, nonceHex) {
    // Combine key string bytes and nonce bytes for the PRNG seed
    const keyBytes   = strToBytes(keyStr);
    const nonceBytes = fromHex(nonceHex);
    const combined   = new Uint8Array(keyBytes.length + nonceBytes.length);
    combined.set(keyBytes);
    combined.set(nonceBytes, keyBytes.length);
    return combined;
  }

  // ── HMAC-SHA256 via Web Crypto ─────────────────────────────
  async function computeMAC(keyStr, nonce, cipherBytes) {
    const rawKey = strToBytes(keyStr + ":mac:" + nonce);
    const cryptoKey = await crypto.subtle.importKey(
      "raw", rawKey, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
    );
    const sig = await crypto.subtle.sign("HMAC", cryptoKey, cipherBytes);
    return toHex(new Uint8Array(sig));
  }

  async function verifyMAC(keyStr, nonce, cipherBytes, expectedMac) {
    const actual = await computeMAC(keyStr, nonce, cipherBytes);
    return actual === expectedMac;
  }

  // ── Encrypt ────────────────────────────────────────────────
  async function encryptMessage(plaintext, keyStr, nonceHex) {
    const plainBytes  = strToBytes(plaintext);
    const keyMaterial = makeKeyMaterial(keyStr, nonceHex);
    const keystream   = rc4KeyStream(keyMaterial, plainBytes.length);
    const cipherBytes = plainBytes.map((b, i) => b ^ keystream[i]);
    const cipherArr   = new Uint8Array(cipherBytes);
    const mac         = await computeMAC(keyStr, nonceHex, cipherArr);
    return { cipherHex: toHex(cipherArr), mac, keystream };
  }

  // ── Decrypt ────────────────────────────────────────────────
  async function decryptMessage(cipherHex, keyStr, nonceHex, mac) {
    const cipherArr   = fromHex(cipherHex);
    const valid       = await verifyMAC(keyStr, nonceHex, cipherArr, mac);
    const keyMaterial = makeKeyMaterial(keyStr, nonceHex);
    const keystream   = rc4KeyStream(keyMaterial, cipherArr.length);
    const plainBytes  = cipherArr.map((b, i) => b ^ keystream[i]);
    return { plaintext: bytesToStr(plainBytes), valid, keystream };
  }

  // ── Keystream Visualiser ───────────────────────────────────
  function buildKeystreamViz(keystream, plainBytes, cipherBytes, isEnc) {
    const MAX = Math.min(keystream.length, 20);
    let html = `
      <div style="overflow-x:auto;">
      <table class="brute-table" style="width:100%; font-size:0.78rem;">
        <thead><tr>
          <th>#</th>
          <th style="color:var(--warning);">${isEnc ? "Plain" : "Cipher"} byte</th>
          <th style="color:#a78bfa;">Keystream byte</th>
          <th style="color:var(--text-secondary);">XOR</th>
          <th style="color:var(--accent);">${isEnc ? "Cipher" : "Plain"} byte</th>
        </tr></thead><tbody>`;
    for (let i = 0; i < MAX; i++) {
      const inp  = plainBytes[i];
      const ks   = keystream[i];
      const out  = cipherBytes[i];
      html += `<tr>
        <td style="color:var(--text-muted); text-align:center;">${i}</td>
        <td style="font-family:var(--font-mono); text-align:center; color:var(--warning);">0x${inp.toString(16).padStart(2,"0")}</td>
        <td style="font-family:var(--font-mono); text-align:center; color:#a78bfa;">0x${ks.toString(16).padStart(2,"0")}</td>
        <td style="text-align:center; color:var(--text-secondary);">⊕</td>
        <td style="font-family:var(--font-mono); text-align:center; color:var(--accent);">0x${out.toString(16).padStart(2,"0")}</td>
      </tr>`;
    }
    if (keystream.length > MAX) {
      html += `<tr><td colspan="5" style="text-align:center; color:var(--text-muted); font-size:0.75rem;">… ${keystream.length - MAX} more bytes</td></tr>`;
    }
    html += `</tbody></table></div>`;
    keystreamViz.innerHTML = html;
  }

  // ── Step-by-step ───────────────────────────────────────────
  function buildSteps(keyStr, nonceHex, mac, isEnc, macValid) {
    const steps = isEnc ? [
      { icon: "1️⃣", title: "Generate / use nonce",
        body: `A fresh 8-byte (64-bit) nonce <code style="color:var(--accent);">${nonceHex}</code> is chosen. It is <strong>unique per message</strong>, ensuring the keystream is never reused — even with the same key.` },
      { icon: "2️⃣", title: "Derive keystream",
        body: `The key <code style="color:#a78bfa;">"${keyStr}"</code> is concatenated with the nonce bytes and fed into the RC4 PRNG to produce a pseudo-random keystream of the same length as the plaintext.` },
      { icon: "3️⃣", title: "XOR plaintext ⊕ keystream → ciphertext",
        body: `Each plaintext byte is XOR'd with the corresponding keystream byte. See the byte table above for the per-byte breakdown.` },
      { icon: "4️⃣", title: "Compute MAC (HMAC-SHA256)",
        body: `An HMAC-SHA256 tag is computed over the <em>ciphertext</em> with a key derived from <code style="color:#a78bfa;">"${keyStr}"</code> and the nonce. This tag authenticates the ciphertext — any bit-flip will produce a different tag and be detected during decryption.<br><code style="color:var(--success); word-break:break-all;">${mac}</code>` },
    ] : [
      { icon: "1️⃣", title: "Verify MAC before decryption",
        body: `HMAC-SHA256 is recomputed over the received ciphertext. If the tag <strong>${macValid ? "✅ matches" : "❌ does NOT match"}</strong> the provided MAC, the ciphertext ${macValid ? "is authentic" : "has been <strong style='color:var(--danger);'>tampered with</strong>"}. ${macValid ? "Decryption proceeds." : "Real implementations <strong>abort</strong> here."}` },
      { icon: "2️⃣", title: "Reproduce keystream",
        body: `Using the <strong>same key + nonce</strong>, the identical keystream is regenerated. The nonce guarantees this keystream was <strong>never used for any other message</strong>, preventing two-time-pad attacks.` },
      { icon: "3️⃣", title: "XOR ciphertext ⊕ keystream → plaintext",
        body: `Each ciphertext byte is XOR'd with the corresponding keystream byte. Because XOR is its own inverse, we recover the original plaintext — provided the ciphertext was unmodified.` },
    ];

    stepsOutput.innerHTML = steps.map(s => `
      <div class="stream-step">
        <div class="stream-step-icon">${s.icon}</div>
        <div>
          <div class="stream-step-title">${s.title}</div>
          <div class="stream-step-body">${s.body}</div>
        </div>
      </div>`).join("");
  }

  // ── Validation ─────────────────────────────────────────────
  function validate(key) {
    if (!key || key.length < 1) return "Key cannot be empty.";
    return null;
  }

  // ── Run (encrypt) ──────────────────────────────────────────
  async function runEncrypt() {
    const text = inputText.value;
    const key  = keyInput.value;
    const err  = validate(key);

    keyError.style.display = err ? "block" : "none";
    keyError.textContent   = err || "";
    if (err || !text) { outputText.textContent = ""; return; }

    const { cipherHex, mac, keystream } = await encryptMessage(text, key, currentNonce);
    lastMAC    = mac;
    lastCipher = cipherHex;

    outputText.textContent = cipherHex;
    macDisplay.textContent = mac;
    macInput.value         = mac;
    macStatus.textContent  = "";
    tamperNote.textContent = "";

    const plainBytes  = new TextEncoder().encode(text);
    const cipherBytes = fromHex(cipherHex);
    buildKeystreamViz(keystream, plainBytes, cipherBytes, true);
    buildSteps(key, currentNonce, mac, true, true);
  }

  // ── Run (decrypt) ──────────────────────────────────────────
  async function runDecrypt() {
    const cipherHex = inputText.value.trim().replace(/\s/g, "");
    const key       = keyInput.value;
    const mac       = macInput.value.trim();
    const nonce     = nonceDisplay.value.trim();
    const err       = validate(key);

    keyError.style.display = err ? "block" : "none";
    keyError.textContent   = err || "";
    if (err || !cipherHex || !mac || !nonce) { outputText.textContent = ""; return; }
    if (!/^[0-9a-fA-F]+$/.test(cipherHex) || cipherHex.length % 2 !== 0) {
      outputText.textContent = "";
      keyError.textContent   = "Ciphertext must be a valid hex string.";
      keyError.style.display = "block";
      return;
    }

    const { plaintext, valid, keystream } = await decryptMessage(cipherHex, key, nonce, mac);
    outputText.textContent = plaintext;

    if (valid) {
      macStatus.textContent   = "✅ MAC verified — message is authentic";
      macStatus.style.color   = "var(--success)";
    } else {
      macStatus.textContent   = "❌ MAC FAILED — message has been tampered with!";
      macStatus.style.color   = "var(--danger)";
    }
    tamperNote.textContent = "";

    const cipherBytes = fromHex(cipherHex);
    const plainBytes  = new TextEncoder().encode(plaintext);
    buildKeystreamViz(keystream, cipherBytes, plainBytes, false);
    buildSteps(key, nonce, mac, false, valid);
  }

  async function run() {
    if (isEncryptMode) await runEncrypt();
    else               await runDecrypt();
  }

  // ── Tamper button (flip bit 0 of ciphertext) ───────────────
  tamperBtn.addEventListener("click", () => {
    if (!lastCipher) return;
    const bytes = fromHex(lastCipher);
    bytes[0] ^= 0x01;                         // flip one bit
    const tamperedHex = toHex(bytes);
    inputText.value    = tamperedHex;
    tamperNote.textContent = "⚠️ Bit flipped in ciphertext byte 0. Decrypt and observe MAC failure.";
    tamperNote.style.color = "var(--warning)";
    macStatus.textContent  = "";
    outputText.textContent = "";
    keystreamViz.innerHTML = "";
    stepsOutput.innerHTML  = "";
  });

  // ── Nonce management ───────────────────────────────────────
  btnGenNonce.addEventListener("click", () => {
    currentNonce       = generateNonce();
    nonceDisplay.value = currentNonce;
    run();
  });
  nonceDisplay.value = currentNonce;

  // ── Event Listeners ────────────────────────────────────────
  inputText.addEventListener("input", run);
  keyInput.addEventListener("input",  run);
  btnRun.addEventListener("click",    run);

  btnClear.addEventListener("click", () => {
    inputText.value        = "";
    outputText.textContent = "";
    macDisplay.textContent = "";
    macInput.value         = "";
    macStatus.textContent  = "";
    keystreamViz.innerHTML = "";
    stepsOutput.innerHTML  = "";
    tamperNote.textContent = "";
    keyError.style.display = "none";
    lastMAC    = "";
    lastCipher = "";
  });

  modeEncrypt.addEventListener("click", () => {
    isEncryptMode = true;
    modeEncrypt.classList.add("active");
    modeDecrypt.classList.remove("active");
    inputLabel.textContent  = "Plaintext";
    outputLabel.textContent = "Ciphertext (hex)";
    document.getElementById("decrypt-extras").style.display = "none";
    document.getElementById("encrypt-extras").style.display = "block";
    run();
  });

  modeDecrypt.addEventListener("click", () => {
    isEncryptMode = false;
    modeDecrypt.classList.add("active");
    modeEncrypt.classList.remove("active");
    inputLabel.textContent  = "Ciphertext (hex)";
    outputLabel.textContent = "Plaintext";
    document.getElementById("decrypt-extras").style.display = "block";
    document.getElementById("encrypt-extras").style.display = "none";
    // Carry over last encrypt output automatically
    if (lastCipher) {
      inputText.value    = lastCipher;
      macInput.value     = lastMAC;
    }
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

  // ── Initial run ────────────────────────────────────────────
  run();
});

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
