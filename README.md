# Subject Teacher System

A web app for a Tanzanian secondary school subject teacher (O-Level, Form 1–4). It keeps class lists, attendance, marks, topic coverage and lesson logs, prints Kiswahili or English reports to PDF, and prepares WhatsApp/SMS messages to parents.

**Open the app:** https://subject-teacher-system-alpha.vercel.app
**Android app (APK):** https://github.com/lixian-dr/STS/releases/latest — download `Subject-Teacher-System.apk`

Made by **Innovista Prime** · WhatsApp 0692219480

> **Read-only since 20/12/2026 (v3.4.0).** Lessons, registers, assessments, topic coverage, comments and parent messages are now kept in **Madarasa yangu** in Innovista Shule (https://shule.innovistaprime.com/madarasa). STS still opens and shows the old records, with a link to Madarasa on every page; changes are not kept and nothing is sent online. The database refuses writes to `sts_data` and `sts_snapshots` as well, so older Android app versions are read-only too. Tests: `node tests/ro-run.mjs` (read-only), `node tests/run.mjs` and `node tests/hub-run.mjs` (the app as it was).

Each teacher signs in with their own email and password. Their data is saved in their private online account **and** on the device, so the app works without internet, shows the same data on phone and laptop, and nothing is lost if a phone is lost.

## Features

| Area | What it does |
|---|---|
| Account | Email + password sign-in, password reset by email, same data on every device, works offline and saves online when internet returns |
| Online history | One copy per day kept online (newest 30), plus a copy before big changes; any copy can be restored |
| Dashboard | Today's classes, statistics, alerts (low attendance, failing students, classes behind schedule), shortcuts |
| Classes & Students | Add, edit, move, bulk-paste students, upload students from Excel (.xlsx) or CSV; parent phone numbers; student profile with marks, attendance, weak topics, notes and messages |
| Attendance | Present / Absent / Late / Excused per lesson, class report by date range, under-75% highlighted, one tap to message a parent |
| Assessments | Any maximum mark, fast marks entry, ABS vs Not submitted, optional question-by-question marks linked to topics |
| Results | Weighted term mark, grades A–F, positions with ties, class and topic analysis, charts, class comparison |
| Topics & Lessons | Scheme of work, coverage per class, lesson log, behind-schedule warning |
| Reports | 7 printable A4 reports plus the message log; Print / Save as PDF; CSV export |
| Messages | Kiswahili/English templates, WhatsApp or SMS with the message filled in, bulk queue "Send 1 of 25", message log |
| PIN lock | Optional PIN on each device, encrypted copy on the device, auto-lock, recovery code |

Grading scale: A 75–100 (Bora Sana), B 65–74 (Vizuri Sana), C 45–64 (Vizuri), D 30–44 (Inaridhisha), F 0–29 (Hafifu).

## Start using it

1. Open **https://subject-teacher-system-alpha.vercel.app** in Chrome on your phone.
2. Tap **Create account**, enter your email and a password (at least 8 characters). If you already have a Laboratory Ledgers account, use **Sign in** with the same email and password instead.
3. Tap **⬇ Install** at the top to put the app on your home screen.
4. Optional: Settings → Security → **Create a PIN** for this phone.
5. On your laptop, open the same address and sign in. The same data appears.

**Data from the earlier version (GitHub Pages address):** there, use Settings → Export backup; here, Settings → Import backup.

## Android app (APK)

Every change to `index.html` (or to `android-app/`) on `main` makes GitHub Actions build a new APK (5–8 minutes) and put it in **Releases**.

1. Open **Releases** → newest version → download **Subject-Teacher-System.apk**.
2. On the phone allow *Install unknown apps* for Chrome or Files, then install.
3. Sign in with the same email and password as on the web. The same data appears.

In the APK:
- **Reports** open Android's print screen: choose a printer or **Save as PDF**.
- **Backup and CSV files** open the phone's share menu (save to Drive or Files, or send on WhatsApp).
- **WhatsApp/SMS** open the phone's apps with the message filled in.
- The phone's **Back** button closes a window or returns to the Dashboard.
- When a newer APK is in Releases, the Dashboard shows **Download update**. A new APK installs over the old one; nothing is lost.
- Password-reset and confirmation emails open the web app; set the new password there, then sign in to the APK.

You can also start a build by hand: **Actions → Jenga APK ya Android → Run workflow**.

**Signing key:** every APK must be signed with the same key, or a new version will not install over the old one. The key is kept out of this public repository, in the secret **STS_KEYSTORE_B64** (Settings → Secrets and variables → Actions). Keep your copy of the key file private and safe; without it, future APKs cannot update the installed app. Before publishing on the Play Store, make a separate release key.

## How saving works

- Every change is saved on the device at once and sent to your online account a few seconds later. The status at the top shows **Saved**, **Saving…**, **Offline** (changes are kept on the device and sent automatically later) or **Sign in again**.
- Every save carries a revision number, and the database refuses a save that is based on an older copy. If two devices changed the data while one was offline, the device that saves last keeps its version, and the other version is stored in **Online history** (Settings → Account) so nothing is lost.
- **Sign out** removes the data from that device only; it stays in your account.

## Security and privacy

- Data is stored in a Supabase (PostgreSQL) database with row-level security: each account can read and change only its own row. Signed-out visitors have no access at all. These rules were tested inside the real database with two test accounts.
- Passwords are handled by Supabase Auth and are never stored by the app.
- The optional PIN encrypts the copy on the device (AES-256-GCM, key from PBKDF2-SHA256). The online copy is protected by the account and the database rules, not by the PIN.
- The site sends strict security headers (`vercel.json`), including a Content-Security-Policy that only allows connections to this app's own database.
- Backup files you export are **not** encrypted. Keep them private.

## For the administrator (one-time setup)

- **Supabase project:** `lab-ledgers` (shared with the Laboratory Ledgers app). STS uses only the tables `sts_data` and `sts_snapshots`; accounts are shared, so one email/password works for both apps.
- **Authentication → URL Configuration → Redirect URLs:** add `https://subject-teacher-system-alpha.vercel.app/**` so password-reset and confirmation links open this app.
- A free Supabase project pauses after about a week with no use. If the app says it cannot save online for a long time, open supabase.com and click **Restore** on the project; no data is lost.

## Files

| File | Purpose |
|---|---|
| `index.html` | The whole app (HTML, CSS and JavaScript, no libraries) |
| `manifest.webmanifest`, `icon-192.png`, `icon-512.png` | App name and icon for installing |
| `sw.js` | Offline support |
| `vercel.json` | Vercel settings: security headers and caching |
| `android-app/` | Android (APK) build: Capacitor settings, icon and splash pictures (`assets/`), print plugin (`native/`) |
| `.github/workflows/android.yml` | Builds the APK and puts it in Releases |
| `tests/` | Automatic tests: `node tests/run.mjs` (Node.js 20+) |

Database rules (for reference):

```sql
sts_data(user_id uuid pk -> auth.users, data jsonb, rev int, device text, updated_at timestamptz)
  -- RLS: select/insert/update/delete only where auth.uid() = user_id
  -- trigger: updated_at = now(); rev must be old rev + 1
sts_snapshots(id, user_id -> auth.users, data jsonb, note text, created_at)
  -- RLS: own rows only; trigger keeps the newest 30 per account
```

## Innovista Shule (one sign-in for all school apps)

STS also opens at **https://innovista-shule.vercel.app/sts/**, where it shares one sign-in with the other Innovista Prime school apps. There it reads the Hub's session (`sb-fdfezzqqzdqoxbkweffo-auth-token`), writes every token refresh back to it (refresh tokens work only once), and signing out signs out of every app on the Hub. On STS's own address nothing changes.

Tests: `node tests/hub-run.mjs` (10 checks, STS served at `/sts/`).

## Tests

`node tests/run.mjs` runs 131 checks against the real `index.html`, using a stand-in for Supabase with the same rules as the real database:

- **Calculations (45):** grade boundaries, any maximum mark to %, weighted term mark with rescaling, ABS vs Not submitted, tie positions, attendance %, Tanzanian phone numbers and WhatsApp/SMS links, every screen and report.
- **PIN and encryption (35):** create, lock, unlock, wrong PIN, waiting time, recovery code, change and remove PIN, auto-lock, interrupted saves.
- **Account and sync (51):** create account and sign in, two devices, offline edits, conflicting edits, stale saves refused, expired sign-in, PIN together with the account, online history and restore, password change and reset links, sign-out, switching accounts on one device, moving data from the local-only version.

## Version history

- **3.3.0**: Students → "Upload file": ongeza wanafunzi kutoka Excel (.xlsx) au CSV, safu kwa Kiingereza au Kiswahili, onyesho kabla ya kuongeza, nakala zinarukwa, madarasa mapya yanaundwa.
- **3.2.0**: Menu ya pembeni (sidebar) kama MaliTrack, kitufe ☰ kwenye simu; jina na "by Innovista Prime" juu; taarifa ya toleo jipya ina "Not now".
- **3.1.0**: Android app (APK) with printing to PDF, share menu for files and update notice; Innovista Prime branding.
- **3.0.0**: Hosted on Vercel; accounts with online saving and sync between devices; online history with restore; security headers.
- **2.0.0**: PIN lock with encrypted storage, auto-lock and recovery code.
- **1.0.0**: First version (data on the device only).
