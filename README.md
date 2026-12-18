# NEXTFLIX — FastAPI + SQLModel + SQLite + React (Vite)

Applicazione streaming stile Netflix con **backend Python (`backend/`)** e **frontend React (`frontend/`)** separati, pronta per lo sviluppo in locale e per il deploy su **Render (backend)** e **Cloudflare Pages (frontend)** tramite **GitHub**.

---

## 1. Architettura & Stack Tecnologico

### Backend (`backend/`)
* **FastAPI** — API REST e documentazione interattiva automatica (`/docs` Swagger UI, `/redoc`, `/openapi.json`)
* **SQLModel** (SQLAlchemy 2 + Pydantic v2) — Modelli relazionali e validazione input/output
* **SQLite** (`backend/netflix.db`) — Database relazionale locale con `PRAGMA foreign_keys=ON` e auto-seed iniziale (`app/seed.py`)
* **PyJWT** + **bcrypt** — Autenticazione JWT con supporto ibrido **cookie `HttpOnly` + `Authorization: Bearer`**
* **Uvicorn** + **python-dotenv** — Server ASGI e configurazione via `.env`

### Frontend (`frontend/`)
* **React 19** + **Vite 6** + **TypeScript**
* **Tailwind CSS v4** (`@tailwindcss/vite`, `tw-animate-css`, `clsx`, `tailwind-merge`)
* **Zustand** — Stato globale UI, sessione utente, player e *La mia lista*
* **Radix UI** (`dialog`, `dropdown-menu`, `label`) + **Lucide React** + **Sonner**
* **Client API centralizzato** ([frontend/src/lib/api.ts](frontend/src/lib/api.ts)) — Supporta sia il proxy Vite in locale sia `VITE_API_URL` cross-origin in produzione

---

## 2. Struttura delle cartelle

```text
netflix-service-fastapi/
├── .gitignore
├── render.yaml                      # Blueprint Render per il backend FastAPI
├── README.md
├── backend/
│   ├── .env                         # Variabili d'ambiente locali (non committato)
│   ├── .env.example                 # Template variabili d'ambiente
│   ├── .venv/                       # Virtualenv Python 3.13
│   ├── netflix.db                   # Database SQLite locale (18 titoli, 60 episodi, utente demo)
│   ├── requirements.txt
│   └── app/
│       ├── main.py                  # FastAPI app, CORSMiddleware, lifespan (init_db + auto-seed)
│       ├── config.py                # Caricamento .env, risoluzione path SQLite, impostazioni CORS/cookie
│       ├── database.py              # Engine SQLite + PRAGMA foreign_keys=ON + get_session()
│       ├── models.py                # Modelli SQLModel (User, Title, Episode, MyListItem, WatchProgress)
│       ├── schemas.py               # Schemi Pydantic v2 (AuthUserOut, TitleDetailOut, RowsPayloadOut...)
│       ├── auth.py                  # bcrypt, JWT, cookie HttpOnly + estrazione Bearer token
│       ├── seed.py                  # Popolamento automatico se il DB è vuoto
│       ├── seed_data.json           # Snapshot JSON dei 18 titoli e 60 episodi
│       └── routers/
│           ├── auth.py              # /api/auth/{register,login,logout,me}
│           ├── catalog.py           # /api/rows, /api/titles, /api/titles/{title_id}
│           ├── my_list.py           # /api/my-list (GET, POST, DELETE)
│           └── progress.py          # /api/progress (POST)
└── frontend/
    ├── .env.example                 # Template VITE_API_URL per Cloudflare Pages
    ├── index.html
    ├── package.json
    ├── vite.config.ts               # Proxy /api -> VITE_API_TARGET (default http://localhost:8000)
    ├── tsconfig.json
    ├── eslint.config.js
    ├── public/
    │   ├── _redirects               # SPA fallback Cloudflare Pages (/* /index.html 200)
    │   ├── favicon.svg
    │   ├── logo.svg
    │   └── images/                  # Locandine dei 18 titoli
    └── src/
        ├── main.tsx
        ├── App.tsx
        ├── index.css
        ├── lib/
        │   ├── api.ts               # apiFetch() con credentials: 'include' + Bearer token
        │   ├── store.ts             # Zustand store
        │   ├── types.ts
        │   └── utils.ts
        └── components/
            ├── ui/                  # Radix UI primitives + Sonner
            └── netflix/             # Tutti i componenti UI NEXTFLIX
```

---

## 3. Avvio in locale

Apri **due terminali distinti** dalla root `netflix-service-fastapi/`:

### 1. Backend FastAPI (porta `8000`)
Il virtualenv `.venv` è già pronto. Su una nuova macchina:
```bash
cd backend
cp -n .env.example .env
uv venv .venv && uv pip install --python .venv/bin/python -r requirements.txt
# oppure: python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
```

Avvia il server API:
```bash
cd backend
.venv/bin/uvicorn app.main:app --reload --port 8000
```
* **Swagger UI**: http://localhost:8000/docs
* **Health check**: http://localhost:8000/api/health

*(Se una porta diversa è occupata, puoi avviare ad es. su `--port 8001` e passare `VITE_API_TARGET=http://localhost:8001` al frontend.)*

### 2. Frontend React + Vite (porta `5173`)
```bash
cd frontend
bun install    # oppure: npm install
bun run dev    # oppure: npm run dev
```
* **App Web**: http://localhost:5173

---

## 4. CORS & Autenticazione Ibrida (Cookie + Bearer JWT)

Quando `frontend/` gira su **Cloudflare Pages** (`https://<app>.pages.dev`) e `backend/` su **Render** (`https://<api>.onrender.com`), i domini sono diversi (*cross-site*):
1. **CORS configurato esplicitamente** in [backend/app/main.py](backend/app/main.py):
   * `allow_credentials=True`
   * `allow_origins` letto da `FRONTEND_ORIGINS` (es. `http://localhost:5173` in locale, URL Cloudflare Pages in produzione)
   * `allow_origin_regex` letto da `FRONTEND_ORIGIN_REGEX` (es. `https://.*\.pages\.dev` per includere anche i preview deploy Cloudflare)
2. **Doppia strategia di autenticazione**:
   * In locale (via proxy Vite stesso-origin), il cookie `HttpOnly` (`nextflix_session`) funziona in modo trasparente.
   * In produzione cross-domain (dove browser come Safari/Chrome possono bloccare i cookie di terze parti), `/api/auth/login` e `/api/auth/register` restituiscono anche `accessToken`, che `apiFetch()` in [frontend/src/lib/api.ts](frontend/src/lib/api.ts) salva e invia automaticamente nell'header `Authorization: Bearer <token>`.
   * Sul backend, `get_optional_user` in [backend/app/auth.py](backend/app/auth.py) accetta sia il header `Bearer` sia il cookie `HttpOnly`.

---

## 5. Guida al Deploy su GitHub → Render & Cloudflare Pages

### Passo A — Carica su GitHub
```bash
cd netflix-service-fastapi
git init
git add .
git commit -m "Initial FastAPI + SQLModel + React setup"
git branch -M main
git remote add origin https://github.com/<tuo-utente>/netflix-service-fastapi.git
git push -u origin main
```
*(Il file `.gitignore` esclude `.venv/`, `node_modules/`, `dist/`, `.env` e i file `*.db` locali.)*

### Passo B — Deploy Backend su Render
Puoi usare direttamente il Blueprint [render.yaml](render.yaml) (*New → Blueprint* su Render selezionando il repo GitHub) oppure creare manualmente un **Web Service**:
* **Root Directory**: `backend`
* **Build Command**: `pip install -r requirements.txt`
* **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
* **Health Check Path**: `/api/health`
* **Variabili d'ambiente su Render**:
  * `PYTHON_VERSION`: `3.13.5`
  * `DATABASE_URL`: `sqlite:///./netflix.db` *(oppure `sqlite:////var/data/netflix.db` se attivi un Render Persistent Disk montato su `/var/data` — senza disco persistente su piano Free il DB si rigenera all'avvio tramite `AUTO_SEED=true`)*
  * `JWT_SECRET`: stringa casuale lunga e segreta
  * `COOKIE_SECURE`: `true`
  * `COOKIE_SAMESITE`: `none`
  * `AUTO_SEED`: `true`
  * `FRONTEND_ORIGINS`: URL definitivo del frontend su Cloudflare Pages (es. `https://nextflix-app.pages.dev`)
  * `FRONTEND_ORIGIN_REGEX`: `https://.*\.pages\.dev`

### Passo C — Deploy Frontend su Cloudflare Pages
Su Cloudflare Dashboard (*Workers & Pages → Create → Pages → Connect to Git*):
* **Root directory**: `frontend`
* **Build command**: `npm run build`
* **Build output directory**: `dist`
* **Environment variables (Production & Preview)**:
  * `VITE_API_URL`: URL pubblico del backend Render (senza slash finale, es. `https://netflix-service-backend.onrender.com`)

*(Dopo aver ottenuto l'URL `.pages.dev` assegnato da Cloudflare, verifica che corrisponda a `FRONTEND_ORIGINS` su Render.)*

---

## 6. Credenziali Account Demo
* **Email**: `demo@nextflix.it`
* **Password**: `demo1234`
