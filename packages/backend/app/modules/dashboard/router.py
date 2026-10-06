"""
Dashboard Module — API Router
"""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.schemas.base import ApiResponse
from app.core.database import get_db
from app.core.permissions import Permissions
from app.modules.auth.dependencies import require_permission
from app.modules.auth.models import User
from app.modules.dashboard.schemas import ControlTowerStats
from app.modules.dashboard.service import DashboardService

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/control-tower", response_model=ApiResponse[ControlTowerStats])
async def get_control_tower_stats(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.DASHBOARD_CONTROL_TOWER)),
):
    service = DashboardService(db)
    stats = await service.get_control_tower_stats()
    return ApiResponse(data=stats)
