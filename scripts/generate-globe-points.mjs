// Regenerate after changing the map or the shipping globe's sampling algorithm.
// Use the runtime's own sampling functions to keep every dot in the same position.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const source = fs.readFileSync(path.join(root, 'src/components/three/shipping-globe.js'), 'utf8');
const sampling = source.slice(source.indexOf('    function latLonToVector('), source.indexOf('    function getLandDotScale('));
let positions = [];
class BufferGeometry {
  setFromPoints(points) {
    positions.push(Float32Array.from(points.flatMap(point => [point.x, point.y, point.z])));
    return this;
  }
  setAttribute() { return this; }
}
const context = {
  THREE: {
    Vector3: class { constructor(x, y, z) { Object.assign(this, { x, y, z }); } },
    BufferGeometry,
    Float32BufferAttribute: class {},
    ShaderMaterial: class {},
    Points: class {},
  },
  radius: 100, loading: null,
  globe: { add() {} }, getLandDotScale: () => 1,
  data: JSON.parse(fs.readFileSync(path.join(root, 'public/data/ne_110m_land.geojson'), 'utf8')),
};
const polygons = context.data.features.flatMap(({ geometry }) => geometry?.type === 'Polygon'
  ? [geometry.coordinates] : geometry?.type === 'MultiPolygon' ? geometry.coordinates : []);
for (const detail of ['shipping', 'events']) {
  positions = [];
  vm.runInNewContext(sampling + `\nbuildLandDots(polygons, undefined, undefined, ${detail === 'events'});`, { ...context, polygons });
  const header = Buffer.alloc(12);
  header.write('GLB1');
  header.writeUInt32LE(positions[0].length / 3, 4);
  header.writeUInt32LE(positions[1].length / 3, 8);
  const output = Buffer.concat([header, ...positions.map(array => Buffer.from(array.buffer))]);
  fs.writeFileSync(path.join(root, `public/data/${detail}-globe-points-v1.bin`), output);
  console.log(`Generated ${detail}: ${positions[0].length / 3} land dots and ${positions[1].length / 3} coast dots (${output.length} bytes).`);
}
