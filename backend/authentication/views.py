from django.db import IntegrityError
from rest_framework.exceptions import ValidationError
from rest_framework.generics import GenericAPIView
from router.serializers import SignUpSerializer
from router.models import GuestUser
from common.schema import get_responses
from chroma.chroma_settings import create_chroma_collection


def _duplicate_response(username: str, email: str, exc: Exception | None = None):
    if GuestUser.objects.filter(username=username).exists():
        return get_responses().response_409(
            error=(
                "This username is already registered with a different email address. "
                "Please sign in with your original email or choose a different username."
            ),
            data={"code": "duplicate_username", "field": "username"},
        )
    if GuestUser.objects.filter(email=email).exists():
        return get_responses().response_409(
            error=(
                "This email address is already registered with a different username. "
                "Please sign in with your original username or use a different email."
            ),
            data={"code": "duplicate_email", "field": "email"},
        )
    msg = str(exc or "").lower()
    if "username" in msg:
        return get_responses().response_409(
            error="This username is already taken. Please choose another username.",
            data={"code": "duplicate_username", "field": "username"},
        )
    if "email" in msg:
        return get_responses().response_409(
            error="This email address is already registered. Please use another email.",
            data={"code": "duplicate_email", "field": "email"},
        )
    return get_responses().response_409(
        error="An account with this username or email already exists.",
        data={"code": "duplicate_account"},
    )


# Create your views here.
class SignUpView(GenericAPIView):
    serializer_class = SignUpSerializer

    def post(self, request):
        try:
            serializer = self.get_serializer(data=request.data)
            serializer.is_valid(raise_exception=True)

            email = serializer.validated_data["EMAIL"]
            username = serializer.validated_data["USERNAME"]
            language = serializer.validated_data.get("LANGUAGE")

            existing = GuestUser.objects.filter(email=email, username=username).first()
            if existing is not None:
                return get_responses().response_200(
                    {
                        "response": "User already exists",
                        "username": existing.username,
                        "email": existing.email,
                    }
                )

            if GuestUser.objects.filter(username=username).exists() or GuestUser.objects.filter(email=email).exists():
                return _duplicate_response(username, email)

            try:
                user = GuestUser.objects.create(
                    email=email,
                    username=username,
                    preferred_language=language or "en",
                )
            except IntegrityError as exc:
                existing = GuestUser.objects.filter(email=email, username=username).first()
                if existing is not None:
                    return get_responses().response_200(
                        {
                            "response": "User already exists",
                            "username": existing.username,
                            "email": existing.email,
                        }
                    )
                return _duplicate_response(username, email, exc)

            return get_responses().response_201(
                {
                    "response": "User created successfully!",
                    "username": user.username,
                    "email": user.email,
                }
            )
        except ValidationError as e:
            return get_responses().response_400(error=str(e.detail))
        except Exception as e:
            return get_responses().response_500(error=str(e))
