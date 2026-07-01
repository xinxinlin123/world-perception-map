# World Perception Map

An anomaly → historical-analogue engine. Click a point on a world map, classify the
signal you're seeing (dimension → subtype → pattern), and the backend ranks the most
similar historical events from a 55-event ledger, each with its (recalled or estimated)
financial impact and a hypothesised trading strategy.

> **Read this first — what the data actually is.**
> The 50 generated events are **real historical events**, but their financial-impact
> numbers are *recalled from memory or inferred*, not pulled from a market data feed.
> They are marked `verified: false` and are meant as **research leads to verify**, not
> as data and not as trading advice. Only 5 events (the ones you supplied) are
> `verified: true`. The matched "strategies" are historical analogues, not
> recommendations. Verify every figure against a primary source before it informs any
> decision. The verification guide at the bottom tells you which figures are firmer and
> which need work first.

---

## Stack

- **Backend** — Python / Flask, JSON-file storage (`backend/events.json`), CORS enabled.
- **Frontend** — React 18 + Vite, Leaflet (no API key, CartoDB dark tiles), Recharts.
- **Matching** — exact pattern 40 · subtype 30 · dimension 10 · location ≤20
  (haversine) · verified events ×1.1, capped at 100 — exactly the Part-5 spec.

---

## Setup

You need **Python 3.10+** and **Node 18+**. Two terminals.

### 1. Backend (terminal A)

```bash
cd backend
python -m venv .venv && source .venv/bin/activate      # optional but recommended
pip install -r requirements.txt
python seed_events.py     # (re)generates events.json from the source-of-truth seed
python app.py             # serves the API on http://localhost:5001
```

`seed_events.py` is the single source of truth for the data and the taxonomy. It
rewrites `events.json` and runs an integrity check that every event fits the
classification tree. You only need to re-run it if you want to reset the ledger;
`events.json` is already generated and committed.

Sanity check the API:

```bash
curl http://localhost:5001/api/health
```

### 2. Frontend (terminal B)

```bash
cd frontend
npm install
npm run dev               # opens http://localhost:5173
```

The frontend talks to `http://localhost:5001/api` by default. To point it elsewhere,
set `VITE_API_BASE` (e.g. `VITE_API_BASE=http://localhost:8000/api npm run dev`).

---

## Using it

- **Live Map** — click anywhere on the map. A modal opens at those coordinates; pick a
  dimension, then subtype, then pattern (the dropdowns cascade from the real taxonomy),
  optionally add a description, and run the match. The right rail shows an overall
  confidence score, a similarity bar chart, and the top-5 analogue cards. Verified
  matches get a **gold** badge; generated ones get a dashed amber **PENDING
  VERIFICATION** badge, and their impact text is rendered in amber to keep "unverified"
  visually unmistakable.
- **Event Management** — the admin tab. Filter the full 55-event ledger by dimension /
  subtype / status, edit any event's impact + strategy inline, and tick **Mark as
  verified** once you've confirmed real figures (this promotes the record to gold via
  `PUT /api/events/<id>`). Add brand-new events with the form; they're stored as
  pending verification.

### Why the bar chart shows *similarity*, not impact magnitude

The impact fields are free-text and unverified, so plotting their magnitudes would
invent precision the data doesn't have. The chart shows the one clean, comparable
number — match similarity — and the (unverified) impact text stays in the cards.

---

## API

| Method | Route | Purpose |
|---|---|---|
| GET  | `/api/health` | liveness + event count |
| GET  | `/api/dimensions` | the classification tree |
| GET  | `/api/events` | all events; filters `?dimension=&subtype=&verified=` |
| POST | `/api/match` | body `{coordinates|lat/lng, dimension, subtype, pattern, description}` → top-5 + breakdown |
| POST | `/api/events` | add an event (defaults to `verified: false`) |
| PUT  | `/api/events/<id>` | update editable fields; the verification workflow |

---

## A note on the taxonomy

Your verified Gulf-War record is tagged `Military Aviation / airspace_empty`, but the
spec's tree only listed `airspace_empty` under `Civil Aviation`. Rather than re-tag your
verified record, the tree was **extended** so `Military Aviation` also allows
`airspace_empty`. One generated event (EVT-047, Tōhoku) is flagged as an edge case: it's
a natural quake, but `Seismic Events` only offers `man_made_waves` — you may want to add
a `natural_quake` pattern.

---

## Verification guide (the 50 generated events)

Every generated event carries a `confidence` tag and `data_source_notes`. Two tiers:

### RECALLED (20) — firmer; anchor figures recalled from memory, direction reliable

| ID | Event | Class | Verify |
|---|---|---|---|
| EVT-006 | 9/11 — US airspace grounded (2001) | Air / airspace_empty | Direction solid; check exact % vs CRSP/Bloomberg archives. |
| EVT-007 | Eyjafjallajökull grounds Europe (2010) | Air / collective_detour | $1.7B is an IATA estimate — confirm and date the equity moves. |
| EVT-008 | COVID-19 fleet grounding (2020) | Air / overnight_parking_surge | Negative WTI print confirmed; verify airline drawdown ranges. |
| EVT-009 | Iran downs US RQ-4 drone (2019) | Air / signal_disappear | Confirm the single-day WTI move and gold reaction. |
| EVT-010 | Abqaiq–Khurais attack on Aramco (2019) | Air / swarm_appear | Spike well documented; verify exact closes. |
| EVT-016 | Houthi Red Sea attacks (2024) | Water / sudden_diversion | Rate direction solid; pin exact Drewry/Freightos figures. |
| EVT-017 | LA/Long Beach congestion (2021) | Water / port_queue_surge | Verify peak anchored count and FEU rate (Marine Exchange/Drewry). |
| EVT-020 | Black Sea grain blockade (2022) | Water / exercise_zone_expand | Wheat spike documented; confirm exact peak. |
| EVT-024 | 2020 floating-storage surge (2020) | Water / anchoring_surge | VLCC rate spike documented; confirm storage volume. |
| EVT-026 | Texas Winter Storm Uri (2021) | Land / nightlight_off | Price cap and bankruptcies confirmed; verify loss totals. |
| EVT-027 | Libya civil-war oil shutdowns (2011) | Land / flare_out | Output loss documented; confirm the Brent path. |
| EVT-033 | California electricity crisis (2001) | Land / nightlight_off | PG&E/Enron timeline confirmed; verify wholesale multiples. |
| EVT-034 | Coalition buildup in Kuwait (2003) | Land / vehicle_equipment_surge | "Sell-the-news" pattern known; confirm exact dates. |
| EVT-036 | CrowdStrike IT outage (2024) | Comms / blackout | $5.4B is a Parametrix-type estimate; verify CRWD drawdown. |
| EVT-042 | 2010 Flash Crash (2010) | Comms / delay_spike | Magnitude documented; confirm exact intraday low. |
| EVT-043 | Knight Capital glitch (2012) | Comms / delay_spike | $440M and ~75% drop are well documented. |
| EVT-044 | Meta global outage (2021) | Comms / blackout | The ~-5% day coincided with whistleblower news; isolate the outage effect. |
| EVT-046 | North Korea 6th nuclear test (2017) | Env / man_made_waves | Verify the exact KOSPI move the next session. |
| EVT-047 | Tōhoku quake & tsunami (2011) | Env / man_made_waves | EDGE CASE: natural quake under a man-made pattern; figures documented. |
| EVT-049 | PG&E Camp Fire (2018) | Env / new_fire_source | PCG collapse & bankruptcy confirmed; verify liability total. |

### ESTIMATED (30) — softer; largely inferred, verify before any use

| ID | Event | Class | Verify |
|---|---|---|---|
| EVT-011 | China balloon over US (2023) | Air / drift_into_sensitive_area | Low conviction on any clean signal — verify or drop. |
| EVT-012 | Turkey downs Russian Su-24 (2015) | Air / transponder_off | Qualitative; quantify lira/THY/tourism before trusting. |
| EVT-013 | NATO AWACS surge (2022) | Air / awacs_patrol | Defense rally driven by the invasion, not the patrols per se. |
| EVT-014 | Cosmos-1408 ASAT debris (2021) | Air / orbit_change | No meaningful tradable signal — thematic only. |
| EVT-015 | KAL 007 shot down (1983) | Air / airspace_empty | 1983 data sparse; low conviction. |
| EVT-018 | Somali piracy peak (2010) | Water / detour_cape | $7B is an NGO estimate; verify insurance specifics. |
| EVT-019 | Iran seizes Stena Impero (2019) | Water / ais_off | Quantify the Brent move on the seizure date. |
| EVT-021 | US West Coast port lockout (2002) | Water / port_queue_surge | $1B/day is a cited contemporary figure — verify. |
| EVT-022 | Kerch Strait incident (2018) | Water / radio_silence | Low conviction; quantify RTS/ruble around 11/2018. |
| EVT-023 | Venezuela dark-fleet AIS-off (2020) | Water / ais_off | Diffuse, ongoing — no clean event-window trade. |
| EVT-025 | Gulf of Oman tanker attacks (2019) | Water / anchoring_surge | Quantify the Brent reaction on each attack date. |
| EVT-028 | Russian rail buildup (2021) | Land / military_train_surge | Leading-indicator case, not a same-day market event. |
| EVT-029 | Shanghai lockdown (2022) | Land / nightlight_off | Qualitative; attribute specific guidance cuts first. |
| EVT-030 | Venezuela blackout (2019) | Land / nightlight_off | Marginal, hard to isolate — verify export data. |
| EVT-031 | Zaporizhzhia plant seized (2022) | Land / unexpected_shutdown | Uranium had many 2022-24 drivers; don't over-attribute. |
| EVT-032 | Niger Delta pipeline attacks (2016) | Land / flare_out | Verify the 2016 output trough and price contribution. |
| EVT-035 | Yongbyon restart signals (2013) | Land / unexpected_shutdown | Weak, episodic signal; low conviction. |
| EVT-037 | Egypt internet shutdown (2011) | Comms / blackout | $90M is an OECD estimate; verify EGX move and dates. |
| EVT-038 | Russian GPS jamming, Baltic (2024) | Comms / jamming_surge | No clean market signal; thematic only. |
| EVT-039 | Tonga cable severed (2022) | Comms / traffic_zero | No broad tradable signal — fragility case study. |
| EVT-040 | Red Sea/Med subsea cable cuts (2024) | Comms / traffic_zero | Verify which cables and the % traffic figure. |
| EVT-041 | Taiwan Matsu cables cut (2023) | Comms / traffic_zero | Narrative value only; no clean trade. |
| EVT-045 | Iran internet blackout (2019) | Comms / blackout | $1.5B is an advocacy-group estimate; verify. |
| EVT-048 | Hunga Tonga eruption (2022) | Env / gas_surge | No broad market signal expected. |
| EVT-050 | Australian Black Summer fires (2020) | Env / new_fire_source | A$100B is broad; verify insurance claim totals. |
| EVT-051 | Rhine low-water disruption (2022) | Env / river_level_drop | Direction solid; quantify company-level impact first. |
| EVT-052 | Panama Canal drought (2023) | Env / river_level_drop | Transit cuts confirmed; verify fee/rate specifics. |
| EVT-053 | Tianjin port explosions (2015) | Env / new_fire_source | $9B reinsurance estimate; isolate from 2015 crash noise. |
| EVT-054 | Beirut port explosion (2020) | Env / man_made_waves | $15B governor estimate; minimal global signal. |
| EVT-055 | Kakhovka Dam destruction (2023) | Env / river_level_drop | Diffuse effect on global ags; low conviction on magnitude. |

The 5 verified events (EVT-001…005) you supplied are kept as-is with `verified: true`.
