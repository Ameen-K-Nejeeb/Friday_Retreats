import re
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers
from rest_framework.permissions import BasePermission
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import CustomUser, Permission, StaffRole
from .validators import StrongPasswordValidator

NAME_PATTERN = re.compile(r"^[A-Za-z\s.'-]+$")
INDIAN_PHONE_PATTERN = re.compile(r"^(?:\+91|91|0)?[6-9]\d{9}$")
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["role"] = user.role
        token["email"] = user.email
        token["fr_coins_balance"] = user.fr_coins_balance
        return token


class CustomLoginSerializer(CustomTokenObtainPairSerializer):
    def validate(self, attrs):
        raw_email = (attrs.get(self.username_field) or "").strip().lower()
        password = attrs.get("password") or ""

        if not raw_email or not EMAIL_PATTERN.match(raw_email):
            raise serializers.ValidationError({"email": ["Enter a valid email address."]})
        if not password:
            raise serializers.ValidationError({"password": ["Password is required."]})

        attrs[self.username_field] = raw_email
        return super().validate(attrs)


class AdminUserListSerializer(serializers.ModelSerializer):
    assigned_role_id = serializers.IntegerField(source="assigned_role.id", read_only=True, default=None)
    assigned_role_name = serializers.CharField(source="assigned_role.name", read_only=True, default=None)

    class Meta:
        model = CustomUser
        fields = [
            "id",
            "first_name",
            "last_name",
            "email",
            "phone_number",
            "role",
            "assigned_role_id",
            "assigned_role_name",
            "is_active",
            "is_invite_pending",
            "fr_coins_balance",
            "date_joined",
            "last_login",
        ]


class UserSignupSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = CustomUser
        fields = ["first_name", "last_name", "email", "phone_number", "password"]

    def _validate_name(self, value, label):
        cleaned = (value or "").strip()
        if not cleaned:
            raise serializers.ValidationError(f"{label} is required.")
        if any(ch.isdigit() for ch in cleaned) or not NAME_PATTERN.match(cleaned):
            raise serializers.ValidationError(
                f"{label} can only contain letters, spaces, apostrophes, hyphens, or periods."
            )
        return cleaned

    def validate_first_name(self, value):
        return self._validate_name(value, "First name")

    def validate_last_name(self, value):
        return self._validate_name(value, "Last name")

    def validate_email(self, value):
        normalized = (value or "").strip().lower()
        if not normalized:
            raise serializers.ValidationError("Email is required.")
        if CustomUser.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return normalized

    def validate_phone_number(self, value):
        if not value:
            raise serializers.ValidationError("Phone number is required.")

        compact = re.sub(r"[\s-]", "", value.strip())
        if not INDIAN_PHONE_PATTERN.match(compact):
            raise serializers.ValidationError(
                "Enter a valid 10-digit Indian mobile number starting with 6-9 (with or without +91 / 91)."
            )

        digits_only = re.sub(r"\D", "", compact)
        normalized_phone = f"+91{digits_only[-10:]}"
        if CustomUser.objects.filter(phone_number=normalized_phone).exists():
            raise serializers.ValidationError("This phone number is already registered.")
        return normalized_phone

    def validate_password(self, value):
        candidate_user = CustomUser(
            email=(self.initial_data.get("email") or "").strip().lower(),
            first_name=(self.initial_data.get("first_name") or "").strip(),
            last_name=(self.initial_data.get("last_name") or "").strip(),
            phone_number=(self.initial_data.get("phone_number") or "").strip(),
        )
        try:
            validate_password(value, user=candidate_user)
            StrongPasswordValidator().validate(value, user=candidate_user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(list(exc.messages))
        return value

    def create(self, validated_data):
        return CustomUser.objects.create_user(
            email=validated_data["email"],
            password=validated_data["password"],
            first_name=validated_data["first_name"],
            last_name=validated_data["last_name"],
            phone_number=validated_data["phone_number"],
            role=CustomUser.Role.USER,
            is_active=False,
        )


class AdminUserSerializer(serializers.ModelSerializer):
    avatar_url = serializers.SerializerMethodField()

    class Meta:
        model = CustomUser
        fields = [
            "id",
            "email",
            "first_name",
            "last_name",
            "phone_number",
            "date_of_birth",
            "gender",
            "nationality",
            "primary_address",
            "avatar_url",
            "role",
            "fr_coins_balance",
            "is_active",
            "is_superuser",
            "is_invite_pending",
            "two_factor_enabled",
            "date_joined",
            "last_login",
        ]

    def get_avatar_url(self, obj):
        request = self.context.get("request")
        if getattr(obj, "avatar", None):
            return request.build_absolute_uri(obj.avatar.url) if request else obj.avatar.url
        return None


class PermissionSerializer(serializers.ModelSerializer):
    module_label = serializers.CharField(source="get_module_display", read_only=True)

    class Meta:
        model = Permission
        fields = ["id", "code", "name", "description", "module", "module_label"]


class StaffRoleSerializer(serializers.ModelSerializer):
    staff_count = serializers.IntegerField(source="users.count", read_only=True)
    permissions_count = serializers.IntegerField(source="permissions.count", read_only=True)
    permission_ids = serializers.PrimaryKeyRelatedField(
        source="permissions",
        queryset=Permission.objects.all(),
        many=True,
        required=False,
    )
    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = StaffRole
        fields = [
            "id",
            "name",
            "description",
            "base_role",
            "is_custom",
            "is_active",
            "staff_count",
            "permissions_count",
            "permission_ids",
            "created_by_name",
            "created_at",
        ]
        read_only_fields = ["created_at"]

    def get_created_by_name(self, obj):
        if not obj.created_by:
            return "System"
        name = f"{obj.created_by.first_name} {obj.created_by.last_name}".strip()
        return name or obj.created_by.email


class HasStaffPermission(BasePermission):
    """
    Checks that the authenticated user is an active ADMIN or has the
    required permission code on their assigned StaffRole.
    Usage on a view: required_permission = 'billing.refunds.process'
    """

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated or not user.is_active:
            return False

        if user.role == "ADMIN" or user.is_superuser:
            return True

        required_code = getattr(view, "required_permission", None)
        if not required_code:
            return user.role == "STAFF"

        if user.role != "STAFF" or not getattr(user, "assigned_role", None):
            return False

        return user.assigned_role.permissions.filter(code=required_code).exists()