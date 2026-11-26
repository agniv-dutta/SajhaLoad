# SajhaLoad Frontend -- Mandi Fieldbook

> **Tech4Bharat Hackathon PS 5.3**  
> Rural Freight Aggregation & Optimisation

The frontend is a dedicated operational field tool for India's agricultural supply chain, designed under the **"Mandi Fieldbook"** creative direction with the **Mandi Monsoon** color palette.

---

## Tech Stack

- **Framework**: React 19 + Vite + TypeScript
- **Styling**: Mandi Monsoon CSS design tokens (`tokens.css`, `typography.css`, `global.css`)
- **Navigation**: React Router v7 (`createBrowserRouter`)
- **Server State**: TanStack Query v5
- **Maps**: React Leaflet + Leaflet (OpenStreetMap tiles with custom produce route markers)
- **Charts**: Recharts (for solver baseline comparisons)
- **Icons**: Lucide React
- **Validation**: React Hook Form + Zod
- **Testing**: Vitest + React Testing Library

---

## Mandi Monsoon Palette

| Token | Hex | Usage |
|---|---|---|
| **Jamun Ink** | `#30243B` | Main text, dark navigation rail, strong contrast surfaces |
| **Turmeric** | `#F3BE43` | Primary action buttons, active highlights, key selections |
| **Guava** | `#E66B55` | Operational alerts, disruptions, high-priority states |
| **Leaf** | `#356B4D` | Success, confirmed dispatches, available fleet |
| **Rice Paper** | `#F7F1E5` | Main canvas background |
| **Chalk** | `#FFFCF5` | Cards and ledger surfaces |
| **Monsoon Blue** | `#A9C9D2` | Secondary chart series & water features |
| **Brinjal** | `#655274` | Secondary accents |
| **Ink Muted** | `#746B78` | Secondary labels & metadata |
| **Line** | `#DDD4C6` | Borders, ledger perforations, and dividers |

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Default API Base URL:
```text
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

### 3. Run Development Server
```bash
npm run dev
```
Navigate to `http://localhost:5173`.

### 4. Run Tests & Type Checks
```bash
npm run test
npm run build
```

---

## Route Overview

- `/` & `/overview`: **Field Overview** -- Consolidated regional load metrics, produce map, action items
- `/welcome`: **Product Welcome** -- Value proposition, atlas diagram, and role-based discovery
- `/shipments`: **Shipment Board** -- List, filters, inspection drawer, and guided 4-step creation wizard
- `/vehicles`: **Fleet Desk** -- Fleet list, payload capacity meters, operating cost audit, and availability toggle
- `/optimise`: **Optimise Loads** -- OR-Tools solver execution, 3-way baseline comparison (SajhaLoad vs Greedy vs Independent), and proposed trip cards
- `/trips`: **Trips & Dispatches** -- Dispatch board, route stop evolution, cost allocation per farmer, approval & cancellation recovery simulation
- `/return-loads`: **Return Loads** -- Backhaul candidate discovery to eliminate empty deadhead runs
- `/assistant`: **Sajha Field Assistant** -- Natural language operational assistant with structured draft extraction
- `/demo-data`: **Demo & Data Control Room** -- Synthetic dataset generator, reproducibility seed configuration, and database reset
- `/design-system`: **Design System Showcase** -- Interactive visual catalog of Mandi Monsoon tokens and components
