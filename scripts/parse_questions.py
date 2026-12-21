#!/usr/bin/env python3
"""Convert the consolidated source markdown files into per-aula JSON for the
APROVADO static site.

The script copies question text as it appears. It does not rewrite wording,
fill gaps, or invent gabaritos, comments, or tips. The only editorial changes
applied are the validated overrides in scripts/editorial_overrides.json, whose
ids are limited to records that had an explicit unavailable-answer marker.

Usage:
  python3 scripts/parse_questions.py
"""

from __future__ import annotations

import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCES = ROOT / "sources"
PUBLIC = ROOT / "public"
DATA = PUBLIC / "data"
OVERRIDES_PATH = ROOT / "scripts" / "editorial_overrides.json"

# Exclusão definitiva do catálogo ativo: questões sem enunciado/alternativas
# recuperáveis do material original. As fontes internas permanecem para rastreabilidade.
EXCLUDED_QUESTION_IDS = frozenset({
    "informatica:11:21",
    "portugues:01:21",
    "portugues:08:3",
    "portugues:09:22",
    "raciocinio:00:32",
    "raciocinio:01:28",
    "raciocinio:06:13",
    "raciocinio:06:20",
    "raciocinio:06:21",
})

# Questões sem alternativas em texto na fonte, retiradas por decisão editorial
# (lista versionada com motivo). Só podem ser excluídas se o parser as marcar
# como não pontuáveis: uma questão respondível nunca sai por engano.
EXCLUDED_UNANSWERABLE_PATH = ROOT / "scripts" / "excluded_questions.json"


def load_unanswerable_exclusions() -> dict[str, str]:
    if not EXCLUDED_UNANSWERABLE_PATH.exists():
        return {}
    data = json.loads(EXCLUDED_UNANSWERABLE_PATH.read_text(encoding="utf-8"))
    out = {}
    for item in data.get("questoes", []):
        qid, reason = item.get("id"), item.get("motivo")
        if not isinstance(qid, str) or not isinstance(reason, str) or not reason.strip():
            raise ValueError(f"excluded_questions.json: item inválido {item!r}")
        out[qid] = reason
    return out


UNANSWERABLE_EXCLUSIONS = load_unanswerable_exclusions()
ALL_EXCLUDED_IDS = EXCLUDED_QUESTION_IDS | frozenset(UNANSWERABLE_EXCLUSIONS)


def load_editorial_overrides() -> dict[str, dict]:
    """Correções pontuais de gabarito já validadas editorialmente (PR #9).

    Elas existem apenas para registros que tinham marcador explícito de
    resposta não encontrada/não explicitada e precisam sobreviver quando o
    parser regenera os JSON a partir de sources/. O overlay não altera
    enunciados, alternativas nem questões fora desse escopo.
    """
    if not OVERRIDES_PATH.exists():
        return {}
    data = json.loads(OVERRIDES_PATH.read_text(encoding="utf-8"))
    if not isinstance(data, dict):
        raise ValueError("editorial_overrides.json deve ser um objeto por id de questão")
    return data


EDITORIAL_OVERRIDES = load_editorial_overrides()
EDITORIAL_OVERRIDE_FIELDS = {
    "gabarito",
    "gabaritoRaw",
    "gabaritoNote",
    "scorable",
    "comment",
}


def apply_editorial_override(question: dict) -> None:
    override = EDITORIAL_OVERRIDES.get(question.get("id"))
    if not override:
        return
    unknown = set(override) - EDITORIAL_OVERRIDE_FIELDS
    if unknown:
        raise ValueError(
            f"editorial_overrides.json: campos não permitidos em {question['id']}: {sorted(unknown)}"
        )
    for field, value in override.items():
        question[field] = value
    if override.get("scorable") is True:
        question["reason"] = None
    elif "ANULAD" in str(question.get("gabaritoRaw") or "").upper():
        question["reason"] = "anulada"

LAYOUT_OVERRIDES_PATH = ROOT / "scripts" / "alternative_layout_overrides.json"


def load_layout_overrides() -> dict[str, dict]:
    """Reordenação de alternativas embaralhadas pela extração do PDF.

    Só vale para registros em que as letras saíram fora do lugar (texto antes
    da letra, duas colunas intercaladas). O parser confere que o texto das
    alternativas é exatamente o texto da fonte, na mesma ordem, sem as letras:
    nenhuma palavra é acrescentada, removida ou trocada, e o gabarito não muda.
    """
    if not LAYOUT_OVERRIDES_PATH.exists():
        return {}
    data = json.loads(LAYOUT_OVERRIDES_PATH.read_text(encoding="utf-8"))
    if not isinstance(data, dict):
        raise ValueError("alternative_layout_overrides.json deve ser um objeto por id de questão")
    return {key: value for key, value in data.items() if not key.startswith("_")}


LAYOUT_OVERRIDES = load_layout_overrides()

AULA_RE = re.compile(r"^# Aula (\d+)\s*[–—-]\s*(.+?)\s*$")
QHEAD_RE = re.compile(r"^### Questão\s+(\d+)(?:\s*\((.*)\))?\s*$")
GAB_RE = re.compile(r"^\*\*Gabarito:\*\*\s*(.*)$")
COM_RE = re.compile(r"^\*\*Comentário:\*\*\s*(.*)$")
IMAGE_RE = re.compile(
    r"^\*\((Enunciado/alternativas em imagem no PDF original[^)]*)\)\*\s*$",
    re.IGNORECASE,
)
FIGURE_RE = re.compile(
    r"^\*\((Figura no PDF original, p\. .+? do arquivo)\)\*\s*$",
    re.IGNORECASE,
)
FIG_IMG_RE = re.compile(r"^!\[([^\]]*)\]\((figs/[^)\s]+)\)\s*$")
FIG_CAP_RE = re.compile(r"^\*(Figura da página \d+ do PDF original[^*]*)\*\s*$")
TEXTO_RE = re.compile(
    r"^\*\(Texto-base:\s*o mesmo da Questão\s+(\d+)[^)]*\)\*\s*$",
    re.IGNORECASE,
)
COMMENT_SPLIT_RE = re.compile(r"(?:Zz)?Comentários:\s*", re.IGNORECASE)
MARKER_RE = re.compile(
    r"(?:(?<=^)|(?<=\n)|(?<=\|)|(?<=\s)|(?<=\.)|(?<=;)|(?<=!)|(?<=\?)|(?<=—)|(?<=–)|(?<=:))"
    r"[ \t]*(?:\*\*)?(?:[-*•●○]\s*)?"
    r"(?:\((?P<a>[A-Ja-j])\)|(?P<b>[A-Ja-j])\))"
    r"(?:\*\*)?[ \t]*"
)
LINE_MARKER_RE = re.compile(
    r"(?m)^[ \t]*(?:[-*•●○]\s*)?(?:\*\*)?(?:\(([A-Ja-j])\)|([A-Ja-j])\))(?:\*\*)?[ \t]*"
)
CE_LINE_RE = re.compile(
    r"^\s*(?:[-*•●○oO]\s*)?(?:\(\s*\)\s*)?"
    r"(?:Certo|Correto)\b.*\b(?:Errado|Incorreto)\s*\.?\s*$",
    re.IGNORECASE,
)
CE_PAIR_RE = re.compile(
    r"^\s*[CE]\s*[-–—]\s*(?:Certo|Errado|Correto|Incorreto)\s*$",
    re.IGNORECASE,
)
CE_LABELED_RE = re.compile(
    r"(?mi)^[ \t]*([CE])\)\s*(Certo|Errado|Correto|Incorreto)\.?\s*$"
)
SEP_ROW_RE = re.compile(r"^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$")

SUBJECTS = (
    {
        "id": "farmacia",
        "name": "Farmácia",
        "file": "Farmacia_Consolidado_Aulas_00-35_4531.md",
        "expected": 1289,
    },
    {
        "id": "portugues",
        "name": "Português",
        "file": "Portugues_Consolidado_Aulas_00-16_9220.md",
        "expected": 2063,
    },
    {
        "id": "informatica",
        "name": "Informática",
        "file": "Informatica_Consolidado_Aulas_00-15.md",
        "expected": 2725,
        "expected_aulas": {
            0: 105,
            1: 127,
            2: 429,
            3: 315,
            4: 58,
            5: 128,
            6: 290,
            7: 225,
            8: 123,
            9: 203,
            10: 140,
            11: 74,
            12: 54,
            13: 174,
            14: 227,
            15: 53,
        },
    },
    {
        "id": "raciocinio",
        "name": "Raciocínio Lógico",
        "file": "Raciocinio_Logico_Consolidado_Aulas_00-15.md",
        "expected": 1815,
        "expected_aulas": {
            0: 259,
            1: 163,
            2: 85,
            3: 119,
            4: 85,
            5: 57,
            6: 126,
            7: 82,
            8: 116,
            9: 200,
            10: 64,
            11: 88,
            12: 114,
            13: 62,
            14: 101,
            15: 94,
        },
    },
    {
        "id": "harrison",
        "name": "Harrison (Autoavaliação)",
        "file": "Harrison_Autoavaliacao_20ed_Consolidado_Secoes_I-X.md",
        "expected": 1281,
        "expected_aulas": {
            1: 156,
            2: 95,
            3: 286,
            4: 171,
            5: 95,
            6: 46,
            7: 118,
            8: 95,
            9: 123,
            10: 96,
        },
    },
)


def clean_alt(chunk: str) -> str:
    lines = []
    for line in chunk.splitlines():
        if SEP_ROW_RE.match(line):
            continue
        if re.fullmatch(r"\s*\|[\s|]*", line):
            continue
        line = line.replace("|", " ")
        lines.append(line.strip())
    text = " ".join(part for part in lines if part)
    text = re.sub(r"[ \t]{2,}", " ", text)
    return text.strip(" -\t")


def acceptable(letters: list[str]) -> bool:
    if len(letters) < 2 or len(set(letters)) != len(letters):
        return False
    ords = sorted(ord(ch) for ch in letters)
    gaps = ords[-1] - ords[0] + 1 - len(ords)
    if gaps == 0:
        return True
    return gaps == 1 and len(letters) >= 4


def _match_letters(pattern: re.Pattern[str], text: str) -> list[tuple[int, int, str]]:
    found = []
    for match in pattern.finditer(text):
        letter = (match.group(1) or match.group(2)).upper()
        found.append((match.start(), match.end(), letter))
    return found


def _best_run(
    matches: list[tuple[int, int, str]], prefer: str | None
) -> list[tuple[int, int, str]] | None:
    best: tuple[tuple[int, int], list[tuple[int, int, str]]] | None = None
    for i in range(len(matches)):
        seen: list[str] = []
        positions: list[tuple[int, int, str]] = []
        for start, end, letter in matches[i:]:
            if letter in seen:
                break
            seen.append(letter)
            positions.append((start, end, letter))
        if not acceptable(seen):
            continue
        if prefer and prefer not in seen:
            continue
        rank = (len(seen), positions[0][0])
        if best is None or rank > best[0]:
            best = (rank, positions)
    return None if best is None else best[1]


def _alts_from_run(text: str, positions: list[tuple[int, int, str]]) -> tuple[str, list[dict]] | None:
    chunks = []
    for idx, (_start, end, letter) in enumerate(positions):
        stop = positions[idx + 1][0] if idx + 1 < len(positions) else len(text)
        chunk = clean_alt(text[end:stop])
        if not chunk:
            return None
        chunks.append({"id": letter, "text": chunk})
    statement = text[: positions[0][0]].rstrip()
    statement = re.sub(r"\n[ \t]*[-*•●○]\s*$", "", statement).rstrip()
    chunks.sort(key=lambda item: item["id"])
    return statement.strip(), chunks


def extract_alternatives(text: str, prefer: str | None = None) -> tuple[str, list[dict]]:
    """Split a trailing alternative block. Line-start markers win over inline
    ones so a letter mentioned inside an option does not swallow the next
    option. If `prefer` (the gabarito letter) is given, only a run that
    contains it is removed from the statement."""
    result = _extract_alternatives_core(text, prefer)
    if prefer and result[1] and _chunk_has_new_sequence(result[1]):
        trailing = _trailing_run(text, prefer)
        if trailing:
            return trailing
    return result


def _extract_alternatives_core(text: str, prefer: str | None) -> tuple[str, list[dict]]:
    line_run = _best_run(_match_letters(LINE_MARKER_RE, text), prefer)
    inline_run = _best_run(_match_letters(MARKER_RE, text), prefer)
    if line_run and inline_run:
        # Uma linha com "c)texto d)texto e)texto" continua o bloco de linhas:
        # o bloco inline vence quando contém todas as letras do bloco de
        # linhas, começa no mesmo marcador e vai além dele.
        line_letters = [letter for _s, _e, letter in line_run]
        inline_letters = [letter for _s, _e, letter in inline_run]
        if (
            len(inline_letters) > len(line_letters)
            and set(line_letters) <= set(inline_letters)
            and set(inline_letters) <= set("ABCDE")
            and inline_run[0][2] == line_run[0][2]
            and abs(inline_run[0][1] - line_run[0][1]) <= 3
        ):
            parsed = _alts_from_run(text, inline_run)
            if parsed:
                return parsed
    if line_run:
        parsed = _alts_from_run(text, line_run)
        if parsed:
            return parsed
    if inline_run:
        parsed = _alts_from_run(text, inline_run)
        if parsed:
            return parsed
    if prefer:
        repaired = _best_run(_repair_letters(_match_letters(MARKER_RE, text)), prefer)
        if repaired:
            parsed = _alts_from_run(text, repaired)
            if parsed:
                return parsed
        # Blocos impressos como f)–j) no lugar de a)–e).
        shifted_matches = [
            (s, e, chr(ord(letter) - 5))
            for s, e, letter in _match_letters(MARKER_RE, text)
            if "F" <= letter <= "J"
        ]
        if [letter for _s, _e, letter in shifted_matches] == list("ABCDE"):
            parsed = _alts_from_run(text, shifted_matches)
            if parsed:
                return parsed
    if prefer:
        # A clean printed block that simply does not contain that letter
        # (for example options labeled F–J) stays intact and unscored later.
        for run in (
            _best_run(_match_letters(LINE_MARKER_RE, text), None),
            _best_run(_match_letters(MARKER_RE, text), None),
        ):
            if not run:
                continue
            letters = {letter for _s, _e, letter in run}
            if prefer in letters:
                continue
            parsed = _alts_from_run(text, run)
            if parsed:
                return parsed
    return text.strip(), []


TRAILING_MARKERS_RE = re.compile(
    r"(?:\s*(?:[-*•●○]\s*)?(?:\*\*)?(?:\([A-Ja-j]\)|[A-Ja-j]\))(?:\*\*)?)+\s*$"
)
FOREIGN_CITATION_RE = re.compile(r"\s\([^()\n]{2,60}/[^()\n]*\d[^()\n]*\)\s+\S")
MIXED_COMMENT_RE = re.compile(r"\bA alternativa [A-E] está (?:correta|incorreta)\b", re.IGNORECASE)
BLANK_ALTS_NOTE = "Alternativas em imagem no PDF original (não extraíveis como texto)."


def _norm_words(text: str) -> str:
    return " ".join(text.replace("|", " ").split())


def apply_layout_override(qid: str, body: str) -> tuple[str, list[dict]] | None:
    override = LAYOUT_OVERRIDES.get(qid)
    if not override:
        return None
    alts = override.get("alternatives")
    if not isinstance(alts, list) or len(alts) < 2:
        raise ValueError(f"{qid}: alternative_layout_overrides.json sem alternativas")
    first = alts[0]["text"]
    cut = body.find(first)
    if cut < 0:
        raise ValueError(f"{qid}: texto da alternativa {alts[0]['id']} não está na fonte")
    statement = TRAILING_MARKERS_RE.sub("", body[:cut]).rstrip()
    tail = MARKER_RE.sub(" ", body[cut:])
    tail = re.sub(r"(?m)^\s*[-*•●○]\s*", " ", tail)
    joined = " ".join(alt["text"] for alt in alts)
    if _norm_words(tail) != _norm_words(joined):
        raise ValueError(
            f"{qid}: alternative_layout_overrides.json não reproduz o texto da fonte"
        )
    letters = [alt["id"] for alt in alts]
    if letters != sorted(letters) or not acceptable(letters):
        raise ValueError(f"{qid}: letras inválidas no override de layout")
    return statement.strip(), [{"id": alt["id"], "text": alt["text"].strip()} for alt in alts]


def _repair_letters(matches: list[tuple[int, int, str]]) -> list[tuple[int, int, str]]:
    """Corrige uma letra repetida que ocupa o lugar de uma ausente.

    Ex.: "c) Didanosina e) Etravirina e) Lamivudina" (o 1º "e)" é o "d)") e
    "d) tem. D) existem." (o 2º "d)" é o "e)"). Só troca quando a letra
    esperada não aparece em nenhum outro marcador do bloco.
    """
    letters = [letter for _s, _e, letter in matches]
    present = set(letters)
    fixed = list(letters)
    for i in range(1, len(fixed)):
        prev = fixed[i - 1]
        expected = chr(ord(prev) + 1)
        if expected in present:
            continue
        nxt = fixed[i + 1] if i + 1 < len(fixed) else None
        if fixed[i] == nxt and fixed[i] > expected:
            fixed[i] = expected
            present.add(expected)
        elif fixed[i] == prev and (nxt is None or nxt > expected):
            fixed[i] = expected
            present.add(expected)
    return [(s, e, fixed[i]) for i, (s, e, _l) in enumerate(matches)]


def _trailing_run(text: str, prefer: str) -> tuple[str, list[dict]] | None:
    """Alternativas são o bloco final. Quando o enunciado traz uma lista
    rotulada a)–e) (colunas para relacionar) seguida das alternativas a)–d),
    o bloco que vai até o fim do texto e começa em A é o das alternativas."""
    matches = _match_letters(MARKER_RE, text)
    for i, (_s, _e, letter) in enumerate(matches):
        if letter != "A" or i == 0:
            continue
        seen: list[str] = []
        run = []
        for item in matches[i:]:
            if item[2] in seen:
                break
            seen.append(item[2])
            run.append(item)
        if len(run) != len(matches) - i or len(run) < 3:
            continue
        if not acceptable(seen) or prefer not in seen:
            continue
        parsed = _alts_from_run(text, run)
        if parsed:
            return parsed
    return None


def _chunk_has_new_sequence(alts: list[dict]) -> bool:
    return any(re.search(r"(?:^|\s)a\)\s*\S", alt["text"]) for alt in alts)


def parse_gabarito(raw: str) -> dict:
    text = raw.strip()
    lowered = text.lower()
    if "não explicitado" in lowered or "nao explicitado" in lowered:
        return {
            "key": None,
            "raw": text,
            "note": None,
            "scorable": False,
            "reason": "nao_explicitado",
        }
    if re.match(r"ANULAD[AO]\b", text, re.IGNORECASE):
        return {
            "key": None,
            "raw": text,
            "note": None,
            "scorable": False,
            "reason": "anulada",
        }
    match = re.match(
        r"^(?P<key>CERT[AO]|ERRAD[AO]|CORRET[AO]|INCORRET[AO]|[A-G])\b(?P<rest>.*)$",
        text,
        re.IGNORECASE,
    )
    if not match:
        return {
            "key": None,
            "raw": text,
            "note": text or None,
            "scorable": False,
            "reason": "unparsed",
        }
    key = match.group("key").upper()
    rest = match.group("rest").strip()
    rest = rest.strip("*").strip()
    rest = re.sub(r"^[\s*:（(–—-]+", "", rest).strip()
    rest = rest.strip("*").strip()
    rest = re.sub(r"\)\s*$", "", rest).strip() if rest.endswith(")") and "obs" in rest.lower() else rest
    # Keep the observation text, drop only a wrapping parenthesis that belonged to the key.
    if rest.endswith(")") and rest.lower().startswith("conforme"):
        rest = rest[:-1].strip()
    note = rest or None
    if key in {"CERTO", "CERTA", "CORRETO", "CORRETA"}:
        norm = "CERTO"
    elif key in {"ERRADO", "ERRADA", "INCORRETO", "INCORRETA"}:
        norm = "ERRADO"
    else:
        norm = key
    return {
        "key": norm,
        "raw": text,
        "note": note,
        "scorable": True,
        "reason": None,
    }


def strip_ce_lines(statement: str) -> str:
    kept = []
    for line in statement.splitlines():
        if CE_LINE_RE.match(line) or CE_PAIR_RE.match(line):
            continue
        kept.append(line)
    return "\n".join(kept).strip()


def extract_figures(lines: list[str]) -> tuple[list[str], list[dict]]:
    """Take '![alt](figs/...)' lines (plus the italic caption line right after)
    out of a block of lines. Returns the remaining lines and the figure list."""
    kept: list[str] = []
    figures: list[dict] = []
    for line in lines:
        stripped = line.strip()
        img = FIG_IMG_RE.match(stripped)
        if img:
            figures.append({"src": img.group(2), "alt": img.group(1).strip(), "caption": ""})
            continue
        cap = FIG_CAP_RE.match(stripped)
        if cap and figures and not figures[-1]["caption"]:
            figures[-1]["caption"] = cap.group(1).strip()
            continue
        kept.append(line)
    return kept, figures


def parse_question(block: list[str], aula_n: int, subject: str) -> dict:
    header = QHEAD_RE.match(block[0])
    if not header:
        raise ValueError(f"cabeçalho inválido: {block[0]!r}")
    number = int(header.group(1))
    source = (header.group(2) or "").strip()
    gab_i = next(i for i, line in enumerate(block) if GAB_RE.match(line))
    gab_raw = GAB_RE.match(block[gab_i]).group(1).strip()
    com_i = next((i for i in range(gab_i + 1, len(block)) if COM_RE.match(block[i])), None)
    if com_i is not None:
        first = COM_RE.match(block[com_i]).group(1)
        comment_lines = ([first] if first else []) + block[com_i + 1 :]
        comment = "\n".join(comment_lines).strip()
    else:
        comment = "\n".join(block[gab_i + 1 :]).strip()

    comment_figures: list[dict] = []
    if comment:
        comment_lines_kept, comment_figures = extract_figures(comment.splitlines())
        comment = "\n".join(comment_lines_kept).strip()
    body_lines, figures = extract_figures(block[1:gab_i])
    image_note = None
    figure_notes = []
    texto_ref = None
    kept_body = []
    for line in body_lines:
        image_match = IMAGE_RE.match(line.strip())
        figure_match = FIGURE_RE.match(line.strip())
        texto_match = TEXTO_RE.match(line.strip())
        if image_match and image_note is None:
            image_note = image_match.group(1).strip()
            continue
        if figure_match:
            figure_notes.append(figure_match.group(1).strip())
            continue
        if texto_match and texto_ref is None:
            texto_ref = int(texto_match.group(1))
            continue
        kept_body.append(line)
    body = "\n".join(kept_body).strip()
    inline_comment = None
    split = COMMENT_SPLIT_RE.search(body)
    if split and not comment:
        inline_comment = body[split.end() :].strip()
        body = body[: split.start()].rstrip()
        comment = inline_comment

    gab = parse_gabarito(gab_raw)
    word_key = bool(re.match(r"^(CERT[AO]|ERRAD[AO]|CORRET[AO]|INCORRET[AO])\b", gab_raw, re.IGNORECASE))
    labeled = {letter.upper(): word.lower() for letter, word in CE_LABELED_RE.findall(body)}
    force_ce = labeled.get("C", "").startswith("cert") and labeled.get("E", "").startswith("errad")
    if force_ce:
        body = CE_LABELED_RE.sub("", body).strip()
        word_key = True
        if gab["key"] == "C":
            gab["key"] = "CERTO"
        elif gab["key"] == "E":
            gab["key"] = "ERRADO"
    prefer = None
    if not word_key and gab["key"] in set("ABCDEFG"):
        prefer = gab["key"]
    qid = f"{subject}:{aula_n:02d}:{number}"
    layout_note = None
    alt_problem = None
    layout = None if word_key else apply_layout_override(qid, body)
    if word_key:
        # Julgue-style items sometimes quote lettered examples inside the stem.
        statement, alts = body.strip(), []
    elif layout:
        statement, alts = layout
    else:
        statement, alts = extract_alternatives(body, prefer)
        if prefer and not alts and MARKER_RE.search(body):
            # Só as letras foram extraídas (alternativas em imagem no PDF) ou
            # elas saíram embaralhadas. Nada de botões vazios: a questão fica
            # sem pontuação, com gabarito e comentário visíveis.
            statement = TRAILING_MARKERS_RE.sub("", body).strip()
            alt_problem = "alternativas_sem_texto"
            layout_note = BLANK_ALTS_NOTE
        if alts and FOREIGN_CITATION_RE.search(alts[-1]["text"]):
            # Outra questão colada no fim da última alternativa.
            last = alts[-1]["text"]
            foreign = FOREIGN_CITATION_RE.search(last)
            if MARKER_RE.search(last[foreign.start():]):
                alts[-1]["text"] = last[: foreign.start()].rstrip()
        if any(MIXED_COMMENT_RE.search(alt["text"]) for alt in alts):
            # Comentário e outra questão misturados nas alternativas.
            alt_problem = "fonte_mesclada"

    qtype = "open"
    if image_note and not statement and not alts:
        qtype = "image"
    elif alts:
        qtype = "mc"
    elif word_key or gab["key"] in {"CERTO", "ERRADO"} or (
        gab["key"] in {"C", "E"} and not alts
    ):
        qtype = "ce"
        statement = strip_ce_lines(statement or body)

    if qtype == "ce":
        if gab["key"] == "C":
            gab["key"] = "CERTO"
        elif gab["key"] == "E":
            gab["key"] = "ERRADO"
        statement = re.sub(
            r"(?:[ \t]*[oO•●○]\s*)?(?:\(\s*\)\s*)?Certo\s+(?:[oO•●○]\s*)?(?:\(\s*\)\s*)?Errado\.?\s*$",
            "",
            statement or "",
            flags=re.IGNORECASE,
        ).strip()
        if gab["scorable"] and gab["key"] in {"CERTO", "ERRADO"}:
            alts = [
                {"id": "CERTO", "text": "Certo"},
                {"id": "ERRADO", "text": "Errado"},
            ]
        else:
            alts = [
                {"id": "CERTO", "text": "Certo"},
                {"id": "ERRADO", "text": "Errado"},
            ]
            gab["scorable"] = False

    if qtype == "mc" and gab["key"] in set("ABCDEFG"):
        ids = {alt["id"] for alt in alts}
        if gab["scorable"] and gab["key"] not in ids:
            # A fonte não traz o texto da alternativa do gabarito: não se
            # acrescenta letra vazia para não pontuar uma resposta invisível.
            gab["scorable"] = False
            gab["reason"] = "gabarito_fora_das_alternativas"

    if alt_problem:
        gab["scorable"] = False
        gab["reason"] = alt_problem

    if qtype == "image":
        statement = image_note or statement

    if qtype == "open" and gab["key"] in set("ABCDEFG"):
        gab["scorable"] = False
        gab["reason"] = gab["reason"] or "sem_alternativas"

    record = {
        "id": f"{subject}:{aula_n:02d}:{number}",
        "n": number,
        "source": source,
        "statement": statement.strip(),
        "alternatives": alts,
        "type": qtype,
        "gabarito": gab["key"] if gab["scorable"] else None,
        "gabaritoRaw": gab["raw"],
        "gabaritoNote": gab["note"],
        "scorable": bool(gab["scorable"]),
        "reason": gab["reason"],
        "comment": comment,
        "imageOnly": qtype == "image" or bool(image_note and not alts and qtype != "mc"),
        "imageNote": image_note,
        "textoBaseRef": texto_ref,
        "figureNote": "\n".join(figure_notes + ([layout_note] if layout_note else [])),
        "figures": figures,
        "commentFigures": comment_figures,
    }
    if image_note and qtype != "image":
        record["imageOnly"] = False
    if image_note and not record["statement"]:
        record["statement"] = image_note
        record["imageOnly"] = True
        record["type"] = "image"
    if record["imageOnly"]:
        # The statement is only the PDF note, so the item cannot be answered.
        record["type"] = "image"
        record["scorable"] = False
        record["gabarito"] = None
        record["alternatives"] = []
        record["reason"] = record["reason"] or "imagem"
    return record


def parse_file(subject: dict) -> tuple[list[dict], dict]:
    path = SOURCES / subject["file"]
    lines = path.read_text(encoding="utf-8").splitlines()
    aulas_at = [(i, AULA_RE.match(line)) for i, line in enumerate(lines) if AULA_RE.match(line)]
    q_at = [i for i, line in enumerate(lines) if line.startswith("### Questão")]
    parsed_aulas = []
    failures = []
    excluded_seen: set[str] = set()
    for index, (start, match) in enumerate(aulas_at):
        end = aulas_at[index + 1][0] if index + 1 < len(aulas_at) else len(lines)
        number = int(match.group(1))
        title = match.group(2).strip()
        q_lines = [i for i in q_at if start <= i < end]
        questions = []
        for qi, qstart in enumerate(q_lines):
            qend = q_lines[qi + 1] if qi + 1 < len(q_lines) else end
            # Stop before a following aula heading if it sits inside the slice.
            block = lines[qstart:qend]
            try:
                question = parse_question(block, number, subject["id"])
                if question["id"] in EXCLUDED_QUESTION_IDS:
                    continue
                if question["id"] in UNANSWERABLE_EXCLUSIONS:
                    if question["scorable"]:
                        raise ValueError(
                            f"{question['id']} está pontuável; não pode ser excluída por excluded_questions.json"
                        )
                    excluded_seen.add(question["id"])
                    continue
                apply_editorial_override(question)
                questions.append(question)
            except Exception as exc:  # noqa: BLE001 - report and continue
                failures.append(
                    {
                        "aula": number,
                        "header": block[0] if block else "",
                        "error": str(exc),
                    }
                )
        by_n = {q["n"]: q for q in questions}
        unresolved = []
        for question in questions:
            ref = question.get("textoBaseRef")
            if not ref:
                continue
            seen = set()
            cursor = by_n.get(ref)
            root = None
            while cursor and cursor["n"] not in seen:
                seen.add(cursor["n"])
                if not cursor.get("textoBaseRef") or cursor["textoBaseRef"] == cursor["n"]:
                    root = cursor
                    break
                cursor = by_n.get(cursor["textoBaseRef"])
            if ref == question["n"]:
                # The passage is already in this question; the note only
                # points at itself ("não repetido aqui").
                continue
            if root and root.get("statement"):
                question["textoBase"] = {"questao": root["n"], "text": root["statement"]}
            else:
                question["textoBase"] = None
                question["textoBaseMissing"] = True
                unresolved.append(question["n"])
                note = f"(Texto-base: o mesmo da Questão {ref}, acima.)"
                if note not in question["statement"]:
                    question["statement"] = (note + "\n\n" + question["statement"]).strip()
        for question in questions:
            question.pop("textoBaseRef", None)
        parsed_aulas.append(
            {
                "n": number,
                "slug": f"{number:02d}",
                "title": title,
                "questions": questions,
                "unresolvedTexto": unresolved,
            }
        )
    total = sum(len(aula["questions"]) for aula in parsed_aulas)
    missing = sorted(
        qid for qid in UNANSWERABLE_EXCLUSIONS
        if qid.startswith(subject["id"] + ":") and qid not in excluded_seen
    )
    if missing:
        failures.append({"aula": None, "header": "", "error": f"exclusões sem questão na fonte: {missing}"})
    header_count = len(q_at) - sum(1 for question_id in ALL_EXCLUDED_IDS if question_id.startswith(subject["id"] + ":"))
    report = {
        "subject": subject["id"],
        "name": subject["name"],
        "source": subject["file"],
        "headerCount": header_count,
        "parsed": total,
        "expected": subject["expected"],
        "failures": failures,
        "aulas": [],
    }
    for aula in parsed_aulas:
        questions = aula["questions"]
        reasons: dict[str, int] = {}
        types: dict[str, int] = {}
        for question in questions:
            types[question["type"]] = types.get(question["type"], 0) + 1
            if question.get("reason"):
                reasons[question["reason"]] = reasons.get(question["reason"], 0) + 1
        mismatch = [
            {
                "n": q["n"],
                "gabaritoRaw": q["gabaritoRaw"],
                "alts": [a["id"] for a in q["alternatives"]],
                "type": q["type"],
                "reason": q["reason"],
            }
            for q in questions
            if q["reason"]
            in {
                "gabarito_fora_das_alternativas",
                "sem_alternativas",
                "unparsed",
                "alternativas_sem_texto",
                "fonte_mesclada",
            }
        ]
        empty_statement = [q["n"] for q in questions if not q["statement"] and not q.get("imageNote")]
        missing_comment = [q["n"] for q in questions if not q["comment"]]
        report["aulas"].append(
            {
                "n": aula["n"],
                "title": aula["title"],
                "count": len(questions),
                "scorable": sum(1 for q in questions if q["scorable"]),
                "types": types,
                "reasons": reasons,
                "unresolvedTexto": aula["unresolvedTexto"],
                "emptyStatement": empty_statement,
                "missingComment": missing_comment,
                "anomalies": mismatch[:12],
                "anomalyCount": len(mismatch),
            }
        )
    report["scorable"] = sum(item["scorable"] for item in report["aulas"])
    report["unresolvedTexto"] = sum(len(item["unresolvedTexto"]) for item in report["aulas"])
    report["missingComment"] = sum(len(item["missingComment"]) for item in report["aulas"])
    report["anomalyCount"] = sum(item["anomalyCount"] for item in report["aulas"])
    report["imageOnly"] = sum(
        1 for aula in parsed_aulas for q in aula["questions"] if q["imageOnly"]
    )
    report["withTextoBase"] = sum(
        1 for aula in parsed_aulas for q in aula["questions"] if q.get("textoBase")
    )
    return parsed_aulas, report


def public_question(question: dict) -> dict:
    out = {
        "id": question["id"],
        "n": question["n"],
        "source": question["source"],
        "statement": question["statement"],
        "alternatives": question["alternatives"],
        "type": question["type"],
        "gabarito": question["gabarito"],
        "gabaritoRaw": question["gabaritoRaw"],
        "gabaritoNote": question["gabaritoNote"],
        "scorable": question["scorable"],
        "comment": question["comment"],
        "imageOnly": question["imageOnly"],
    }
    if question.get("imageNote"):
        out["imageNote"] = question["imageNote"]
    if question.get("figureNote"):
        out["figureNote"] = question["figureNote"]
    if question.get("figures"):
        out["figures"] = question["figures"]
    if question.get("commentFigures"):
        out["commentFigures"] = question["commentFigures"]
    if question.get("textoBase"):
        out["textoBase"] = question["textoBase"]
    if question.get("textoBaseMissing"):
        out["textoBaseMissing"] = True
    return out


def write_subject(subject: dict, aulas: list[dict]) -> None:
    folder = DATA / subject["id"]
    folder.mkdir(parents=True, exist_ok=True)
    index = {
        "id": subject["id"],
        "name": subject["name"],
        "aulas": [
            {
                "n": aula["n"],
                "slug": aula["slug"],
                "title": aula["title"],
                "count": len(aula["questions"]),
                "scorable": sum(1 for q in aula["questions"] if q["scorable"]),
                "file": f"aula-{aula['slug']}.json",
            }
            for aula in aulas
        ],
    }
    (folder / "index.json").write_text(
        json.dumps(index, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    for aula in aulas:
        payload = {
            "subject": subject["id"],
            "name": subject["name"],
            "aula": aula["n"],
            "slug": aula["slug"],
            "title": aula["title"],
            "questions": [public_question(q) for q in aula["questions"]],
        }
        (folder / f"aula-{aula['slug']}.json").write_text(
            json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )


def file_list(include_figs: bool = True) -> list[str]:
    files = []
    # Ordenação explícita por caminho POSIX: o PurePath do Windows ordena
    # ignorando maiúsculas/minúsculas e produziria outro hash no Linux.
    paths = sorted(
        PUBLIC.rglob("*"),
        key=lambda item: item.relative_to(PUBLIC).as_posix(),
    )
    for path in paths:
        if not path.is_file():
            continue
        rel = path.relative_to(PUBLIC).as_posix()
        if rel in {"sw.js", "version.js", "data/precache.json", "data/relatorio.json"}:
            continue
        # figs/ (figuras do Harrison, ~17 MB) entram no hash da versão, mas não
        # no precache: o service worker as guarda ao serem vistas pela 1ª vez.
        if not include_figs and rel.startswith("figs/"):
            continue
        files.append(rel)
    return files


HASH_TEXT_EXTENSIONS = {
    ".css",
    ".html",
    ".js",
    ".json",
    ".md",
    ".svg",
    ".txt",
    ".webmanifest",
    ".xml",
}


def hashable_bytes(path: Path) -> bytes:
    """Bytes usados no hash de versão.

    Git pode normalizar CRLF/LF conforme a plataforma; o hash precisa ser o
    mesmo em Windows e Linux para que o service worker e o precache gerados no
    CI coincidam com os ativos versionados. Para arquivos de texto, normalizamos
    as quebras de linha antes de calcular o hash. Binários permanecem intactos.
    """
    data = path.read_bytes()
    if path.suffix.lower() in HASH_TEXT_EXTENSIONS:
        data = data.replace(b"\r\n", b"\n").replace(b"\r", b"\n")
    return data


def write_version_and_sw(template: str) -> str:
    digest = hashlib.sha256()
    for rel in file_list():
        digest.update(rel.encode())
        digest.update(hashable_bytes(PUBLIC / rel))
    version = digest.hexdigest()[:16]
    files = file_list(include_figs=False)
    for extra in ("index.html", "manifest.json", "version.js"):
        if extra not in files:
            files.append(extra)
    precache = {"version": version, "files": files}
    (DATA / "precache.json").write_text(
        json.dumps(precache, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    (PUBLIC / "version.js").write_text(
        f"self.APROVA360_VERSION={json.dumps(version)};\n",
        encoding="utf-8",
    )
    sw = template.replace("__CACHE_VERSION__", version)
    (PUBLIC / "sw.js").write_text(sw, encoding="utf-8")
    return version


SHELL_FILES = [
    "index.html",
    "manifest.webmanifest",
    "css/app.css",
    "js/app.js",
    "icons/icon-192.png",
    "icons/icon-512.png",
    "icons/icon-maskable-192.png",
    "icons/icon-maskable-512.png",
    "icons/apple-touch-icon.png",
]


def main() -> int:
    reports = []
    ok = True
    for subject in SUBJECTS:
        aulas, report = parse_file(subject)
        write_subject(subject, aulas)
        reports.append(report)
        print(
            f"{subject['name']}: cabeçalhos {report['headerCount']}, "
            f"extraídas {report['parsed']}, pontuáveis {report['scorable']}, "
            f"imagens {report['imageOnly']}, texto-base {report['withTextoBase']}, "
            f"texto-base sem origem {report['unresolvedTexto']}, "
            f"sem comentário {report['missingComment']}, "
            f"anomalias {report['anomalyCount']}, falhas {len(report['failures'])}"
        )
        for aula in report["aulas"]:
            extra = ""
            if aula["reasons"]:
                extra = " | " + ", ".join(f"{k}={v}" for k, v in sorted(aula["reasons"].items()))
            print(
                f"  Aula {aula['n']:02d} {aula['title']}: {aula['count']} questões, "
                f"{aula['scorable']} pontuáveis{extra}"
            )
        if report["parsed"] != report["expected"] or report["parsed"] != report["headerCount"]:
            ok = False
        if report["failures"]:
            ok = False
        expected_aulas = subject.get("expected_aulas")
        if expected_aulas:
            got = {aula["n"]: aula["count"] for aula in report["aulas"]}
            if got != expected_aulas:
                ok = False
                print(f"ERRO: contagem por aula de {subject['name']} não bate.", file=sys.stderr)
                for number, count in sorted(expected_aulas.items()):
                    actual = got.get(number)
                    if actual != count:
                        print(f"  aula {number:02d}: extraídas {actual}, esperado {count}", file=sys.stderr)
    (DATA / "relatorio.json").write_text(
        json.dumps(reports, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    # Assertions on known items, so a format drift fails the script.
    farm = json.loads((DATA / "farmacia" / "aula-00.json").read_text(encoding="utf-8"))
    q1 = farm["questions"][0]
    assert q1["n"] == 1 and q1["gabarito"] == "E" and len(q1["alternatives"]) == 5, q1["id"]
    q4 = next(q for q in farm["questions"] if q["n"] == 4)
    # Gabarito recuperado do comentário na PR #9 (ver editorial_overrides.json).
    assert q4["scorable"] is True and q4["gabarito"] == "E" and q4["comment"], q4["gabaritoRaw"]
    port = json.loads((DATA / "portugues" / "aula-00.json").read_text(encoding="utf-8"))
    q3 = next(q for q in port["questions"] if q["n"] == 3)
    assert q3["type"] == "ce" and q3["gabarito"] == "ERRADO", q3
    aula1 = json.loads((DATA / "portugues" / "aula-01.json").read_text(encoding="utf-8"))
    q81 = next(q for q in aula1["questions"] if q["n"] == 81)
    assert q81.get("textoBase") and "140 toques" in q81["textoBase"]["text"], "texto-base"
    assert all(q["id"] != "portugues:01:21" for q in aula1["questions"])
    info06 = json.loads((DATA / "informatica" / "aula-06.json").read_text(encoding="utf-8"))
    q99 = next(q for q in info06["questions"] if q["n"] == 99)
    assert q99["type"] == "ce" and q99["gabarito"] == "ERRADO" and q99["scorable"], q99
    info07 = json.loads((DATA / "informatica" / "aula-07.json").read_text(encoding="utf-8"))
    qimg = next(q for q in info07["questions"] if q["n"] == 2)
    assert qimg["imageOnly"] and qimg["scorable"] is False, qimg
    logica = json.loads((DATA / "raciocinio" / "index.json").read_text(encoding="utf-8"))
    expected = next(item for item in SUBJECTS if item["id"] == "raciocinio")["expected_aulas"]
    got = {aula["n"]: aula["count"] for aula in logica["aulas"]}
    assert got == expected, got
    assert sum(got.values()) == 1815
    harrison = json.loads((DATA / "harrison" / "index.json").read_text(encoding="utf-8"))
    expected_h = next(item for item in SUBJECTS if item["id"] == "harrison")["expected_aulas"]
    got_h = {aula["n"]: aula["count"] for aula in harrison["aulas"]}
    assert got_h == expected_h, got_h
    assert sum(got_h.values()) == 1281
    sec1 = json.loads((DATA / "harrison" / "aula-01.json").read_text(encoding="utf-8"))
    q43 = next(q for q in sec1["questions"] if q["n"] == 43)
    assert q43["scorable"] and q43["gabarito"] == "C", q43["gabaritoRaw"]
    assert [f["src"] for f in q43.get("figures", [])] == ["figs/harrison/secaoI_q043_a.jpg"], q43.get("figures")
    assert q43["figures"][0]["caption"] == "Figura da página 17 do PDF original", q43["figures"]
    assert "Figura da página" not in q43["statement"] and "![" not in q43["statement"]
    assert "![" not in q43["comment"]
    for aula_h in harrison["aulas"]:
        pack_h = json.loads((DATA / "harrison" / aula_h["file"]).read_text(encoding="utf-8"))
        for q_h in pack_h["questions"]:
            for fig_h in q_h.get("figures", []) + q_h.get("commentFigures", []):
                assert (PUBLIC / fig_h["src"]).is_file(), f"imagem ausente: {fig_h['src']}"
    if not ok:
        print("ERRO: contagem ou falha de parse.", file=sys.stderr)
        return 1
    template_path = ROOT / "scripts" / "sw.template.js"
    if template_path.exists():
        version = write_version_and_sw(template_path.read_text(encoding="utf-8"))
        print(f"Service worker {version}")
    print("Parse ok.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
