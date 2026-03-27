"""
Authentication routes for SafeHer
Handles user registration, login, and profile management
"""

from flask import Blueprint, request, jsonify, current_app
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from models import User
import jwt
from functools import wraps
import os
import re
from datetime import datetime, timedelta

auth_bp = Blueprint('auth', __name__, url_prefix='/auth')


def validate_phone(phone: str) -> bool:
    """Validate Indian phone number format"""
    # Indian mobile numbers: 10 digits starting with 6-9
    pattern = r'^[6-9]\d{9}$'
    return bool(re.match(pattern, phone))


def validate_email(email: str) -> bool:
    """Validate email format"""
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return bool(re.match(pattern, email))


def validate_password(password: str) -> bool:
    """Validate password strength"""
    # Minimum 6 characters
    return len(password) >= 6


def get_jwt_secret():
    """Get JWT secret from environment"""
    return os.getenv('JWT_SECRET', 'safeher-secret-key-dev-only')


def generate_token(user_id: int) -> str:
    """Generate JWT token for user"""
    secret = get_jwt_secret()
    payload = {
        'user_id': user_id,
        'iat': datetime.utcnow(),
        'exp': datetime.utcnow() + timedelta(days=7)  # 7 days expiration
    }
    token = jwt.encode(payload, secret, algorithm='HS256')
    return token


def verify_token(token: str) -> dict:
    """Verify JWT token"""
    try:
        secret = get_jwt_secret()
        payload = jwt.decode(token, secret, algorithms=['HS256'])
        return payload
    except jwt.ExpiredSignatureError:
        return {'error': 'Token expired'}
    except jwt.InvalidTokenError:
        return {'error': 'Invalid token'}


def token_required(f):
    """Decorator for protected routes"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        # Get token from Authorization header
        auth_header = request.headers.get('Authorization', '')

        if not auth_header.startswith('Bearer '):
            return jsonify({'error': 'Missing or invalid token'}), 401

        token = auth_header.replace('Bearer ', '').strip()
        payload = verify_token(token)

        if 'error' in payload:
            return jsonify({'error': payload['error']}), 401

        # Store user_id in request context
        request.user_id = payload['user_id']
        return f(*args, **kwargs)

    return decorated_function


@auth_bp.route('/register', methods=['POST'])
def register():
    """Register new user"""
    data = request.get_json()

    if not data:
        return jsonify({'error': 'No JSON data provided'}), 400

    phone = data.get('phone', '').strip()
    email = data.get('email', '').strip()
    password = data.get('password', '')

    # Validate inputs
    if not phone or not email or not password:
        return jsonify({'error': 'Phone, email, and password are required'}), 400

    if not validate_phone(phone):
        return jsonify({'error': 'Invalid phone number format. Use 10-digit Indian number (e.g., 9876543210)'}), 400

    if not validate_email(email):
        return jsonify({'error': 'Invalid email format'}), 400

    if not validate_password(password):
        return jsonify({'error': 'Password must be at least 6 characters'}), 400

    # Check if database session available
    if not hasattr(current_app, 'db_session'):
        return jsonify({'error': 'Database not initialized'}), 500

    try:
        # Check if user already exists
        db_session = current_app.db_session
        existing_user = db_session.query(User).filter(
            (User.phone == phone) | (User.email == email)
        ).first()

        if existing_user:
            if existing_user.phone == phone:
                return jsonify({'error': 'Phone number already registered'}), 409
            else:
                return jsonify({'error': 'Email already registered'}), 409

        # Create new user
        user = User(phone=phone, email=email)
        user.set_password(password)

        db_session.add(user)
        db_session.commit()

        # Generate token
        token = generate_token(user.id)

        return jsonify({
            'token': token,
            'user': user.to_dict()
        }), 201

    except IntegrityError as e:
        db_session.rollback()
        return jsonify({'error': 'User with this phone or email already exists'}), 409
    except Exception as e:
        db_session.rollback()
        print(f"[ERROR] Registration error: {e}")
        return jsonify({'error': 'Internal server error'}), 500


@auth_bp.route('/login', methods=['POST'])
def login():
    """Login user"""
    data = request.get_json()

    if not data:
        return jsonify({'error': 'No JSON data provided'}), 400

    phone = data.get('phone', '').strip()
    password = data.get('password', '')

    if not phone or not password:
        return jsonify({'error': 'Phone and password are required'}), 400

    if not validate_phone(phone):
        return jsonify({'error': 'Invalid phone format'}), 400

    if not hasattr(current_app, 'db_session'):
        return jsonify({'error': 'Database not initialized'}), 500

    try:
        db_session = current_app.db_session
        user = db_session.query(User).filter(User.phone == phone).first()

        if not user:
            return jsonify({'error': 'Invalid credentials'}), 401

        if not user.check_password(password):
            return jsonify({'error': 'Invalid credentials'}), 401

        # Generate token
        token = generate_token(user.id)

        return jsonify({
            'token': token,
            'user': user.to_dict()
        }), 200

    except Exception as e:
        print(f"[ERROR] Login error: {e}")
        return jsonify({'error': 'Internal server error'}), 500


@auth_bp.route('/profile', methods=['GET'])
@token_required
def get_profile():
    """Get current user profile"""
    if not hasattr(current_app, 'db_session'):
        return jsonify({'error': 'Database not initialized'}), 500

    try:
        db_session = current_app.db_session
        user = db_session.query(User).filter(User.id == request.user_id).first()

        if not user:
            return jsonify({'error': 'User not found'}), 404

        return jsonify(user.to_dict()), 200

    except Exception as e:
        print(f"[ERROR] Profile fetch error: {e}")
        return jsonify({'error': 'Internal server error'}), 500


@auth_bp.route('/validate', methods=['GET'])
@token_required
def validate():
    """Validate token"""
    try:
        # If we reach here, token is valid (because of @token_required decorator)
        return jsonify({
            'valid': True,
            'user_id': request.user_id,
            'issued_at': datetime.utcnow().isoformat(),
            'expires_at': (datetime.utcnow() + timedelta(days=7)).isoformat()
        }), 200
    except Exception as e:
        print(f"[ERROR] Validate error: {e}")
        return jsonify({'error': 'Internal server error'}), 500
