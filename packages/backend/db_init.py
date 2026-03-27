"""
Database initialization for SafeHer
Sets up SQLAlchemy and creates tables
"""

import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, scoped_session
from models import Base, User


# Database URL - SQLite for simplicity
DATABASE_PATH = os.getenv('DATABASE_PATH', 'safeher.db')
DATABASE_URL = f'sqlite:///{DATABASE_PATH}'


def init_db():
    """Initialize database and create tables"""
    engine = create_engine(
        DATABASE_URL,
        connect_args={'check_same_thread': False} if 'sqlite' in DATABASE_URL else {}
    )

    # Create all tables
    Base.metadata.create_all(engine)
    print(f"[INFO] Database initialized at {DATABASE_PATH}")

    return engine


def get_session(engine):
    """Get database session"""
    Session = scoped_session(sessionmaker(bind=engine))
    return Session


def check_db_exists():
    """Check if database exists and has tables"""
    engine = create_engine(DATABASE_URL)
    inspector = __import__('sqlalchemy').inspect(engine)
    tables = inspector.get_table_names()
    return len(tables) > 0
