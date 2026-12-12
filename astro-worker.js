/* astro-worker.js — Web Worker wrapper around astro.js (same directory).
   Usage from the page:
     const w = new Worker('astro-worker.js');
     w.onmessage = e => { const { id, type, ... } = e.data; ... };
     w.postMessage({ id: 1, type: 'positions', date: '2026-12-11T00:00:00Z' });
     w.postMessage({ id: 2, type: 'positions', from, to, stepDays: 1 });
     w.postMessage({ id: 3, type: 'calendar', from, to, orb: 1.0 });
   Replies echo the request id. Dates may be ISO strings or epoch ms.
   Errors reply as { id, type: 'error', error: '...' }.
   'positions' -> { id, type:'positions', date, positions:{Body:{lon,lat,
                     declination,retrograde}}, moonPhase:{elong,illum} }
                  or, with from/to, { ..., series:[{date, positions}, ...] }
   'calendar'  -> { id, type:'calendar', from, to, events:[...] } with
                  aspect / station / moon-quarter events at daily
                  granularity (same detection rule as app.js astroEvents).
   All longitudes are geocentric ecliptic, degrees 0..360, tropical. */
'use strict';
if (typeof importScripts === 'function') importScripts('astro.js');

var ASTRO_WORKER_MAX_DAYS = 3662;   // ~10 years per calendar request
var ASTRO_WORKER_MAX_POINTS = 5000; // positions series cap

function astroWorkerDate(v, name) {
  var t = (typeof v === 'number') ? v : Date.parse(v);
  if (!isFinite(t)) throw new Error('invalid ' + name + ' date: ' + v);
  return new Date(t);
}
function astroWorkerBodies(list) {
  var all = globalThis.ASTRO.BODIES;
  if (!list) return all.slice();
  var out = list.filter(function (b) { return all.indexOf(b) >= 0 || b === 'Node'; });
  if (!out.length) throw new Error('no valid bodies in: ' + list);
  return out;
}
function astroWorkerPositionsAt(date, bodies) {
  var A = globalThis.ASTRO, out = {};
  bodies.forEach(function (b) {
    var ll = A.geoLonLat(b, date);
    out[b] = { lon: ll.lon, lat: ll.lat,
               declination: A.declination(b, date),
               retrograde: A.isRetrograde(b, date) };
  });
  return out;
}
function astroWorkerPositions(msg) {
  var bodies = astroWorkerBodies(msg.bodies);
  if (msg.from !== undefined || msg.to !== undefined) {
    var from = astroWorkerDate(msg.from, 'from'), to = astroWorkerDate(msg.to, 'to');
    var step = (msg.stepDays > 0 ? msg.stepDays : 1) * 86400000;
    if (to < from) throw new Error('to is before from');
    var n = Math.floor((to - from) / step) + 1;
    if (n > ASTRO_WORKER_MAX_POINTS) throw new Error('positions series too large: ' + n + ' points (max ' + ASTRO_WORKER_MAX_POINTS + '); increase stepDays');
    var series = [];
    for (var k = 0; k < n; k++) {
      var d = new Date(from.getTime() + k * step);
      series.push({ date: d.toISOString(), positions: astroWorkerPositionsAt(d, bodies) });
    }
    return { type: 'positions', from: from.toISOString(), to: to.toISOString(), series: series };
  }
  var date = astroWorkerDate(msg.date !== undefined ? msg.date : Date.now(), 'date');
  return { type: 'positions', date: date.toISOString(),
           positions: astroWorkerPositionsAt(date, bodies),
           moonPhase: globalThis.ASTRO.moonPhase(date),
           accuracy: globalThis.ASTRO.ACCURACY };
}
function astroWorkerCalendar(msg) {
  var A = globalThis.ASTRO;
  var from = astroWorkerDate(msg.from, 'from'), to = astroWorkerDate(msg.to, 'to');
  var orb = (typeof msg.orb === 'number' && msg.orb > 0) ? msg.orb : 1.0;
  var bodies = astroWorkerBodies(msg.bodies);
  var days = Math.round((to - from) / 86400000);
  var STEP = 6 * 3600000; /* v55: 6h sampling, same as app.js astroEvents */
  if (days < 0) throw new Error('to is before from');
  if (days > ASTRO_WORKER_MAX_DAYS) throw new Error('calendar range too large: ' + days + ' days (max ' + ASTRO_WORKER_MAX_DAYS + ')');
  var events = [], prevRetro = {}, prevElong = null, prevSep = {};
  for (var k = 0; k <= days * 4; k++) {
    var d = new Date(from.getTime() + k * STEP), b, a;
    for (var i = 0; i < bodies.length; i++) {
      b = bodies[i];
      if (b === 'Sun' || b === 'Moon' || b === 'Node') continue;
      var r = A.isRetrograde(b, d);
      if (prevRetro[b] !== undefined && prevRetro[b] !== r)
        events.push({ date: d.toISOString(), kind: 'station', planet: b, retro: r });
      prevRetro[b] = r;
    }
    var ph = A.moonPhase(d);
    if (prevElong !== null) {
      var quarters = [0, 90, 180, 270];
      for (var q = 0; q < quarters.length; q++) {
        var qv = quarters[q];
        if ((prevElong < qv && ph.elong >= qv) || (qv === 0 && prevElong > 270 && ph.elong < 90)) {
          events.push({ date: d.toISOString(), kind: 'moon',
                        phase: qv === 0 ? 'new' : qv === 180 ? 'full' : 'quarter', quarter: qv });
          break;
        }
      }
    }
    prevElong = ph.elong;
    var lons = bodies.map(function (x) { return A.geoLongitude(x, d); });
    for (a = 0; a < bodies.length; a++) for (b = a + 1; b < bodies.length; b++) {
      var sep = A.aspectBetween(lons[a], lons[b]);
      for (var s = 0; s < A.ASPECTS.length; s++) {
        var asp = A.ASPECTS[s], key = bodies[a] + '-' + bodies[b] + ':' + asp.angle;
        var cur = Math.abs(sep - asp.angle);
        if (prevSep[key] !== undefined && cur > prevSep[key] && prevSep[key] <= orb &&
            !events.some(function (e) { /* v22 slow-planet dedupe window */
              var slow = { Jupiter:1, Saturn:1, Uranus:1, Neptune:1, Pluto:1 };
              var win = (slow[bodies[a]] && slow[bodies[b]]) ? 45 : (slow[bodies[a]] || slow[bodies[b]]) ? 21 : 3;
              return e.kind === 'aspect' && e.key === key && Math.abs(Date.parse(e.date) - d) < win * 86400000; })) {
          events.push({ date: new Date(d.getTime() - STEP).toISOString(), kind: 'aspect',
                        key: key, a: bodies[a], b: bodies[b], aspect: asp.name, angle: asp.angle, orb: prevSep[key] });
        }
        prevSep[key] = cur;
      }
    }
  }
  events.sort(function (x, y) { return x.date < y.date ? -1 : x.date > y.date ? 1 : 0; });
  return { type: 'calendar', from: from.toISOString(), to: to.toISOString(), orb: orb, events: events };
}
function astroWorkerHandle(msg) {
  if (!msg || typeof msg !== 'object') throw new Error('message must be an object');
  if (msg.type === 'positions') return astroWorkerPositions(msg);
  if (msg.type === 'calendar') return astroWorkerCalendar(msg);
  throw new Error('unknown type: ' + msg.type + " (expected 'positions' or 'calendar')");
}
/* Wire up only inside a real worker; in Node/page contexts the functions
   above stay available for tests without hijacking onmessage. */
if (typeof importScripts === 'function' && typeof self !== 'undefined' &&
    typeof self.postMessage === 'function') {
  self.onmessage = function (e) {
    var msg = e.data || {};
    try {
      var res = astroWorkerHandle(msg);
      res.id = msg.id;
      self.postMessage(res);
    } catch (err) {
      self.postMessage({ id: msg.id, type: 'error', error: String(err && err.message || err) });
    }
  };
}
