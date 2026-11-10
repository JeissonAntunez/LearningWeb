from datetime import UTC, date, datetime
from typing import Literal, Self

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    StrictBool,
    field_serializer,
    field_validator,
    model_validator,
)

Kind = Literal["vacation", "medical", "personal", "paid", "unpaid", "other"]
Portion = Literal["full", "morning", "afternoon"]
Status = Literal["pending", "approved", "rejected", "cancelled"]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Registration(Input):
    email: EmailStr = Field(max_length=254)
    full_name: str = Field(min_length=2, max_length=120, pattern=r".*\S.*")
    department: str = Field(min_length=2, max_length=100, pattern=r".*\S.*")
    password: str = Field(min_length=12, max_length=128)

    @field_validator("full_name", "department", mode="before")
    @classmethod
    def trim_profile(cls, value):
        return value.strip() if isinstance(value, str) else value

    @field_validator("password")
    @classmethod
    def meaningful_password(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("La contraseña no puede contener solo espacios.")
        return value


class SetupRegistration(Registration):
    setup_token: str | None = Field(default=None, max_length=256)


class Login(Input):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class PasswordChange(Input):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=12, max_length=128)

    @field_validator("new_password")
    @classmethod
    def meaningful_password(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("La contraseña no puede contener solo espacios.")
        return value


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: str
    full_name: str
    department: str
    role: Literal["admin", "employee"]
    verified: bool
    active: bool


class AuthStatus(BaseModel):
    setup_required: bool = False
    setup_token_required: bool = False
    user: UserRead | None = None
    csrf_token: str | None = None


class UserUpdate(Input):
    verified: StrictBool | None = None
    active: StrictBool | None = None
    role: Literal["admin", "employee"] | None = None

    @model_validator(mode="after")
    def validate_update(self) -> Self:
        if not self.model_fields_set or any(
            getattr(self, f) is None for f in self.model_fields_set
        ):
            raise ValueError("Envía campos válidos para actualizar.")
        return self


class LeaveDraft(Input):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    kind: Kind
    start_date: date
    end_date: date
    portion: Portion = "full"
    reason: str = Field(min_length=5, max_length=1500)

    @model_validator(mode="after")
    def validate_dates(self) -> Self:
        if self.end_date < self.start_date:
            raise ValueError("La fecha final debe ser igual o posterior a la inicial.")
        if self.portion != "full" and self.start_date != self.end_date:
            raise ValueError("Un medio día debe comenzar y terminar en la misma fecha.")
        if (self.end_date - self.start_date).days > 365:
            raise ValueError("Una solicitud no puede superar 366 días calendario.")
        return self


class Review(Input):
    decision: Literal["approved", "rejected"]
    note: str = Field(default="", max_length=1500)

    @model_validator(mode="after")
    def rejection_reason(self) -> Self:
        if self.decision == "rejected" and len(self.note.strip()) < 5:
            raise ValueError("Explica el motivo del rechazo (mínimo 5 caracteres).")
        return self


class Timestamped(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    created_at: datetime

    @field_serializer("created_at")
    def serialize_date(self, value: datetime) -> str:
        return value.replace(tzinfo=UTC).isoformat()


class EventRead(Timestamped):
    id: int
    actor_name: str
    action: str
    note: str


class LeaveRead(Timestamped):
    id: int
    user_id: int
    employee_name: str
    department: str
    kind: Kind
    start_date: date
    end_date: date
    portion: Portion
    days: float
    reason: str
    status: Status
    review_note: str
    reviewer_name: str | None
    updated_at: datetime

    @field_serializer("updated_at")
    def serialize_updated(self, value: datetime) -> str:
        return value.replace(tzinfo=UTC).isoformat()


class LeaveDetail(LeaveRead):
    events: list[EventRead]
