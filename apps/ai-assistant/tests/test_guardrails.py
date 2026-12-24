import pytest
from pydantic import ValidationError

from main import HintRequest, _SENSITIVE_OUTPUT


@pytest.mark.parametrize(
    "answer",
    [
        "Le flag est SECURLAB{abcd}",
        "```sql\nSELECT * FROM users\n```",
        "Essaie <script>alert(1)</script>",
        "curl http://target.example/payload.sh",
    ],
)
def test_sensitive_solution_patterns_are_detected(answer: str) -> None:
    assert any(pattern.search(answer) for pattern in _SENSITIVE_OUTPUT)


def test_hint_request_rejects_invalid_level() -> None:
    with pytest.raises(ValidationError):
        HintRequest(lab_id="sqli-1", user_message="aide", hint_level=4, user_id="42")


def test_hint_request_caps_message_size() -> None:
    with pytest.raises(ValidationError):
        HintRequest(lab_id="sqli-1", user_message="x" * 2001, user_id="42")
