from fastapi import APIRouter, Depends, HTTPException, status
from app.utils.auth import get_current_admin, get_password_hash
from app.utils.database import users_collection
from app.models.schemas import UserResponse, Assessment
from pydantic import BaseModel, EmailStr
import secrets
import string

router = APIRouter(prefix="/api/admin", tags=["Admin"])

class GenerateCandidateRequest(BaseModel):
    email: EmailStr

class GenerateCandidateResponse(BaseModel):
    email: EmailStr
    password: str
    message: str

def generate_random_password(length=4):
    """Generate a random password with letters, digits, and special characters"""
    characters = string.digits
    password = ''.join(secrets.choice(characters) for _ in range(length))
    return password

@router.post("/generate-candidate", response_model=GenerateCandidateResponse)
async def generate_candidate_credentials(
    request: GenerateCandidateRequest,
    current_admin: dict = Depends(get_current_admin)
):
    email = request.email
    # Check if user already exists
    existing_user = users_collection.find_one({"email": email})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User with this email already exists"
        )
    
    # Generate random password
    plain_password = generate_random_password()
    hashed_password = get_password_hash(plain_password)
    
    # Create candidate user
    user_data = {
        "email": email,
        "password": hashed_password,
        "role": "candidate"
    }
    
    result = users_collection.insert_one(user_data)
    
    if result.inserted_id:
        return GenerateCandidateResponse(
            email=email,
            password=plain_password,
            message="Candidate credentials generated successfully"
        )
    else:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create candidate"
        )

@router.post("/assessments", status_code=status.HTTP_201_CREATED)
async def create_assessment(
    assessment: Assessment,
    current_admin: dict = Depends(get_current_admin)
):
    """
    Admin endpoint to create a new assessment
    """
    from app.utils.database import assessments_collection
    from app.models.schemas import Assessment
    
    assessment_data = assessment.model_dump(by_alias=True, exclude=["id"])
    assessment_data["created_by"] = current_admin["email"]
    
    result = assessments_collection.insert_one(assessment_data)
    
    if result.inserted_id:
        created_assessment = assessments_collection.find_one({"_id": result.inserted_id})
        created_assessment["id"] = str(created_assessment.pop("_id"))
        return {
            "message": "Assessment created successfully",
            "assessment": created_assessment
        }
    else:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create assessment"
        )

@router.get("/assessments")
async def get_all_assessments(current_admin: dict = Depends(get_current_admin)):
    """
    Get all assessments created by admin
    """
    from app.utils.database import assessments_collection
    
    assessments = list(assessments_collection.find())
    
    for assessment in assessments:
        assessment["id"] = str(assessment.pop("_id"))
    
    return {"assessments": assessments}

@router.get("/assessments/{assessment_id}/candidates")
async def get_assessment_candidates(
    assessment_id: str,
    current_admin: dict = Depends(get_current_admin)
):
    """
    Get all candidates assigned to a specific assessment with their status
    """
    from app.utils.database import candidate_assessments_collection
    from bson import ObjectId
    
    candidate_assessments = list(candidate_assessments_collection.find({
        "assessment_id": assessment_id
    }))
    
    for ca in candidate_assessments:
        ca["id"] = str(ca.pop("_id"))
    
    return {"candidate_assessments": candidate_assessments}

class AssignAssessmentRequest(BaseModel):
    assessment_id: str
    candidate_email: EmailStr

@router.post("/assign-assessment")
async def assign_assessment_to_candidate(
    request: AssignAssessmentRequest,
    current_admin: dict = Depends(get_current_admin)
):
    from app.utils.database import assessments_collection, candidate_assessments_collection
    from bson import ObjectId

    assessment_id = request.assessment_id
    candidate_email = request.candidate_email
    
    # Verify assessment exists
    assessment = assessments_collection.find_one({"_id": ObjectId(assessment_id)})
    if not assessment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assessment not found"
        )
    
    # Verify candidate exists
    candidate = users_collection.find_one({"email": candidate_email, "role": "candidate"})
    if not candidate:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Candidate not found"
        )
    
    # Check if already assigned
    existing = candidate_assessments_collection.find_one({
        "assessment_id": assessment_id,
        "candidate_email": candidate_email
    })
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Assessment already assigned to this candidate"
        )
    
    # Create assignment
    assignment_data = {
        "assessment_id": assessment_id,
        "candidate_email": candidate_email,
        "answers": [],
        "started_at": None,
        "submitted_at": None,
        "score": None,
        "status": "pending"
    }
    
    result = candidate_assessments_collection.insert_one(assignment_data)
    
    if result.inserted_id:
        return {
            "message": "Assessment assigned successfully",
            "assignment_id": str(result.inserted_id)
        }
    else:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to assign assessment"
        )


@router.get("/candidates")
async def get_all_candidates(current_admin: dict = Depends(get_current_admin)):
    """
    Get all candidate users
    """
    candidates = list(users_collection.find({"role": "candidate"}))
    
    for candidate in candidates:
        candidate["id"] = str(candidate.pop("_id"))
        candidate.pop("password")  # Don't send password
    
    return {"candidates": candidates}