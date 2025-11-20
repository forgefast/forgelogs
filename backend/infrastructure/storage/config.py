"""
Database Configuration
"""

import os
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base
from sqlalchemy import event, text
from typing import AsyncGenerator

# Database URL
DATABASE_URL = os.getenv(
    'DATABASE_URL',
    'sqlite+aiosqlite:///./data/forgelogs.db'
)

# Create async engine with optimized settings for SQLite
# Com WAL mode, podemos ter múltiplas leituras simultâneas
engine = create_async_engine(
    DATABASE_URL,
    connect_args={
        "check_same_thread": False,
        "timeout": 20
    },
    pool_pre_ping=True,
    pool_size=5,  # WAL mode permite múltiplas leituras simultâneas
    max_overflow=10,  # Permitir overflow para picos de requisições
    pool_timeout=30,  # Timeout para obter conexão do pool
    echo=os.getenv('DEBUG', 'false').lower() == 'true',
    future=True
)

# Event listener para configurar PRAGMA após conexão
@event.listens_for(engine.sync_engine, "connect")
def set_sqlite_pragma(dbapi_conn, connection_record):
    """Configura PRAGMA settings para SQLite otimizado"""
    cursor = dbapi_conn.cursor()
    cursor.execute("PRAGMA journal_mode=WAL")
    cursor.execute("PRAGMA synchronous=NORMAL")
    cursor.execute("PRAGMA busy_timeout=20000")
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()

# Create async session factory
AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False
)

# Base for models
Base = declarative_base()


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Dependency for getting database session"""
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()


async def add_indexes(connection):
    """Adiciona índices para otimização de queries"""
    indexes = [
        "CREATE INDEX IF NOT EXISTS idx_log_type_severity ON log_entries(log_type, severity)",
        "CREATE INDEX IF NOT EXISTS idx_log_timestamp_app ON log_entries(timestamp, application_id)",
        "CREATE INDEX IF NOT EXISTS idx_log_severity_timestamp_app ON log_entries(severity, timestamp, application_id)",
    ]
    for index_sql in indexes:
        await connection.execute(text(index_sql))
    # Não fazer commit aqui - o contexto engine.begin() já gerencia a transação


async def init_db():
    """Initialize database (create tables)"""
    from .models.log_entry import LogEntry, LogSession
    
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        # Adicionar índices após criar tabelas
        await add_indexes(conn)

