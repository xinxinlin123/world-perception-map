import { useEffect, useRef } from 'react'
import L from 'leaflet'

// Build a small circle marker; gold solid = verified, amber dashed = unverified.
function markerFor(ev) {
  const verified = ev.verified
  return L.circleMarker([ev.coordinates.lat, ev.coordinates.lng], {
    radius: 5,
    color: verified ? '#f1c151' : '#c98a2b',
    weight: verified ? 1.5 : 1.5,
    dashArray: verified ? null : '3 3',
    fillColor: verified ? '#f1c151' : 'transparent',
    fillOpacity: verified ? 0.9 : 0,
  })
}

export default function WorldMap({ events, onPick, probe, matchIds }) {
  const elRef = useRef(null)
  const mapRef = useRef(null)
  const eventLayer = useRef(null)
  const probeLayer = useRef(null)

  // init once
  useEffect(() => {
    if (mapRef.current) return
    const map = L.map(elRef.current, {
      center: [25, 20],
      zoom: 2,
      worldCopyJump: true,
      minZoom: 2,
    })
// 暂时用空的瓦片层（不请求任何外部资源）
L.tileLayer('', {
    maxZoom: 19,
}).addTo(map)

// 在地图中央显示提示文字
L.popup({ className: 'map-placeholder' })
    .setLatLng([25, 20])
    .setContent(`
        <div style="text-align:center;padding:20px;background:#1a1a2e;color:#ffd700;border-radius:8px;">
            <h2>🌍 World Perception Map</h2>
            <p style="color:#fff;">地图服务加载中...</p>
            <p style="color:#888;font-size:12px;">地图瓦片加载失败，请检查网络连接</p>
        </div>
    `)
    .openOn(map)

map.on('click', (e) => onPick({ lat: +e.latlng.lat.toFixed(4), lng: +e.latlng.lng.toFixed(4) }))
eventLayer.current = L.layerGroup().addTo(map)
probeLayer.current = L.layerGroup().addTo(map)
mapRef.current = map
// Leaflet sometimes needs a nudge after layout settles
setTimeout(() => map.invalidateSize(), 200)

    map.on('click', (e) => onPick({ lat: +e.latlng.lat.toFixed(4), lng: +e.latlng.lng.toFixed(4) }))
    eventLayer.current = L.layerGroup().addTo(map)
    probeLayer.current = L.layerGroup().addTo(map)
    mapRef.current = map
    // Leaflet sometimes needs a nudge after layout settles
    setTimeout(() => map.invalidateSize(), 200)
  }, [onPick])

  // redraw historical events
  useEffect(() => {
    const layer = eventLayer.current
    if (!layer) return
    layer.clearLayers()
    const ids = new Set(matchIds || [])
    events.forEach((ev) => {
      if (!ev.coordinates) return
      const m = markerFor(ev)
      if (ids.has(ev.id)) {
        m.setStyle({ radius: 8, weight: 2.5, color: '#f1c151' })
      }
      m.bindPopup(
        `<b>${ev.event}</b> (${ev.year})<br/>` +
        `<span style="font-family:monospace;font-size:11px">${ev.dimension} · ${ev.subtype} · ${ev.pattern}</span><br/>` +
        `<span style="font-family:monospace;font-size:11px;color:${ev.verified ? '#b8902f' : '#c98a2b'}">` +
        `${ev.verified ? 'VERIFIED' : 'UNVERIFIED · ' + (ev.confidence || 'estimated')}</span>`
      )
      layer.addLayer(m)
    })
  }, [events, matchIds])

  // draw the probe location
  useEffect(() => {
    const layer = probeLayer.current
    if (!layer) return
    layer.clearLayers()
    if (probe) {
      L.marker([probe.lat, probe.lng]).addTo(layer)
      mapRef.current.panTo([probe.lat, probe.lng])
    }
  }, [probe])

  return (
    <div className="map-wrap">
      <div id="map" ref={elRef} />
      <div className="map-hint">click anywhere on the map to log an anomaly →</div>
      <div className="legend">
        <div className="row"><span className="dot v" /> verified event</div>
        <div className="row"><span className="dot u" /> unverified (AI estimate)</div>
      </div>
    </div>
  )
}
