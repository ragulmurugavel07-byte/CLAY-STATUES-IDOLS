from datetime import timedelta
from functools import wraps
from flask import g, jsonify, request
import jwt

from app.config.env import ADMIN_EMAILS, JWT_SECRET
from app.db.mongo import col, now_utc, parse_object_id


def sign_token(user: dict) -> str:
    payload = {
        'sub': user['id'],
        'email': user.get('email') or '',
        'phone': user.get('phone') or '',
        'full_name': user.get('full_name') or 'Customer',
        'role': user.get('role') or 'customer',
        'exp': now_utc() + timedelta(days=7),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm='HS256')


def _decode_token() -> dict | None:
    header = request.headers.get('Authorization', '')
    if not header.startswith('Bearer '):
        return None
    token = header[7:].strip()
    if not token:
        return None
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=['HS256'])
    except Exception:
        return None


def resolve_active_user() -> dict | None:
    payload = _decode_token()
    sub = payload.get('sub') if isinstance(payload, dict) else None
    oid = parse_object_id(sub)
    if oid is None:
        return None
    user_doc = col('users').find_one({'_id': oid})
    if not user_doc or user_doc.get('is_active') is False:
        return None
    return {
        'id': str(user_doc['_id']),
        'email': user_doc.get('email') or '',
        'phone': user_doc.get('phone') or '',
        'full_name': user_doc.get('full_name') or 'Customer',
        'role': user_doc.get('role') or 'customer',
    }


def optional_auth(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        try:
            g.user = resolve_active_user()
        except Exception:
            g.user = None
        return fn(*args, **kwargs)

    return wrapper


def require_auth(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        try:
            user = resolve_active_user()
            if not user:
                return jsonify({'error': 'Authentication required'}), 401
            g.user = user
            return fn(*args, **kwargs)
        except Exception:
            return jsonify({'error': 'Authentication required'}), 401

    return wrapper


def require_admin(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        try:
            user = resolve_active_user()
            if not user:
                return jsonify({'error': 'Authentication required'}), 401
            is_admin = user.get('role') == 'admin' and user.get('email', '').lower() in ADMIN_EMAILS
            if not is_admin:
                return jsonify({'error': 'Admin access only'}), 403
            g.user = user
            return fn(*args, **kwargs)
        except Exception:
            return jsonify({'error': 'Admin access only'}), 403

    return wrapper
