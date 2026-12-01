# accounts/models.py
from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models

import random
from django.utils import timezone
from datetime import timedelta
import secrets
from django.conf import settings

class CustomUserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('The Email field must be set')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        
        extra_fields.setdefault('role', 'ADMIN') 

        return self.create_user(email, password, **extra_fields)


class CustomUser(AbstractUser):
    class Role(models.TextChoices):
        ADMIN = 'ADMIN', 'Admin'
        STAFF = 'STAFF', 'Staff'
        HOTEL_STAFF = 'HOTEL_STAFF', 'Hotel Staff'
        USER = 'USER', 'User'
        
    username = None 
    
    email = models.EmailField(unique=True)
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.USER)
    phone_number = models.CharField(max_length=15, blank=True, null=True)
    fr_coins_balance = models.IntegerField(default=0)
    is_invite_pending = models.BooleanField(default=False)

    avatar = models.FileField(upload_to='avatars/', null=True, blank=True)
    two_factor_enabled = models.BooleanField(default=True)
    email_notifications = models.BooleanField(default=True)
    push_notifications = models.BooleanField(default=False)
    sms_alerts = models.BooleanField(default=True)

    date_of_birth = models.DateField(null=True, blank=True)
    gender = models.CharField(max_length=20, blank=True, default='')
    nationality = models.CharField(max_length=100, blank=True, default='')
    primary_address = models.TextField(blank=True, default='')

    # Tell Django to use our custom manager
    objects = CustomUserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = [] 

    assigned_role = models.ForeignKey(
        'StaffRole',
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='users',
    )

    def has_perm_code(self, code: str) -> bool:
        if not self.is_active:
            return False
        if self.role == 'ADMIN' or self.is_superuser:
            return True
        if self.assigned_role and self.assigned_role.is_active:
            return self.assigned_role.permissions.filter(code=code).exists()
        return False

    def __str__(self):
        return f"{self.email} - {self.role}"



class OTPRecord(models.Model):
    email = models.EmailField(unique=True)
    otp = models.CharField(max_length=6)
    created_at = models.DateTimeField(default=timezone.now)

    @classmethod
    def generate_otp(cls, email):
        otp_code = f"{secrets.randbelow(1000000):06d}"
        cls.objects.update_or_create(
            email=email,
            defaults={
                'otp': otp_code,
                'created_at': timezone.now(),
            }
        )
        return otp_code

    def is_valid(self):
        return timezone.now() <= self.created_at + timedelta(minutes=5)

    def __str__(self):
        return f"{self.email} - {self.otp}"




class Permission(models.Model):
    class Module(models.TextChoices):
        HOTEL = 'hotel', 'Hotel & Guest Operations'
        CATALOG = 'catalog', 'Retreat Catalog & Packages'
        STAFF = 'staff', 'Staff & Roster Management'
        BILLING = 'billing', 'Billing & Financials'

    code = models.CharField(max_length=100, unique=True)  # e.g., 'hotel.checkin.view'
    name = models.CharField(max_length=120)               # e.g., 'View Guest Bookings'
    description = models.TextField(blank=True)
    module = models.CharField(max_length=30, choices=Module.choices)

    class Meta:
        ordering = ['module', 'id']

    def __str__(self):
        return f"{self.code} - {self.name}"


class StaffRole(models.Model):
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    base_role = models.CharField(
        max_length=20,
        choices=[
            ('ADMIN', 'Admin'),
            ('STAFF', 'Operations Staff'),
            ('HOTEL_STAFF', 'Hotel Staff'),
        ],
        default='STAFF',
    )
    is_custom = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)
    permissions = models.ManyToManyField(
        Permission,
        blank=True,
        related_name='roles',
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='created_roles',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['is_custom', 'id']

    def __str__(self):
        return self.name