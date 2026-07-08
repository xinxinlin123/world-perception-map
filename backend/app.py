"""
World Perception Map - Backend API
Global anomaly detection -> historical event matching -> financial impact analysis
"""
from flask import Flask, request, jsonify
from flask_cors import CORS
import json
import math
import os
import uuid
from datetime import datetime

app = Flask(__name__)
CORS(app, origins=["http://localhost:3000", "http://localhost:5000"])

# ---------------------------------------------------------------------------
# Data loading
# ---------------------------------------------------------------------------
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
# Single source of truth: events.json shipped with the frontend.
# The backend writes back to the same file so admin edits persist.
EVENTS_FILE_CANDIDATES = [
    os.path.join(BASE_DIR, "events.json"),
    os.path.join(BASE_DIR, "..", "frontend", "src", "data", "events.json"),
]


def _events_path():
    for p in EVENTS_FILE_CANDIDATES:
        if os.path.exists(p):
            return p
    # default write location if nothing exists yet
    return EVENTS_FILE_CANDIDATES[0]


def load_events():
    path = _events_path()
    try:
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
        return data.get("events", [])
    except (FileNotFoundError, json.JSONDecodeError):
        return []


def save_events(events):
    path = _events_path()
    with open(path, "w", encoding="utf-8") as f:
        json.dump({"events": events}, f, indent=2, ensure_ascii=False)


# ---------------------------------------------------------------------------
# Classification tree (5 dimensions)
# ---------------------------------------------------------------------------
DIMENSIONS = {
    "Air": {
        "Civil Aviation": ["collective_detour", "airspace_empty", "overnight_parking_surge"],
        "Military Aviation": ["transponder_off", "awacs_patrol", "airspace_empty"],
        "UAV/Drones": ["signal_disappear", "swarm_appear"],
        "Satellites": ["orbit_change", "overflight_frequency_surge"],
        "High-altitude Balloons": ["drift_into_sensitive_area"],
    },
    "Water": {
        "Oil Tankers": ["ais_off", "anchoring_surge", "detour_cape"],
        "Container Ships": ["port_queue_surge", "sudden_diversion"],
        "Naval Vessels": ["radio_silence", "exercise_zone_expand"],
        "Submarines": ["signal_disappear", "non_region_appearance"],
        "Fishing Vessels": ["area_empty", "night_operation_abnormal"],
    },
    "Land": {
        "Factories": ["nightlight_off", "heat_spike"],
        "Nuclear Power Plants": ["power_drop", "unexpected_shutdown"],
        "Oil Fields": ["flare_out", "flare_surge"],
        "Railways": ["route_stop", "military_train_surge"],
        "Borders": ["population_zero", "population_gathering"],
        "Military Bases": ["hangar_close", "vehicle_equipment_surge"],
    },
    "Communication": {
        "Internet": ["blackout"],
        "GPS": ["jamming_surge", "spoofing_surge"],
        "Submarine Cables": ["traffic_zero"],
        "Emergency Broadcast Systems": ["test_surge"],
        "Financial Data Feeds": ["delay_spike"],
    },
    "Environment": {
        "Wildfires/Industrial Fires": ["new_fire_source"],
        "Seismic Events": ["man_made_waves", "natural_earthquake"],
        "Water Levels": ["river_level_drop"],
        "Volcanic Activity": ["gas_surge", "deformation"],
        "Air Quality": ["sudden_change"],
    },
}


# ---------------------------------------------------------------------------
# Matching engine
# ---------------------------------------------------------------------------
def haversine(lat1, lng1, lat2, lng2):
    """Calculate distance between two points in km."""
    R = 6371
    lat1, lng1, lat2, lng2 = map(math.radians, [lat1, lng1, lat2, lng2])
    dlat = lat2 - lat1
    dlng = lng2 - lng1
    a = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlng / 2) ** 2
    c = 2 * math.asin(math.sqrt(a))
    return R * c


def calculate_similarity(new_event, historical_event):
    """Calculate similarity score (0-100) between new anomaly and a historical event."""
    score = 0

    # Exact pattern match: 40 points
    if new_event.get("pattern") == historical_event.get("pattern"):
        score += 40

    # Same subtype: 30 points
    if new_event.get("subtype") == historical_event.get("subtype"):
        score += 30

    # Same dimension: 10 points
    if new_event.get("dimension") == historical_event.get("dimension"):
        score += 10

    # Location proximity: 20 points max
    new_coords = new_event.get("coordinates") or {}
    hist_coords = historical_event.get("coordinates") or {}
    if new_coords and hist_coords:
        distance = haversine(
            new_coords.get("lat", 0), new_coords.get("lng", 0),
            hist_coords.get("lat", 0), hist_coords.get("lng", 0),
        )
        if distance < 100:
            score += 20
        elif distance < 500:
            score += 15
        elif distance < 1000:
            score += 10
        elif distance < 3000:
            score += 5

    # Boost verified events
    if historical_event.get("verified", False):
        score *= 1.1

    return round(min(score, 100), 1)


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@app.route("/api/health", methods=["GET"])
def health_check():
    return jsonify({
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "events_loaded": len(load_events()),
    })


@app.route("/api/dimensions", methods=["GET"])
def get_dimensions():
    """Return the full classification tree."""
    return jsonify({"dimensions": DIMENSIONS})


@app.route("/api/events", methods=["GET"])
def get_events():
    """Return all events with optional filters: ?dimension=&subtype=&verified=true/false"""
    events = load_events()

    dimension = request.args.get("dimension")
    subtype = request.args.get("subtype")
    verified = request.args.get("verified")

    if dimension:
        events = [e for e in events if e.get("dimension") == dimension]
    if subtype:
        events = [e for e in events if e.get("subtype") == subtype]
    if verified is not None:
        want = verified.lower() == "true"
        events = [e for e in events if bool(e.get("verified", False)) == want]

    return jsonify({"events": events, "total": len(events)})


@app.route("/api/events/<event_id>", methods=["PUT"])
def update_event(event_id):
    """Update an event (e.g. mark as verified from the admin panel)."""
    data = request.json or {}
    events = load_events()

    for e in events:
        if e.get("id") == event_id:
            # Only allow known fields to be updated
            for field in ["event", "year", "country", "dimension", "subtype",
                          "pattern", "financial_impact", "duration_days",
                          "physical_channel", "shock_type", "strategy",
                          "verified", "coordinates"]:
                if field in data:
                    e[field] = data[field]
            save_events(events)
            return jsonify({"status": "updated", "event_id": event_id, "event": e})

    return jsonify({"error": f"Event {event_id} not found"}), 404


@app.route("/api/events", methods=["POST"])
def add_event():
    """Add a new event from the admin panel."""
    data = request.json or {}

    required = ["event", "year", "country", "dimension", "subtype", "pattern"]
    for field in required:
        if not data.get(field):
            return jsonify({"error": f"Missing required field: {field}"}), 400

    events = load_events()
    new_event = {
        "id": f"EVT-{uuid.uuid4().hex[:8].upper()}",
        "event": data["event"],
        "year": int(data["year"]),
        "country": data["country"],
        "dimension": data["dimension"],
        "subtype": data["subtype"],
        "pattern": data["pattern"],
        "financial_impact": data.get("financial_impact", ""),
        "duration_days": int(data.get("duration_days", 0) or 0),
        "physical_channel": data.get("physical_channel", ""),
        "shock_type": data.get("shock_type", ""),
        "strategy": data.get("strategy", ""),
        "verified": bool(data.get("verified", False)),
        "coordinates": data.get("coordinates", {"lat": 0, "lng": 0}),
    }
    events.append(new_event)
    save_events(events)
    return jsonify({"status": "added", "event": new_event}), 201


@app.route("/api/match", methods=["POST"])
def match_event():
    """Match a new anomaly to historical events and generate a financial alert."""
    data = request.json or {}

    required = ["dimension", "subtype", "pattern", "location"]
    for field in required:
        if field not in data:
            return jsonify({"error": f"Missing required field: {field}"}), 400

    new_event = {
        "dimension": data["dimension"],
        "subtype": data["subtype"],
        "pattern": data["pattern"],
        "coordinates": data.get("location", {}),
        "description": data.get("description", ""),
    }

    all_events = load_events()

    scored = []
    for e in all_events:
        sim = calculate_similarity(new_event, e)
        if sim > 0:
            item = dict(e)
            item["similarity"] = sim
            scored.append(item)

    matches = sorted(scored, key=lambda e: e["similarity"], reverse=True)[:5]

    alert = ""
    confidence = 0
    if matches:
        top = matches[0]
        alert = (
            f"Detected {data['pattern']} anomaly → Matching: {top['event']} "
            f"({top['year']}) → {top['financial_impact']}"
        )
        confidence = top.get("similarity", 70)

    return jsonify({
        "matched_events": matches,
        "alert": alert,
        "confidence": confidence,
        "query": new_event,
    })


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
