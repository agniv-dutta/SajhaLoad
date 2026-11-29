# SajhaLoad -- Intelligent Rural Freight Aggregation & Optimisation

[![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-2.x-D71F00?logo=sqlalchemy&logoColor=white)](https://www.sqlalchemy.org/)
[![OR--Tools](https://img.shields.io/badge/Google_OR--Tools-9.15-4285F4?logo=google&logoColor=white)](https://developers.google.com/optimization)
[![Groq](https://img.shields.io/badge/Groq-Llama-F55036?logo=groq&logoColor=white)](https://groq.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![SQLite](https://img.shields.io/badge/SQLite-local-003B57?logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-ready-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)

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
    └── SajhaLoad_Landing_Page_and_FullStack_Integration_Prompts.md
    └── SajhaLoad_Backend_IDE_Prompt_Pack.md (archived)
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
Health check: `http://localhost:8000/api/v1/health`
OpenAPI JSON: `http://localhost:8000/openapi.json`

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
