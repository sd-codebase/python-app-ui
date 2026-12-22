# Local use only: start a course server without rebuilding indexes (the dev database has older ones).
import pathlib, sys, uvicorn
from motor.motor_asyncio import AsyncIOMotorClient
import app.database as d, app.main as m
sys.path.append(str(pathlib.Path(__file__).resolve().parent.parent / "social"))
from course_api import router  # the social post tool's own endpoints, not part of the app
m.app.include_router(router, prefix="/api")
async def connect():
    d.client = AsyncIOMotorClient(d.settings.mongodb_url); d.db = d.client[d.settings.database_name]
m.connect_to_mongo = connect
uvicorn.run(m.app, host="127.0.0.1", port=int(sys.argv[1]), log_level="warning")
