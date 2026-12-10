/* astro.js — Compact planetary position engine (Schlyter-style elements, J2000)
   Geocentric ecliptic longitudes, educational accuracy (~arc-minutes for Sun/Moon,
   a few arc-minutes for planets). Pure client-side math. */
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
function solvePosition(body, d) {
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
  const xh = r * (cosd(N) * cosd(v + w) - sind(N) * sind(v + w) * cosd(i));
  const yh = r * (sind(N) * cosd(v + w) + cosd(N) * sind(v + w) * cosd(i));
  const zh = r * (sind(v + w) * sind(i));
  return { xh, yh, zh, lon: rev(atan2d(yh, xh)), lat: atan2d(zh, Math.hypot(xh, yh)), r };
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
  const sunLon = sunPos(d).lon;
  const D = rev(lon - sunLon);            // mean elongation approx via actual lon
  const F = rev(lon - Nm);                // argument of latitude approx
  lon += -1.274 * sind(Mm - 2 * D) + 0.658 * sind(2 * D) - 0.186 * sind(Ms)
         - 0.059 * sind(2 * Mm - 2 * D) - 0.057 * sind(Mm - 2 * D + Ms)
         + 0.053 * sind(Mm + 2 * D) + 0.046 * sind(2 * D - Ms)
         + 0.041 * sind(Mm - Ms) - 0.035 * sind(D) - 0.031 * sind(Mm + Ms)
         - 0.015 * sind(2 * F - 2 * D) + 0.011 * sind(Mm - 4 * D);
  lat += -0.173 * sind(F - 2 * D) - 0.055 * sind(Mm - F - 2 * D)
         - 0.046 * sind(Mm + F - 2 * D) + 0.033 * sind(F + 2 * D)
         + 0.017 * sind(2 * Mm + F);
  return { lon: rev(lon), lat };
}
var BODIES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto']; // var (not const) on purpose: app.js reads BODIES/ASPECTS as bare globals and must never re-declare them — see the note at the top of app.js
function geoLongitude(body, date) {
  const d = dayNumber(date);
  if (body === 'Sun') return sunPos(d).lon;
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
  if (body === 'Sun') return rev(sunPos(d).lon + 180); // Earth heliocentric
  if (body === 'Moon' || body === 'Node') return geoLongitude(body, date);
  return solvePosition(body, d).lon;
}
function geoLonLat(body, date) {
  const d = dayNumber(date);
  if (body === 'Moon') { const m = moonPos(d); return { lon: m.lon, lat: m.lat }; }
  if (body === 'Sun') return { lon: sunPos(d).lon, lat: 0 };
  if (body === 'Node') return { lon: rev(elements('Moon', d)[0]), lat: 0 };
  const p = solvePosition(body, d);
  const s = sunPos(d);
  const xg = p.xh + s.x, yg = p.yh + s.y, zg = p.zh;
  return { lon: rev(atan2d(yg, xg)), lat: atan2d(zg, Math.hypot(xg, yg)) };
}
function isRetrograde(body, date) {
  if (body === 'Sun' || body === 'Moon' || body === 'Node') return false;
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
window.ASTRO = { BODIES, rev, dayNumber, geoLongitude, helioLongitude, geoLonLat, declination, isRetrograde, moonPhase, ASPECTS, aspectBetween, elements, sunPos, moonPos };
/* Also publish the names app.js reads as bare globals as explicit window
   properties, so they resolve identically in browsers (classic scripts) and
   in strict-eval test harnesses where top-level declarations do not leak. */
Object.assign(window, { BODIES, ASPECTS, rev, geoLongitude, helioLongitude, geoLonLat, declination, isRetrograde, moonPhase, aspectBetween });
