from pymongo import MongoClient
from app.config import settings

client = MongoClient(settings.mongodb_url)
db = client[settings.database_name]

# Collections
users_collection = db["users"]
assessments_collection = db["assessments"]
candidate_assessments_collection = db["candidate_assessments"]

def get_database():
    return db