import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const figuresDir = path.resolve('public/figures');

// List of the four core academic architecture and decision diagrams
const files = [
  { name: 'fig_substation_schematic', width: 2200, height: 1000 },
  { name: 'fig_gateway_schematic', width: 2200, height: 1040 },
  { name: 'fig_data_flow_diagram', width: 2200, height: 1060 },
  { name: 'fig_decision_flowchart', width: 2200, height: 1100 },
];

console.log('Synchronizing and rasterizing figures in public/figures to 2200px high-res PNGs...');

for (const fig of files) {
  const svgPath = path.join(figuresDir, `${fig.name}.svg`);
  const pngPath = path.join(figuresDir, `${fig.name}.png`);

  if (!fs.existsSync(svgPath)) {
    console.error(`Missing SVG file: ${svgPath}`);
    continue;
  }

  try {
    // High-resolution rasterization via macOS native sips
    execSync(`sips -s format png -z ${fig.height} ${fig.width} "${svgPath}" --out "${pngPath}"`, { stdio: 'pipe' });
    const stat = fs.statSync(pngPath);
    console.log(`[OK] ${fig.name}.svg -> ${fig.name}.png (${fig.width}x${fig.height}, ${(stat.size / 1024).toFixed(1)} KB)`);
  } catch (err) {
    console.error(`[ERR] Failed to convert ${fig.name}:`, err.message);
  }
}

console.log('All figures updated successfully.');
