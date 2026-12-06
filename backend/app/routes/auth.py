from datetime import timedelta
from math import ceil
import re
import bcrypt
from flask import Blueprint, g, jsonify, request
from pymongo import ReturnDocument

from app.config.env import ADMIN_EMAILS, ADMIN_PHONES
from app.db.mongo import as_utc, col, now_utc, parse_object_id, to_auth_user
from app.middleware.auth import require_auth, sign_token
from app.utils.otp import (
    OTP_COOLDOWN_SECONDS,
    OTP_EXPIRY_SECONDS,
    OTP_MAX_ATTEMPTS,
    deliver_otp,
    generate_otp_code,
    hash_otp,
    normalize_identifier,
    verify_otp_hash,
)

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')


def _hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt(rounds=10)).decode('utf-8')


def _verify_password(password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode('utf-8'), password_hash.encode('utf-8'))
    except ValueError:
        return False


def _is_admin_otp_allowed(channel: str, identifier: str) -> bool:
    if channel == 'email':
        return identifier in ADMIN_EMAILS
    if identifier in ADMIN_PHONES:
        return True
    return col('users').find_one(
        {'role': 'admin', 'email': {'$in': ADMIN_EMAILS}, 'phone': identifier},
        {'_id': 1},
    ) is not None


def _otp_inactive_error(otp_collection, identifier: str, expected_hash: str) -> dict:
    current = otp_collection.find_one({'identifier': identifier})
    if not current:
        return {
            'ok': False,
            'error': 'OTP expired or is no longer active. Please request a new OTP.',
            'status': 401,
        }

    if current.get('code_hash') != expected_hash:
        return {'ok': False, 'error': 'A new OTP was issued. Please use the latest OTP.', 'status': 401}

    active = otp_collection.find_one(
        {
            '_id': current['_id'],
            'code_hash': expected_hash,
            '$expr': {'$gt': ['$expires_at', '$$NOW']},
        },
        {'_id': 1},
    )
    if not active:
        return {'ok': False, 'error': 'OTP expired. Please request a new OTP.', 'status': 401}
    if int(current.get('attempts') or 0) >= OTP_MAX_ATTEMPTS:
        return {'ok': False, 'error': 'Too many incorrect attempts. Please request a new OTP.', 'status': 429}
    return {'ok': False, 'error': 'OTP is no longer active. Please request a new OTP.', 'status': 401}


def _consume_otp(identifier: str, code: str) -> dict:
    otp_collection = col('otpcodes')
    otp_doc = otp_collection.find_one({'identifier': identifier})
    if not otp_doc:
        return {
            'ok': False,
            'error': 'OTP expired or is no longer active. Please request a new OTP.',
            'status': 401,
        }

    code_hash = otp_doc.get('code_hash', '')
    active = otp_collection.find_one(
        {
            '_id': otp_doc['_id'],
            'code_hash': code_hash,
            '$expr': {'$gt': ['$expires_at', '$$NOW']},
        },
        {'_id': 1},
    )
    if not active:
        return _otp_inactive_error(otp_collection, identifier, code_hash)

    if int(otp_doc.get('attempts') or 0) >= OTP_MAX_ATTEMPTS:
        otp_collection.delete_one({
            '_id': otp_doc['_id'],
            'code_hash': code_hash,
            'attempts': {'$gte': OTP_MAX_ATTEMPTS},
        })
        return {'ok': False, 'error': 'Too many incorrect attempts. Please request a new OTP.', 'status': 429}

    if not verify_otp_hash(identifier, code, code_hash):
        updated = otp_collection.find_one_and_update(
            {
                '_id': otp_doc['_id'],
                'code_hash': code_hash,
                'attempts': {'$lt': OTP_MAX_ATTEMPTS},
                '$expr': {'$gt': ['$expires_at', '$$NOW']},
            },
            {'$inc': {'attempts': 1}},
            return_document=ReturnDocument.AFTER,
        )
        if not updated:
            return _otp_inactive_error(otp_collection, identifier, code_hash)

        remaining = max(0, OTP_MAX_ATTEMPTS - int(updated.get('attempts') or 0))
        if remaining == 0:
            otp_collection.delete_one({
                '_id': updated['_id'],
                'code_hash': code_hash,
                'attempts': {'$gte': OTP_MAX_ATTEMPTS},
            })
            return {
                'ok': False,
                'error': 'Incorrect OTP. Maximum attempts reached — request a new OTP.',
                'status': 401,
            }
        suffix = '' if remaining == 1 else 's'
        return {'ok': False, 'error': f'Incorrect OTP. {remaining} attempt{suffix} left.', 'status': 401}

    consumed = otp_collection.find_one_and_delete({
        '_id': otp_doc['_id'],
        'code_hash': code_hash,
        'attempts': {'$lt': OTP_MAX_ATTEMPTS},
        '$expr': {'$gt': ['$expires_at', '$$NOW']},
    })
    if not consumed:
        return _otp_inactive_error(otp_collection, identifier, code_hash)

    return {'ok': True}


def _issue_otp(channel: str, identifier: str):
    existing = col('otpcodes').find_one({'identifier': identifier})
    now = now_utc()
    if existing and existing.get('last_sent_at'):
        last_sent = as_utc(existing['last_sent_at'])
        if last_sent:
            elapsed_sec = int((now - last_sent).total_seconds())
            if elapsed_sec < OTP_COOLDOWN_SECONDS:
                retry_after = OTP_COOLDOWN_SECONDS - elapsed_sec
                return (
                    jsonify({
                        'error': f'Please wait {retry_after}s before requesting a new OTP',
                        'retryAfter': retry_after,
                    }),
                    429,
                )

    previous_hash = existing.get('code_hash') if existing else None
    for _ in range(10):
        code = generate_otp_code()
        code_hash = hash_otp(identifier, code)
        if code_hash != previous_hash:
            break
    else:
        raise RuntimeError('Could not generate a distinct OTP')

    expires_at = now + timedelta(seconds=OTP_EXPIRY_SECONDS)

    col('otpcodes').find_one_and_update(
        {'identifier': identifier},
        {
            '$set': {
                'identifier': identifier,
                'channel': channel,
                'code_hash': code_hash,
                'attempts': 0,
                'last_sent_at': now,
                'expires_at': expires_at,
            },
            '$setOnInsert': {'created_at': now},
        },
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )

    try:
        delivery = deliver_otp(channel, identifier, code)
    except Exception:
        col('otpcodes').delete_one({'identifier': identifier, 'code_hash': code_hash})
        raise

    payload = {
        'ok': True,
        'channel': channel,
        'identifier': identifier,
        'expiresInSeconds': max(0, ceil((expires_at - now_utc()).total_seconds())),
        'cooldownSeconds': OTP_COOLDOWN_SECONDS,
        'deliveredVia': delivery['deliveredVia'],
    }
    if delivery.get('devOtp'):
        payload['devOtp'] = delivery['devOtp']
    return jsonify(payload), 200


@auth_bp.get('/admin-status')
def admin_status():
    try:
        existing = col('users').find_one({'role': 'admin', 'email': {'$in': ADMIN_EMAILS}}, {'_id': 1})
        return jsonify({'hasAdmin': existing is not None})
    except Exception:
        return jsonify({'error': 'Failed to check admin status'}), 500


@auth_bp.post('/admin-setup')
def admin_setup():
    try:
        existing = col('users').find_one({'role': 'admin', 'email': {'$in': ADMIN_EMAILS}}, {'_id': 1})
        if existing is not None:
            return jsonify({'error': 'Admin account already exists. Please sign in.'}), 403

        body = request.get_json(silent=True) or {}
        email = str(body.get('email') or '').strip().lower()
        password = str(body.get('password') or '')
        if email not in ADMIN_EMAILS:
            return jsonify({'error': 'This login is for the admin account only'}), 403
        if len(password) < 6:
            return jsonify({'error': 'Password must be at least 6 characters'}), 400

        password_hash = _hash_password(password)
        now = now_utc()
        existing_customer = col('users').find_one({'email': email})
        if existing_customer:
            user_doc = col('users').find_one_and_update(
                {'_id': existing_customer['_id']},
                {
                    '$set': {
                        'password_hash': password_hash,
                        'role': 'admin',
                        'full_name': existing_customer.get('full_name') or 'Admin',
                        'updated_at': now,
                    }
                },
                return_document=ReturnDocument.AFTER,
            )
        else:
            doc = {
                'email': email,
                'password_hash': password_hash,
                'full_name': 'Ragul M (Admin)',
                'role': 'admin',
                'is_active': True,
                'addresses': [],
                'created_at': now,
                'updated_at': now,
            }
            res = col('users').insert_one(doc)
            user_doc = {**doc, '_id': res.inserted_id}

        user = to_auth_user(user_doc)
        return jsonify({'token': sign_token(user), 'user': user}), 201
    except Exception:
        return jsonify({'error': 'Could not set up admin account'}), 500


@auth_bp.post('/admin-login')
def admin_login():
    try:
        body = request.get_json(silent=True) or {}
        email = str(body.get('email') or '').strip().lower()
        password = str(body.get('password') or '')
        if email not in ADMIN_EMAILS:
            return jsonify({'error': 'This login is for the admin account only'}), 403

        user_doc = col('users').find_one({'email': email})
        if not user_doc or user_doc.get('role') != 'admin' or not user_doc.get('password_hash'):
            return jsonify({'error': 'Incorrect admin email or password'}), 401
        if user_doc.get('is_active') is False:
            return jsonify({'error': 'This admin account is disabled'}), 403
        if not _verify_password(password, user_doc['password_hash']):
            return jsonify({'error': 'Incorrect admin email or password'}), 401

        user = to_auth_user(user_doc)
        return jsonify({'token': sign_token(user), 'user': user})
    except Exception:
        return jsonify({'error': 'Could not sign in'}), 500


@auth_bp.post('/admin-send-otp')
def admin_send_otp():
    try:
        body = request.get_json(silent=True) or {}
        parsed = normalize_identifier(body.get('identifier'))
        if not parsed:
            return jsonify({'error': 'Enter a valid admin email address or mobile number'}), 400

        channel, identifier = parsed['channel'], parsed['identifier']
        if not _is_admin_otp_allowed(channel, identifier):
            return jsonify({'error': 'This mobile number or email is not authorized for admin access'}), 403

        return _issue_otp(channel, identifier)
    except Exception:
        return jsonify({'error': 'Could not send admin OTP. Please try again.'}), 500


@auth_bp.post('/admin-verify-otp')
def admin_verify_otp():
    try:
        body = request.get_json(silent=True) or {}
        parsed = normalize_identifier(body.get('identifier'))
        code = re.sub(r'\D', '', str(body.get('otp') or ''))
        if not parsed:
            return jsonify({'error': 'Enter a valid admin email address or mobile number'}), 400
        if len(code) != 6:
            return jsonify({'error': 'Enter the 6-digit OTP code'}), 400

        channel, identifier = parsed['channel'], parsed['identifier']
        if not _is_admin_otp_allowed(channel, identifier):
            return jsonify({'error': 'This mobile number or email is not authorized for admin access'}), 403

        verification = _consume_otp(identifier, code)
        if not verification['ok']:
            return jsonify({'error': verification['error']}), verification['status']

        query = (
            {'email': identifier, 'role': 'admin'}
            if channel == 'email'
            else {'phone': identifier, 'role': 'admin', 'email': {'$in': ADMIN_EMAILS}}
        )
        user_doc = col('users').find_one(query)
        if not user_doc:
            return jsonify({'error': 'Admin account is not set up yet'}), 403
        if user_doc.get('is_active') is False:
            return jsonify({'error': 'This admin account is disabled'}), 403

        user = to_auth_user(user_doc)
        return jsonify({'token': sign_token(user), 'user': user})
    except Exception:
        return jsonify({'error': 'Could not verify admin OTP'}), 500


@auth_bp.post('/send-otp')
def send_otp():
    try:
        body = request.get_json(silent=True) or {}
        parsed = normalize_identifier(body.get('identifier'))
        if not parsed:
            return jsonify({'error': 'Enter a valid email address or 10-digit mobile number'}), 400

        channel, identifier = parsed['channel'], parsed['identifier']
        if channel == 'email' and identifier in ADMIN_EMAILS:
            return jsonify({'error': 'Use the Admin Console portal to access the admin account'}), 403

        return _issue_otp(channel, identifier)
    except Exception:
        return jsonify({'error': 'Could not send OTP. Please try again.'}), 500


@auth_bp.post('/verify-otp')
def verify_otp():
    try:
        body = request.get_json(silent=True) or {}
        parsed = normalize_identifier(body.get('identifier'))
        code = re.sub(r'\D', '', str(body.get('otp') or ''))
        full_name = str(body.get('full_name') or '').strip()

        if not parsed:
            return jsonify({'error': 'Enter a valid email address or 10-digit mobile number'}), 400
        if len(code) != 6:
            return jsonify({'error': 'Enter the 6-digit OTP code'}), 400

        channel, identifier = parsed['channel'], parsed['identifier']
        if channel == 'email' and identifier in ADMIN_EMAILS:
            return jsonify({'error': 'Use the Admin Console portal to access the admin account'}), 403

        verification = _consume_otp(identifier, code)
        if not verification['ok']:
            return jsonify({'error': verification['error']}), verification['status']

        query = {'email': identifier} if channel == 'email' else {'phone': identifier}
        user_doc = col('users').find_one(query)
        if not user_doc:
            now = now_utc()
            default_name = identifier.split('@')[0] if channel == 'email' else f'Customer {identifier[-4:]}'
            doc = {
                'password_hash': None,
                'full_name': full_name if len(full_name) >= 2 else default_name,
                'role': 'customer',
                'is_active': True,
                'addresses': [],
                'created_at': now,
                'updated_at': now,
                channel: identifier,
            }
            res = col('users').insert_one(doc)
            user_doc = {**doc, '_id': res.inserted_id}
        elif user_doc.get('is_active') is False:
            return jsonify({'error': 'This account is disabled. Please contact support.'}), 403
        elif user_doc.get('role') == 'admin':
            return jsonify({'error': 'Use the Admin Console portal to access the admin account'}), 403

        user = to_auth_user(user_doc)
        return jsonify({'token': sign_token(user), 'user': user})
    except Exception:
        return jsonify({'error': 'Could not verify OTP'}), 500


@auth_bp.post('/register')
def register():
    try:
        body = request.get_json(silent=True) or {}
        email = str(body.get('email') or '').strip().lower()
        phone_raw = str(body.get('phone') or '').strip()
        password = str(body.get('password') or '')
        full_name = str(body.get('full_name') or '').strip()

        if '@' not in email:
            return jsonify({'error': 'Please enter a valid email address'}), 400
        if email in ADMIN_EMAILS:
            return jsonify({'error': 'Use the Admin Console portal to access the admin account'}), 403
        if len(full_name) < 2:
            return jsonify({'error': 'Please enter your name'}), 400
        if len(password) < 6:
            return jsonify({'error': 'Password must be at least 6 characters'}), 400

        if col('users').find_one({'email': email}, {'_id': 1}) is not None:
            return jsonify({'error': 'This email is already registered — please sign in'}), 409

        phone = None
        if phone_raw:
            parsed_phone = normalize_identifier(phone_raw)
            if not parsed_phone or parsed_phone['channel'] != 'phone':
                return jsonify({'error': 'Please enter a valid 10-digit mobile number'}), 400
            if col('users').find_one({'phone': parsed_phone['identifier']}, {'_id': 1}) is not None:
                return jsonify({'error': 'This mobile number is already registered'}), 409
            phone = parsed_phone['identifier']

        now = now_utc()
        doc = {
            'email': email,
            'password_hash': _hash_password(password),
            'full_name': full_name,
            'role': 'customer',
            'is_active': True,
            'addresses': [],
            'created_at': now,
            'updated_at': now,
        }
        if phone:
            doc['phone'] = phone

        res = col('users').insert_one(doc)
        user_doc = {**doc, '_id': res.inserted_id}
        user = to_auth_user(user_doc)
        return jsonify({'token': sign_token(user), 'user': user}), 201
    except Exception:
        return jsonify({'error': 'Could not create account'}), 500


@auth_bp.post('/login')
def login():
    try:
        body = request.get_json(silent=True) or {}
        parsed = normalize_identifier(body.get('email') if body.get('email') is not None else body.get('identifier'))
        password = str(body.get('password') or '')
        if not parsed:
            return jsonify({'error': 'Enter a valid email or 10-digit mobile number'}), 400

        query = {'email': parsed['identifier']} if parsed['channel'] == 'email' else {'phone': parsed['identifier']}
        user_doc = col('users').find_one(query)
        if not user_doc or not user_doc.get('password_hash'):
            return jsonify({'error': 'Incorrect credentials or use OTP Sign In'}), 401
        if user_doc.get('is_active') is False:
            return jsonify({'error': 'This account is disabled. Please contact support.'}), 403
        if not _verify_password(password, user_doc['password_hash']):
            return jsonify({'error': 'Incorrect email or password'}), 401

        user = to_auth_user(user_doc)
        return jsonify({'token': sign_token(user), 'user': user})
    except Exception:
        return jsonify({'error': 'Could not sign in'}), 500


@auth_bp.get('/me')
@require_auth
def me():
    try:
        oid = parse_object_id(g.user['id'])
        user_doc = col('users').find_one({'_id': oid}) if oid else None
        if not user_doc:
            return jsonify({'error': 'Session expired'}), 401
        return jsonify({'user': to_auth_user(user_doc)})
    except Exception:
        return jsonify({'error': 'Failed to load profile'}), 500
