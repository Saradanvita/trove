from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from extractor import ExtractionError, extract_trip_context
from models import TripContext

app = FastAPI(title="Trove Mini AI Pipeline")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class ExtractRequest(BaseModel):
    messages: list[str]


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/extract", response_model=TripContext)
def extract(req: ExtractRequest) -> TripContext:
    try:
        return extract_trip_context(req.messages)
    except ExtractionError as e:
        if e.raw_response is None:
            if "ANTHROPIC_API_KEY" in e.message:
                raise HTTPException(status_code=503, detail=e.message) from e
            if "non-empty" in e.message or "empty" in e.message.lower():
                raise HTTPException(status_code=400, detail=e.message) from e
            raise HTTPException(status_code=502, detail=e.message) from e
        raise HTTPException(
            status_code=422,
            detail={"error": e.message, "raw_response": e.raw_response},
        ) from e
