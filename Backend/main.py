import os
import json
import uuid
from typing import Dict, List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, validator

# LangChain / OpenAI
from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from dotenv import load_dotenv

load_dotenv()

# -----------------------------
# App & CORS
# -----------------------------
app = FastAPI(title="AI Interviewer API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -----------------------------
# LLM Setup
# -----------------------------
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
if not OPENAI_API_KEY:
    # Don't crash app; instead raise on first use so health check still works
    pass

# Default model; change via env MODEL if desired
MODEL_NAME = os.getenv("OPENAI_MODEL", "gpt-4")

parser = StrOutputParser()

# Prompts replicated from the original script
GENERATE_QUESTIONS_PROMPT = ChatPromptTemplate.from_template(
    """
You are an expert technical interviewer. Based on the job role and experience level, generate exactly 5 relevant technical questions.

Job Role: {job_role}
Experience Level: {experience} years

Generate 5 questions that are:
1. Appropriate for the experience level
2. Technical and role-specific
3. Progressive in difficulty
4. Cover different aspects of the role

Return ONLY a JSON array of 5 questions, no explanations:
[
    "Question 1",
    "Question 2",
    "Question 3",
    "Question 4",
    "Question 5"
]
"""
)

EVALUATE_ANSWER_PROMPT = ChatPromptTemplate.from_template(
    """
You are an expert technical interviewer evaluating a candidate's answer.

Job Role: {job_role}
Experience Level: {experience} years
Question: {question}
Candidate's Answer: {answer}

Provide a detailed evaluation including:
1. Technical accuracy (1-10)
2. Completeness of answer (1-10)
3. Clarity of explanation (1-10)
4. Specific feedback and suggestions
5. Overall score (1-10)

Format your response as:
Score: X/10
Technical Accuracy: X/10
Completeness: X/10
Clarity: X/10
Feedback: [Your detailed feedback here]
"""
)

FINAL_REPORT_PROMPT = ChatPromptTemplate.from_template(
    """
You are an expert technical interviewer creating a comprehensive interview report.

Job Role: {job_role}
Experience Level: {experience} years

Interview Results:
{interview_results}

Create a professional final report including:
1. Overall assessment
2. Strengths identified
3. Areas for improvement
4. Technical competency score (average of all scores)
5. Recommendation (Pass/Fail/Consider with conditions)
6. Detailed breakdown of each question

Format as a professional report.
"""
)

# -----------------------------
# Data Models
# -----------------------------
class CreateSessionRequest(BaseModel):
    job_role: str = Field(..., example="React Developer")
    experience: int = Field(..., ge=0, le=50, example=2)

    @validator("job_role")
    def role_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("job_role cannot be empty")
        return v

class CreateSessionResponse(BaseModel):
    session_id: str
    job_role: str
    experience: int
    questions: List[str]
    current_question_idx: int

class SubmitAnswerRequest(BaseModel):
    answer: str = Field(..., example="I would use useMemo to memoize expensive calculations...")

    @validator("answer")
    def answer_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("answer cannot be empty")
        return v

class SubmitAnswerResponse(BaseModel):
    question_idx: int
    question: str
    feedback: str
    done: bool
    next_question_idx: Optional[int] = None
    next_question: Optional[str] = None

class SessionState(BaseModel):
    job_role: str
    experience: int
    data: List[dict]
    current_question_idx: int
    interview_complete: bool
    final_report: Optional[str] = None

# -----------------------------
# In-Memory Store (swap to Redis/DB for prod)
# -----------------------------
sessions: Dict[str, SessionState] = {}

# -----------------------------
# Helper functions that call the LLM
# -----------------------------
def get_llm() -> ChatOpenAI:
    if not os.getenv("OPENAI_API_KEY"):
        raise HTTPException(status_code=500, detail="OPENAI_API_KEY environment variable is not set")
    return ChatOpenAI(model=MODEL_NAME, temperature=0.7, api_key=os.getenv("OPENAI_API_KEY"))


def generate_questions(job_role: str, experience: int) -> List[str]:
    chain = GENERATE_QUESTIONS_PROMPT | get_llm() | parser
    raw = chain.invoke({"job_role": job_role, "experience": experience})
    try:
        questions = json.loads(raw)
        if not isinstance(questions, list) or len(questions) != 5:
            raise ValueError("Expected a JSON array of exactly 5 questions")
        # Ensure they're strings
        questions = [str(q).strip() for q in questions]
        return questions
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Failed to parse questions from model: {e}")


def evaluate_answer(job_role: str, experience: int, question: str, answer: str) -> str:
    chain = EVALUATE_ANSWER_PROMPT | get_llm() | parser
    feedback = chain.invoke({
        "job_role": job_role,
        "experience": experience,
        "question": question,
        "answer": answer,
    })
    return feedback


def build_final_report(job_role: str, experience: int, data: List[dict]) -> str:
    # Prepare interview results text blob similar to original script
    interview_results = []
    for i, row in enumerate(data, start=1):
        interview_results.append(
            f"Question {i}: {row.get('question','')}\n"
            f"Answer: {row.get('answer','')}\n"
            f"Feedback: {row.get('feedback','')}\n"
            + ("-" * 40)
        )
    results_blob = "\n".join(interview_results)

    chain = FINAL_REPORT_PROMPT | get_llm() | parser
    report = chain.invoke({
        "job_role": job_role,
        "experience": experience,
        "interview_results": results_blob,
    })
    return report

# -----------------------------
# Routes
# -----------------------------
@app.get("/health")
async def health():
    return {"status": "ok"}


@app.post("/sessions", response_model=CreateSessionResponse, status_code=201)
async def create_session(payload: CreateSessionRequest):
    """Create a new interview session and generate 5 questions."""
    questions = generate_questions(payload.job_role, payload.experience)
    sid = uuid.uuid4().hex

    state = SessionState(
        job_role=payload.job_role,
        experience=payload.experience,
        data=[{"question": q, "answer": "", "feedback": ""} for q in questions],
        current_question_idx=0,
        interview_complete=False,
        final_report=None,
    )
    sessions[sid] = state

    return CreateSessionResponse(
        session_id=sid,
        job_role=state.job_role,
        experience=state.experience,
        questions=[row["question"] for row in state.data],
        current_question_idx=state.current_question_idx,
    )


@app.get("/sessions/{session_id}", response_model=SessionState)
async def get_session(session_id: str):
    state = sessions.get(session_id)
    if not state:
        raise HTTPException(status_code=404, detail="Session not found")
    return state


@app.post("/sessions/{session_id}/answers", response_model=SubmitAnswerResponse)
async def submit_answer(session_id: str, payload: SubmitAnswerRequest):
    state = sessions.get(session_id)
    if not state:
        raise HTTPException(status_code=404, detail="Session not found")

    if state.interview_complete:
        raise HTTPException(status_code=400, detail="Interview already completed")

    idx = state.current_question_idx
    if idx >= 5:
        raise HTTPException(status_code=400, detail="All questions already answered")

    question = state.data[idx]["question"]

    # Save the answer
    state.data[idx]["answer"] = payload.answer.strip()

    # Evaluate
    feedback = evaluate_answer(state.job_role, state.experience, question, state.data[idx]["answer"])
    state.data[idx]["feedback"] = feedback

    # Move index
    state.current_question_idx += 1

    done = state.current_question_idx >= 5
    next_q_idx: Optional[int] = None
    next_q: Optional[str] = None

    if done:
        # Build final report
        state.final_report = build_final_report(state.job_role, state.experience, state.data)
        state.interview_complete = True
    else:
        next_q_idx = state.current_question_idx
        next_q = state.data[next_q_idx]["question"]

    # Persist
    sessions[session_id] = state

    return SubmitAnswerResponse(
        question_idx=idx,
        question=question,
        feedback=feedback,
        done=done,
        next_question_idx=next_q_idx,
        next_question=next_q,
    )


@app.get("/sessions/{session_id}/report")
async def get_report(session_id: str):
    state = sessions.get(session_id)
    if not state:
        raise HTTPException(status_code=404, detail="Session not found")
    if not state.interview_complete:
        raise HTTPException(status_code=400, detail="Interview not yet complete")
    return {
        "job_role": state.job_role,
        "experience": state.experience,
        "final_report": state.final_report,
    }


# -----------------------------
# Local dev entrypoint (optional)
# -----------------------------
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
