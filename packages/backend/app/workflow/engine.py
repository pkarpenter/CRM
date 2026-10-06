"""
Workflow Engine — Core State Machine

Centralized workflow engine controlling all order lifecycle transitions.
Every transition is validated, authorized, transactional, and audited.
"""

from datetime import datetime, timezone
from typing import Any, Optional
from uuid import uuid4

import structlog
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.constants import (
    SalesOrderStatus,
    TaskStatus,
    TaskType,
    DesignStatus,
    PurchaseStatus,
    QCResult,
    DispatchStatus,
)
from app.core.exceptions import WorkflowTransitionError, PermissionDeniedError
from app.modules.auth.models import User
from app.workflow.transitions import WORKFLOW_TRANSITIONS, TransitionDef
from app.workflow.events import WorkflowEvent

logger = structlog.get_logger(__name__)


class WorkflowEngine:
    """
    Centralized workflow engine.

    Responsibilities:
    1. Validate current state
    2. Validate user permission
    3. Update state
    4. Create next task
    5. Assign responsible user/team
    6. Create notification
    7. Create audit log
    8. Create workflow event

    All within a single database transaction.
    """

    def __init__(self, db: AsyncSession):
        self.db = db

    async def transition(
        self,
        entity_type: str,
        entity_id: str,
        from_status: str,
        to_status: str,
        user: User,
        remarks: Optional[str] = None,
        extra_data: Optional[dict[str, Any]] = None,
    ) -> WorkflowEvent:
        """
        Execute a workflow transition.

        This is the ONLY way workflow state changes should happen.
        Never update status directly in services.
        """
        # 1. Validate transition is allowed
        transition_key = f"{entity_type}:{from_status}:{to_status}"
        transition_def = WORKFLOW_TRANSITIONS.get(transition_key)

        if not transition_def:
            raise WorkflowTransitionError(
                message=f"Invalid transition: {entity_type} from '{from_status}' to '{to_status}'",
                details={"entity_type": entity_type, "from": from_status, "to": to_status},
            )

        # 2. Validate user permission
        if transition_def.required_permissions:
            if not user.is_superadmin and not user.has_any_permission(transition_def.required_permissions):
                raise PermissionDeniedError(
                    message="You do not have permission to perform this workflow transition",
                    details={"required": transition_def.required_permissions},
                )

        # 3. Create workflow event
        event = WorkflowEvent(
            id=str(uuid4()),
            entity_type=entity_type,
            entity_id=entity_id,
            from_status=from_status,
            to_status=to_status,
            performed_by=user.id,
            performed_at=datetime.now(timezone.utc),
            remarks=remarks,
        )
        self.db.add(event)

        logger.info(
            "workflow_transition",
            entity_type=entity_type,
            entity_id=entity_id,
            from_status=from_status,
            to_status=to_status,
            user_id=user.id,
        )

        # 4. Execute post-transition handler if defined
        if transition_def.handler:
            await transition_def.handler(
                db=self.db,
                entity_id=entity_id,
                user=user,
                event=event,
                extra_data=extra_data or {},
            )

        await self.db.flush()
        return event

    async def get_available_transitions(
        self,
        entity_type: str,
        current_status: str,
        user: User,
    ) -> list[dict[str, str]]:
        """Get all valid transitions from current state for the given user."""
        available = []
        for key, transition_def in WORKFLOW_TRANSITIONS.items():
            parts = key.split(":")
            if len(parts) != 3:
                continue
            t_type, t_from, t_to = parts
            if t_type != entity_type or t_from != current_status:
                continue
            # Check permission
            if transition_def.required_permissions:
                if not user.is_superadmin and not user.has_any_permission(transition_def.required_permissions):
                    continue
            available.append({
                "from_status": t_from,
                "to_status": t_to,
                "label": transition_def.label,
                "description": transition_def.description or "",
            })
        return available
