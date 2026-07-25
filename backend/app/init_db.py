"""In-package database initializer (alternative entry point).

Run as:  python -m app.init_db
Mirrors backend/init_db.py — creates tables and seeds static data.
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.db.database import init_database
from app.core.seed import seed_database


if __name__ == "__main__":
    init_database()
    seed_database()
    print("Database initialization completed!")
