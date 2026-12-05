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
  fs.copyFileSync(
    path.join(rootDir, 'src/popup/popup.html'),
    path.join(targetDir, 'popup.html')
  );
  writeIconsToDir(path.join(targetDir, 'icons'));
}

const LOCALE_FOLDER_OVERRIDES = {
  'zh-CN': ['zh_CN'],
  'zh-TW': ['zh_TW'],
  no: ['nb'],
  pt: ['pt_BR', 'pt_PT'],
  tl: ['fil'],
};

function writeLocales(targetDir, browserTarget) {
  const catalog = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'src/shared/i18n/manifest-messages.json'), 'utf8')
  );
  const localesRoot = path.join(targetDir, '_locales');

  for (const [code, strings] of Object.entries(catalog)) {
    let folders;
    if (code === 'pa') {
      folders = browserTarget === 'firefox' ? ['pa'] : [];
    } else {
      folders = LOCALE_FOLDER_OVERRIDES[code] ?? [code];
    }

    const payload =
      JSON.stringify(
        {
          extName: { message: strings.extName },
          extDescription: { message: strings.extDescription },
        },
        null,
        2
      ) + '\n';

    for (const folder of folders) {
      const dir = path.join(localesRoot, folder);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'messages.json'), payload);
    }
  }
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
    developer: {
      name: 'Arthur Kh',
      url: 'https://dev.to/arthurkh',
    },
    background: {
      scripts: ['background.js'],
    },
    browser_specific_settings: {
      gecko: {
        id: 'stop-linkedin-slop-public@mainarthur.github.io',
        strict_min_version: '140.0',
        data_collection_permissions: {
          required: ['none'],
        },
      },
      gecko_android: {
        strict_min_version: '142.0',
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
    minify: true,
    format: 'iife',
    target: ['chrome114', 'firefox121'],
    platform: 'browser',
    logLevel: 'silent',
    sourcemap: false,
  };

  const cssCommon = {
    bundle: false,
    minify: true,
    target: ['chrome114', 'firefox121'],
    logLevel: 'silent',
    sourcemap: false,
  };

  await Promise.all([
    esbuild.build({
      ...common,
      entryPoints: [path.join(rootDir, 'src/background/index.ts')],
      outfile: path.join(targetDir, 'background.js'),
    }),
    esbuild.build({
      ...common,
      entryPoints: [path.join(rootDir, 'src/content/index.ts')],
      outfile: path.join(targetDir, 'content.js'),
    }),
    esbuild.build({
      ...common,
      entryPoints: [path.join(rootDir, 'src/popup/index.ts')],
      outfile: path.join(targetDir, 'popup.js'),
    }),
    esbuild.build({
      ...cssCommon,
      entryPoints: [path.join(rootDir, 'src/content/content.css')],
      outfile: path.join(targetDir, 'content.css'),
    }),
    esbuild.build({
      ...cssCommon,
      entryPoints: [path.join(rootDir, 'src/popup/popup.css')],
      outfile: path.join(targetDir, 'popup.css'),
    }),
  ]);
}

async function main() {
  fs.rmSync(distDir, { recursive: true, force: true });
  fs.mkdirSync(chromeDir, { recursive: true });

  await bundleEntrypoints(chromeDir);
  copyStaticAssets(chromeDir);
  fs.cpSync(chromeDir, firefoxDir, { recursive: true });
  writeLocales(chromeDir, 'chrome');
  writeLocales(firefoxDir, 'firefox');
  writeManifests();

  console.log('Built dist/chrome and dist/firefox successfully.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
