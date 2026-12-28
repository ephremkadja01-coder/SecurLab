import pytest
from pydantic import ValidationError

from schemas import UserCreate, UserLogin


def test_user_create_accepts_valid_registration() -> None:
    request = UserCreate(email="learner@example.com", username="learner_01", password="long-password")
    assert request.username == "learner_01"


@pytest.mark.parametrize(
    "username",
    ["ab", "with space", "unicode-é"],
)
def test_user_create_rejects_invalid_username(username: str) -> None:
    with pytest.raises(ValidationError):
        UserCreate(email="learner@example.com", username=username, password="long-password")


def test_password_is_bounded_for_bcrypt() -> None:
    with pytest.raises(ValidationError):
        UserCreate(email="learner@example.com", username="learner", password="x" * 73)


def test_login_does_not_apply_registration_password_minimum() -> None:
    request = UserLogin(email="learner@example.com", password="x")
    assert request.password == "x"
