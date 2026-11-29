import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)$/;

export function parseSemver(version) {
  const match = SEMVER_RE.exec(String(version).trim());
  if (!match) {
    throw new Error(`Invalid semantic version: "${version}". Expected X.Y.Z.`);
  }
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

export function bumpVersion(current, target) {
  const [major, minor, patch] = parseSemver(current);
  let next;
  if (target === 'patch') {
    next = `${major}.${minor}.${patch + 1}`;
  } else if (target === 'minor') {
    next = `${major}.${minor + 1}.0`;
  } else if (target === 'major') {
    next = `${major + 1}.0.0`;
  } else {
    const [tMajor, tMinor, tPatch] = parseSemver(target);
    next = `${tMajor}.${tMinor}.${tPatch}`;
  }
  if (next === current) {
    throw new Error(`Target version (${next}) matches current version (${current}).`);
  }
  return next;
}

export function parseCliArgs(argv) {
  let target = null;
  let dryRun = false;
  let noVerify = false;
  let noPush = false;
  let allowDirty = false;
  let help = false;

  for (const arg of argv) {
    if (arg === '-h' || arg === '--help') {
      help = true;
    } else if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--no-verify') {
      noVerify = true;
    } else if (arg === '--no-push') {
      noPush = true;
    } else if (arg === '--allow-dirty') {
      allowDirty = true;
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}`);
    } else if (target !== null) {
      throw new Error(`Unexpected extra argument: ${arg}`);
    } else {
      target = arg;
    }
  }

  return { target, dryRun, noVerify, noPush, allowDirty, help };
}

function printUsage() {
  console.log(`Usage: npm run release -- <patch|minor|major|X.Y.Z> [options]

Options:
  --dry-run      Preview version bump, commit, tag, and push without changing files
  --no-verify    Skip running "npm run verify" before committing
  --no-push      Commit and create annotated tag locally without pushing to origin
  --allow-dirty  Allow running with uncommitted changes (only stages version files)
  -h, --help     Show this help message

Examples:
  npm run release -- patch
  npm run release -- minor --dry-run
  npm run release -- 1.5.0 --no-push`);
}

function runCommand(cmd, args, options = {}) {
  return execFileSync(cmd, args, {
    cwd: rootDir,
    encoding: 'utf8',
    ...options,
  });
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

function tagExists(tag) {
  try {
    runCommand('git', ['rev-parse', '-q', '--verify', `refs/tags/${tag}`], { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

export function main(argv = process.argv.slice(2)) {
  const opts = parseCliArgs(argv);
  if (opts.help || !opts.target) {
    printUsage();
    if (!opts.help && !opts.target) {
      process.exitCode = 1;
    }
    return;
  }

  const pkgPath = path.join(rootDir, 'package.json');
  const manifestPath = path.join(rootDir, 'src/manifest.base.json');
  const lockPath = path.join(rootDir, 'package-lock.json');

  const pkg = readJson(pkgPath);
  const manifest = readJson(manifestPath);

  if (pkg.version !== manifest.version) {
    throw new Error(
      `Version mismatch: package.json (${pkg.version}) !== src/manifest.base.json (${manifest.version})`
    );
  }

  const nextVersion = bumpVersion(pkg.version, opts.target);
  const tag = `v${nextVersion}`;

  if (!opts.dryRun && !opts.allowDirty) {
    const status = runCommand('git', ['status', '--porcelain'], { stdio: 'pipe' }).trim();
    if (status) {
      throw new Error(
        'Working tree has uncommitted changes. Commit/stash them first or pass --allow-dirty.'
      );
    }
  }

  if (tagExists(tag)) {
    throw new Error(`Git tag "${tag}" already exists.`);
  }

  const filesToUpdate = ['package.json', 'src/manifest.base.json'];
  if (fs.existsSync(lockPath)) {
    filesToUpdate.push('package-lock.json');
  }

  if (opts.dryRun) {
    console.log(`[dry-run] Version bump: ${pkg.version} -> ${nextVersion} (${tag})`);
    console.log(`[dry-run] Files to update: ${filesToUpdate.join(', ')}`);
    if (!opts.noVerify) {
      console.log('[dry-run] Would run: npm run verify');
    }
    console.log(`[dry-run] Would run: git add ${filesToUpdate.join(' ')}`);
    console.log(`[dry-run] Would run: git commit -m "chore(release): ${tag}"`);
    console.log(`[dry-run] Would run: git tag -a ${tag} -m "Release ${tag}"`);
    if (!opts.noPush) {
      console.log(`[dry-run] Would run: git push origin HEAD`);
      console.log(`[dry-run] Would run: git push origin ${tag}`);
    } else {
      console.log(`[dry-run] --no-push set; skipping git push.`);
    }
    return;
  }

  pkg.version = nextVersion;
  manifest.version = nextVersion;
  writeJson(pkgPath, pkg);
  writeJson(manifestPath, manifest);

  if (fs.existsSync(lockPath)) {
    const lock = readJson(lockPath);
    lock.version = nextVersion;
    if (lock.packages && lock.packages['']) {
      lock.packages[''].version = nextVersion;
    }
    writeJson(lockPath, lock);
  }

  if (!opts.noVerify) {
    console.log('Running npm run verify...');
    runCommand('npm', ['run', 'verify'], { stdio: 'inherit' });
  }

  runCommand('git', ['add', ...filesToUpdate], { stdio: 'inherit' });
  runCommand('git', ['commit', '-m', `chore(release): ${tag}`], { stdio: 'inherit' });
  runCommand('git', ['tag', '-a', tag, '-m', `Release ${tag}`], { stdio: 'inherit' });

  if (opts.noPush) {
    console.log(`\nCreated commit and tag ${tag} locally (--no-push).`);
    console.log(`Push when ready with:\n  git push origin HEAD && git push origin ${tag}`);
    return;
  }

  runCommand('git', ['push', 'origin', 'HEAD'], { stdio: 'inherit' });
  runCommand('git', ['push', 'origin', tag], { stdio: 'inherit' });

  console.log(`\nReleased ${tag}!`);
  console.log('Actions:  https://github.com/mainarthur/stop-linkedin-slop/actions');
  console.log(`Releases: https://github.com/mainarthur/stop-linkedin-slop/releases/tag/${tag}`);
}

const isDirectExecution =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectExecution) {
  try {
    main();
  } catch (err) {
    console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}
