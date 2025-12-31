from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import auth, admin, candidate
from app.utils.database import users_collection
from app.utils.auth import get_password_hash
import asyncio

app = FastAPI(title="Assessment System API")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200"],  # Angular default port
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(candidate.router)

@app.on_event("startup")
async def startup_event():
    """Create default admin user if not exists and start background tasks"""
    admin_email = "admin@assessment.com"
    existing_admin = users_collection.find_one({"email": admin_email})
    
    if not existing_admin:
        admin_user = {
            "email": admin_email,
            "password": get_password_hash("admin123"),  # Change in production
            "role": "admin"
        }   
        users_collection.insert_one(admin_user)
        print(f"Default admin created: {admin_email} / admin123")
    
    # Start background task for auto-submission
    from app.services.background_tasks import check_and_auto_submit_assessments
    asyncio.create_task(check_and_auto_submit_assessments())
    print("Background task started: Auto-submit assessments")

@app.get("/")
async def root():
    return {"message": "Assessment System API", "status": "running"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)