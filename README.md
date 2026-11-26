# SajhaLoad -- Intelligent Rural Freight Aggregation & Optimisation

> **Tech4Bharat -- GAVS Hackathon (PS 5.3)**  
> "Rural freight moves half-empty, late and at high cost"

SajhaLoad is a rural freight coordination platform that connects nearby farm loads, identifies feasible transport capacity, and coordinates consolidated journeys with transparent cost sharing and return-load matching.

---

## Repository Structure

```text
SajhaLoad/
├── backend/                  # FastAPI Python backend + OR-Tools solver + Groq/Mock LLM
│   ├── app/                  # Application code (API, models, services, optimisation)
│   ├── data/                 # SQLite database and synthetic demo schemas
│   ├── tests/                # Pytest automated test suite
│   ├── requirements.txt      # Python dependencies
│   ├── pytest.ini            # Test configuration
│   └── README.md             # Backend documentation & walkthrough
├── frontend/                 # React + Vite + TypeScript frontend (Mandi Fieldbook UX)
│   ├── src/                  # Components, routes, design system, API client
│   ├── package.json          # Node dependencies
│   └── README.md             # Frontend documentation
└── docs/                     # Specifications and architectural design docs
    └── SajhaLoad_Frontend_Specs_and_IDE_Prompts.md
```

---

## Quick Start

### 1. Backend (FastAPI + OR-Tools)

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
python -m uvicorn app.main:app --reload --port 8000
```

The interactive OpenAPI docs are available at `http://localhost:8000/docs`.

Run tests:
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest
```

### 2. Frontend (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.
