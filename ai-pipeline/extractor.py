import json
import os
import re
from typing import Any

import anthropic
from anthropic.types import Message
from pydantic import ValidationError

from models import TripContext

MODEL = "claude-sonnet-4-20250514"


class ExtractionError(Exception):
    def __init__(self, message: str, raw_response: str | None = None):
        super().__init__(message)
        self.message = message
        self.raw_response = raw_response


def _build_prompt(messages: list[str]) -> str:
    lines = "\n".join(f"- {m}" for m in messages)
    return f"""You are extracting structured trip-planning data from a group chat.

Conversation:
{lines}

Task:
1. Identify the destination (city or region).
2. Infer travel dates when mentioned; if only a span is implied, choose concrete ISO dates.
3. List specific places named or clearly implied. For each, supply approximate lat/lng from your knowledge of real-world locations (no external APIs).
4. Map vetoes to categories: "food", "culture", "nature", or "other" (e.g. dislike of museums → "culture").
5. Capture pace or preference notes in "notes".

Respond with ONLY valid JSON — no markdown fences, no prose before or after. Use this exact shape:

{{
  "destination": "Tokyo",
  "start_date": "2025-03-17",
  "end_date": "2025-03-22",
  "places": [
    {{
      "id": "1",
      "name": "Tsukiji Outer Market",
      "lat": 35.6654,
      "lng": 139.7707,
      "category": "food",
      "duration_minutes": 90,
      "opening_hour": 5,
      "closing_hour": 14
    }}
  ],
  "vetoes": [],
  "notes": "Priya wants one slow morning"
}}

Rules:
- Every place must have category exactly one of: "food", "culture", "nature", "other".
- opening_hour and closing_hour are integers 0-23.
- vetoes is an array of those same category strings.
- notes is a string (use "" if nothing to add).
- place id values must be strings."""


def _response_text(message: Message) -> str:
    parts: list[str] = []
    for block in message.content:
        if block.type == "text":
            parts.append(block.text)
    return "".join(parts)


def _strip_json_fence(text: str) -> str:
    text = text.strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text, flags=re.IGNORECASE)
        text = re.sub(r"\s*```\s*$", "", text)
    return text.strip()


def extract_trip_context(messages: list[str]) -> TripContext:
    if not messages:
        raise ExtractionError("messages must be a non-empty list", None)

    api_key = os.environ.get("ANTHROPIC_API_KEY")
    if not api_key:
        raise ExtractionError("ANTHROPIC_API_KEY is not set", None)

    client = anthropic.Anthropic(api_key=api_key)
    prompt = _build_prompt(messages)

    try:
        msg = client.messages.create(
            model=MODEL,
            max_tokens=4096,
            messages=[{"role": "user", "content": prompt}],
        )
    except anthropic.APIError as e:
        raise ExtractionError(f"Anthropic API error: {e}", None) from e

    raw = _response_text(msg)
    cleaned = _strip_json_fence(raw)

    try:
        data: Any = json.loads(cleaned)
    except json.JSONDecodeError as e:
        raise ExtractionError(f"Invalid JSON: {e}", raw) from e

    try:
        return TripContext.model_validate(data)
    except ValidationError as e:
        raise ExtractionError(str(e), raw) from e
