/* astro.js — Compact planetary position engine (Schlyter elements, equinox of date)
   Geocentric ecliptic longitudes (tropical). Includes Schlyter's perturbation
   terms for the Moon (mean-longitude arguments) and for Jupiter/Saturn/Uranus
   (heliocentric longitude, plus Saturn latitude); Neptune needs none (its main
   perturbation is already in its elements — Schlyter §10). Pluto uses
   Schlyter's Fourier fit and is labelled approximate (see ACCURACY below).
   Measured accuracy vs published ephemeris tables: dev/harness17_astro.js.
   Pure math, no DOM: loadable in a page, a Web Worker (astro-worker.js) or Node. */
'use strict';
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
function rev(x) { x = x % 360; return x < 0 ? x + 360 : x; }
function sind(x) { return Math.sin(x * D2R); }
function cosd(x) { return Math.cos(x * D2R); }
function atan2d(y, x) { return Math.atan2(y, x) * R2D; }
function dayNumber(date) { // days since 2000 Jan 0.0 (JD 2451543.5)
  return date.getTime() / 86400000 + 2440587.5 - 2451543.5;
}
/* Orbital elements as functions of d. Returns [N,i,w,a,e,M] in deg/AU. */
function elements(body, d) {
  switch (body) {
    case 'Sun': return [0, 0, 282.9404 + 4.70935e-5 * d, 1.000000, 0.016709 - 1.151e-9 * d, 356.0470 + 0.9856002585 * d];
    case 'Moon': return [125.1228 - 0.0529538083 * d, 5.1454, 318.0634 + 0.1643573223 * d, 60.2666, 0.054900, 115.3654 + 13.0649929509 * d];
    case 'Mercury': return [48.3313 + 3.24587e-5 * d, 7.0047 + 5.00e-8 * d, 29.1241 + 1.01444e-5 * d, 0.387098, 0.205635 + 5.59e-10 * d, 168.6562 + 4.0923344368 * d];
    case 'Venus': return [76.6799 + 2.46590e-5 * d, 3.3946 + 2.75e-8 * d, 54.8910 + 1.38374e-5 * d, 0.723330, 0.006773 - 1.302e-9 * d, 48.0052 + 1.6021302244 * d];
    case 'Mars': return [49.5574 + 2.11081e-5 * d, 1.8497 - 1.78e-8 * d, 286.5016 + 2.92961e-5 * d, 1.523688, 0.093405 + 2.516e-9 * d, 18.6021 + 0.5240207766 * d];
    case 'Jupiter': return [100.4542 + 2.76854e-5 * d, 1.3030 - 1.557e-7 * d, 273.8777 + 1.64505e-5 * d, 5.20256, 0.048498 + 4.469e-9 * d, 19.8950 + 0.0830853001 * d];
    case 'Saturn': return [113.6634 + 2.38980e-5 * d, 2.4886 - 1.081e-7 * d, 339.3939 + 2.97661e-5 * d, 9.55475, 0.055546 - 9.499e-9 * d, 316.9670 + 0.0334442282 * d];
    case 'Uranus': return [74.0005 + 1.3978e-5 * d, 0.7733 + 1.9e-8 * d, 96.6612 + 3.0565e-5 * d, 19.18171 - 1.55e-8 * d, 0.047318 + 7.45e-9 * d, 142.5905 + 0.011725806 * d];
    case 'Neptune': return [131.7806 + 3.0173e-5 * d, 1.7700 - 2.55e-7 * d, 272.8461 - 6.027e-6 * d, 30.05826 + 3.313e-8 * d, 0.008606 + 2.15e-9 * d, 260.2471 + 0.005995147 * d];
    case 'Pluto': { // JPL approximate elements converted to N,i,w,a,e,M
      const L = 238.92903833 + 0.003968789 * d, varpi = 224.06891629 - 0.00004018 * d, Om = 110.30393684 - 0.00004818 * d;
      return [Om, 17.14175, rev(varpi - Om), 39.482, 0.2488, rev(L - varpi)];
    }
  }
}
/* Schlyter §10 heliocentric perturbation corrections (degrees) for
   Jupiter/Saturn/Uranus. Mj/Ms/Mu = mean anomalies of Jupiter/Saturn/Uranus.
   Without these, Jupiter is off by up to ~0.35° and Saturn by up to ~0.9°
   (the 918-year "great Jupiter–Saturn term" dominates). */
function perturbation(body, d) {
  if (body !== 'Jupiter' && body !== 'Saturn' && body !== 'Uranus') return { lon: 0, lat: 0 };
  const Mj = rev(elements('Jupiter', d)[5]);
  const Ms = rev(elements('Saturn', d)[5]);
  if (body === 'Jupiter') return { lat: 0, lon:
      -0.332 * sind(2 * Mj - 5 * Ms - 67.6) - 0.056 * sind(2 * Mj - 2 * Ms + 21)
      + 0.042 * sind(3 * Mj - 5 * Ms + 21) - 0.036 * sind(Mj - 2 * Ms)
      + 0.022 * cosd(Mj - Ms) + 0.023 * sind(2 * Mj - 3 * Ms + 52)
      - 0.016 * sind(Mj - 5 * Ms - 69) };
  if (body === 'Saturn') return {
    lon: 0.812 * sind(2 * Mj - 5 * Ms - 67.6) - 0.229 * cosd(2 * Mj - 4 * Ms - 2)
      + 0.119 * sind(Mj - 2 * Ms - 3) + 0.046 * sind(2 * Mj - 6 * Ms - 69)
      + 0.014 * sind(Mj - 3 * Ms + 32),
    lat: -0.020 * cosd(2 * Mj - 4 * Ms - 2) + 0.018 * sind(2 * Mj - 6 * Ms - 49) };
  const Mu = rev(elements('Uranus', d)[5]);
  return { lat: 0, lon:
      0.040 * sind(Ms - 2 * Mu + 6) + 0.035 * sind(Ms - 3 * Mu + 33)
      - 0.015 * sind(Mj - Mu + 20) };
}
/* Schlyter §14: Pluto has no analytical theory; this Fourier fit to JPL
   numerical integrations (valid ca. 1800–2100) gives heliocentric lon/lat/r.
   Far better than Keplerian elements for Pluto (0.64° → ~0.02° measured),
   but still labelled approximate in ACCURACY. */
function plutoPos(d) {
  const S = 50.03 + 0.033459652 * d, P = 238.95 + 0.003968789 * d;
  const lon = rev(238.9508 + 0.00400703 * d
    - 19.799 * sind(P) + 19.848 * cosd(P) + 0.897 * sind(2 * P) - 4.956 * cosd(2 * P)
    + 0.610 * sind(3 * P) + 1.211 * cosd(3 * P) - 0.341 * sind(4 * P) - 0.190 * cosd(4 * P)
    + 0.128 * sind(5 * P) - 0.034 * cosd(5 * P) - 0.038 * sind(6 * P) + 0.031 * cosd(6 * P)
    + 0.020 * sind(S - P) - 0.010 * cosd(S - P));
  const lat = -3.9082
    - 5.453 * sind(P) - 14.975 * cosd(P) + 3.527 * sind(2 * P) + 1.673 * cosd(2 * P)
    - 1.051 * sind(3 * P) + 0.328 * cosd(3 * P) + 0.179 * sind(4 * P) - 0.292 * cosd(4 * P)
    + 0.019 * sind(5 * P) + 0.100 * cosd(5 * P) - 0.031 * sind(6 * P) - 0.026 * cosd(6 * P)
    + 0.011 * cosd(S - P);
  const r = 40.72 + 6.68 * sind(P) + 6.90 * cosd(P)
    - 1.18 * sind(2 * P) - 0.03 * cosd(2 * P) + 0.15 * sind(3 * P) - 0.14 * cosd(3 * P);
  return { xh: r * cosd(lon) * cosd(lat), yh: r * sind(lon) * cosd(lat),
           zh: r * sind(lat), lon, lat, r };
}
function solvePosition(body, d) {
  if (body === 'Pluto') return plutoPos(d);
  const [N, i, w, a, e, M] = elements(body, d);
  const Mrev = rev(M);
  // Eccentric anomaly (iterative)
  let E = Mrev + R2D * e * sind(Mrev) * (1 + e * cosd(Mrev));
  if (e > 0.05) {
    for (let k = 0; k < 8; k++) {
      E = E - (E - R2D * e * sind(E) - Mrev) / (1 - e * cosd(E));
    }
  }
  const xv = a * (cosd(E) - e), yv = a * (Math.sqrt(1 - e * e) * sind(E));
  const v = atan2d(yv, xv), r = Math.hypot(xv, yv);
  // Heliocentric ecliptic coords
  let xh = r * (cosd(N) * cosd(v + w) - sind(N) * sind(v + w) * cosd(i));
  let yh = r * (sind(N) * cosd(v + w) + cosd(N) * sind(v + w) * cosd(i));
  let zh = r * (sind(v + w) * sind(i));
  let lon = rev(atan2d(yh, xh)), lat = atan2d(zh, Math.hypot(xh, yh));
  const pert = perturbation(body, d); // zero except Jupiter/Saturn/Uranus
  if (pert.lon || pert.lat) {
    // Schlyter §11: add corrections to heliocentric lon/lat, then rebuild xyz
    lon = rev(lon + pert.lon); lat += pert.lat;
    xh = r * cosd(lon) * cosd(lat); yh = r * sind(lon) * cosd(lat); zh = r * sind(lat);
  }
  return { xh, yh, zh, lon, lat, r };
}
function sunPos(d) {
  const [, , w, , e, M] = elements('Sun', d);
  const Mrev = rev(M);
  const E = Mrev + R2D * e * sind(Mrev) * (1 + e * cosd(Mrev));
  const xv = cosd(E) - e, yv = Math.sqrt(1 - e * e) * sind(E);
  const v = atan2d(yv, xv);
  const lon = rev(v + w);
  const r = Math.hypot(xv, yv); // true Earth-Sun distance in AU (~0.983-1.017), not a forced 1
  return { lon, r, x: r * Math.cos(lon * D2R), y: r * Math.sin(lon * D2R) }; // geocentric Sun vector (AU)
}
function moonPos(d) {
  const p = solvePosition('Moon', d);
  let lon = p.lon, lat = p.lat;
  // Main perturbation terms (Schlyter's largest corrections, degrees)
  const sun = elements('Sun', d), moon = elements('Moon', d);
  const Ms = rev(sun[5]), Mm = rev(moon[5]);
  const Nm = moon[0];
  // Schlyter §9: D and F are defined from MEAN longitudes, not the true
  // longitude. Using the true longitude here (the old code) corrupts every
  // perturbation argument by up to ~6° and cost up to ~0.38° of Moon error.
  const Ls = Ms + sun[2];                 // mean longitude of the Sun (Ns = 0)
  const Lm = Mm + moon[2] + Nm;           // mean longitude of the Moon
  const D = rev(Lm - Ls);                 // mean elongation
  const F = rev(Lm - Nm);                 // argument of latitude
  lon += -1.274 * sind(Mm - 2 * D) + 0.658 * sind(2 * D) - 0.186 * sind(Ms)
         - 0.059 * sind(2 * Mm - 2 * D) - 0.057 * sind(Mm - 2 * D + Ms)
         + 0.053 * sind(Mm + 2 * D) + 0.046 * sind(2 * D - Ms)
         + 0.041 * sind(Mm - Ms) - 0.035 * sind(D) - 0.031 * sind(Mm + Ms)
         - 0.015 * sind(2 * F - 2 * D)
         // Next-largest terms (Meeus, Astronomical Algorithms ch. 47, table
         // 47.A). Schlyter stops at 0.011° and gives that last term as
         // +0.011 sin(Mm-4D); Meeus has +0.010675 sin(4D-Mm) — opposite
         // sign, and the Meeus sign is the one that measures better
         // (weekly 1990–2040 vs astronomy-engine: max 0.106° → 0.054°).
         + 0.010675 * sind(4 * D - Mm) - 0.012528 * sind(Mm + 2 * F)
         + 0.010980 * sind(Mm - 2 * F) + 0.008548 * sind(4 * D - 2 * Mm)
         - 0.007888 * sind(2 * D + Ms - Mm) - 0.006766 * sind(2 * D + Ms)
         - 0.005163 * sind(D - Mm) + 0.004987 * sind(D + Ms)
         + 0.004036 * sind(2 * D - Ms + Mm) + 0.003994 * sind(2 * D + 2 * Mm)
         + 0.003861 * sind(4 * D) + 0.003665 * sind(2 * D - 3 * Mm);
  lat += -0.173 * sind(F - 2 * D) - 0.055 * sind(Mm - F - 2 * D)
         - 0.046 * sind(Mm + F - 2 * D) + 0.033 * sind(F + 2 * D)
         + 0.017 * sind(2 * Mm + F);
  return { lon: rev(lon), lat };
}
var BODIES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto']; // var (not const) on purpose: app.js reads BODIES/ASPECTS as bare globals and must never re-declare them — see the note at the top of app.js
function geoLongitude(body, date) {
  const d = dayNumber(date);
  if (body === 'Sun') return sunPos(d).lon;
  if (body === 'Earth') return rev(sunPos(d).lon + 180); // heliocentric Earth / geo opposition point
  if (body === 'Moon') return moonPos(d).lon;
  if (body === 'Node') return rev(elements('Moon', d)[0]);
  const p = solvePosition(body, d);
  const s = sunPos(d);
  // geo = helio_planet - helio_earth, and helio_earth = -(geocentric Sun vector, true r in AU)
  const xg = p.xh + s.x, yg = p.yh + s.y;
  return rev(atan2d(yg, xg));
}

function helioLongitude(body, date) {
  const d = dayNumber(date);
  /* Conventions (v56 GPL audit — stated, not silent): the Sun has no
     heliocentric longitude (it is the origin), so 'Sun' in helio mode
     returns EARTH's heliocentric longitude (= geo Sun + 180), the
     standard Gann helio-chart convention; it is therefore identical
     to 'Earth' helio and to 'Earth' geo. Moon and Node have no
     heliocentric meaning either and fall back to their geocentric
     longitude. The GPL readout flags the Sun case in the UI. */
  if (body === 'Sun' || body === 'Earth') return rev(sunPos(d).lon + 180); // Earth heliocentric
  if (body === 'Moon' || body === 'Node') return geoLongitude(body, date);
  return solvePosition(body, d).lon;
}
function geoLonLat(body, date) {
  const d = dayNumber(date);
  if (body === 'Moon') { const m = moonPos(d); return { lon: m.lon, lat: m.lat }; }
  if (body === 'Sun') return { lon: sunPos(d).lon, lat: 0 };
  if (body === 'Earth') return { lon: rev(sunPos(d).lon + 180), lat: 0 };
  if (body === 'Node') return { lon: rev(elements('Moon', d)[0]), lat: 0 };
  const p = solvePosition(body, d);
  const s = sunPos(d);
  const xg = p.xh + s.x, yg = p.yh + s.y, zg = p.zh;
  return { lon: rev(atan2d(yg, xg)), lat: atan2d(zg, Math.hypot(xg, yg)) };
}
function isRetrograde(body, date) {
  if (body === 'Sun' || body === 'Earth' || body === 'Moon' || body === 'Node') return false;
  const l1 = geoLongitude(body, date);
  const l2 = geoLongitude(body, new Date(date.getTime() + 86400000));
  let diff = l2 - l1; if (diff > 180) diff -= 360; if (diff < -180) diff += 360;
  return diff < 0;
}
function moonPhase(date) {
  const d = dayNumber(date);
  const elong = rev(moonPos(d).lon - sunPos(d).lon);
  const illum = (1 - Math.cos(elong * D2R)) / 2;
  return { elong, illum };
}
var ASPECTS = [ // var for the same reason as BODIES above
  { angle: 0, name: 'conjunction' }, { angle: 60, name: 'sextile' },
  { angle: 90, name: 'square' }, { angle: 120, name: 'trine' }, { angle: 180, name: 'opposition' }
];
function aspectBetween(lon1, lon2) {
  let sep = Math.abs(lon1 - lon2) % 360; if (sep > 180) sep = 360 - sep;
  return sep; // 0..180 separation
}
/* Geocentric declination (degrees, +north) from ecliptic lon/lat. */
function declination(body, date) {
  const { lon, lat } = geoLonLat(body, date);
  const eps = 23.4393; // mean obliquity, educational accuracy
  return Math.asin(Math.max(-1, Math.min(1,
    sind(lat) * cosd(eps) + cosd(lat) * sind(eps) * sind(lon)))) * R2D;
}
/* Max |geocentric longitude error| bounds in degrees, 1990–2040.
   Measured weekly (2662 dates) vs astronomy-engine (true ecliptic of
   date): Sun .018, Moon .053, Mercury .025, Venus .030, Mars .059,
   Jupiter .032, Saturn .031, Uranus .034, Neptune .026, Pluto .025 —
   bounds below add margin. dev/harness17_astro.js re-checks these
   against published ephemeris tables (no package needed) and, when
   astronomy-engine is installed, against it directly.
   Pluto is flagged approx: Fourier fit, not a full ephemeris. */
var ACCURACY = {
  Sun:     { maxDeg: 0.03, approx: false },
  Earth:   { maxDeg: 0.03, approx: false }, // = Sun+180 exactly
  Moon:    { maxDeg: 0.07, approx: false },
  Mercury: { maxDeg: 0.04, approx: false },
  Venus:   { maxDeg: 0.04, approx: false },
  Mars:    { maxDeg: 0.07, approx: false },
  Jupiter: { maxDeg: 0.05, approx: false },
  Saturn:  { maxDeg: 0.05, approx: false },
  Uranus:  { maxDeg: 0.05, approx: false },
  Neptune: { maxDeg: 0.04, approx: false },
  Pluto:   { maxDeg: 0.03, approx: true } /* measured max 0.0253 vs astronomy-engine */
};
var ASTRO = { BODIES, rev, dayNumber, geoLongitude, helioLongitude, geoLonLat, declination, isRetrograde, moonPhase, ASPECTS, aspectBetween, elements, sunPos, moonPos, perturbation, plutoPos, ACCURACY };
/* Publish on globalThis (=== window in a page, === self in a Web Worker,
   === global in Node) so this file loads unchanged in all three. Also
   publish the names app.js reads as bare globals as explicit properties,
   so they resolve identically in browsers (classic scripts) and in
   strict-eval test harnesses where top-level declarations do not leak. */
globalThis.ASTRO = ASTRO;
Object.assign(globalThis, { BODIES, ASPECTS, ACCURACY, rev, geoLongitude, helioLongitude, geoLonLat, declination, isRetrograde, moonPhase, aspectBetween });
