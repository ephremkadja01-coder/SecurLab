import os
import logging
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, status
from openai import OpenAI
from pydantic import BaseModel, Field

service_path = Path(__file__).resolve()
root_env_path = service_path.parents[2] / ".env" if len(service_path.parents) > 2 else service_path.parent / ".env"
load_dotenv(root_env_path)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="SecurLab AI Mentor",
    description="Microservice gerant les indices pedagogiques via LLM.",
    version="1.0.0"
)

class HintRequest(BaseModel):
    lab_id: str = Field(min_length=1, max_length=100)
    user_message: str = Field(min_length=1, max_length=4000)
    hint_level: int = Field(default=1, ge=1, le=3)

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "ai-assistant"}

@app.post("/api/v1/ai/hint")
def get_hint(request: HintRequest):
    api_key = os.getenv("LLM_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Le service LLM n'est pas configuré",
        )

    client_options = {"api_key": api_key, "timeout": 30.0, "max_retries": 2}
    base_url = os.getenv("LLM_BASE_URL")
    if base_url:
        client_options["base_url"] = base_url

    model = os.getenv("LLM_MODEL_NAME", "gpt-4o-mini")
    system_prompt = (
        "Tu es un mentor en cybersécurité pour SecurLab. "
        "Tu ne dois JAMAIS donner le flag ou le code exact. "
        "Tu dois guider l'utilisateur avec la méthode socratique (poser des questions). "
        f"Contexte du lab : {request.lab_id}. "
        f"Niveau d'indice demandé : {request.hint_level}/3."
    )

    try:
        client = OpenAI(**client_options)
        completion = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": request.user_message},
            ],
            temperature=0.5,
            max_tokens=400,
        )
        hint = completion.choices[0].message.content
        if not hint:
            raise ValueError("Empty LLM response")
    except Exception as exc:
        logger.exception("LLM provider request failed")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Impossible d'obtenir un indice auprès du service LLM",
        ) from exc

    return {
        "lab_id": request.lab_id,
        "hint": hint,
        "points_deducted": 10 * request.hint_level,
        "message": "Voici un indice pour t'aider."
    }
