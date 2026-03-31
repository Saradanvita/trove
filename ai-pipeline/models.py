from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel

Category = Literal["food", "culture", "nature", "other"]


class Place(BaseModel):
    id: str
    name: str
    lat: float
    lng: float
    category: Category
    duration_minutes: int
    opening_hour: int
    closing_hour: int


class TripContext(BaseModel):
    destination: str
    start_date: date
    end_date: date
    places: list[Place]
    vetoes: list[str]
    notes: str


class RouteDay(BaseModel):
    day_number: int
    ordered_places: list[Place]
    total_duration_minutes: int


class TripPlan(BaseModel):
    days: list[RouteDay]
    destination: str
    generated_at: datetime
