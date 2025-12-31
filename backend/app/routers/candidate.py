from fastapi import APIRouter, Depends, HTTPException, status
from app.utils.auth import get_current_user
from app.utils.database import assessments_collection, candidate_assessments_collection
from app.models.schemas import CandidateAnswer
from typing import List
from datetime import datetime
from bson import ObjectId

router = APIRouter(prefix="/api/candidate", tags=["Candidate"])

@router.get("/assessments")
async def get_assigned_assessments(current_user: dict = Depends(get_current_user)):
    """
    Get all assessments assigned to the logged-in candidate
    """
    candidate_email = current_user["email"]
    
    # Get all assignments for this candidate
    assignments = list(candidate_assessments_collection.find({
        "candidate_email": candidate_email
    }))
    
    result = []
    for assignment in assignments:
        assessment = assessments_collection.find_one({
            "_id": ObjectId(assignment["assessment_id"])
        })
        
        if assessment:
            result.append({
                "assignment_id": str(assignment["_id"]),
                "assessment_id": str(assessment["_id"]),
                "title": assessment["title"],
                "description": assessment["description"],
                "duration_minutes": assessment["duration_minutes"],
                "status": assignment["status"],
                "started_at": assignment.get("started_at"),
                "submitted_at": assignment.get("submitted_at"),
                "score": assignment.get("score")
            })
    
    return {"assessments": result}

@router.get("/assessments/{assignment_id}/start")
async def start_assessment(
    assignment_id: str,
    current_user: dict = Depends(get_current_user)
):
    candidate_email = current_user["email"]

    assignment = candidate_assessments_collection.find_one({
        "_id": ObjectId(assignment_id),
        "candidate_email": candidate_email
    })

    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")

    if assignment["status"] == "completed":
        raise HTTPException(status_code=400, detail="Assessment already completed")

    assessment = assessments_collection.find_one({
        "_id": ObjectId(assignment["assessment_id"])
    })

    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")

    # ✅ Always set started_at NOW if pending
    started_at = assignment.get("started_at")

    if assignment["status"] == "pending":
        started_at = datetime.utcnow()
        candidate_assessments_collection.update_one(
            {"_id": ObjectId(assignment_id)},
            {
                "$set": {
                    "status": "in_progress",
                    "started_at": started_at
                }
            }
        )

    # Questions without answers
    questions = [
        {
            "question_index": i,
            "question_text": q["question_text"],
            "options": q["options"]
        }
        for i, q in enumerate(assessment["questions"])
    ]

    return {
        "assignment_id": assignment_id,
        "title": assessment["title"],
        "description": assessment["description"],
        "duration_minutes": assessment["duration_minutes"],
        "questions": questions,
        "started_at": started_at.isoformat()  # ✅ IMPORTANT
    }

@router.post("/assessments/{assignment_id}/submit")
async def submit_assessment(
    assignment_id: str,
    answers: List[CandidateAnswer],
    current_user: dict = Depends(get_current_user)
):
    """
    Submit assessment answers and calculate score
    """
    candidate_email = current_user["email"]
    
    # Get assignment
    assignment = candidate_assessments_collection.find_one({
        "_id": ObjectId(assignment_id),
        "candidate_email": candidate_email
    })
    
    if not assignment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assignment not found"
        )
    
    if assignment["status"] == "completed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Assessment already submitted"
        )
    
    # Get assessment to check answers
    assessment = assessments_collection.find_one({
        "_id": ObjectId(assignment["assessment_id"])
    })
    
    if not assessment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assessment not found"
        )
    
    # Check time limit
    if assignment.get("started_at"):
        time_elapsed = (datetime.utcnow() - assignment["started_at"]).total_seconds() / 60
        if time_elapsed > assessment["duration_minutes"]:
            # Time exceeded - still accept but mark as late
            pass
    
    # Calculate score
    correct_answers = 0
    total_questions = len(assessment["questions"])
    
    answer_dict = {ans.question_index: ans.selected_option for ans in answers}
    
    for idx, question in enumerate(assessment["questions"]):
        if idx in answer_dict and answer_dict[idx] == question["correct_answer"]:
            correct_answers += 1
    
    score = (correct_answers / total_questions) * 100 if total_questions > 0 else 0
    
    # Update assignment
    candidate_assessments_collection.update_one(
        {"_id": ObjectId(assignment_id)},
        {
            "$set": {
                "answers": [ans.model_dump() for ans in answers],
                "submitted_at": datetime.utcnow(),
                "score": score,
                "status": "completed"
            }
        }
    )
    
    return {
        "message": "Assessment submitted successfully",
        "score": score,
        "correct_answers": correct_answers,
        "total_questions": total_questions
    }

@router.get("/assessments/{assignment_id}/status")
async def get_assessment_status(
    assignment_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Check if assessment time has expired
    """
    candidate_email = current_user["email"]
    
    assignment = candidate_assessments_collection.find_one({
        "_id": ObjectId(assignment_id),
        "candidate_email": candidate_email
    })
    
    if not assignment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assignment not found"
        )
    
    assessment = assessments_collection.find_one({
        "_id": ObjectId(assignment["assessment_id"])
    })
    
    if not assessment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assessment not found"
        )
    
    time_expired = False
    remaining_time = 0
    
    if assignment.get("started_at") and assignment["status"] == "in_progress":
        time_elapsed = (datetime.utcnow() - assignment["started_at"]).total_seconds() / 60
        remaining_time = max(0, assessment["duration_minutes"] - time_elapsed)
        time_expired = time_elapsed >= assessment["duration_minutes"]
    
    return {
        "status": assignment["status"],
        "time_expired": time_expired,
        "remaining_minutes": remaining_time,
        "started_at": assignment.get("started_at")
    }

@router.post("/assessments/{assignment_id}/save-answer")
async def save_single_answer(
    assignment_id: str,
    answer: CandidateAnswer,
    current_user: dict = Depends(get_current_user)
):
    """
    Save a single answer during assessment (for auto-save functionality)
    """
    candidate_email = current_user["email"]
    
    assignment = candidate_assessments_collection.find_one({
        "_id": ObjectId(assignment_id),
        "candidate_email": candidate_email
    })
    
    if not assignment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assignment not found"
        )
    
    if assignment["status"] != "in_progress":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Assessment is not in progress"
        )
    
    # Update or add answer
    answers = assignment.get("answers", [])
    answer_dict = answer.model_dump()
    
    # Remove existing answer for this question if any
    answers = [ans for ans in answers if ans["question_index"] != answer.question_index]
    answers.append(answer_dict)
    
    candidate_assessments_collection.update_one(
        {"_id": ObjectId(assignment_id)},
        {"$set": {"answers": answers}}
    )
    
    return {"message": "Answer saved successfully"}