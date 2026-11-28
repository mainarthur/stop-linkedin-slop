#!/usr/bin/env python3
"""Deterministic validator for the Obsidian memdoc vault."""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

WIKILINK_RE = re.compile(r"\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|[^\]]+)?\]\]")
FRONTMATTER_RE = re.compile(r"\A---\n(.*?)\n---\n", re.DOTALL)


def parse_frontmatter(text: str) -> dict[str, str] | None:
    match = FRONTMATTER_RE.match(text)
    if not match:
        return None
    fields: dict[str, str] = {}
    for line in match.group(1).splitlines():
        if ":" not in line or line.strip().startswith("#"):
            continue
        key, val = line.split(":", 1)
        fields[key.strip()] = val.strip()
    return fields


def normalize_target(raw: str) -> str:
    cleaned = raw.strip().rstrip("\\").lstrip("./")
    return cleaned[:-3] if cleaned.endswith(".md") else cleaned


def validate_vault(vault_dir: Path) -> list[str]:
    errors: list[str] = []
    index_path = vault_dir / "Index.md"
    if not index_path.is_file():
        return [f"Missing Index.md at {index_path}"]

    index_text = index_path.read_text(encoding="utf-8")
    index_links = {normalize_target(m.group(1)) for m in WIKILINK_RE.finditer(index_text)}

    # Collect all resolvable targets (stem without .md, relative to vault_dir)
    all_targets: set[str] = set()
    for path in vault_dir.rglob("*"):
        if not path.is_file():
            continue
        rel = path.relative_to(vault_dir).as_posix()
        if rel.endswith(".md"):
            all_targets.add(rel[:-3])
        elif rel.endswith(".base"):
            all_targets.add(rel)
            all_targets.add(rel[:-5])

    # 1. Check required files are linked from Index.md (no orphans)
    tracked_dirs = [vault_dir / "docs", vault_dir / "docs" / "decisions", vault_dir / "tasks" / "items"]
    for directory in tracked_dirs:
        if not directory.is_dir():
            continue
        for md_file in sorted(directory.glob("*.md")):
            rel_no_ext = md_file.relative_to(vault_dir).as_posix()[:-3]
            if rel_no_ext not in index_links:
                errors.append(f"Orphaned note not linked in Index.md: {rel_no_ext}.md")

    # 2. Check all frontmatter & wikilink resolution across all .md files
    for md_file in sorted(vault_dir.rglob("*.md")):
        rel = md_file.relative_to(vault_dir).as_posix()
        text = md_file.read_text(encoding="utf-8")
        fm = parse_frontmatter(text)
        if fm is None:
            errors.append(f"Missing YAML frontmatter: {rel}")
        else:
            for req in ("created", "updated", "tags"):
                if req not in fm:
                    errors.append(f"Missing frontmatter key '{req}' in {rel}")
            if rel.startswith("tasks/items/"):
                for req in ("status", "priority", "type", "epic"):
                    if req not in fm:
                        errors.append(f"Missing task frontmatter key '{req}' in {rel}")

        # Ignore fenced code blocks when checking wikilinks
        stripped = re.sub(r"```.*?```", "", text, flags=re.DOTALL)
        for match in WIKILINK_RE.finditer(stripped):
            target = normalize_target(match.group(1))
            if target not in all_targets:
                errors.append(f"Broken wikilink [[{match.group(1)}]] in {rel}")

    # 3. Check prompts-log.md rolling window (<= 15 entries)
    prompts_log = vault_dir / "tasks" / "prompts-log.md"
    if prompts_log.is_file():
        entries = re.findall(r"^##\s+", prompts_log.read_text(encoding="utf-8"), flags=re.MULTILINE)
        if len(entries) > 15:
            errors.append(f"tasks/prompts-log.md has {len(entries)} entries (max 15)")

    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate memdoc Obsidian vault.")
    parser.add_argument("vault_dir", type=Path)
    args = parser.parse_args()

    errors = validate_vault(args.vault_dir)
    if errors:
        for err in errors:
            print(f"ERROR: {err}", file=sys.stderr)
        return 1

    print(f"Memdoc vault valid: {args.vault_dir}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
