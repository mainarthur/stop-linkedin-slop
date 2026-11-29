import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { bumpVersion, parseCliArgs, parseSemver } from '../../scripts/release.mjs';

describe('release script helpers and CLI dry-run', () => {
  it('parses and bumps semantic versions for patch, minor, major, and explicit X.Y.Z', () => {
    expect(parseSemver('1.4.0')).toEqual([1, 4, 0]);
    expect(bumpVersion('1.4.0', 'patch')).toBe('1.4.1');
    expect(bumpVersion('1.4.0', 'minor')).toBe('1.5.0');
    expect(bumpVersion('1.4.0', 'major')).toBe('2.0.0');
    expect(bumpVersion('1.4.0', '2.3.4')).toBe('2.3.4');

    expect(() => bumpVersion('1.4.0', '1.4.0')).toThrow(/matches current version/);
    expect(() => bumpVersion('1.4.0', 'not-a-version')).toThrow(/Invalid semantic version/);
  });

  it('parses CLI flags and rejects unknown options', () => {
    expect(
      parseCliArgs(['minor', '--dry-run', '--no-verify', '--no-push', '--allow-dirty'])
    ).toEqual({
      target: 'minor',
      dryRun: true,
      noVerify: true,
      noPush: true,
      allowDirty: true,
      help: false,
    });
    expect(parseCliArgs(['--help'])).toMatchObject({ help: true, target: null });
    expect(() => parseCliArgs(['patch', '--unknown'])).toThrow(/Unknown option/);
  });

  it('previews bump, commit, tag, and push in --dry-run mode without modifying files', () => {
    const pkgBefore = fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8');
    const manifestBefore = fs.readFileSync(
      path.resolve(process.cwd(), 'src/manifest.base.json'),
      'utf8'
    );
    const currentVersion = (JSON.parse(pkgBefore) as { version: string }).version;
    const expectedNext = bumpVersion(currentVersion, 'minor');

    const output = execFileSync(
      process.execPath,
      [path.resolve(process.cwd(), 'scripts/release.mjs'), 'minor', '--dry-run'],
      { encoding: 'utf8' }
    );

    expect(output).toContain(`Version bump: ${currentVersion} -> ${expectedNext} (v${expectedNext})`);
    expect(output).toContain(`git tag -a v${expectedNext} -m "Release v${expectedNext}"`);
    expect(output).toContain(`git push origin v${expectedNext}`);

    expect(fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8')).toBe(pkgBefore);
    expect(fs.readFileSync(path.resolve(process.cwd(), 'src/manifest.base.json'), 'utf8')).toBe(
      manifestBefore
    );
  });
});
