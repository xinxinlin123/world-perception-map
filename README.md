# 🌍 World Perception Map

A financial decision support system that detects global anomalies across 5 dimensions
(Air, Water, Land, Communication, Environment), matches them against a database of
55 historical events, and surfaces the historical financial impact and trading playbook.

## Quick start

Requires **Python 3.9+** and **Node.js 16+**.

### Step 1 — Backend (terminal 1)

```bash
cd backend
pip install flask flask-cors
python app.py
```

The API starts at **http://localhost:5000**. Sanity check: open
http://localhost:5000/api/health — you should see `"events_loaded": 55`.

### Step 2 — Frontend (terminal 2)

```bash
cd frontend
npm install
npm start
```

The app opens at **http://localhost:3000**. The React dev server proxies all
`/api/*` calls to the Flask backend on port 5000 (configured via the `"proxy"`
field in `frontend/package.json`), so no CORS issues in development.

## How to use it

1. **Click anywhere on the world map** to mark an anomaly location.
2. In the modal, classify it: **Dimension → Subtype → Pattern** (cascading dropdowns
   driven by the classification tree from the API).
3. Click **Match against history**. The backend scores all 55 events:
   - exact pattern match: +40
   - same subtype: +30
   - same dimension: +10
   - geographic proximity (haversine): up to +20
   - verified events get a ×1.1 boost (capped at 100)
4. The dashboard shows the **financial alert**, a **similarity chart**, and the top 5
   matched events with their financial impact, physical channel, shock type, and
   strategy playbook. Verified events carry a green **Verified** badge; the rest show
   **Pending**. Matched events also appear as markers on the map.
5. **Admin Panel** (top-right button): filter events, flip verified/pending status,
   and add new events. Changes persist to `backend/events.json`.

## API reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check + event count |
| GET | `/api/dimensions` | Full 5-dimension classification tree |
| GET | `/api/events` | All events; filters: `?dimension=&subtype=&verified=true` |
| POST | `/api/events` | Add a new event |
| PUT | `/api/events/<id>` | Update an event (e.g. `{"verified": true}`) |
| POST | `/api/match` | Match an anomaly: `{dimension, subtype, pattern, location:{lat,lng}, description}` |

## Data

- **5 verified events** (PS752, Suez/Ever Given, MH17, Gulf War, Fukushima) — as
  provided, `"verified": true`.
- **50 generated events** (10 per dimension) — real historical events with
  approximate financial impact figures from general knowledge, marked
  `"verified": false` until reviewed in the Admin Panel.
- Source of truth: `backend/events.json` (a copy ships at
  `frontend/src/data/events.json`). Admin edits write back to the backend file.

## Project structure

```
world-perception-map/
├── backend/
│   ├── app.py               # Flask API: matching engine + CRUD
│   └── events.json          # 55-event database (persisted)
├── frontend/
│   ├── package.json         # includes "proxy": "http://localhost:5000"
│   ├── public/index.html
│   └── src/
│       ├── index.js / index.css
│       ├── App.js / App.css # dark command-center theme
│       ├── components/
│       │   ├── Map.js             # Leaflet map, click-to-report, match markers
│       │   ├── Dashboard.js       # alert + matched events
│       │   ├── AlertCard.js       # confidence-graded financial alert
│       │   ├── ChartComponent.js  # similarity bar chart (pure CSS)
│       │   ├── EventModal.js      # cascading classification selectors
│       │   └── AdminPanel.js      # verify/unverify + add events
│       └── data/events.json
└── README.md
```

## Notes

- One spec fix: the verified Gulf War event is `Military Aviation / airspace_empty`,
  so `airspace_empty` was added to Military Aviation in the classification tree.
- Historical impact figures on generated events are approximations for analog
  matching — verify before use. Nothing here is investment advice.
