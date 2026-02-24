# CryptoLab — Interactive Cryptography Algorithms

An interactive web application for learning cryptography algorithms, built for students of **Introduction to Cryptography**.

🔗 **Live Demo:** `https://<your-username>.github.io/CryptographyApp/`

---

## Features

- **Interactive Encrypt / Decrypt** — type a message, adjust the key, see results in real time
- **Step-by-Step Visualization** — watch each character transform with the formula
- **Alphabet Mapping** — visual plain → cipher alphabet with hover highlights
- **Frequency Analysis** — compare input vs. output letter distributions
- **Brute Force Attack** — try all 25 keys instantly, auto-highlights likely English
- **Code Samples** — ready-to-run Python & C++ implementations with copy button
- **Responsive Design** — works on desktop, tablet, and mobile

## Algorithms

| Category   | Algorithm        | Status       |
|------------|-----------------|--------------|
| Classical  | Caesar Cipher    | ✅ Live      |
| Classical  | Vigenère Cipher  | 🔜 Coming    |
| Classical  | Playfair Cipher  | 🔜 Coming    |
| Classical  | Rail Fence       | 🔜 Coming    |
| Classical  | Hill Cipher      | 🔜 Coming    |
| Modern     | AES (Rijndael)   | 🔜 Coming    |
| Modern     | RSA              | 🔜 Coming    |
| Modern     | Diffie-Hellman   | 🔜 Coming    |
| Modern     | DES / 3DES       | 🔜 Coming    |
| Hashing    | SHA-256          | 🔜 Coming    |
| Hashing    | MD5              | 🔜 Coming    |

## Hosting on GitHub Pages

1. **Create** a new GitHub repository (e.g., `CryptographyApp`)
2. **Push** this project to the repository:
   ```bash
   git init
   git add .
   git commit -m "Initial commit — CryptoLab"
   git branch -M main
   git remote add origin https://github.com/<your-username>/CryptographyApp.git
   git push -u origin main
   ```
3. Go to **Settings → Pages** in your repo
4. Under **Source**, select **Deploy from a branch** → `main` / `/ (root)`
5. Click **Save** — your site will be live at:
   ```
   https://<your-username>.github.io/CryptographyApp/
   ```

## Project Structure

```
CryptographyApp/
├── index.html              ← Home page with algorithm categories
├── css/
│   └── style.css           ← All styles (dark theme, responsive)
├── js/
│   └── caesar.js           ← Caesar cipher interactive logic
├── algorithms/
│   └── caesar.html         ← Caesar cipher full page
└── README.md
```

## Tech Stack

- Pure **HTML / CSS / JavaScript** — no frameworks, no build tools
- Hosted on **GitHub Pages** (free static hosting)
- Google Fonts: **Inter** + **Fira Code**

## License

MIT — free for educational use.
