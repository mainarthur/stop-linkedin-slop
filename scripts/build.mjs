import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';
import { writeIconsToDir } from './generate-icons.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const chromeDir = path.join(distDir, 'chrome');
const firefoxDir = path.join(distDir, 'firefox');

function copyStaticAssets(targetDir) {
  fs.mkdirSync(path.join(targetDir, 'rules'), { recursive: true });
  fs.copyFileSync(
    path.join(rootDir, 'src/content/content.css'),
    path.join(targetDir, 'content.css')
  );
  fs.copyFileSync(
    path.join(rootDir, 'src/popup/popup.html'),
    path.join(targetDir, 'popup.html')
  );
  fs.copyFileSync(
    path.join(rootDir, 'src/popup/popup.css'),
    path.join(targetDir, 'popup.css')
  );
  fs.copyFileSync(
    path.join(rootDir, 'rules/feed-block-rules.json'),
    path.join(targetDir, 'rules/feed-block-rules.json')
  );
  writeIconsToDir(path.join(targetDir, 'icons'));
}

function writeManifests() {
  const baseManifest = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'src/manifest.base.json'), 'utf8')
  );

  const chromeManifest = {
    ...baseManifest,
    background: {
      service_worker: 'background.js',
    },
  };

  const firefoxManifest = {
    ...baseManifest,
    background: {
      scripts: ['background.js'],
    },
    browser_specific_settings: {
      gecko: {
        id: 'stop-li-slop@stoplislop.app',
        strict_min_version: '113.0',
        data_collection_permissions: {
          required: ['none'],
        },
      },
    },
  };

  fs.writeFileSync(
    path.join(chromeDir, 'manifest.json'),
    JSON.stringify(chromeManifest, null, 2) + '\n'
  );
  fs.writeFileSync(
    path.join(firefoxDir, 'manifest.json'),
    JSON.stringify(firefoxManifest, null, 2) + '\n'
  );
}

async function bundleEntrypoints(targetDir) {
  const common = {
    bundle: true,
    format: 'iife',
    target: ['chrome114', 'firefox113'],
    platform: 'browser',
    logLevel: 'silent',
    sourcemap: false,
  };

  await Promise.all([
    esbuild.build({
      ...common,
      entryPoints: [path.join(rootDir, 'src/content/index.ts')],
      outfile: path.join(targetDir, 'content.js'),
    }),
    esbuild.build({
      ...common,
      entryPoints: [path.join(rootDir, 'src/background/index.ts')],
      outfile: path.join(targetDir, 'background.js'),
    }),
    esbuild.build({
      ...common,
      entryPoints: [path.join(rootDir, 'src/popup/index.ts')],
      outfile: path.join(targetDir, 'popup.js'),
    }),
  ]);
}

async function main() {
  fs.rmSync(distDir, { recursive: true, force: true });
  fs.mkdirSync(chromeDir, { recursive: true });
  fs.mkdirSync(firefoxDir, { recursive: true });

  await Promise.all([
    bundleEntrypoints(chromeDir),
    bundleEntrypoints(firefoxDir),
  ]);

  copyStaticAssets(chromeDir);
  copyStaticAssets(firefoxDir);
  writeManifests();

  console.log('Built dist/chrome and dist/firefox successfully.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
