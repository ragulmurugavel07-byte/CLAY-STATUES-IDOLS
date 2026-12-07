import re
from bson import ObjectId
from flask import Blueprint, g, jsonify, request

from app.config.env import ADMIN_EMAILS
from app.db.mongo import col, now_utc, parse_object_id, serialize_doc
from app.middleware.auth import require_auth
from app.utils.otp import normalize_identifier

customer_bp = Blueprint('customer', __name__, url_prefix='/api/customer')


def _find_current_user():
    oid = parse_object_id(g.user['id'])
    return col('users').find_one({'_id': oid}) if oid else None


@customer_bp.get('/profile')
@require_auth
def get_profile():
    try:
        user_doc = _find_current_user()
        if not user_doc:
            return jsonify({'error': 'Account not found'}), 404
        return jsonify(serialize_doc(user_doc, hide_password=True))
    except Exception:
        return jsonify({'error': 'Could not load profile'}), 500


@customer_bp.patch('/profile')
@require_auth
def update_profile():
    try:
        user_doc = _find_current_user()
        if not user_doc:
            return jsonify({'error': 'Account not found'}), 404

        body = request.get_json(silent=True) or {}
        updates: dict = {'updated_at': now_utc()}

        full_name = str(body.get('full_name') or '').strip()
        if len(full_name) >= 2:
            updates['full_name'] = full_name

        if isinstance(body.get('email'), str) and body['email'].strip():
            next_email = body['email'].strip().lower()
            if not re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+', next_email):
                return jsonify({'error': 'Please enter a valid email address'}), 400
            if next_email in ADMIN_EMAILS and user_doc.get('role') != 'admin':
                return jsonify({'error': 'That email is reserved'}), 403
            dup = col('users').find_one({'email': next_email, '_id': {'$ne': user_doc['_id']}}, {'_id': 1})
            if dup:
                return jsonify({'error': 'That email is already linked to another account'}), 409
            updates['email'] = next_email

        if isinstance(body.get('phone'), str) and body['phone'].strip():
            parsed = normalize_identifier(body['phone'])
            if not parsed or parsed['channel'] != 'phone':
                return jsonify({'error': 'Please enter a valid 10-digit mobile number'}), 400
            dup = col('users').find_one({'phone': parsed['identifier'], '_id': {'$ne': user_doc['_id']}}, {'_id': 1})
            if dup:
                return jsonify({'error': 'That mobile number is already linked to another account'}), 409
            updates['phone'] = parsed['identifier']

        col('users').update_one({'_id': user_doc['_id']}, {'$set': updates})
        updated_doc = col('users').find_one({'_id': user_doc['_id']})
        return jsonify(serialize_doc(updated_doc, hide_password=True))
    except Exception:
        return jsonify({'error': 'Could not update profile'}), 500


@customer_bp.post('/addresses')
@require_auth
def add_address():
    try:
        user_doc = _find_current_user()
        if not user_doc:
            return jsonify({'error': 'Account not found'}), 404

        b = request.get_json(silent=True) or {}
        pincode = re.sub(r'\D', '', str(b.get('pincode') or ''))
        phone = re.sub(r'\D', '', str(b.get('phone') or ''))
        line1 = str(b.get('address_line1') or '').strip()
        city = str(b.get('city') or '').strip()
        state = str(b.get('state') or '').strip()
        if not line1 or not city or not state or len(pincode) != 6:
            return jsonify({'error': 'Please fill address line, city, state and 6-digit pincode'}), 400

        addresses = list(user_doc.get('addresses') or [])
        make_default = bool(b.get('is_default')) or len(addresses) == 0
        if make_default:
            for addr in addresses:
                addr['is_default'] = False

        addresses.append({
            '_id': ObjectId(),
            'label': str(b.get('label') or 'Home').strip() or 'Home',
            'full_name': str(b.get('full_name') or user_doc.get('full_name') or 'Customer').strip(),
            'phone': phone or user_doc.get('phone') or '',
            'address_line1': line1,
            'address_line2': str(b.get('address_line2') or '').strip(),
            'city': city,
            'state': state,
            'pincode': pincode,
            'is_default': make_default,
        })

        col('users').update_one(
            {'_id': user_doc['_id']},
            {'$set': {'addresses': addresses, 'updated_at': now_utc()}},
        )
        return jsonify(serialize_doc(addresses)), 201
    except Exception:
        return jsonify({'error': 'Could not save address'}), 500


@customer_bp.patch('/addresses/<addr_id>')
@require_auth
def update_address(addr_id: str):
    try:
        user_doc = _find_current_user()
        if not user_doc:
            return jsonify({'error': 'Account not found'}), 404

        addresses = list(user_doc.get('addresses') or [])
        target = next((a for a in addresses if str(a.get('_id', '')) == addr_id), None)
        if not target:
            return jsonify({'error': 'Address not found'}), 404

        b = request.get_json(silent=True) or {}
        if b.get('is_default') is True:
            for a in addresses:
                a['is_default'] = False
            target['is_default'] = True
        if isinstance(b.get('label'), str):
            target['label'] = b['label'].strip() or 'Home'
        if isinstance(b.get('full_name'), str) and b['full_name'].strip():
            target['full_name'] = b['full_name'].strip()
        if isinstance(b.get('phone'), str):
            target['phone'] = re.sub(r'\D', '', b['phone'])[:10]
        if isinstance(b.get('address_line1'), str) and b['address_line1'].strip():
            target['address_line1'] = b['address_line1'].strip()
        if isinstance(b.get('address_line2'), str):
            target['address_line2'] = b['address_line2'].strip()
        if isinstance(b.get('city'), str) and b['city'].strip():
            target['city'] = b['city'].strip()
        if isinstance(b.get('state'), str) and b['state'].strip():
            target['state'] = b['state'].strip()
        if isinstance(b.get('pincode'), str):
            pin = re.sub(r'\D', '', b['pincode'])
            if len(pin) != 6:
                return jsonify({'error': 'Enter a valid 6-digit pincode'}), 400
            target['pincode'] = pin

        col('users').update_one(
            {'_id': user_doc['_id']},
            {'$set': {'addresses': addresses, 'updated_at': now_utc()}},
        )
        return jsonify(serialize_doc(addresses))
    except Exception:
        return jsonify({'error': 'Could not update address'}), 500


@customer_bp.delete('/addresses/<addr_id>')
@require_auth
def delete_address(addr_id: str):
    try:
        user_doc = _find_current_user()
        if not user_doc:
            return jsonify({'error': 'Account not found'}), 404

        addresses = list(user_doc.get('addresses') or [])
        idx = next((i for i, a in enumerate(addresses) if str(a.get('_id', '')) == addr_id), None)
        if idx is None:
            return jsonify({'error': 'Address not found'}), 404

        was_default = bool(addresses[idx].get('is_default'))
        addresses.pop(idx)
        if was_default and len(addresses) > 0:
            addresses[0]['is_default'] = True

        col('users').update_one(
            {'_id': user_doc['_id']},
            {'$set': {'addresses': addresses, 'updated_at': now_utc()}},
        )
        return jsonify(serialize_doc(addresses))
    except Exception:
        return jsonify({'error': 'Could not remove address'}), 500
