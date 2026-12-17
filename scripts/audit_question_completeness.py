#!/usr/bin/env python3
"""Find only explicit unavailable-answer markers in Aprova360 questions.

Questions whose source is explicitly an image in the original PDF are reported
as pending-source exceptions; they are not silently marked as answered.
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public" / "data"
MARKER = re.compile(
    r"não\s+(?:foi\s+)?(?:explicitad[oa]|encontrad[oa]|localizad[oa])|"
    r"resposta\s+(?:não\s+)?encontrad[oa]|"
    r"gabarito\s+(?:não\s+)?(?:encontrad[oa]|localizad[oa]|disponível)",
    re.IGNORECASE,
)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()

    unresolved = []
    pending_source = []
    invalid = []
    files = sorted(DATA.glob("*/aula-*.json"))
    for file in files:
        try:
            payload = json.loads(file.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as exc:
            invalid.append({"file": str(file.relative_to(ROOT)), "error": str(exc)})
            continue

        for q in payload.get("questions", []):
            raw = str(q.get("gabaritoRaw") or "")
            note = str(q.get("gabaritoNote") or "")
            marker = MARKER.search(raw) or MARKER.search(note)
            if marker:
                item = {
                    "id": q.get("id"),
                    "file": str(file.relative_to(ROOT)),
                    "gabarito": q.get("gabarito"),
                    "marker": marker.group(0),
                }
                statement = str(q.get("statement") or "").lower()
                image_pending = (
                    "imagem no pdf original" in statement
                    or "enunciado/alternativas em imagem" in statement
                    or "não extraível como texto" in statement
                )
                (pending_source if image_pending else unresolved).append(item)

    report = {
        "scope": "Somente marcadores explícitos de resposta não encontrada/não explicitada.",
        "filesScanned": len(files),
        "unresolvedMarkers": len(unresolved),
        "pendingOriginalImageSource": len(pending_source),
        "invalidJsonFiles": invalid,
        "items": unresolved,
        "pendingSourceItems": pending_source,
    }
    rendered = json.dumps(report, ensure_ascii=False, indent=2)
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(rendered + "\n", encoding="utf-8")

    print(f"Arquivos examinados: {len(files)}")
    print(f"Marcadores sem resposta recuperada: {len(unresolved)}")
    print(f"Questões pendentes por dependerem de imagem do PDF original: {len(pending_source)}")
    print(f"Arquivos JSON inválidos: {len(invalid)}")
    for item in unresolved:
        print(f"- {item['id']} ({item['file']}): {item['marker']}")
    return 1 if unresolved or invalid else 0


if __name__ == "__main__":
    raise SystemExit(main())
