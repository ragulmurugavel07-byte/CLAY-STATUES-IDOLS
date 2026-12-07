import time
from bson import ObjectId
from flask import Blueprint, g, jsonify, request
from pymongo import ASCENDING, DESCENDING
from pymongo.errors import DuplicateKeyError

from app.db.mongo import col, now_utc, serialize_doc
from app.middleware.auth import optional_auth, require_auth

public_bp = Blueprint('public', __name__, url_prefix='/api')


def _to_base36(num: int) -> str:
    chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    if num == 0:
        return '0'
    out: list[str] = []
    n = num
    while n > 0:
        n, rem = divmod(n, 36)
        out.append(chars[rem])
    return ''.join(reversed(out))


@public_bp.get('/categories')
def get_categories():
    try:
        docs = list(col('categories').find().sort('display_order', ASCENDING))
        return jsonify(serialize_doc(docs))
    except Exception:
        return jsonify({'error': 'Failed to load categories'}), 500


@public_bp.get('/products')
def get_products():
    try:
        flt: dict = {'is_active': True}
        cat = (request.args.get('category') or '').strip()
        if cat:
            flt['category_slug'] = cat
        docs = list(col('products').find(flt).sort('created_at', DESCENDING))
        return jsonify(serialize_doc(docs))
    except Exception:
        return jsonify({'error': 'Failed to load products'}), 500


@public_bp.get('/reviews')
def get_reviews():
    try:
        flt: dict = {'is_approved': True}
        pid = (request.args.get('product_id') or '').strip()
        if pid:
            flt['product_id'] = pid
        try:
            raw_limit = int(request.args.get('limit') or 0)
        except ValueError:
            raw_limit = 0
        limit = min(raw_limit, 50) if raw_limit > 0 else 100
        docs = list(col('reviews').find(flt).sort('created_at', DESCENDING).limit(limit))
        return jsonify(serialize_doc(docs))
    except Exception:
        return jsonify({'error': 'Failed to load reviews'}), 500


@public_bp.post('/reviews')
@require_auth
def create_review():
    try:
        body = request.get_json(silent=True) or {}
        product_id = str(body.get('product_id') or '').strip()
        try:
            rating = float(body.get('rating'))
        except (TypeError, ValueError):
            rating = 0
        title = str(body.get('title') or '').strip()
        comment = str(body.get('comment') or '').strip()

        if not product_id or len(comment) < 5 or not (1 <= rating <= 5):
            return jsonify({'error': 'Please provide a valid rating and review comment'}), 400

        fallback_name = g.user.get('full_name') or (g.user.get('email') or '').split('@')[0] or 'Customer'
        doc = {
            'product_id': product_id,
            'user_id': g.user['id'],
            'user_name': fallback_name,
            'rating': int(rating) if rating.is_integer() else rating,
            'title': title,
            'comment': comment,
            'is_approved': True,
            'created_at': now_utc(),
        }
        res = col('reviews').insert_one(doc)
        return jsonify(serialize_doc({**doc, '_id': res.inserted_id})), 201
    except Exception:
        return jsonify({'error': 'Could not submit review'}), 500


@public_bp.get('/coupons/<code>')
def get_coupon(code: str):
    try:
        normalized = str(code or '').strip().upper()
        coupon = col('coupons').find_one({'code': normalized, 'is_active': True})
        if not coupon:
            return jsonify({'error': 'That coupon code is not valid'}), 404
        return jsonify(serialize_doc(coupon))
    except Exception:
        return jsonify({'error': 'Could not validate coupon'}), 500


@public_bp.post('/orders')
@optional_auth
def create_order():
    try:
        body = request.get_json(silent=True) or {}
        items = body.get('items') if isinstance(body.get('items'), list) else []
        if len(items) == 0:
            return jsonify({'error': 'Order must contain at least one item'}), 400

        required = ('customer_name', 'customer_email', 'customer_phone', 'address_line1', 'city', 'state', 'pincode')
        for field in required:
            if not str(body.get(field) or '').strip():
                return jsonify({'error': 'Could not place the order'}), 400

        now = now_utc()
        order_oid = ObjectId()
        order_id_str = str(order_oid)

        order_items = []
        for item in items:
            if not isinstance(item, dict) or not item.get('product_name'):
                return jsonify({'error': 'Could not place the order'}), 400
            qty = int(item.get('quantity') or 0)
            if qty < 1:
                return jsonify({'error': 'Could not place the order'}), 400
            order_items.append({
                '_id': ObjectId(),
                'order_id': order_id_str,
                'product_id': item.get('product_id'),
                'product_name': str(item.get('product_name')),
                'product_slug': str(item.get('product_slug') or ''),
                'image_url': item.get('image_url'),
                'unit_price': float(item.get('unit_price')),
                'quantity': qty,
            })

        payment_method = 'razorpay' if body.get('payment_method') == 'razorpay' else 'cod'
        payment_status = 'paid' if payment_method == 'razorpay' else 'pending'

        doc = {
            '_id': order_oid,
            'order_number': body.get('order_number') or f'CSI-{_to_base36(int(time.time() * 1000))}',
            'user_id': g.user['id'] if getattr(g, 'user', None) else None,
            'customer_name': str(body['customer_name']),
            'customer_email': str(body['customer_email']),
            'customer_phone': str(body['customer_phone']),
            'address_line1': str(body['address_line1']),
            'address_line2': str(body.get('address_line2') or ''),
            'city': str(body['city']),
            'state': str(body['state']),
            'pincode': str(body['pincode']),
            'subtotal': float(body['subtotal']),
            'shipping': float(body.get('shipping') or 0),
            'discount': float(body.get('discount') or 0),
            'total': float(body['total']),
            'coupon_code': body.get('coupon_code'),
            'payment_method': payment_method,
            'payment_status': payment_status,
            'status': 'placed',
            'tracking_number': None,
            'tracking_carrier': None,
            'tracking_note': None,
            'estimated_delivery': None,
            'tracking_history': [
                {
                    'status': 'placed',
                    'note': 'Order placed',
                    'updated_at': now,
                }
            ],
            'order_items': order_items,
            'created_at': now,
            'updated_at': now,
        }
        col('orders').insert_one(doc)
        return jsonify(serialize_doc(doc)), 201
    except Exception:
        return jsonify({'error': 'Could not place the order'}), 500


@public_bp.get('/orders/mine')
@require_auth
def get_my_orders():
    try:
        docs = list(col('orders').find({'user_id': g.user['id']}).sort('created_at', DESCENDING))
        return jsonify(serialize_doc(docs))
    except Exception:
        return jsonify({'error': 'Could not load your orders'}), 500


@public_bp.get('/orders/count')
@require_auth
def get_my_orders_count():
    try:
        count = col('orders').count_documents({'user_id': g.user['id']})
        return jsonify({'count': count})
    except Exception:
        return jsonify({'error': 'Could not count orders'}), 500


@public_bp.get('/orders/track/<order_number>')
@require_auth
def track_order(order_number: str):
    try:
        normalized = str(order_number or '').strip().upper()
        flt = {'order_number': normalized}
        if g.user.get('role') != 'admin':
            flt['user_id'] = g.user['id']
        order = col('orders').find_one(flt)
        if not order:
            return jsonify({'error': 'No order found in your account with that number'}), 404
        return jsonify(serialize_doc(order))
    except Exception:
        return jsonify({'error': 'Could not track order'}), 500


@public_bp.post('/contact')
@optional_auth
def create_contact_message():
    try:
        body = request.get_json(silent=True) or {}
        name = str(body.get('name') or '').strip()
        email = str(body.get('email') or '').strip().lower()
        message = str(body.get('message') or '').strip()
        if not name or not email or not message:
            return jsonify({'error': 'Could not send your message'}), 400

        doc = {
            'user_id': g.user['id'] if getattr(g, 'user', None) else None,
            'name': name,
            'email': email,
            'phone': str(body.get('phone') or '').strip(),
            'subject': str(body.get('subject') or '').strip() or 'General enquiry',
            'message': message,
            'is_resolved': False,
            'created_at': now_utc(),
        }
        res = col('contactmessages').insert_one(doc)
        return jsonify(serialize_doc({**doc, '_id': res.inserted_id})), 201
    except Exception:
        return jsonify({'error': 'Could not send your message'}), 500


@public_bp.post('/custom-orders')
@optional_auth
def create_custom_order():
    try:
        body = request.get_json(silent=True) or {}
        name = str(body.get('name') or '').strip()
        email = str(body.get('email') or '').strip().lower()
        details = str(body.get('details') or '').strip()
        if not name or not email or not details:
            return jsonify({'error': 'Could not submit your request'}), 400

        doc = {
            'user_id': g.user['id'] if getattr(g, 'user', None) else None,
            'name': name,
            'email': email,
            'phone': str(body.get('phone') or '').strip(),
            'deity_or_design': str(body.get('deity_or_design') or '').strip(),
            'height': str(body.get('height') or '').strip(),
            'budget': str(body.get('budget') or '').strip(),
            'needed_by': body.get('needed_by') or None,
            'details': details,
            'status': 'new',
            'created_at': now_utc(),
        }
        res = col('customorders').insert_one(doc)
        return jsonify(serialize_doc({**doc, '_id': res.inserted_id})), 201
    except Exception:
        return jsonify({'error': 'Could not submit your request'}), 500


@public_bp.post('/notifications')
@optional_auth
def create_notification():
    try:
        body = request.get_json(silent=True) or {}
        product_id = str(body.get('product_id') or '')
        email = str(body.get('email') or '').strip().lower()
        if not product_id or not email:
            return jsonify({'error': 'Could not save your request'}), 400

        doc = {
            'user_id': g.user['id'] if getattr(g, 'user', None) else None,
            'product_id': product_id,
            'email': email,
            'notified': False,
            'created_at': now_utc(),
        }
        res = col('productnotifications').insert_one(doc)
        return jsonify(serialize_doc({**doc, '_id': res.inserted_id})), 201
    except Exception:
        return jsonify({'error': 'Could not save your request'}), 500


@public_bp.post('/newsletter')
def subscribe_newsletter():
    try:
        body = request.get_json(silent=True) or {}
        email = str(body.get('email') or '').strip().lower()
        if '@' not in email:
            return jsonify({'error': 'Please enter a valid email address'}), 400

        if col('newslettersubscribers').find_one({'email': email}, {'_id': 1}) is not None:
            return jsonify({'error': 'Already subscribed', 'code': 'DUPLICATE'}), 409

        doc = {'email': email, 'created_at': now_utc()}
        res = col('newslettersubscribers').insert_one(doc)
        return jsonify(serialize_doc({**doc, '_id': res.inserted_id})), 201
    except DuplicateKeyError:
        return jsonify({'error': 'Already subscribed', 'code': 'DUPLICATE'}), 409
    except Exception:
        return jsonify({'error': 'Could not subscribe'}), 500
