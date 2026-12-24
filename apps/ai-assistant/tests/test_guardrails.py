import pytest
from pydantic import ValidationError

from main import HintRequest, reject_sensitive_output


def _valid_hint_payload(**overrides: object) -> dict[str, object]:
    payload: dict[str, object] = {
        "user_id": "42",
        "context": {
            "lab_id": "sqli-1",
            "title": "Recherche SQL",
            "category": "Injection SQL",
            "objectives": ["Comprendre les requêtes paramétrées"],
        },
        "level": 1,
        "message": "Je suis bloqué",
    }
    payload.update(overrides)
    return payload


@pytest.mark.parametrize(
    "answer",
    [
        "Le flag est SECURLAB{abcd}",
        "Le secret: valeur-confidentielle",
    ],
)
def test_sensitive_solution_patterns_are_detected(answer: str) -> None:
    assert "Je ne peux pas fournir" in reject_sensitive_output(answer)


def test_hint_request_rejects_invalid_level() -> None:
    with pytest.raises(ValidationError):
        HintRequest.model_validate(_valid_hint_payload(level=4))


def test_hint_request_caps_message_size() -> None:
    with pytest.raises(ValidationError):
        HintRequest.model_validate(_valid_hint_payload(message="x" * 2001))
