"""
Analytics Routes
"""

from datetime import datetime, timedelta
from typing import Optional, List
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from pydantic import BaseModel

from ...infrastructure.storage.config import get_db
from ...infrastructure.storage.models.log_entry import LogEntry
from ...infrastructure.ai.log_analyzer import LogAnalyzer

router = APIRouter(prefix="/api/analytics", tags=["analytics"])

# Instância global do analisador
log_analyzer = LogAnalyzer()


class AnalyticsResponse(BaseModel):
    """Analytics response"""
    total_logs: int
    logs_by_type: dict
    logs_by_severity: dict
    logs_by_category: dict
    recent_errors: int
    recent_warnings: int


@router.get("", response_model=AnalyticsResponse)
async def get_analytics(
    application_id: Optional[str] = Query(None, description="Filter by application ID"),
    start_date: Optional[datetime] = Query(None, description="Start date filter"),
    end_date: Optional[datetime] = Query(None, description="End date filter"),
    db: AsyncSession = Depends(get_db)
):
    """Get analytics aggregated data"""
    # Build base query
    conditions = []
    if application_id:
        conditions.append(LogEntry.application_id == application_id)
    if start_date:
        conditions.append(LogEntry.timestamp >= start_date)
    if end_date:
        conditions.append(LogEntry.timestamp <= end_date)
    
    base_query = select(LogEntry)
    if conditions:
        base_query = base_query.where(and_(*conditions))
    
    # Total logs - otimizado: usar query direta ao invés de subquery
    if conditions:
        total_query = select(func.count(LogEntry.id)).where(and_(*conditions))
    else:
        total_query = select(func.count(LogEntry.id))
    total_result = await db.execute(total_query)
    total_logs = total_result.scalar() or 0
    
    # Logs by type
    type_query = select(
        LogEntry.log_type,
        func.count(LogEntry.id).label('count')
    )
    if conditions:
        type_query = type_query.where(and_(*conditions))
    type_query = type_query.group_by(LogEntry.log_type)
    type_result = await db.execute(type_query)
    logs_by_type = {row[0]: row[1] for row in type_result.all()}
    
    # Logs by severity
    severity_query = select(
        LogEntry.severity,
        func.count(LogEntry.id).label('count')
    )
    if conditions:
        severity_query = severity_query.where(and_(*conditions))
    severity_query = severity_query.group_by(LogEntry.severity)
    severity_result = await db.execute(severity_query)
    logs_by_severity = {row[0]: row[1] for row in severity_result.all()}
    
    # Logs by category
    category_query = select(
        LogEntry.category,
        func.count(LogEntry.id).label('count')
    )
    if conditions:
        category_query = category_query.where(and_(*conditions))
    category_query = category_query.group_by(LogEntry.category)
    category_result = await db.execute(category_query)
    logs_by_category = {row[0]: row[1] for row in category_result.all()}
    
    # Recent errors (last 24 hours)
    recent_date = datetime.utcnow() - timedelta(hours=24)
    recent_conditions = conditions + [LogEntry.timestamp >= recent_date, LogEntry.severity == 'high']
    recent_errors_query = select(func.count(LogEntry.id)).where(and_(*recent_conditions))
    recent_errors_result = await db.execute(recent_errors_query)
    recent_errors = recent_errors_result.scalar() or 0
    
    # Recent warnings (last 24 hours)
    recent_warnings_conditions = conditions + [LogEntry.timestamp >= recent_date, LogEntry.severity == 'medium']
    recent_warnings_query = select(func.count(LogEntry.id)).where(and_(*recent_warnings_conditions))
    recent_warnings_result = await db.execute(recent_warnings_query)
    recent_warnings = recent_warnings_result.scalar() or 0
    
    return AnalyticsResponse(
        total_logs=total_logs,
        logs_by_type=logs_by_type,
        logs_by_severity=logs_by_severity,
        logs_by_category=logs_by_category,
        recent_errors=recent_errors,
        recent_warnings=recent_warnings
    )


class AIAnalysisResponse(BaseModel):
    """AI Analysis response"""
    timestamp: str
    total_logs: int
    patterns: List[dict]
    suggestions: List[dict]
    severity_distribution: dict
    category_distribution: dict
    common_issues: List[dict]


@router.get("/ai-analysis", response_model=AIAnalysisResponse)
async def get_ai_analysis(
    application_id: Optional[str] = Query(None, description="Filter by application ID"),
    start_date: Optional[datetime] = Query(None, description="Start date filter"),
    end_date: Optional[datetime] = Query(None, description="End date filter"),
    limit: int = Query(1000, ge=1, le=10000, description="Max logs to analyze"),
    db: AsyncSession = Depends(get_db)
):
    """Get AI-powered analysis of logs"""
    # Build query
    conditions = []
    if application_id:
        conditions.append(LogEntry.application_id == application_id)
    if start_date:
        conditions.append(LogEntry.timestamp >= start_date)
    if end_date:
        conditions.append(LogEntry.timestamp <= end_date)
    
    query = select(LogEntry)
    if conditions:
        query = query.where(and_(*conditions))
    
    query = query.order_by(LogEntry.timestamp.desc()).limit(limit)
    
    result = await db.execute(query)
    entries = result.scalars().all()
    
    # Convert to dict format for analyzer
    logs = []
    for entry in entries:
        logs.append({
            'id': entry.id,
            'log_type': entry.log_type,
            'severity': entry.severity,
            'category': entry.category,
            'data': entry.data,
            'timestamp': entry.timestamp.isoformat()
        })
    
    # Analyze with AI
    analysis = log_analyzer.analyze_logs(logs)
    
    return AIAnalysisResponse(**analysis)

