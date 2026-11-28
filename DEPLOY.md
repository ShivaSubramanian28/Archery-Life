# ArcheryVerse — How to Run & Deploy

This guide takes you from the zip file to a running archery learning app. Pick the option that fits:

| Option | Best for | Works when your computer is off? | Difficulty |
|---|---|---|---|
| **A. Run on your computer** | Trying it out, daily use at home | No | ⭐ Easy |
| **B. Use it on your phone (same Wi-Fi)** | Phone at home | No | ⭐ Easy |
| **C. Use it anywhere with ngrok** | Phone anywhere, install as an app, push notifications | No | ⭐⭐ Medium |
| **D. Cloud hosting (Render + MongoDB Atlas)** | Always-on, share with friends | **Yes** | ⭐⭐⭐ Advanced |
| **E. Docker** | Your own server / VPS | Yes | ⭐⭐⭐ Advanced |

---

## Before you start

Install **Node.js 20 or newer** (the "LTS" version) from **https://nodejs.org**. That's the only thing you need to install.

> 💾 The first start downloads a database engine (~600 MB, one time only). Use a good connection.

---

## A. Run on your computer

1. **Unzip** the file somewhere easy, e.g. `Documents\ArcheryVerse`.
2. Start it:
   - **Windows:** double-click **`start-windows.bat`**.
   - **macOS / Linux:** open a terminal in the folder and run `bash start-mac-linux.sh`.
3. The first time, it installs and builds everything automatically (a few minutes). Then your browser opens **http://localhost:4000**.
4. Click **Create an account** and start your first lesson.

**Keep the window open** while you use the app; closing it stops the app. Next time, just double-click the start file again — your progress is saved.

<details>
<summary>Prefer typing commands?</summary>

```bash
npm run setup     # first time only: install, create config, build
npm start         # run → http://localhost:4000
```
</details>

### Where is my data?

Everything (accounts, progress, streaks) is stored in **`server/.data/`**. **To back up**, stop the app and copy that folder somewhere safe. To move to a new computer, copy it into the same place in the new install.

---

## B. Use it on your phone (same Wi-Fi)

1. Start the app on your computer (option A).
2. Find your computer's local address:
   - **Windows:** open Command Prompt, run `ipconfig`, and look for **IPv4 Address** under *Wi-Fi* (e.g. `192.168.1.25`).
   - **macOS:** System Settings → Wi-Fi → Details → IP address.
3. On your phone (connected to the **same Wi-Fi**), open **`http://<that address>:4000`**, e.g. `http://192.168.1.25:4000`.
4. If Windows asks whether to allow Node.js through the firewall, choose **Allow** (private networks).

Limits: works only on that Wi-Fi; "install to home screen" and push notifications need HTTPS (options C/D).

---

## C. Use it anywhere with ngrok (free)

ngrok gives your computer a secure public **https://** address, so your phone works on mobile data too — and you can install it as an app.

1. Create a free account at **https://ngrok.com** and install ngrok.
2. Connect it once (copy the command from your ngrok dashboard):
   ```bash
   ngrok config add-authtoken <YOUR_TOKEN>
   ```
3. In the ngrok dashboard → **Domains**, claim your **free static domain** (e.g. `my-archery.ngrok-free.app`) so the address never changes.
4. Start ArcheryVerse (option A), then in a second terminal:
   ```bash
   ngrok http --url=my-archery.ngrok-free.app 4000
   ```
5. Open **https://my-archery.ngrok-free.app** on any device. (The free plan shows a one-time "You are about to visit" page — click *Visit Site*.)
6. On your phone: browser menu → **Add to Home screen** to install it like an app. Turn on push notifications in **Profile & Settings**.

⚠️ This makes the app reachable from the internet — anyone with the address can create an account. Keep the address private, and your computer must stay on for it to work.

---

## D. Cloud hosting — always on, free (Render + MongoDB Atlas)

Both services have free plans that **don't ask for a payment card**. Choose only the options marked *Free*. The app's AI mentor runs in free offline mode here, so there are no AI charges either.

### 1. Free database — MongoDB Atlas (about 5 minutes)
1. Sign up at **https://www.mongodb.com/cloud/atlas/register** (Google sign-in works).
2. **Create a cluster** → choose **M0 / Free** → any region near you (e.g. Mumbai) → *Create*.
3. When asked, create a **database user**: pick a username and click *Autogenerate password* → **copy the password**.
4. **Network Access** → *Add IP Address* → **Allow access from anywhere** (`0.0.0.0/0`) → Confirm. (Render's free plan has no fixed address.)
5. **Connect → Drivers** → copy the connection string. Put your password in it and add `archeryverse` before the `?`:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/archeryverse?retryWrites=true&w=majority`

### 2. Code on GitHub
Render deploys from a GitHub repository. Upload this folder to one (GitHub Desktop is the easiest way). The repository may be public: no passwords or keys are in the code.

### 3. Free web service — Render (one-click Blueprint)
1. Sign up at **https://render.com** with your GitHub account.
2. **New → Blueprint** → select your repository. Render reads `render.yaml` and sets up a **Free** web service with the right build and start commands and a random login secret.
3. Fill in the values it asks for:

   | Key | Value |
   |---|---|
   | `MONGODB_URI` | the Atlas connection string from step 1 |
   | `SEED_ACCOUNTS` | accounts to create, e.g. `anju@example.com:FirstPass1:Anju,ravi@example.com:SecondPass2:Ravi` (`email:password:Name`, comma separated). Leave empty to let people sign up. |
   | `LOGIN_ALLOWLIST` | optional, only these emails can log in, e.g. `anju@example.com,ravi@example.com` |
   | `REGISTRATION_OPEN` | `false` hides "Create an account". Leave empty to allow sign-ups. |

4. **Apply**. The first build takes about 5 minutes. Then open the address Render shows, e.g. **`https://archeryverse.onrender.com`**. Log in with an email, or just the part before `@` (e.g. `anju`).
5. Every `git push` to the repository redeploys automatically.

**Free-tier notes:**
- The free service sleeps after about 15 minutes without visitors, and the next visit takes 30–60 s to wake it.
- Daily reminders and the daily official-data sync only run while it's awake. Data is safe in Atlas.
- Push-notification keys change on each redeploy unless you set `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`. Copy them from `server/.data/vapid.json` of a local run.
- Never pick a paid instance type and you will never be charged.

**Adding or changing accounts later:** add them to `SEED_ACCOUNTS` in Render → *Environment* and save. Render restarts the app, and missing accounts are created; existing accounts are never changed. To reset a password, run this on your computer:
`MONGODB_URI="<your Atlas string>" npm run add-user -- anju@example.com NewPassword123 Anju`

**Moving your existing progress to Atlas** (optional): with the app running locally, install the MongoDB Database Tools and run
`mongodump --uri "mongodb://127.0.0.1:27027/archeryverse" --out backup` then
`mongorestore --uri "<your Atlas string>" backup`.

### Using Vercel? Read this first

Vercel only hosts the **website** part. It **cannot run the ArcheryVerse server**, because the server needs a process that stays running for the database, daily sync, reminders and push notifications. If you deploy only to Vercel, sign-up and login fail with *"The ArcheryVerse server is not running at this address"*.

**Easiest:** skip Vercel and use the Render address from step 3 above. That one address serves the website and the server.

**To keep your Vercel address**, run the server on Render (steps 1–3 above), then point Vercel at it:

1. In the project root, create **`vercel.json`** (replace the Render address with yours):
   ```json
   {
     "buildCommand": "npm run build --workspace client",
     "outputDirectory": "client/dist",
     "rewrites": [
       { "source": "/api/:path*", "destination": "https://archeryverse.onrender.com/api/:path*" },
       { "source": "/((?!api/).*)", "destination": "/index.html" }
     ]
   }
   ```
2. On **Render**, add the environment variables `TRUST_PROXY` = `2` (Vercel and Render are both proxies) and `CLIENT_ORIGIN` = your Vercel address, e.g. `https://my-archery.vercel.app`.
3. Redeploy both services. Check that `https://<your-vercel-address>/api/health` shows `{"ok":true,…}`.

---

## E. Docker (your own server)

```bash
export JWT_SECRET="$(openssl rand -hex 48)"
docker compose up -d --build
```
The app runs on port **4000** with MongoDB 7 in a separate container (data kept in a Docker volume). Put it behind a reverse proxy with HTTPS (e.g. Caddy or Nginx) and set `HTTPS_ONLY=true`.

---

## Configuration reference (`server/.env`)

| Setting | What it does |
|---|---|
| `PORT` | Port to run on (default `4000`). |
| `MONGODB_URI` | Empty = built-in database saved in `server/.data`. Set it to use MongoDB Atlas or your own MongoDB. |
| `JWT_SECRET` | Secret that signs logins. **Must be long and random** — `npm run setup` creates one for you. Changing it signs everyone out. |
| `HTTPS_ONLY` | `true` only when served over https (cloud, ngrok-only). Leave `false` for Wi-Fi use via `http://`. |
| `LOGIN_ALLOWLIST` | Only these emails can log in (comma separated). Empty = everyone. |
| `REGISTRATION_OPEN` | `false` hides "Create an account"; create accounts with `npm run add-user -- <email> <password> [name]` or `SEED_ACCOUNTS`. |
| `SEED_ACCOUNTS` | `email:password:Name,…` — accounts created at start-up if missing. |
| `ADMIN_EMAILS` | Emails that become admins **when they register** (can trigger the official-data sync). |
| `AI_PROVIDER` / `ANTHROPIC_API_KEY` / `AI_MODEL` | AI mentor. `local` = offline library answers (free). `anthropic` + an API key from **console.anthropic.com** = full AI answers (billed to that account). |
| `TRUST_PROXY` | Number of proxies in front of the server: `1` (default; Render, ngrok) or `2` (Vercel forwarding to Render). |
| `SYNC_ENABLED` / `SYNC_CRON` | Daily synchronisation with official World Archery sources (default 03:15 UTC). |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | Push-notification keys. Leave empty to auto-generate (stored in `server/.data`). Set them on cloud hosts so push keeps working after redeploys. |

After changing `server/.env`, restart the app.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `node is not recognized` | Install Node.js from nodejs.org, then reopen the window. |
| Stuck on "Downloading MongoDB" | First start only — wait for the ~600 MB download. Check your internet connection. |
| `EADDRINUSE: port 4000` | The app is already running (check other windows), or set `PORT=4001` in `server/.env`. |
| Phone can't open the Wi-Fi address | Same Wi-Fi? Allow Node.js through the firewall; guest networks often block devices from seeing each other. |
| Blank page on phone over `http://` | Make sure `HTTPS_ONLY=false` in `server/.env`, then restart. |
| Forgot password | No email is set up. Ask the person running the app to create a new account for you, or use option D with your own database tools. |
| Mentor says "offline library mode" | Expected without an API key — see `AI_PROVIDER` above. |

---

*Rules content in ArcheryVerse is educational, not an official ruling — confirm competition-critical rules in the current official World Archery rulebook and national federation circulars. Health and fitness content is general information, not medical advice.*
