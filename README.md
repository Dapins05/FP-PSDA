# ParisStay — Paris Accommodation Explorer & PSDA Algorithms

**ParisStay** is a full-stack web application for exploring, filtering, comparing, and evaluating 2,500+ Paris Airbnb listings. All core data structures and algorithms are implemented manually in Python without built-in shortcuts (`sorted()`, `.sort()`, `sklearn`, or built-in auth dicts).

---

## Project Structure

```text
FP-PSDA/
├── backend/                     # FastAPI server + manual Python PSDA modules
│   ├── app.py                   # API gateway & sequential pipeline orchestrator
│   ├── auth_data_favorites.py   # CSV loader, manual HashTable auth & Linked-List Stack favorites
│   ├── search.py                # Manual Linear Search O(n) (fuzzy/accent-tolerant) & Binary Search O(log n)
│   ├── sorting.py               # Manual Quick Sort, Merge Sort & Insertion Sort
│   ├── benchmark.py             # Empirical Big O timing engine across N = 100..2,000
│   ├── analytics.py             # Paris landmark distance/ETA & Hash Table district aggregations
│   ├── trees.py                 # Manual CART Decision Tree (Gini Impurity) for "Great Value"
│   ├── data/
│   │   ├── Listings_paris.csv
│   │   └── Listings_paris_extra.csv
│   ├── cleaning.ipynb           # Dataset preprocessing notebook
│   ├── requirements.txt
│   └── .python-version
│
├── frontend/                    # Next.js 15 + React 19 + Tailwind + Leaflet + ECharts UI
│   ├── src/
│   │   ├── app/                 # Pages: /, /favorites, /login, /admin
│   │   ├── components/          # UI cards, Leaflet map cluster, ECharts analytics & tree view
│   │   ├── context/             # Auth, Listings & Algorithm timing notification state
│   │   ├── lib/constants.ts
│   │   └── types/listing.ts
│   ├── public/images/stays/     # Property room-type imagery
│   ├── next.config.ts           # Proxies /api/* requests to BACKEND_URL
│   └── package.json
│
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Python** `3.11+`
- **Node.js** `18+` (with `npm`)

---

## Running Locally

Open two terminal windows (one for the backend API and one for the Next.js frontend).

### 1. Run Backend (`backend/`)

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:

- **Windows (PowerShell):**
  ```powershell
  .\.venv\Scripts\Activate.ps1
  ```
- **macOS / Linux:**
  ```bash
  source .venv/bin/activate
  ```

Install dependencies and start the server:

```bash
pip install -r requirements.txt
python app.py
```

The backend API will run at **`http://127.0.0.1:8000`** (health check: `http://127.0.0.1:8000/api/health`).

### 2. Run Frontend (`frontend/`)

```bash
cd frontend
npm install
npm run dev
```

Open **`http://localhost:3000`** in your browser. All `/api/*` requests are automatically proxied to `http://127.0.0.1:8000` (configurable via `BACKEND_URL`).

---

## Pages & Demo Accounts

| Route | Description | Access |
| :--- | :--- | :--- |
| `/` | Public catalog, Linear Search, CART Great Value filter, interactive Paris map & ETA | Public |
| `/favorites` | Linked-List Stack (`LIFO`) saved stays with `Remove Last Saved` (`pop()`) | Logged-in User |
| `/login` | Sign in & registration backed by manual `HashTable` | Public |
| `/admin` | Interactive Analytics, Empirical Big O Benchmark & CART Decision Tree Inspector | Admin |

- **User Demo:** `raynald` / `nugas`
- **Admin Demo:** `admin` / `admin123`

---

## Production Deployment Notes

- **Backend (Render / Railway / Fly):** Set **Root Directory** to `backend`, build command `pip install -r requirements.txt`, and start command `uvicorn app:app --host 0.0.0.0 --port $PORT`.
- **Frontend (Vercel):** Set **Root Directory** to `frontend` and add environment variable `BACKEND_URL=https://<your-backend-domain>`.
