import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const chromeDir = path.join(distDir, 'chrome');
const firefoxDir = path.join(distDir, 'firefox');
const releaseDir = path.join(distDir, 'release');

function readVersion() {
  const pkg = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8')
  );
  const manifest = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'src/manifest.base.json'), 'utf8')
  );

  if (pkg.version !== manifest.version) {
    throw new Error(
      `Version mismatch: package.json (${pkg.version}) !== src/manifest.base.json (${manifest.version})`
    );
  }

  return pkg.version;
}

function ensureBuilt() {
  for (const [label, dir] of [
    ['Chrome', chromeDir],
    ['Firefox', firefoxDir],
  ]) {
    if (!fs.existsSync(path.join(dir, 'manifest.json'))) {
      throw new Error(
        `Missing ${label} build output at ${dir}/manifest.json. Run "npm run build" first.`
      );
    }
  }
}

function sha256File(filePath) {
  const hash = createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

function main() {
  const version = readVersion();
  ensureBuilt();

  fs.rmSync(releaseDir, { recursive: true, force: true });
  fs.mkdirSync(releaseDir, { recursive: true });

  const artifacts = [
    {
      name: `stop-linkedin-slop-v${version}-chrome.zip`,
      sourceDir: chromeDir,
    },
    {
      name: `stop-linkedin-slop-v${version}-firefox.xpi`,
      sourceDir: firefoxDir,
    },
  ];

  for (const artifact of artifacts) {
    const outPath = path.join(releaseDir, artifact.name);
    execFileSync('zip', ['-r', '-q', outPath, '.'], { cwd: artifact.sourceDir });
  }

  const files = fs
    .readdirSync(releaseDir)
    .filter((file) => file.endsWith('.zip') || file.endsWith('.xpi'))
    .sort();

  const checksumLines = files.map((file) => {
    const filePath = path.join(releaseDir, file);
    return `${sha256File(filePath)}  ${file}`;
  });

  const sumsPath = path.join(releaseDir, 'SHA256SUMS.txt');
  fs.writeFileSync(sumsPath, checksumLines.join('\n') + '\n');

  for (const file of [...files, 'SHA256SUMS.txt']) {
    const size = fs.statSync(path.join(releaseDir, file)).size;
    console.log(`Created dist/release/${file} (${size} bytes)`);
  }
}

main();
