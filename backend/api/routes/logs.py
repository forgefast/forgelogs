"""
Log Routes
"""

import logging
import asyncio
from datetime import datetime, timedelta
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_
from sqlalchemy.orm import selectinload
from sqlalchemy.exc import OperationalError

from ...infrastructure.storage.config import get_db
from ...infrastructure.storage.models.log_entry import LogEntry, LogSession
from ..schemas.log_schemas import (
    LogEntryCreate,
    LogEntryResponse,
    LogEntryBatch,
    LogSessionCreate,
    LogSessionResponse
)
from ...domain.log_entry import LogEntry as LogEntryDomain, LogSession as LogSessionDomain
from .logs_helper import convert_log_entry_to_response, convert_log_entries_to_responses

router = APIRouter(prefix="/api/logs", tags=["logs"])
logger = logging.getLogger(__name__)


def is_database_locked_error(exception):
    """Verifica se o erro é database locked"""
    error_str = str(exception)
    return "database is locked" in error_str.lower() or "database locked" in error_str.lower()


async def retry_on_db_locked_async(func, *args, max_attempts=3, **kwargs):
    """Retry helper para funções async com database locked errors"""
    for attempt in range(max_attempts):
        try:
            return await func(*args, **kwargs)
        except OperationalError as e:
            if is_database_locked_error(e) and attempt < max_attempts - 1:
                wait_time = min(0.1 * (2 ** attempt), 2)  # Exponential backoff: 0.1s, 0.2s, 0.4s, max 2s
                logger.warning(f"Database locked (attempt {attempt + 1}/{max_attempts}), retrying in {wait_time}s...")
                await asyncio.sleep(wait_time)
                continue
            raise


async def _create_log_entry_internal(log_data: LogEntryCreate, db: AsyncSession):
    """Internal function to create log entry (used with retry)"""
    # Create domain entity
    log_entry = LogEntryDomain.create(
        session_id=log_data.session_id,
        application_id=log_data.application_id,
        page_url=log_data.page_url,
        log_type=log_data.log_type,
        severity=log_data.severity,
        category=log_data.category,
        data=log_data.data,
        metadata=log_data.metadata.dict() if log_data.metadata else None,
        entry_id=None
    )
    
    # Convert to ORM model
    db_entry = LogEntry(
        id=log_entry.id,
        session_id=log_entry.session_id,
        application_id=log_entry.application_id,
        page_url=log_entry.page_url,
        timestamp=log_entry.timestamp,
        log_type=log_entry.log_type,
        severity=log_entry.severity,
        category=log_entry.category,
        data=log_entry.data,
        log_metadata=log_entry.metadata
    )
    
    db.add(db_entry)
    await db.commit()
    await db.refresh(db_entry)
    
    return convert_log_entry_to_response(db_entry)


@router.post("", response_model=LogEntryResponse, status_code=201)
async def create_log_entry(
    log_data: LogEntryCreate,
    db: AsyncSession = Depends(get_db)
):
    """Create a new log entry"""
    try:
        return await retry_on_db_locked_async(_create_log_entry_internal, log_data, db)
    except OperationalError as e:
        await db.rollback()
        logger.error(f"Database operational error creating log entry: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Database error creating log entry: {str(e)}")
    except Exception as e:
        await db.rollback()
        logger.error(f"Error creating log entry: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Error creating log entry: {str(e)}")


async def _create_log_entries_batch_internal(batch: LogEntryBatch, db: AsyncSession):
    """Internal function to create log entries batch (used with retry)"""
    db_entries = []
    
    for log_data in batch.entries:
        log_entry = LogEntryDomain.create(
            session_id=log_data.session_id,
            application_id=log_data.application_id,
            page_url=log_data.page_url,
            log_type=log_data.log_type,
            severity=log_data.severity,
            category=log_data.category,
            data=log_data.data,
            metadata=log_data.metadata.dict() if log_data.metadata else None
        )
        
        db_entry = LogEntry(
            id=log_entry.id,
            session_id=log_entry.session_id,
            application_id=log_entry.application_id,
            page_url=log_entry.page_url,
            timestamp=log_entry.timestamp,
            log_type=log_entry.log_type,
            severity=log_entry.severity,
            category=log_entry.category,
            data=log_entry.data,
            log_metadata=log_entry.metadata
        )
        
        db_entries.append(db_entry)
    
    db.add_all(db_entries)
    await db.commit()
    
    # Refresh all entries
    for entry in db_entries:
        await db.refresh(entry)
    
    return convert_log_entries_to_responses(db_entries)


@router.post("/batch", response_model=List[LogEntryResponse], status_code=201)
async def create_log_entries_batch(
    batch: LogEntryBatch,
    db: AsyncSession = Depends(get_db)
):
    """Create multiple log entries in batch"""
    try:
        return await retry_on_db_locked_async(_create_log_entries_batch_internal, batch, db)
    except OperationalError as e:
        await db.rollback()
        logger.error(f"Database operational error creating log entries batch: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Database error creating log entries: {str(e)}")
    except Exception as e:
        await db.rollback()
        logger.error(f"Error creating log entries batch: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Error creating log entries: {str(e)}")


@router.get("", response_model=List[LogEntryResponse])
async def get_log_entries(
    application_id: Optional[str] = Query(None, description="Filter by application ID"),
    session_id: Optional[str] = Query(None, description="Filter by session ID"),
    log_type: Optional[str] = Query(None, description="Filter by log type"),
    severity: Optional[str] = Query(None, description="Filter by severity"),
    category: Optional[str] = Query(None, description="Filter by category"),
    page_url: Optional[str] = Query(None, description="Filter by page URL"),
    start_date: Optional[datetime] = Query(None, description="Start date filter"),
    end_date: Optional[datetime] = Query(None, description="End date filter"),
    limit: int = Query(100, ge=1, le=1000, description="Limit results"),
    offset: int = Query(0, ge=0, description="Offset results"),
    db: AsyncSession = Depends(get_db)
):
    """Get log entries with filters"""
    query = select(LogEntry)
    
    # Apply filters
    conditions = []
    if application_id:
        conditions.append(LogEntry.application_id == application_id)
    if session_id:
        conditions.append(LogEntry.session_id == session_id)
    if log_type:
        conditions.append(LogEntry.log_type == log_type)
    if severity:
        conditions.append(LogEntry.severity == severity)
    if category:
        conditions.append(LogEntry.category == category)
    if page_url:
        conditions.append(LogEntry.page_url == page_url)
    if start_date:
        conditions.append(LogEntry.timestamp >= start_date)
    if end_date:
        conditions.append(LogEntry.timestamp <= end_date)
    
    if conditions:
        query = query.where(and_(*conditions))
    
    # Order by timestamp descending
    query = query.order_by(LogEntry.timestamp.desc())
    
    # Apply pagination
    query = query.limit(limit).offset(offset)
    
    try:
        result = await db.execute(query)
        entries = result.scalars().all()
        
        return convert_log_entries_to_responses(entries)
    except Exception as e:
        logger.error(f"Error getting log entries: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Error retrieving log entries: {str(e)}")


@router.get("/{log_id}", response_model=LogEntryResponse)
async def get_log_entry(
    log_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Get a specific log entry by ID"""
    result = await db.execute(select(LogEntry).where(LogEntry.id == log_id))
    entry = result.scalar_one_or_none()
    
    if not entry:
        raise HTTPException(status_code=404, detail="Log entry not found")
    
    try:
        return convert_log_entry_to_response(entry)
    except Exception as e:
        logger.error(f"Error converting log entry: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Error processing log entry: {str(e)}")


@router.get("/session/{session_id}", response_model=List[LogEntryResponse])
async def get_logs_by_session(
    session_id: str,
    limit: int = Query(100, ge=1, le=1000),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db)
):
    """Get all logs for a specific session"""
    query = select(LogEntry).where(
        LogEntry.session_id == session_id
    ).order_by(LogEntry.timestamp.desc()).limit(limit).offset(offset)
    
    try:
        result = await db.execute(query)
        entries = result.scalars().all()
        
        return convert_log_entries_to_responses(entries)
    except Exception as e:
        logger.error(f"Error getting log entries: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Error retrieving log entries: {str(e)}")


@router.get("/ui-issues", response_model=List[LogEntryResponse])
async def get_ui_issues(
    application_id: Optional[str] = Query(None),
    severity: Optional[str] = Query(None),
    limit: int = Query(100, ge=1, le=1000),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db)
):
    """Get UI issues (logs with log_type='ui_issue')"""
    conditions = [
        LogEntry.log_type == 'ui_issue',
        LogEntry.category == 'ui'
    ]
    
    if application_id:
        conditions.append(LogEntry.application_id == application_id)
    if severity:
        conditions.append(LogEntry.severity == severity)
    
    query = select(LogEntry).where(
        and_(*conditions)
    ).order_by(LogEntry.timestamp.desc()).limit(limit).offset(offset)
    
    try:
        result = await db.execute(query)
        entries = result.scalars().all()
        
        return convert_log_entries_to_responses(entries)
    except Exception as e:
        logger.error(f"Error getting log entries: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Error retrieving log entries: {str(e)}")


@router.post("/sessions", response_model=LogSessionResponse, status_code=201)
async def create_session(
    session_data: LogSessionCreate,
    db: AsyncSession = Depends(get_db)
):
    """Create a new log session"""
    session = LogSessionDomain.create(
        application_id=session_data.application_id,
        page_url=session_data.page_url,
        user_agent=session_data.user_agent,
        viewport_width=session_data.viewport_width,
        viewport_height=session_data.viewport_height,
        user_id=session_data.user_id
    )
    
    db_session = LogSession(
        id=session.id,
        application_id=session.application_id,
        page_url=session.page_url,
        user_agent=session.user_agent,
        viewport_width=session.viewport_width,
        viewport_height=session.viewport_height,
        user_id=session.user_id,
        started_at=session.started_at
    )
    
    db.add(db_session)
    await db.commit()
    await db.refresh(db_session)
    
    return LogSessionResponse.from_orm(db_session)


@router.get("/sessions/{session_id}", response_model=LogSessionResponse)
async def get_session(
    session_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Get a specific session by ID"""
    result = await db.execute(
        select(LogSession).where(LogSession.id == session_id)
    )
    session = result.scalar_one_or_none()
    
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    return LogSessionResponse.from_orm(session)

