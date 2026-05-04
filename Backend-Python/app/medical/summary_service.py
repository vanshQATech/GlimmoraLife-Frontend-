"""Medical summary generator — port of medical-summary.service.ts.

Uses Anthropic when ANTHROPIC_API_KEY is set, falls back to a heuristic.
"""
from __future__ import annotations

import json
import logging
import re
from typing import Any, Dict, List, Optional, TypedDict

from app.integrations import anthropic

logger = logging.getLogger("medical-summary")

PROMPT_VERSION = "med-sum-v1"
SYSTEM_PROMPT = """You are a medical underwriting assistant for a life and health insurance platform. Given the applicant's declared data, uploaded document names, and reviewer notes, write a concise medical summary (under 200 words) suitable for an underwriter. Flag contradictions between declared facts and what documents/notes suggest. Output ONLY valid JSON with this exact shape, no markdown fences, no commentary:
{
  "summary": string,
  "findings": [{ "label": string, "value": string, "severity": "low"|"medium"|"high" }],
  "contradictions": [{ "declared": string, "observed": string }]
}"""


class SummaryResult(TypedDict):
    summary: str
    findings: List[Dict[str, Any]]
    contradictions: List[Dict[str, Any]]
    source: str
    promptVersion: Optional[str]


class SummaryInput(TypedDict):
    customer: Dict[str, Any]
    medical: Dict[str, Any]
    documents: List[Dict[str, Any]]
    notes: List[Dict[str, Any]]


async def generate(payload: SummaryInput) -> SummaryResult:
    if anthropic.has_api_key():
        try:
            return await _generate_ai(payload)
        except Exception as exc:
            logger.warning("AI summary failed, using heuristic. Reason: %s", exc)
    return _generate_heuristic(payload)


async def _generate_ai(payload: SummaryInput) -> SummaryResult:
    body = {
        "customer": payload.get("customer", {}),
        "medical": payload.get("medical", {}),
        "documents": [{"name": d["name"], "type": d.get("docType")} for d in payload.get("documents", [])],
        "notes": [n["text"] for n in payload.get("notes", [])],
    }
    text = await anthropic.ask(json.dumps(body), system=SYSTEM_PROMPT, max_tokens=800, temperature=0.2)
    json_text = _extract_json(text)
    parsed = json.loads(json_text)
    return {
        "summary": str(parsed.get("summary", "")).strip(),
        "findings": [_coerce_finding(f) for f in (parsed.get("findings") or []) if isinstance(f, dict)],
        "contradictions": parsed.get("contradictions") or [],
        "source": "anthropic-claude-haiku-4-5",
        "promptVersion": PROMPT_VERSION,
    }


def _coerce_finding(raw: Dict[str, Any]) -> Dict[str, Any]:
    sev = str(raw.get("severity") or "low").lower()
    if sev not in ("low", "medium", "high"):
        sev = "low"
    return {
        "label": str(raw.get("label") or "").strip(),
        "value": str(raw.get("value") or "").strip(),
        "severity": sev,
    }


def _extract_json(text: str) -> str:
    fenced = re.search(r"```(?:json)?\s*([\s\S]+?)\s*```", text)
    return fenced.group(1) if fenced else text.strip()


def _to_float(value) -> float:
    digits = re.sub(r"[^0-9.]", "", str(value or ""))
    try:
        return float(digits) if digits else 0.0
    except ValueError:
        return 0.0


def _generate_heuristic(payload: SummaryInput) -> SummaryResult:
    findings: List[Dict[str, Any]] = []
    contradictions: List[Dict[str, Any]] = []
    customer = payload.get("customer") or {}
    medical = payload.get("medical") or {}

    smoker = bool(medical.get("smoker"))
    findings.append({"label": "Smoker", "value": "Yes" if smoker else "No", "severity": "high" if smoker else "low"})

    pre = (medical.get("preExisting") or "").lower().strip()
    if pre and pre not in ("none", "nil", "no"):
        if re.search(r"cardiac|copd|cancer|stroke|kidney|liver", pre):
            sev = "high"
        elif re.search(r"diabet|hypertens|asthma|thyroid", pre):
            sev = "medium"
        else:
            sev = "low"
        findings.append({"label": "Pre-existing", "value": medical.get("preExisting") or "", "severity": sev})
    else:
        findings.append({"label": "Pre-existing", "value": "None declared", "severity": "low"})

    height_cm = _to_float(medical.get("height"))
    weight_kg = _to_float(medical.get("weight"))
    bmi: Optional[float] = None
    if height_cm > 0 and weight_kg > 0:
        bmi = weight_kg / ((height_cm / 100) ** 2)
        if bmi >= 30:
            sev = "high"
        elif bmi >= 27 or bmi < 18:
            sev = "medium"
        else:
            sev = "low"
        findings.append({"label": "BMI", "value": f"{bmi:.1f}", "severity": sev})

    age = customer.get("age")
    if isinstance(age, (int, float)) and age >= 55:
        findings.append({"label": "Age band", "value": f"{int(age)} (senior)", "severity": "medium"})

    corpus_parts: List[str] = []
    for d in payload.get("documents", []):
        corpus_parts.append(str(d.get("name", "")).lower())
    for n in payload.get("notes", []):
        corpus_parts.append(str(n.get("text", "")).lower())
    corpus = " \n ".join(corpus_parts)

    if medical.get("smoker") is False and re.search(r"\bsmok|tobacco|nicotine\b", corpus):
        contradictions.append(
            {"declared": "Non-smoker", "observed": "Smoking-related evidence appears in documents/notes"}
        )
    if (not pre or pre == "none") and re.search(r"diabet|hypertens|cardiac|copd|asthma", corpus):
        contradictions.append(
            {"declared": "No pre-existing conditions", "observed": "Chronic condition referenced in documents/notes"}
        )

    name = customer.get("name") or "unknown"
    age_part = f", age {customer['age']}" if customer.get("age") else ""
    occ_part = f", {customer['occupation']}" if customer.get("occupation") else ""
    bmi_part = f"BMI {bmi:.1f}. " if bmi is not None else ""
    extra = f" {len(contradictions)} contradiction flag(s) raised." if contradictions else ""
    summary = (
        f"Applicant {name}{age_part}{occ_part}. "
        f"Smoker: {'Yes' if smoker else 'No'}. "
        f"Declared: {medical.get('preExisting') if pre else 'no pre-existing conditions'}. "
        f"{bmi_part}"
        f"{len(payload.get('documents', []))} document(s), {len(payload.get('notes', []))} medical note(s) on file."
        f"{extra}"
    )
    return {
        "summary": summary,
        "findings": findings,
        "contradictions": contradictions,
        "source": "heuristic-v1",
        "promptVersion": PROMPT_VERSION,
    }
