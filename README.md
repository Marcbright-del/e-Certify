<div align="center">

<!-- LOGO (replace /public/branding/ecertify-logo.svg with your own) -->

<a href="#"><img src="/public/branding/ecertify-logo.svg" alt="e‑Certify" width="120" /></a>

# e‑Certify — Digital Document Verification & Certification Platform

**Secure • Auditable • Verifiable**

[![CI](https://img.shields.io/badge/CI-passing-brightgreen.svg)](#)
[![Django](https://img.shields.io/badge/Django-5.x-092E20.svg?logo=django)](#)
[![React](https://img.shields.io/badge/React-18-20232A.svg?logo=react)](#)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF.svg?logo=vite)](#)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791.svg?logo=postgresql)](#)
[![Stripe](https://img.shields.io/badge/Stripe-Subscriptions-635BFF.svg?logo=stripe)](#)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> Replace the logo path and add a **live demo URL** once deployed.

</div>

---

## 🔎 Overview

**e‑Certify** is a full‑stack web app that combats forgery and fraud by providing a secure platform for **document hashing (SHA‑256)**, **digital signatures (RSA)**, **public verification**, and an **immutable audit trail**. A clean React UI with Tailwind & shadcn/ui delivers a delightful experience, while Celery background workers power PDF analysis and fraud heuristics.

---

## ✨ Features

* 🔐 **Cryptographic Hashing** — SHA‑256 fingerprints for every file to ensure integrity.
* ✍️ **Digital Signatures** — Per‑user RSA keypairs; sign & verify authenticity.
* 🌍 **Public Verification Portal** — Drop a file, get an instant authenticity check.
* 🧾 **PDF Certificate** — Downloadable certificate with **QR code** linking to verification.
* 🧠 **AI‑assisted Fraud Heuristics** — Background PDF metadata checks yield a suspicion score.
* 📜 **Immutable Audit Trail** — Read‑only chain‑of‑custody for upload, sign, verify, download.
* 👥 **Teams** (Pro) — Invite by email, roles: `OWNER`, `ADMIN`, `MEMBER` with granular permissions.
* 💳 **Subscriptions** — Stripe‑backed Free & Pro tiers with webhook‑driven provisioning.
* 🔑 **Secure API Keys** — Team‑scoped programmatic access for bulk processing integrations.
* 🧩 **Modern UI/UX** — Responsive, animated, component‑driven frontend with toasts & modals.

> Free tier limits (e.g., **5 uploads/month**) are enforced at the API.

---

## 🧱 Tech Stack

| Area         | Technologies                                                 |
| ------------ | ------------------------------------------------------------ |
| **Backend**  | Django, Django REST Framework, Gunicorn                      |
| **Frontend** | React (Vite), Tailwind CSS, shadcn/ui, Framer Motion, Axios  |
| **Database** | PostgreSQL (prod), SQLite (dev)                              |
| **Async**    | Celery, Redis (broker)                                       |
| **Payments** | Stripe (Subscriptions + Webhooks)                            |
| **Security** | PyCryptodome (RSA), JWT, django‑cors‑headers                 |
| **PDF**      | PyMuPDF (analysis), ReportLab (certificates), qrcode         |
| **Deploy**   | Render (Web Service, Worker, Static Site, PostgreSQL, Redis) |

---

## 🗺️ Architecture

```mermaid
flowchart LR
  A[React + Vite UI] -- Axios/JWT --> B(Django REST API)
  B --> C[(PostgreSQL)]
  B <--> D[Redis Broker]
  D --> E[Celery Workers]
  B --> F[(File Storage: local/S3)]
  E --> G[PDF Analysis & Fraud Heuristics]
  B --> H[Stripe Webhooks]
  H --> B
  B --> I[Public Verification Endpoint]
```

---

## 📂 Monorepo Structure

```
e-certify/
├── backend/                    # Django project root
│   ├── ecertify_api/           # Django project/app
│   ├── manage.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/                   # React (Vite)
│   ├── src/
│   ├── index.html
│   ├── package.json
│   └── .env.example
├── docs/
│   └── screenshots/
├── public/branding/            # Place logo & brand assets here
├── .editorconfig
├── .gitignore
├── LICENSE
└── README.md
```

---

## 🚀 Getting Started (Local Dev)

### Prerequisites

* **Python 3.10+**
* **Node.js 18+** (with npm)
* **Redis** (choose **one**):

  * Docker: `redis:latest`
  * Windows‑native alternative: **Memurai** (recommended on Windows)
* **Stripe account** for testing (free)

> On Windows, if you prefer not to use Docker, install \[Memurai] and set `REDIS_URL=redis://localhost:6379/0`.

### 1) Clone

```bash
git clone https://github.com/your-username/e-certify.git
cd e-certify
```

### 2) Backend Setup

```bash
cd backend

# Create & activate virtualenv
python -m venv backend-env
# Windows
backend-env\Scripts\activate
# macOS/Linux
# source backend-env/bin/activate

# Install deps
pip install -r requirements.txt

# Environment variables
cp .env.example .env
# Open .env and set secrets (see env reference below)

# DB migrations & admin user
python manage.py migrate
python manage.py createsuperuser
```

### 3) Start Redis

**Option A — Docker (cross‑platform)**

```bash
docker run -d --name e-certify-redis -p 6379:6379 redis:latest
```

**Option B — Windows native (no Docker)**

* Install **Memurai** (Community Edition is fine).
* Ensure it is running on `localhost:6379`.

### 4) Frontend Setup

```bash
cd ../frontend
npm install
cp .env.example .env.local
# Open .env.local and add Stripe publishable key, API base URL, etc.
```

### 5) Run the App (4 terminals)

**Terminal 1 — Django API**

```bash
cd backend
# Activate your venv first
python manage.py runserver 127.0.0.1:8000
```

Access: [http://127.0.0.1:8000](http://127.0.0.1:8000)

**Terminal 2 — Celery Worker**

```bash
cd backend
# Windows (use gevent pool)
celery -A ecertify_api worker -l info -P gevent
# macOS/Linux
# celery -A ecertify_api worker -l info
```

**Terminal 3 — Frontend**

```bash
cd frontend
npm run dev
```

Access: [http://localhost:5173](http://localhost:5173)

**Terminal 4 — Stripe CLI (webhooks)**

```bash
stripe listen --forward-to http://127.0.0.1:8000/api/billing/webhook/
```

---

## 🔧 Environment Variables

### Backend (`backend/.env`)

```ini
# Django
DJANGO_SECRET_KEY=change-me
DEBUG=True
ALLOWED_HOSTS=127.0.0.1,localhost

# Database
DB_ENGINE=django.db.backends.sqlite3
DB_NAME=db.sqlite3
# For Postgres in production:
# DB_ENGINE=django.db.backends.postgresql
# DB_NAME=ecertify
# DB_USER=postgres
# DB_PASSWORD=********
# DB_HOST=localhost
# DB_PORT=5432

# CORS
CORS_ALLOWED_ORIGINS=http://localhost:5173

# Redis / Celery
REDIS_URL=redis://localhost:6379/0
CELERY_BROKER_URL=${REDIS_URL}
CELERY_RESULT_BACKEND=${REDIS_URL}

# Stripe
STRIPE_SECRET_KEY=sk_test_********
STRIPE_WEBHOOK_SECRET=whsec_********

# Files/Storage
MEDIA_ROOT=media
MEDIA_URL=/media/

# Security / Crypto
RSA_KEY_SIZE=2048
HASH_ALGO=sha256
```

### Frontend (`frontend/.env.example` → `.env.local`)

```ini
VITE_API_BASE_URL=http://127.0.0.1:8000
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_********
VITE_APP_NAME=e‑Certify
```

---

## 🧪 Using the App (Happy Path)

1. **Register & Sign in** (JWT based).
2. **Upload a document** → server computes **SHA‑256** and stores metadata.
3. **Generate/Import RSA keypair** → sign the document.
4. **Download certificate** → includes a QR linking to public verification.
5. **Share** the certificate or the public verification URL.

**Public Verification:**

* Visit `/verify`, upload the original file, and compare hashes/signatures.

---

## 💼 Teams & Billing (Pro)

* **Create a Team** → invite members via email.
* **Roles**: `OWNER`, `ADMIN`, `MEMBER` with scoped permissions.
* **Subscribe** to Pro (Stripe Checkout). A webhook upgrades the account instantly.
* **API Keys** issued per team for server‑to‑server integrations.

> Free tier: e.g., **5 uploads/month** per user. Limits enforced by backend policies.

---

## 🔒 Security Notes

* Private keys are **never** transmitted; client‑side generation/import is supported.
* Hashing uses **SHA‑256**; signatures use **RSA** via PyCryptodome.
* Always keep `DJANGO_SECRET_KEY` and Stripe secrets out of version control.

---

## 📡 API Quick Reference

> Full OpenAPI/Swagger docs available at: `/api/docs` (or `/swagger/` depending on your config).

**Auth**

```http
POST /api/auth/login/           # returns access & refresh JWTs
POST /api/auth/refresh/
```

**Documents**

```http
POST /api/documents/            # upload & hash
POST /api/documents/:id/sign/   # sign with user key
GET  /api/documents/:id/cert/   # get PDF certificate
POST /api/verify/               # public verification endpoint
```

**Teams**

```http
POST /api/teams/                # create team (Pro)
POST /api/teams/invite/         # invite member by email
POST /api/teams/roles/          # change role (OWNER/ADMIN only)
```

**Billing**

```http
POST /api/billing/checkout/     # create Stripe Checkout Session
POST /api/billing/webhook/      # Stripe → Django webhook (CLI for local)
```

---

## 🖼️ Screenshots

> Add screenshots in `docs/screenshots/` and reference them here.

```
![Dashboard](docs/screenshots/dashboard.png)
![Verification](docs/screenshots/verification.png)
```

---

## 🧭 Roadmap

* [ ] Optional **HSM** / key vault integration
* [ ] **S3** & signed URLs for files
* [ ] Enhanced ML‑based fraud signals
* [ ] Organization‑wide policies & audit exports
* [ ] i18n (multi‑language UI)

---

## 🧰 Development Tips

* On Windows, prefer **Memurai** if you don’t want Docker for Redis.
* If Celery on Windows complains, ensure `gevent` is installed and use `-P gevent`.
* Use **Stripe test cards** (e.g., `4242 4242 4242 4242`, any future date, any CVC) during development.

---

## 🤝 Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feat/awesome`
3. Commit with **Conventional Commits** style
4. Open a PR 🚀

---

## 📄 License

Released under the **MIT License**. See [LICENSE](LICENSE).

---

## 📬 Contact

* Project: **e‑Certify**
* Maintainer: *Add your name & email*
* Issues: Use the GitHub Issues tab

---

<!-- Tiny inline SVG icons (optional) -->

<p align="center">
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1v22M1 12h22"/></svg>
  &nbsp; Built with care.
</p>
