from fastapi import APIRouter, HTTPException
from sqlalchemy import select, update
from sqlalchemy.orm import selectinload

from .hr_models import LeaveEvent, LeaveRequest, User
from .hr_schemas import LeaveDetail, LeaveDraft, LeaveRead, Review
from .models import utc_now
from .security import AdminWriter, CurrentUser, Database, Writer

router = APIRouter(prefix="/api/leaves", tags=["Permisos y licencias"])


def find_leave(request_id: int, actor, db):
    record = db.get(LeaveRequest, request_id)
    if record is None or (actor.role != "admin" and record.user_id != actor.id):
        raise HTTPException(404, "La solicitud no existe.")
    return record


def check_overlap(payload, user_id, db, exclude_id=None):
    overlaps = db.scalars(
        select(LeaveRequest).where(
            LeaveRequest.user_id == user_id,
            LeaveRequest.status.in_(["pending", "approved"]),
            LeaveRequest.start_date <= payload.end_date,
            LeaveRequest.end_date >= payload.start_date,
            LeaveRequest.id != exclude_id if exclude_id is not None else True,
        )
    ).all()
    for record in overlaps:
        if (
            payload.portion == "full"
            or record.portion == "full"
            or payload.portion == record.portion
        ):
            raise HTTPException(
                409, "Ya tienes una solicitud en revisión o aprobada para esas fechas."
            )


def event(record, actor, action, db, note=""):
    db.add(LeaveEvent(request_id=record.id, actor_id=actor.id, action=action, note=note))


def lock_calendar(actor, db):
    # Bloqueo de escritura antes de comprobar fechas; no altera los permisos del usuario.
    result = db.execute(
        update(User).where(User.id == actor.id, User.active.is_(True)).values(id=User.id)
    )
    if not result.rowcount:
        raise HTTPException(401, "La cuenta ya no está activa.")


@router.get("", response_model=list[LeaveRead])
def list_leaves(actor: CurrentUser, db: Database):
    query = (
        select(LeaveRequest)
        .options(selectinload(LeaveRequest.user), selectinload(LeaveRequest.reviewer))
        .order_by(LeaveRequest.created_at.desc(), LeaveRequest.id.desc())
    )
    if actor.role != "admin":
        query = query.where(LeaveRequest.user_id == actor.id)
    return db.scalars(query).all()


@router.post("", response_model=LeaveRead, status_code=201)
def create_leave(payload: LeaveDraft, actor: Writer, db: Database):
    # SQLite serializa la comprobación y escritura para que dos envíos no se superpongan.
    lock_calendar(actor, db)
    check_overlap(payload, actor.id, db)
    record = LeaveRequest(**payload.model_dump(), user_id=actor.id)
    db.add(record)
    db.flush()
    event(record, actor, "created", db)
    db.commit()
    db.refresh(record)
    return record


@router.get("/{request_id}", response_model=LeaveDetail)
def get_leave(request_id: int, actor: CurrentUser, db: Database):
    return find_leave(request_id, actor, db)


@router.put("/{request_id}", response_model=LeaveRead)
def edit_leave(request_id: int, payload: LeaveDraft, actor: Writer, db: Database):
    lock_calendar(actor, db)
    record = find_leave(request_id, actor, db)
    if record.user_id != actor.id:
        raise HTTPException(403, "Solo el solicitante puede modificar esta solicitud.")
    check_overlap(payload, actor.id, db, record.id)
    changed = db.execute(
        update(LeaveRequest)
        .where(
            LeaveRequest.id == request_id,
            LeaveRequest.status == "pending",
        )
        .values(**payload.model_dump(), updated_at=utc_now())
    )
    if not changed.rowcount:
        raise HTTPException(409, "Solo puedes editar solicitudes en revisión.")
    event(record, actor, "edited", db)
    db.commit()
    db.refresh(record)
    return record


@router.post("/{request_id}/cancel", response_model=LeaveRead)
def cancel_leave(request_id: int, actor: Writer, db: Database):
    record = find_leave(request_id, actor, db)
    if record.user_id != actor.id:
        raise HTTPException(403, "Solo el solicitante puede cancelar esta solicitud.")
    changed = db.execute(
        update(LeaveRequest)
        .where(LeaveRequest.id == record.id, LeaveRequest.status == "pending")
        .values(status="cancelled", updated_at=utc_now())
    )
    if not changed.rowcount:
        raise HTTPException(409, "Solo puedes cancelar solicitudes en revisión.")
    event(record, actor, "cancelled", db)
    db.commit()
    db.refresh(record)
    return record


@router.post("/{request_id}/review", response_model=LeaveRead)
def review_leave(request_id: int, payload: Review, actor: AdminWriter, db: Database):
    record = find_leave(request_id, actor, db)
    if record.user_id == actor.id:
        raise HTTPException(403, "Otro administrador debe revisar tus propias solicitudes.")
    changed = db.execute(
        update(LeaveRequest)
        .where(LeaveRequest.id == record.id, LeaveRequest.status == "pending")
        .values(
            status=payload.decision,
            review_note=payload.note.strip(),
            reviewer_id=actor.id,
            updated_at=utc_now(),
        )
    )
    if not changed.rowcount:
        raise HTTPException(409, "Esta solicitud ya fue resuelta o cancelada.")
    event(record, actor, payload.decision, db, payload.note.strip())
    db.commit()
    db.refresh(record)
    return record
