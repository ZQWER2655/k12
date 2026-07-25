"""Manual database initializer.

Run from the backend directory:  python init_db.py

Creates all tables (via the single unified Base) and seeds the static data
(users, knowledge graph, quiz bank). The same seeding also runs automatically
at application startup, so this script is only needed for a clean re-init.
"""

import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.db.database import init_database
from app.core.seed import seed_database


if __name__ == "__main__":
    print("Initializing database schema...")
    init_database()
    print("Seeding static data (users / knowledge graph / quiz bank)...")
    seed_database()
    print("Database initialization completed!")
