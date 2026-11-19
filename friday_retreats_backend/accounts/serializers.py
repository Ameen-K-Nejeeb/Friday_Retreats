from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework import serializers
from django.contrib.auth.password_validation import validate_password
from .models import CustomUser


from rest_framework import serializers
from .models import Permission, StaffRole


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)

        # These custom claims allow the React frontend to route the user immediately
        token['role'] = user.role
        token['email'] = user.email
        token['fr_coins_balance'] = user.fr_coins_balance
        return token

class AdminUserListSerializer(serializers.ModelSerializer):
    assigned_role_id = serializers.IntegerField(source='assigned_role.id', read_only=True, default=None)
    assigned_role_name = serializers.CharField(source='assigned_role.name', read_only=True, default=None)

    class Meta:
        model = CustomUser
        fields = [
            'id', 'first_name', 'last_name', 'email', 'phone_number',
            'role', 'assigned_role_id', 'assigned_role_name',
            'is_active', 'is_invite_pending', 'fr_coins_balance',
            'date_joined', 'last_login',
        ]

class UserSignupSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_password])

    class Meta:
        model = CustomUser
        fields = ['first_name', 'last_name', 'email', 'password']

    def create(self, validated_data):
        return CustomUser.objects.create_user(
            email=validated_data['email'],
            password=validated_data['password'],
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', ''),
            role=CustomUser.Role.USER,
            is_active=False
        )

class AdminUserListSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomUser
        fields = [
            'id', 'first_name', 'last_name', 'email', 'phone_number',
            'role', 'is_active', 'is_invite_pending', 'fr_coins_balance',
            'date_joined', 'last_login',
        ]







class PermissionSerializer(serializers.ModelSerializer):
    module_label = serializers.CharField(source='get_module_display', read_only=True)

    class Meta:
        model = Permission
        fields = ['id', 'code', 'name', 'description', 'module', 'module_label']


class StaffRoleSerializer(serializers.ModelSerializer):
    staff_count = serializers.IntegerField(source='users.count', read_only=True)
    permissions_count = serializers.IntegerField(source='permissions.count', read_only=True)
    permission_ids = serializers.PrimaryKeyRelatedField(
        source='permissions',
        queryset=Permission.objects.all(),
        many=True,
        required=False,
    )
    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = StaffRole
        fields = [
            'id',
            'name',
            'description',
            'base_role',
            'is_custom',
            'is_active',
            'staff_count',
            'permissions_count',
            'permission_ids',
            'created_by_name',
            'created_at',
        ]
        read_only_fields = ['created_at']

    def get_created_by_name(self, obj):
        if not obj.created_by:
            return 'System'
        name = f"{obj.created_by.first_name} {obj.created_by.last_name}".strip()
        return name or obj.created_by.email