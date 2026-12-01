# Subject Teacher System

An offline app for a Tanzanian secondary school subject teacher (O-Level, Form 1–4). It keeps class lists, attendance, marks, topic coverage and lesson logs, prints Kiswahili or English reports to PDF, and prepares WhatsApp/SMS messages to parents.

**Open the app:** https://lixian-dr.github.io/STS/

It is made for an Android phone and also works on a laptop. No account, no internet after the first open, and no paid SMS service.

## Features

| Area | What it does |
|---|---|
| Dashboard | Today's classes, quick statistics, alerts (low attendance, failing students, classes behind schedule, backup reminder), shortcuts |
| Classes & Students | Add, edit, move, bulk-paste students; parent phone numbers; student profile with marks, attendance, weak topics, notes and messages |
| Attendance | Present / Absent / Late / Excused per lesson, class report by date range, under-75% highlighted, one tap to message a parent |
| Assessments | Any maximum mark, fast marks entry, ABS vs Not submitted, optional question-by-question marks linked to topics |
| Results | Weighted term mark, grades A–F, positions with ties, class and topic analysis, charts, class comparison |
| Topics & Lessons | Scheme of work, coverage per class, lesson log, behind-schedule warning |
| Reports | 7 printable A4 reports (student report, mark sheet, assessment sheet, analysis, attendance register, coverage and lesson log, students needing help) plus message log; Print / Save as PDF; CSV export |
| Messages | Kiswahili/English templates, WhatsApp or SMS with the message filled in, bulk queue "Send 1 of 25", message log |
| Security | PIN lock with encrypted storage, auto-lock, recovery code |
| Data safety | Backup/restore file, new-term archive, confirmation before deleting |

Grading scale: A 75–100 (Bora Sana), B 65–74 (Vizuri Sana), C 45–64 (Vizuri), D 30–44 (Inaridhisha), F 0–29 (Hafifu).

## Install on an Android phone

1. Open **https://lixian-dr.github.io/STS/** in **Chrome**.
2. Tap **⬇ Install** at the top of the app (or Chrome menu ⋮ → *Add to Home screen* → *Install*).
3. Open the app from its new icon. It now works without internet.

## PIN lock

Settings → **Security** → **Create a PIN** (4–8 digits; 6 is safer).

- The app asks for the PIN every time it opens and locks itself after the time you choose (1–30 minutes, or never). The 🔒 button at the top locks it at once.
- With a PIN, everything saved on the phone is **encrypted** (AES-256-GCM; key derived from the PIN with PBKDF2-SHA256, 150,000 rounds). The PIN itself is never stored.
- After 5 wrong PINs the app makes you wait, and the wait gets longer with each further wrong try.
- When you create the PIN you get a **recovery code** (like `C7QP-CMBS-UVHS`). Write it on paper. If you forget the PIN, tap **Forgot?** on the lock screen and type the code. Without the PIN or the code the data cannot be opened. The only way back in is to erase it and import a backup.
- **Backup files are not encrypted.** Keep them private.

The PIN stops other people opening the app on your phone. A short PIN does not protect the data against an expert who copies the phone's storage, so use 6 or more digits.

## Your data

- Everything is stored **only in Chrome on your phone**. Nothing is sent to GitHub or anywhere else. This website only delivers the empty app.
- Make a backup often: Dashboard → **Backup Now** (saves a `.json` file). Send it to yourself on WhatsApp or email.
- Uninstalling the app or clearing Chrome's site data **deletes** the data on the phone. Restore with Settings → **Import backup**.

## Updating the app

Replace `index.html` in this repository (and change `VERSION` in `sw.js`). GitHub Pages publishes it within a few minutes, and the phone picks up the new version the next time the app is opened with internet. Data on the phone is not affected.

## Files

| File | Purpose |
|---|---|
| `index.html` | The whole app (HTML, CSS and JavaScript in one file) |
| `manifest.webmanifest`, `icon-192.png`, `icon-512.png` | App name and icon for installing |
| `sw.js` | Offline support |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |
| `tests/` | Automatic tests (`node tests/run.mjs`, Node.js 20+) |

## Tests

`node tests/run.mjs` runs 80 checks against the real `index.html`:

- **Calculations (45):** grade boundaries (74 = B, 75 = A, 44 = D, 45 = C, 29 = F, 30 = D), any maximum mark to %, weighted term mark with rescaling (*), ABS vs Not submitted, tie positions (1, 2, 2, 4), attendance %, Tanzanian phone numbers and WhatsApp/SMS links, templates, every screen and report.
- **Security (35):** create, lock, unlock, wrong PIN, waiting time, recovery code, change and remove PIN, auto-lock, encrypted storage, keeping the newest of several quick saves, and recovering from an interrupted save.

## Version history

- **2.0.0** — PIN lock with encrypted storage, auto-lock and recovery code; one-row header; offline cache no longer touches other apps on the same site; unreadable data is kept aside instead of overwritten; tests included.
- **1.0.0** — First version.
