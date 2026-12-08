"""Group management routes."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.auth.dependencies import require_roles
from backend.database.config import get_db
from backend.database.models import Group, User, UserGroup
from backend.database.schemas import GroupCreate, GroupRead

router = APIRouter(prefix="/groups", tags=["groups"])


@router.post("/", response_model=GroupRead, status_code=status.HTTP_201_CREATED)
def create_group(
    payload: GroupCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("teacher", "admin")),
) -> Group:
    if db.scalar(select(Group).where(Group.name == payload.name)) is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Group already exists")
    group = Group(name=payload.name)
    db.add(group)
    db.commit()
    db.refresh(group)
    return group


@router.get("/", response_model=list[GroupRead])
def list_groups(db: Session = Depends(get_db)) -> list[Group]:
    return list(db.scalars(select(Group)).all())


@router.post("/{group_id}/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def add_user_to_group(
    group_id: uuid.UUID,
    user_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("teacher", "admin")),
) -> None:
    group = db.get(Group, group_id)
    user = db.get(User, user_id)
    if group is None or user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Group or user not found")
    existing = db.get(UserGroup, (user_id, group_id))
    if existing is None:
        db.add(UserGroup(user_id=user_id, group_id=group_id))
        db.commit()


@router.delete("/{group_id}/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_user_from_group(
    group_id: uuid.UUID,
    user_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("teacher", "admin")),
) -> None:
    link = db.get(UserGroup, (user_id, group_id))
    if link is not None:
        db.delete(link)
        db.commit()
