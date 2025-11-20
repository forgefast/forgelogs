"""
Helper functions for log routes
"""

from typing import List
from ..schemas.log_schemas import LogEntryResponse
from ...infrastructure.storage.models.log_entry import LogEntry


def convert_log_entry_to_response(entry: LogEntry) -> LogEntryResponse:
    """Converte LogEntry para LogEntryResponse evitando conflito com Base.metadata"""
    return LogEntryResponse(
        id=entry.id,
        session_id=entry.session_id,
        application_id=entry.application_id,
        page_url=entry.page_url,
        timestamp=entry.timestamp,
        log_type=entry.log_type,
        severity=entry.severity,
        category=entry.category,
        data=entry.data,
        metadata=entry.log_metadata  # Usar log_metadata diretamente
    )


def convert_log_entries_to_responses(entries: List[LogEntry]) -> List[LogEntryResponse]:
    """Converte lista de LogEntry para LogEntryResponse"""
    return [convert_log_entry_to_response(entry) for entry in entries]

