import asyncio
import json
import os
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).parent))

from dotenv import load_dotenv
load_dotenv(Path(__file__).parent / ".env")

from app.db.database import get_db, init_database
from app.services.knowledge_base import batch_import_knowledge_points

DATA_DIR = Path(__file__).parent / "data" / "knowledge"

def load_prerequisites():
    prereq_file = DATA_DIR / "prerequisites.json"
    if prereq_file.exists():
        with open(prereq_file, "r", encoding="utf-8") as f:
            return json.load(f)
    return {}

def load_knowledge_data():
    all_points = []
    prerequisites = load_prerequisites()
    
    for json_file in DATA_DIR.glob("*.json"):
        if json_file.name == "prerequisites.json":
            continue
        
        print(f"Loading {json_file.name}...")
        try:
            with open(json_file, "r", encoding="utf-8") as f:
                points = json.load(f)
                for point in points:
                    title = point.get("title")
                    if title in prerequisites:
                        point["prerequisites"] = prerequisites[title]
                all_points.extend(points)
                print(f"  Loaded {len(points)} knowledge points")
        except Exception as e:
            print(f"  Error loading {json_file.name}: {e}")
    
    return all_points

def main():
    print("Initializing database...")
    init_database()
    
    print("Loading knowledge data...")
    knowledge_points = load_knowledge_data()
    print(f"Total knowledge points to import: {len(knowledge_points)}")
    
    print("Importing to database and ChromaDB...")
    db = next(get_db())
    
    try:
        created = asyncio.run(batch_import_knowledge_points(db, knowledge_points))
        print(f"Successfully imported {len(created)} knowledge points")
    except Exception as e:
        print(f"Error importing knowledge points: {e}")
        raise
    finally:
        db.close()
    
    print("Knowledge base initialization completed!")

if __name__ == "__main__":
    main()