export function parseSemver(version: string): [number, number, number];
export function bumpVersion(current: string, target: string): string;
export function parseCliArgs(argv: string[]): {
  target: string | null;
  dryRun: boolean;
  noVerify: boolean;
  noPush: boolean;
  allowDirty: boolean;
  help: boolean;
};
export function main(argv?: string[]): void;
