// Package the supplied artwork without altering its design.
// Run on macOS with node scripts/build-brand-icons.cjs <source.png>
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const defaultSource = fs.existsSync(path.join(root, 'public/devventory-logo-fill.png'))
  ? path.join(root, 'public/devventory-logo-fill.png')
  : path.join(root, 'public/devventory-logo-fill.png.png');
const source = process.argv[2] || defaultSource;
if (!fs.existsSync(source)) throw new Error('Cannot read the brand image');
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'devventory-icons-'));
const masterRounded = path.join(temporary, 'master-rounded.png');

// Create squircle rounded mask with anti-aliasing
const pythonMaskScript = `
from PIL import Image, ImageDraw
src = Image.open('${source}').convert('RGBA')
base = src.resize((1024, 1024), Image.Resampling.LANCZOS)
scale = 4
size = 1024 * scale
radius = int(224 * scale)
mask = Image.new('L', (size, size), 0)
draw = ImageDraw.Draw(mask)
draw.rounded_rectangle([(0, 0), (size - 1, size - 1)], radius=radius, fill=255)
smooth_mask = mask.resize((1024, 1024), Image.Resampling.LANCZOS)
base.putalpha(smooth_mask)
base.save('${masterRounded}', 'PNG')
`;
execFileSync('python3', ['-c', pythonMaskScript]);
fs.copyFileSync(masterRounded, path.join(root, 'public/icon.png'));

const png = (size) => {
  const output = path.join(temporary, `${size}.png`);
  execFileSync('/usr/bin/sips', ['-z', String(size), String(size), masterRounded, '--out', output]);
  return fs.readFileSync(output);
};

// Windows ICO directory with PNG payloads, including the 256px high-DPI image.
const sizes = [16, 24, 32, 48, 64, 128, 256];
const images = sizes.map(png);
const header = Buffer.alloc(6 + sizes.length * 16);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((size, index) => {
  const entry = 6 + index * 16;
  header[entry] = size === 256 ? 0 : size;
  header[entry + 1] = size === 256 ? 0 : size;
  header.writeUInt16LE(1, entry + 4);
  header.writeUInt16LE(32, entry + 6);
  header.writeUInt32LE(images[index].length, entry + 8);
  header.writeUInt32LE(offset, entry + 12);
  offset += images[index].length;
});
fs.writeFileSync(path.join(root, 'public/icon.ico'), Buffer.concat([header, ...images]));

if (process.platform === 'darwin') {
  const iconset = path.join(temporary, 'devventory.iconset');
  fs.mkdirSync(iconset);
  for (const size of [16, 32, 128, 256, 512]) {
    fs.writeFileSync(path.join(iconset, `icon_${size}x${size}.png`), png(size));
    fs.writeFileSync(path.join(iconset, `icon_${size}x${size}@2x.png`), png(size * 2));
  }
  execFileSync('/usr/bin/iconutil', ['-c', 'icns', iconset, '-o', path.join(root, 'public/icon.icns')]);
}
console.log('Devventory artwork packaged for the renderer, macOS and Windows.');
