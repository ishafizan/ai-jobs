// Pre-projects the world map and adds map positions and nearest neighbours to the country file.
// Run from the repository root after scripts/country_exposure.py:  npm install && node scripts/map_paths.mjs
import fs from 'fs';
import * as topo from 'topojson-client';
import iso from 'i18n-iso-countries';
import { geoNaturalEarth1, geoPath, geoCentroid, geoDistance } from 'd3-geo';

const t = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-110m.json'));
const feats = topo.feature(t, t.objects.countries).features.filter((f) => f.properties.name !== 'Antarctica')
  .map((f) => ({ ...f, properties: { name: f.properties.name, iso3: f.id ? iso.numericToAlpha3(f.id) || null : null } }));
const W = 960, H = 470;
const proj = geoNaturalEarth1().fitExtent([[4, 4], [W - 4, H - 4]], { type: 'FeatureCollection', features: feats });
const path = geoPath(proj).digits(1);
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
const rows = feats.map((f) => { const c = geoCentroid(f), pc = path.centroid(f);
  return { iso3: f.properties.iso3, name: f.properties.name, d: path(f), cx: r1(pc[0]), cy: r1(pc[1]), lon: r2(c[0]), lat: r2(c[1]) }; });
fs.writeFileSync('data/processed/world_paths.json', JSON.stringify({ rows: [{ iso3: '_SPHERE', name: 'sphere', d: path({ type: 'Sphere' }), cx: W, cy: H }, ...rows] }));

const cf = 'data/processed/country_exposure.json';
const c = JSON.parse(fs.readFileSync(cf)).rows;
const geo = new Map(rows.filter((r) => r.iso3).map((r) => [r.iso3, [r.lon, r.lat]]));
c.forEach((r) => {
  if (r.lat != null && r.lon != null) { const p = proj([r.lon, r.lat]); r.sx = r1(p[0]); r.sy = r1(p[1]); }
  const ll = geo.get(r.iso3) || (r.lat != null ? [r.lon, r.lat] : null);
  if (ll) { r.clon = ll[0]; r.clat = ll[1]; }
});
const withC = c.filter((r) => r.iso3 !== 'WLD' && r.clat != null);
c.forEach((r) => {
  if (r.clat == null) return;
  r.near = withC.filter((x) => x.iso3 !== r.iso3).sort((a, b) => geoDistance([r.clon, r.clat], [a.clon, a.clat]) - geoDistance([r.clon, r.clat], [b.clon, b.clat]))
    .slice(0, 5).map((x) => x.iso3).join(',');
  delete r.lat; delete r.lon;
});
fs.writeFileSync(cf, JSON.stringify({ rows: c }));
console.log(rows.length, 'map shapes;', withC.length, 'countries placed');
