"""Database access layer.

For the 联通元景 backend rebuild we funnel every model through the single
``Base`` / ``engine`` / ``SessionLocal`` defined in ``app.db.database``. This
module is kept as a thin re-export so existing imports (``security.py``,
``auth.py``, seeding scripts) keep working without a second engine or a second
metadata registry.
"""

from app.db.database import (  # noqa: F401
    Base,
    engine,
    SessionLocal,
    get_db,
    init_database,
)

__all__ = ["Base", "engine", "SessionLocal", "get_db", "init_database"]
