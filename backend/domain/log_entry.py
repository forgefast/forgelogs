"""
Log Entry Domain Entity
"""

from datetime import datetime
from typing import Optional, Dict, Any
from dataclasses import dataclass, field


@dataclass
class LogEntry:
    """Log entry domain entity"""
    
    id: str
    session_id: str
    application_id: str
    page_url: str
    timestamp: datetime
    log_type: str  # ui_snapshot, ui_element, ui_issue, performance, error, etc.
    severity: str  # low, medium, high, critical
    category: str  # ui, performance, error, accessibility, security, custom
    data: Dict[str, Any]
    metadata: Optional[Dict[str, Any]] = None
    
    @classmethod
    def create(
        cls,
        session_id: str,
        application_id: str,
        page_url: str,
        log_type: str,
        severity: str,
        category: str,
        data: Dict[str, Any],
        metadata: Optional[Dict[str, Any]] = None,
        entry_id: Optional[str] = None
    ) -> 'LogEntry':
        """Create a new log entry"""
        import uuid
        
        return cls(
            id=entry_id or str(uuid.uuid4()),
            session_id=session_id,
            application_id=application_id,
            page_url=page_url,
            timestamp=datetime.utcnow(),
            log_type=log_type,
            severity=severity,
            category=category,
            data=data,
            metadata=metadata
        )


@dataclass
class LogSession:
    """Log session domain entity"""
    
    id: str
    application_id: str
    page_url: str
    started_at: datetime
    user_agent: Optional[str] = None
    viewport_width: Optional[int] = None
    viewport_height: Optional[int] = None
    user_id: Optional[str] = None
    ended_at: Optional[datetime] = None
    
    @classmethod
    def create(
        cls,
        application_id: str,
        page_url: str,
        user_agent: Optional[str] = None,
        viewport_width: Optional[int] = None,
        viewport_height: Optional[int] = None,
        user_id: Optional[str] = None,
        session_id: Optional[str] = None
    ) -> 'LogSession':
        """Create a new log session"""
        import uuid
        
        return cls(
            id=session_id or str(uuid.uuid4()),
            application_id=application_id,
            page_url=page_url,
            started_at=datetime.utcnow(),
            user_agent=user_agent,
            viewport_width=viewport_width,
            viewport_height=viewport_height,
            user_id=user_id
        )

