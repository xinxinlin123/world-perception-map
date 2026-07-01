"""
World Perception Map — Flask backend
====================================
Single-file API. Reads/writes events.json (run seed_events.py first to create it).

Endpoints
  POST /api/match            -> top-5 historical analogues for a probe event
  GET  /api/events           -> all events (filter: dimension, subtype, verified)
  POST /api/events           -> add an event
  PUT  /api/events/<id>      -> update an event (verification workflow)
  GET  /api/dimensions       -> the classification tree
  GET  /api/health           -> sanity check

NOTE: matched strategies are historical-analogue hypotheses, not trading advice.
"""
import json
import math
import os
import threading

from flask import Flask, jsonify, request

try:
    from flask_cors import CORS
    _HAS_CORS = True
except ImportError:  # graceful fallback if flask-cors isn't installed
    CORS = None
    _HAS_CORS = False

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_PATH = os.path.join(BASE_DIR, "events.json")
_lock = threading.Lock()  # guard the JSON file against concurrent writes

app = Flask(__name__)
if _HAS_CORS:
    CORS(app)  # allow the Vite dev server (and others) to call us
else:
    @app.after_request
    def _cors(resp):  # minimal fallback so the dev frontend can still reach us
        resp.headers["Access-Control-Allow-Origin"] = "*"
        resp.headers["Access-Control-Allow-Headers"] = "Content-Type"
        resp.headers["Access-Control-Allow-Methods"] = "GET,POST,PUT,OPTIONS"
        return resp


# --------------------------------------------------------------------------- #
# Storage helpers
# --------------------------------------------------------------------------- #
def load_db():
    with open(DATA_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def save_db(db):
    tmp = DATA_PATH + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(db, f, indent=2, ensure_ascii=False)
    os.replace(tmp, DATA_PATH)  # atomic replace


def next_event_id(events):
    nums = []
    for e in events:
        try:
            nums.append(int(str(e.get("id", "")).split("-")[-1]))
        except (ValueError, IndexError):
            pass
    return f"EVT-{(max(nums) + 1 if nums else 1):03d}"


# --------------------------------------------------------------------------- #
# Geometry + similarity (Part 5 logic, implemented exactly)
# --------------------------------------------------------------------------- #
def haversine_distance(a, b):
    """Great-circle distance in km between {lat,lng} dicts."""
    if not a or not b:
        return float("inf")
    R = 6371.0
    lat1, lon1 = math.radians(a["lat"]), math.radians(a["lng"])
    lat2, lon2 = math.radians(b["lat"]), math.radians(b["lng"])
    dlat, dlon = lat2 - lat1, lon2 - lon1
    h = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
    return 2 * R * math.asin(min(1.0, math.sqrt(h)))


def calculate_similarity(new_event, historical_event):
    """
    Returns (score, breakdown). Mirrors the Part-5 spec:
      pattern 40 | subtype 30 | dimension 10 | location <=20 | verified x1.1 | cap 100
    """
    score = 0
    b = {"pattern": 0, "subtype": 0, "dimension": 0, "location": 0, "verified_boost": 0}

    if new_event.get("pattern") and new_event["pattern"] == historical_event.get("pattern"):
        score += 40
        b["pattern"] = 40
    if new_event.get("subtype") and new_event["subtype"] == historical_event.get("subtype"):
        score += 30
        b["subtype"] = 30
    if new_event.get("dimension") and new_event["dimension"] == historical_event.get("dimension"):
        score += 10
        b["dimension"] = 10

    dist = haversine_distance(new_event.get("coordinates"), historical_event.get("coordinates"))
    if dist < 100:
        loc = 20
    elif dist < 500:
        loc = 15
    elif dist < 1000:
        loc = 10
    elif dist < 3000:
        loc = 5
    else:
        loc = 0
    score += loc
    b["location"] = loc
    b["distance_km"] = None if math.isinf(dist) else round(dist, 1)

    if historical_event.get("verified", False):
        boosted = score * 1.1
        b["verified_boost"] = round(boosted - score, 1)
        score = boosted

    final = min(round(score, 1), 100)
    b["raw_total"] = final
    return final, b


# --------------------------------------------------------------------------- #
# Routes
# --------------------------------------------------------------------------- #
@app.get("/api/health")
def health():
    db = load_db()
    return jsonify({"ok": True, "events": len(db["events"])})


@app.get("/api/dimensions")
def dimensions():
    return jsonify(load_db()["dimensions"])


@app.get("/api/events")
def get_events():
    db = load_db()
    events = db["events"]
    dim = request.args.get("dimension")
    sub = request.args.get("subtype")
    ver = request.args.get("verified")  # "true" / "false"

    if dim:
        events = [e for e in events if e.get("dimension") == dim]
    if sub:
        events = [e for e in events if e.get("subtype") == sub]
    if ver is not None:
        want = ver.lower() == "true"
        events = [e for e in events if bool(e.get("verified", False)) == want]

    return jsonify({"count": len(events), "events": events})


@app.post("/api/match")
def match():
    """Body: {coordinates|lat/lng, dimension, subtype, pattern, description}."""
    payload = request.get_json(force=True, silent=True) or {}

    coords = payload.get("coordinates")
    if not coords and payload.get("lat") is not None and payload.get("lng") is not None:
        coords = {"lat": float(payload["lat"]), "lng": float(payload["lng"])}

    probe = {
        "coordinates": coords,
        "dimension": payload.get("dimension"),
        "subtype": payload.get("subtype"),
        "pattern": payload.get("pattern"),
        "description": payload.get("description", ""),
    }

    db = load_db()
    scored = []
    for hist in db["events"]:
        s, breakdown = calculate_similarity(probe, hist)
        scored.append({
            "event": hist,
            "similarity": s,
            "breakdown": breakdown,
        })

    # Sort by score desc; verified events tie-break to the top.
    scored.sort(key=lambda x: (x["similarity"], x["event"].get("verified", False)), reverse=True)
    top5 = scored[:5]

    confidence = round(sum(m["similarity"] for m in top5) / len(top5), 1) if top5 else 0
    return jsonify({
        "probe": probe,
        "overall_confidence": confidence,
        "matches": top5,
        "disclaimer": "Matched strategies are historical analogues, not trading advice. "
                      "Unverified impacts are recalled/estimated — verify before acting.",
    })


@app.post("/api/events")
def add_event():
    new = request.get_json(force=True, silent=True) or {}
    with _lock:
        db = load_db()
        new.setdefault("id", next_event_id(db["events"]))
        new.setdefault("verified", False)
        new.setdefault("confidence", "user_added")
        db["events"].append(new)
        db["meta"]["total"] = len(db["events"])
        save_db(db)
    return jsonify(new), 201


@app.put("/api/events/<event_id>")
def update_event(event_id):
    patch = request.get_json(force=True, silent=True) or {}
    with _lock:
        db = load_db()
        for e in db["events"]:
            if e.get("id") == event_id:
                # whitelist of editable fields (verification workflow)
                for k in ("financial_impact", "strategy", "verified", "confidence",
                          "signal_description", "duration_days", "physical_channel",
                          "shock_type", "data_source_notes"):
                    if k in patch:
                        e[k] = patch[k]
                save_db(db)
                return jsonify(e)
    return jsonify({"error": f"event {event_id} not found"}), 404


if __name__ == "__main__":
    if not os.path.exists(DATA_PATH):
        raise SystemExit("events.json missing — run `python seed_events.py` first.")
    app.run(host="0.0.0.0", port=5001, debug=True)
