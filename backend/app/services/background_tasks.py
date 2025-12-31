import asyncio
from datetime import datetime
from app.utils.database import candidate_assessments_collection, assessments_collection
from bson import ObjectId

async def check_and_auto_submit_assessments():
    """
    Background task to auto-submit assessments that have exceeded time limit
    Runs every minute
    """
    while True:
        try:
            # Find all in-progress assessments
            in_progress = candidate_assessments_collection.find({
                "status": "in_progress",
                "started_at": {"$ne": None}
            })
            
            for assignment in in_progress:
                # Get assessment details
                assessment = assessments_collection.find_one({
                    "_id": ObjectId(assignment["assessment_id"])
                })
                
                if not assessment:
                    continue
                
                # Check if time exceeded
                time_elapsed = (datetime.utcnow() - assignment["started_at"]).total_seconds() / 60
                
                if time_elapsed >= assessment["duration_minutes"]:
                    # Auto-submit with current answers
                    answers = assignment.get("answers", [])
                    
                    # Calculate score
                    correct_answers = 0
                    total_questions = len(assessment["questions"])
                    
                    answer_dict = {ans["question_index"]: ans["selected_option"] for ans in answers}
                    
                    for idx, question in enumerate(assessment["questions"]):
                        if idx in answer_dict and answer_dict[idx] == question["correct_answer"]:
                            correct_answers += 1
                    
                    score = (correct_answers / total_questions) * 100 if total_questions > 0 else 0
                    
                    # Update assignment
                    candidate_assessments_collection.update_one(
                        {"_id": assignment["_id"]},
                        {
                            "$set": {
                                "submitted_at": datetime.utcnow(),
                                "score": score,
                                "status": "completed"
                            }
                        }
                    )
                    
                    print(f"Auto-submitted assessment for {assignment['candidate_email']}")
            
        except Exception as e:
            print(f"Error in auto-submit task: {e}")
        
        # Wait 1 minute before next check
        await asyncio.sleep(60)