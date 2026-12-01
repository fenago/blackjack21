#!/usr/bin/env python3
"""Validate the Blackjack21 agent team wiring.

Checks agents (.claude/agents), skills (.claude/skills), knowledge folders,
orchestrator routing, and consistency with the role docs (docs/agents).
Rules follow the Claude Code subagent docs and the Agent Skills best practices.

Usage: python3 scripts/validate_team.py     (exit code 1 on any error)
"""
import pathlib
import re
import sys

try:
    import yaml  # PyYAML
except ImportError:
    print("PyYAML is required: pip install pyyaml")
    sys.exit(2)

ROOT = pathlib.Path(__file__).resolve().parent.parent
AGENTS = ROOT / ".claude" / "agents"
SKILLS = ROOT / ".claude" / "skills"
KNOWLEDGE = ROOT / "knowledge"
ROLE_DOCS = ROOT / "docs" / "agents"

# Limits from the Agent Skills docs; subagents preload at most 32 skills.
SKILL_NAME_RE = re.compile(r"^[a-z0-9-]{1,64}$")
MAX_DESC = 1024
MAX_BODY_LINES = 500
MAX_PRELOADED_SKILLS = 32
RESERVED = ("anthropic", "claude")
VALID_COLORS = {"red", "blue", "green", "yellow", "purple", "orange", "pink", "cyan"}

errors, warnings = [], []


def frontmatter(path):
    text = path.read_text(encoding="utf-8")
    if not text.startswith("---\n"):
        errors.append(f"{path}: frontmatter must start on line 1 with ---")
        return None, text
    try:
        _, fm, body = text.split("---", 2)
        return yaml.safe_load(fm) or {}, body
    except Exception as exc:  # report the YAML problem instead of crashing
        errors.append(f"{path}: YAML does not parse: {exc}")
        return None, text


def role_doc_skills():
    owned = {}
    for doc in sorted(ROLE_DOCS.glob("[0-9][0-9]-*.md")):
        sec = doc.read_text(encoding="utf-8").split("## Skills", 1)[1].split("\n## ", 1)[0]
        owned[doc.name] = re.findall(r"^\| `([^`]+)` \|", sec, re.M)
    return owned


# ---- skills ----
skill_names = set()
for skill_dir in sorted(p for p in SKILLS.iterdir() if p.is_dir()) if SKILLS.exists() else []:
    md = skill_dir / "SKILL.md"
    if not md.exists():
        errors.append(f"{skill_dir}: missing SKILL.md")
        continue
    fm, body = frontmatter(md)
    if fm is None:
        continue
    name, desc = fm.get("name"), fm.get("description")
    if name != skill_dir.name:
        errors.append(f"{md}: name '{name}' must equal directory name '{skill_dir.name}'")
    if not name or not SKILL_NAME_RE.match(str(name)):
        errors.append(f"{md}: name must be 1-64 chars of lowercase letters, digits, hyphens")
    elif any(r in name for r in RESERVED):
        errors.append(f"{md}: name contains a reserved word")
    if not desc or not isinstance(desc, str):
        errors.append(f"{md}: description is required")
    else:
        if len(desc) > MAX_DESC:
            errors.append(f"{md}: description is {len(desc)} chars (max {MAX_DESC})")
        if re.search(r"<[^>]+>", desc):
            errors.append(f"{md}: description must not contain XML tags")
        if "use when" not in desc.lower():
            warnings.append(f"{md}: description should say when to use it ('Use when ...')")
    lines = body.count("\n")
    if lines > MAX_BODY_LINES:
        errors.append(f"{md}: body is {lines} lines (keep under {MAX_BODY_LINES})")
    for link in re.findall(r"\]\(([^)#\s]+)\)", body):
        if re.match(r"^[a-z]+:", link) or link.startswith("/"):
            continue
        if not (skill_dir / link).exists() and not (ROOT / link).exists():
            errors.append(f"{md}: linked file '{link}' does not exist")
    skill_names.add(skill_dir.name)

# ---- agents ----
agents = {}
for path in sorted(AGENTS.glob("*.md")):
    fm, body = frontmatter(path)
    if fm is None:
        continue
    name = fm.get("name")
    if not name or not fm.get("description"):
        errors.append(f"{path}: name and description are required")
        continue
    agents[name] = fm
    preload = fm.get("skills") or []
    if len(preload) > MAX_PRELOADED_SKILLS:
        errors.append(f"{path}: {len(preload)} preloaded skills (max {MAX_PRELOADED_SKILLS})")
    for s in preload:
        if s not in skill_names:
            errors.append(f"{path}: preloaded skill '{s}' not found in .claude/skills/")
    if fm.get("color") and fm["color"] not in VALID_COLORS:
        errors.append(f"{path}: invalid color '{fm['color']}'")
    if not (KNOWLEDGE / name).is_dir():
        errors.append(f"{path}: knowledge folder knowledge/{name}/ is missing")
    if f"knowledge/{name}/" not in body:
        errors.append(f"{path}: system prompt does not point to knowledge/{name}/")

if not (KNOWLEDGE / "_shared").is_dir():
    errors.append("knowledge/_shared/ is missing")

# ---- orchestrator wiring ----
settings = ROOT / ".claude" / "settings.json"
if settings.exists():
    import json
    main_agent = json.loads(settings.read_text()).get("agent")
    if main_agent not in agents:
        errors.append(f".claude/settings.json: main agent '{main_agent}' has no agent file")
orch = agents.get("orchestrator")
if orch:
    m = re.search(r"Agent\(([^)]*)\)", str(orch.get("tools", "")))
    routable = {s.strip() for s in m.group(1).split(",")} if m else set()
    for missing in sorted(set(agents) - {"orchestrator"} - routable):
        errors.append(f"orchestrator cannot delegate to '{missing}' (add it to Agent(...) in tools)")
    for unknown in sorted(routable - set(agents)):
        errors.append(f"orchestrator routes to unknown agent '{unknown}'")

# ---- consistency with role docs ----
preloaded = {s for fm in agents.values() for s in (fm.get("skills") or [])}
documented = {s for lst in role_doc_skills().values() for s in lst}
for s in sorted(documented - skill_names):
    errors.append(f"documented skill '{s}' has no .claude/skills/{s}/SKILL.md")
for s in sorted(skill_names - preloaded):
    warnings.append(f"skill '{s}' is not preloaded by any agent")

print(f"Agents: {len(agents)}  Skills: {len(skill_names)}  Documented skills: {len(documented)}")
for w in warnings:
    print("WARN ", w)
for e in errors:
    print("ERROR", e)
print("OK: team wiring is valid" if not errors else f"FAILED: {len(errors)} error(s)")
sys.exit(1 if errors else 0)
