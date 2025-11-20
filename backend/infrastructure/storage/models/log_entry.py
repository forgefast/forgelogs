"""
Log Entry Model
"""

from datetime import datetime
from typing import Optional, Dict, Any
from sqlalchemy import Column, String, DateTime, Integer, JSON, Index, Text, ForeignKey
from sqlalchemy.orm import relationship
from ..config import Base


class LogSession(Base):
    """Session model for grouping logs"""
    
    __tablename__ = 'log_sessions'
    
    id = Column(String, primary_key=True)
    application_id = Column(String, nullable=False, index=True)
    page_url = Column(String, nullable=False)
    user_agent = Column(String)
    viewport_width = Column(Integer)
    viewport_height = Column(Integer)
    user_id = Column(String, index=True)
    started_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    ended_at = Column(DateTime)
    
    # Relationships
    logs = relationship('LogEntry', back_populates='session', cascade='all, delete-orphan')
    
    __table_args__ = (
        Index('idx_session_app_started', 'application_id', 'started_at'),
    )


class LogEntry(Base):
    """Log entry model"""
    
    __tablename__ = 'log_entries'
    
    id = Column(String, primary_key=True)
    session_id = Column(String, ForeignKey('log_sessions.id'), nullable=False, index=True)
    application_id = Column(String, nullable=False, index=True)
    page_url = Column(String, nullable=False, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    
    # Log type and classification
    log_type = Column(String, nullable=False, index=True)  # ui_snapshot, ui_element, ui_issue, performance, error, etc.
    severity = Column(String, nullable=False, index=True)  # low, medium, high, critical
    category = Column(String, nullable=False, index=True)  # ui, performance, error, accessibility, security, custom
    
    # Log data (JSON)
    data = Column(JSON, nullable=False)
    
    # Metadata (JSON) - renomeado para evitar conflito com Base.metadata
    log_metadata = Column('metadata', JSON)
    
    # Relationships
    session = relationship('LogSession', back_populates='logs')
    
    __table_args__ = (
        # Índices compostos otimizados (ordem: filtro mais seletivo primeiro)
        Index('idx_log_app_type_timestamp', 'application_id', 'log_type', 'timestamp'),
        Index('idx_log_severity_timestamp', 'severity', 'timestamp'),
        Index('idx_log_category_timestamp', 'category', 'timestamp'),
        # Índices para analytics (queries com GROUP BY)
        Index('idx_log_type_severity', 'log_type', 'severity'),
        Index('idx_log_timestamp_app', 'timestamp', 'application_id'),
        # Índice para recent errors/warnings
        Index('idx_log_severity_timestamp_app', 'severity', 'timestamp', 'application_id'),
    )

