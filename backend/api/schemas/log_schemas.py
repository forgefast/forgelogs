"""
Log Schemas
"""

from datetime import datetime
from typing import Optional, Dict, Any, List
from pydantic import BaseModel, Field, validator


class LogMetadata(BaseModel):
    """Log metadata"""
    user_agent: Optional[str] = None
    viewport: Optional[Dict[str, int]] = None
    user_id: Optional[str] = None


class LogEntryCreate(BaseModel):
    """Schema for creating a log entry"""
    session_id: str = Field(..., description="Session ID")
    application_id: str = Field(..., description="Application ID")
    page_url: str = Field(..., description="Page URL")
    log_type: str = Field(..., description="Log type: ui_snapshot, ui_element, ui_issue, performance, error, network_error, accessibility, security, custom")
    severity: str = Field(..., description="Severity: low, medium, high, critical")
    category: str = Field(..., description="Category: ui, performance, error, accessibility, security, custom")
    data: Dict[str, Any] = Field(..., description="Log data")
    metadata: Optional[LogMetadata] = None
    timestamp: Optional[datetime] = None
    
    @validator('log_type')
    def validate_log_type(cls, v):
        valid_types = [
            'ui_snapshot', 'ui_element', 'ui_issue',
            'performance', 'error', 'network_error',
            'accessibility', 'security', 'custom'
        ]
        if v not in valid_types:
            raise ValueError(f'log_type must be one of {valid_types}')
        return v
    
    @validator('severity')
    def validate_severity(cls, v):
        valid_severities = ['low', 'medium', 'high', 'critical']
        if v not in valid_severities:
            raise ValueError(f'severity must be one of {valid_severities}')
        return v
    
    @validator('category')
    def validate_category(cls, v):
        valid_categories = ['ui', 'performance', 'error', 'accessibility', 'security', 'custom']
        if v not in valid_categories:
            raise ValueError(f'category must be one of {valid_categories}')
        return v


class LogEntryResponse(BaseModel):
    """Schema for log entry response"""
    id: str
    session_id: str
    application_id: str
    page_url: str
    timestamp: datetime
    log_type: str
    severity: str
    category: str
    data: Dict[str, Any]
    metadata: Optional[Dict[str, Any]] = None
    
    class Config:
        from_attributes = True
    
    @classmethod
    def from_orm(cls, obj):
        """Custom from_orm to map log_metadata to metadata"""
        # Obter log_metadata usando getattr com default None
        # Evitar conflito com Base.metadata do SQLAlchemy
        metadata = None
        
        # Tentar obter do atributo log_metadata primeiro
        if hasattr(obj, '__table__'):
            # É um objeto SQLAlchemy, usar getattr com verificação de tipo
            attr_value = getattr(obj, 'log_metadata', None)
            # Verificar se não é o metadata do SQLAlchemy Base
            if attr_value is not None:
                from sqlalchemy import MetaData as SQLMetaData
                if not isinstance(attr_value, SQLMetaData):
                    metadata = attr_value
        else:
            # Objeto normal, usar getattr
            metadata = getattr(obj, 'log_metadata', None)
        
        # Garantir que metadata é dict ou None
        if metadata is not None and not isinstance(metadata, dict):
            # Tentar converter para dict
            if hasattr(metadata, 'dict'):
                metadata = metadata.dict()
            elif hasattr(metadata, '__dict__'):
                metadata = {k: v for k, v in metadata.__dict__.items() if not k.startswith('_')}
            else:
                metadata = None
        
        data = {
            'id': obj.id,
            'session_id': obj.session_id,
            'application_id': obj.application_id,
            'page_url': obj.page_url,
            'timestamp': obj.timestamp,
            'log_type': obj.log_type,
            'severity': obj.severity,
            'category': obj.category,
            'data': obj.data,
            'metadata': metadata
        }
        return cls(**data)


class LogEntryBatch(BaseModel):
    """Schema for batch log entries"""
    entries: List[LogEntryCreate] = Field(..., description="List of log entries")


class LogSessionCreate(BaseModel):
    """Schema for creating a log session"""
    application_id: str = Field(..., description="Application ID")
    page_url: str = Field(..., description="Page URL")
    user_agent: Optional[str] = None
    viewport_width: Optional[int] = None
    viewport_height: Optional[int] = None
    user_id: Optional[str] = None


class LogSessionResponse(BaseModel):
    """Schema for log session response"""
    id: str
    application_id: str
    page_url: str
    user_agent: Optional[str] = None
    viewport_width: Optional[int] = None
    viewport_height: Optional[int] = None
    user_id: Optional[str] = None
    started_at: datetime
    ended_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

