"""
Main Entry Point - ForgeLogs Backend
"""

import asyncio
import logging
import os
import sys
import uvicorn
from .api.app import create_app
from .infrastructure.storage.config import init_db

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(sys.stdout),
        logging.FileHandler('logs/api.log', mode='a')
    ]
)

logger = logging.getLogger(__name__)


async def initialize():
    """Initialize database"""
    try:
        logger.info("Initializing database...")
        await init_db()
        logger.info("Database initialized successfully")
    except Exception as e:
        logger.error(f"Error initializing database: {e}", exc_info=True)
        raise


if __name__ == "__main__":
    import platform
    
    logger.info("=" * 60)
    logger.info("Starting ForgeLogs Backend")
    logger.info("=" * 60)
    logger.info(f"Python version: {sys.version}")
    logger.info(f"Platform: {platform.platform()}")
    logger.info(f"Working directory: {os.getcwd()}")
    
    try:
        # Initialize database
        asyncio.run(initialize())
        
        # Create app
        app = create_app()
        
        logger.info("Starting Uvicorn server on port 8002")
        logger.info("=" * 60)
        
        uvicorn.run(
            app,
            host="0.0.0.0",
            port=8002,
            reload=False,  # Desabilitado quando executado como módulo
            log_level="info"
        )
    except Exception as e:
        logger.error(f"Fatal error starting server: {e}", exc_info=True)
        sys.exit(1)

