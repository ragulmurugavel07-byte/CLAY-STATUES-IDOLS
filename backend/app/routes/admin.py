import base64
from pathlib import Path
import re
import secrets
import time
from flask import Blueprint, jsonify, request
from pymongo import ASCENDING, DESCENDING, ReturnDocument
from pymongo.errors import DuplicateKeyError

from app.db.mongo import col, format_iso, now_utc, parse_object_id, serialize_doc
from app.middleware.auth import require_admin
from app.utils.resolve_image_url import resolve_image_urls

admin_bp = Blueprint('admin', __name__, url_prefix='/api/admin')

UPLOADS_DIR = Path(__file__).resolve().parents[2] / 'uploads'

VALID_ORDER_STATUSES = {
    'placed',
    'confirmed',
    'processing',
    'packed',
    'shipped',
    'out_for_delivery',
    'delivered',
    'cancelled',
}
VALID_PAYMENT_STATUSES = {'pending', 'paid', 'failed'}
VALID_CUSTOM_ORDER_STATUSES = {'new', 'quoted', 'in_progress', 'completed', 'declined'}
PRODUCT_FIELDS = {
    'slug',
    'name',
    'description',
    'category_slug',
    'deity',
    'price',
    'discount_price',
    'stock',
    'size',
    'weight',
    'material',
    'images',
    'is_featured',
    'is_new_arrival',
    'is_best_seller',
    'is_festival_special',
    'is_active',
}


def _clean_product_fields(body: dict, *, is_create: bool) -> dict | None:
    data: dict = {}
    if is_create:
        slug = str(body.get('slug') or '').strip()
        name = str(body.get('name') or '').strip()
        if not slug or not name or body.get('price') is None:
            return None
        price = float(body['price'])
        if price < 0:
            return None
        stock = int(body.get('stock') or 0)
        if stock < 0:
            return None
        discount_price = body.get('discount_price')
        data = {
            'slug': slug,
            'name': name,
            'description': str(body.get('description') or ''),
            'category_slug': str(body.get('category_slug') or ''),
            'deity': body.get('deity'),
            'price': price,
            'discount_price': float(discount_price) if discount_price is not None else None,
            'stock': stock,
            'size': str(body.get('size') or ''),
            'weight': str(body.get('weight') or ''),
            'material': str(body.get('material') or 'Natural clay (terracotta)'),
            'images': resolve_image_urls(body.get('images')) if isinstance(body.get('images'), list) else [],
            'is_featured': bool(body.get('is_featured', False)),
            'is_new_arrival': bool(body.get('is_new_arrival', False)),
            'is_best_seller': bool(body.get('is_best_seller', False)),
            'is_festival_special': bool(body.get('is_festival_special', False)),
            'is_active': bool(body.get('is_active', True)),
        }
        return data

    for key in PRODUCT_FIELDS:
        if key not in body:
            continue
        val = body[key]
        if key in ('slug', 'name'):
            val = str(val or '').strip()
            if not val:
                return None
        elif key == 'price':
            val = float(val)
            if val < 0:
                return None
        elif key == 'discount_price':
            val = float(val) if val is not None else None
        elif key == 'stock':
            val = int(val or 0)
            if val < 0:
                return None
        elif key == 'images':
            val = resolve_image_urls(val) if isinstance(val, list) else []
        data[key] = val
    return data


@admin_bp.post('/upload')
@require_admin
def upload_image():
    try:
        body = request.get_json(silent=True) or {}
        data_url = str(body.get('dataUrl') or '')
        raw_name = str(body.get('filename') or 'product')
        match = re.match(r'^data:image/(png|jpeg|jpg|webp|gif);base64,(.+)$', data_url, re.IGNORECASE | re.DOTALL)
        if not match:
            return jsonify({'error': 'Please upload a valid PNG, JPG, WEBP, or GIF image'}), 400

        ext = 'jpg' if match.group(1).lower() == 'jpeg' else match.group(1).lower()
        raw_bytes = base64.b64decode(match.group(2))
        if len(raw_bytes) > 10 * 1024 * 1024:
            return jsonify({'error': 'Image must be smaller than 10 MB'}), 400

        UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
        stripped = re.sub(r'\.[^.]+$', '', raw_name).lower()
        base_name = re.sub(r'[^a-z0-9]+', '-', stripped).strip('-')[:40] or 'product'
        rand_tag = secrets.token_hex(3)
        file_name = f'{int(time.time() * 1000)}-{rand_tag}-{base_name}.{ext}'
        (UPLOADS_DIR / file_name).write_bytes(raw_bytes)
        return jsonify({'url': f'/uploads/{file_name}'}), 201
    except Exception:
        return jsonify({'error': 'Could not upload image'}), 500


@admin_bp.get('/overview')
@require_admin
def overview():
    try:
        orders = list(col('orders').find().sort('created_at', DESCENDING))
        products = list(col('products').find().sort('created_at', DESCENDING))
        categories = list(col('categories').find().sort('display_order', ASCENDING))
        coupons = list(col('coupons').find().sort('created_at', DESCENDING))
        reviews = list(col('reviews').find().sort('created_at', DESCENDING))
        registered_customers = col('users').count_documents({'role': 'customer'})

        emails = {str(o.get('customer_email') or '').lower() for o in orders if o.get('customer_email')}
        return jsonify({
            'orders': serialize_doc(orders),
            'products': serialize_doc(products),
            'categories': serialize_doc(categories),
            'coupons': serialize_doc(coupons),
            'reviews': serialize_doc(reviews),
            'customerCount': max(registered_customers, len(emails)),
        })
    except Exception:
        return jsonify({'error': 'Failed to load admin overview'}), 500


@admin_bp.post('/products')
@require_admin
def create_product():
    try:
        body = request.get_json(silent=True) or {}
        cleaned = _clean_product_fields(body, is_create=True)
        if cleaned is None:
            return jsonify({'error': 'Could not save product'}), 500

        now = now_utc()
        doc = {**cleaned, 'created_at': now, 'updated_at': now}
        res = col('products').insert_one(doc)
        return jsonify(serialize_doc({**doc, '_id': res.inserted_id})), 201
    except DuplicateKeyError:
        return jsonify({'error': 'A product with that link already exists'}), 409
    except Exception:
        return jsonify({'error': 'Could not save product'}), 500


@admin_bp.patch('/products/<item_id>')
@require_admin
def update_product(item_id: str):
    try:
        oid = parse_object_id(item_id)
        if not oid:
            return jsonify({'error': 'Could not update product'}), 500

        body = request.get_json(silent=True) or {}
        cleaned = _clean_product_fields(body, is_create=False)
        if cleaned is None:
            return jsonify({'error': 'Could not update product'}), 500

        cleaned['updated_at'] = now_utc()
        updated = col('products').find_one_and_update(
            {'_id': oid},
            {'$set': cleaned},
            return_document=ReturnDocument.AFTER,
        )
        if not updated:
            return jsonify({'error': 'Product not found'}), 404
        return jsonify(serialize_doc(updated))
    except DuplicateKeyError:
        return jsonify({'error': 'A product with that link already exists'}), 409
    except Exception:
        return jsonify({'error': 'Could not update product'}), 500


@admin_bp.delete('/products/<item_id>')
@require_admin
def delete_product(item_id: str):
    try:
        oid = parse_object_id(item_id)
        if oid:
            col('products').find_one_and_delete({'_id': oid})
        return jsonify({'ok': True})
    except Exception:
        return jsonify({'error': 'Could not delete product'}), 500


@admin_bp.get('/customers')
@require_admin
def list_customers():
    try:
        users = list(col('users').find({'role': 'customer'}).sort('created_at', DESCENDING))
        orders = list(col('orders').find({}, {'user_id': 1, 'total': 1, 'created_at': 1}))

        stats_map: dict[str, dict] = {}
        for o in orders:
            uid = o.get('user_id')
            if not uid:
                continue
            prev = stats_map.setdefault(uid, {'orderCount': 0, 'totalSpent': 0, 'lastOrderAt': None})
            prev['orderCount'] += 1
            prev['totalSpent'] += o.get('total') or 0
            created_at = o.get('created_at')
            if created_at and (prev['lastOrderAt'] is None or created_at > prev['lastOrderAt']):
                prev['lastOrderAt'] = created_at

        enriched = []
        for u in users:
            json_doc = serialize_doc(u, hide_password=True)
            stats = stats_map.get(json_doc['id'], {'orderCount': 0, 'totalSpent': 0, 'lastOrderAt': None})
            last_at = format_iso(stats['lastOrderAt']) if stats['lastOrderAt'] else None
            enriched.append({
                **json_doc,
                'orderCount': stats['orderCount'],
                'totalSpent': stats['totalSpent'],
                'lastOrderAt': last_at,
            })
        return jsonify(enriched)
    except Exception:
        return jsonify({'error': 'Failed to load customers'}), 500


@admin_bp.get('/customers/<cust_id>/orders')
@require_admin
def get_customer_orders(cust_id: str):
    try:
        orders = list(col('orders').find({'user_id': cust_id}).sort('created_at', DESCENDING))
        return jsonify(serialize_doc(orders))
    except Exception:
        return jsonify({'error': 'Failed to load customer orders'}), 500


@admin_bp.patch('/customers/<cust_id>')
@require_admin
def update_customer(cust_id: str):
    try:
        oid = parse_object_id(cust_id)
        if not oid:
            return jsonify({'error': 'Customer not found'}), 404
        body = request.get_json(silent=True) or {}
        updated = col('users').find_one_and_update(
            {'_id': oid, 'role': 'customer'},
            {'$set': {'is_active': bool(body.get('is_active')), 'updated_at': now_utc()}},
            return_document=ReturnDocument.AFTER,
        )
        if not updated:
            return jsonify({'error': 'Customer not found'}), 404
        return jsonify(serialize_doc(updated, hide_password=True))
    except Exception:
        return jsonify({'error': 'Could not update customer'}), 500


@admin_bp.patch('/orders/<order_id>')
@require_admin
def update_order(order_id: str):
    try:
        oid = parse_object_id(order_id)
        existing = col('orders').find_one({'_id': oid}) if oid else None
        if not existing:
            return jsonify({'error': 'Order not found'}), 404

        body = request.get_json(silent=True) or {}
        status = body.get('status')
        payment_status = body.get('payment_status')
        tracking_number = body.get('tracking_number')
        tracking_carrier = body.get('tracking_carrier')
        tracking_note = body.get('tracking_note')
        estimated_delivery = body.get('estimated_delivery')

        if isinstance(status, str) and status not in VALID_ORDER_STATUSES:
            return jsonify({'error': 'Could not update the order'}), 500
        if isinstance(payment_status, str) and payment_status not in VALID_PAYMENT_STATUSES:
            return jsonify({'error': 'Could not update the order'}), 500

        status_changed = isinstance(status, str) and status != existing.get('status')
        note_changed = (
            isinstance(tracking_note, str)
            and bool(tracking_note.strip())
            and tracking_note.strip() != (existing.get('tracking_note') or '')
        )

        next_status = status if isinstance(status, str) else existing.get('status', 'placed')
        next_payment = payment_status if isinstance(payment_status, str) else existing.get('payment_status', 'pending')
        next_number = (
            (str(tracking_number).strip() or None) if 'tracking_number' in body else existing.get('tracking_number')
        )
        next_carrier = (
            (str(tracking_carrier).strip() or None) if 'tracking_carrier' in body else existing.get('tracking_carrier')
        )
        next_note = (str(tracking_note).strip() or None) if 'tracking_note' in body else existing.get('tracking_note')
        next_eta = (
            (str(estimated_delivery).strip() or None)
            if 'estimated_delivery' in body
            else existing.get('estimated_delivery')
        )

        history = list(existing.get('tracking_history') or [])
        now = now_utc()
        if status_changed or note_changed:
            history.append({
                'status': next_status,
                'note': next_note or f"Order {next_status.replace('_', ' ')}",
                'updated_at': now,
            })

        updated = col('orders').find_one_and_update(
            {'_id': oid},
            {
                '$set': {
                    'status': next_status,
                    'payment_status': next_payment,
                    'tracking_number': next_number,
                    'tracking_carrier': next_carrier,
                    'tracking_note': next_note,
                    'estimated_delivery': next_eta,
                    'tracking_history': history,
                    'updated_at': now,
                }
            },
            return_document=ReturnDocument.AFTER,
        )
        return jsonify(serialize_doc(updated))
    except Exception:
        return jsonify({'error': 'Could not update the order'}), 500


@admin_bp.get('/messages')
@require_admin
def get_messages():
    try:
        messages = list(col('contactmessages').find().sort('created_at', DESCENDING))
        custom_orders = list(col('customorders').find().sort('created_at', DESCENDING))
        return jsonify({
            'messages': serialize_doc(messages),
            'customOrders': serialize_doc(custom_orders),
        })
    except Exception:
        return jsonify({'error': 'Could not load messages'}), 500


@admin_bp.patch('/messages/<msg_id>')
@require_admin
def update_message(msg_id: str):
    try:
        oid = parse_object_id(msg_id)
        if not oid:
            return jsonify({'error': 'Could not update the message'}), 500
        body = request.get_json(silent=True) or {}
        updated = col('contactmessages').find_one_and_update(
            {'_id': oid},
            {'$set': {'is_resolved': bool(body.get('is_resolved'))}},
            return_document=ReturnDocument.AFTER,
        )
        return jsonify(serialize_doc(updated))
    except Exception:
        return jsonify({'error': 'Could not update the message'}), 500


@admin_bp.patch('/custom-orders/<req_id>')
@require_admin
def update_custom_order(req_id: str):
    try:
        oid = parse_object_id(req_id)
        body = request.get_json(silent=True) or {}
        status = body.get('status')
        if not oid or status not in VALID_CUSTOM_ORDER_STATUSES:
            return jsonify({'error': 'Could not update the request'}), 500
        updated = col('customorders').find_one_and_update(
            {'_id': oid},
            {'$set': {'status': status}},
            return_document=ReturnDocument.AFTER,
        )
        return jsonify(serialize_doc(updated))
    except Exception:
        return jsonify({'error': 'Could not update the request'}), 500


@admin_bp.post('/coupons')
@require_admin
def create_coupon():
    try:
        body = request.get_json(silent=True) or {}
        code = str(body.get('code') or '').strip().upper()
        discount_type = 'flat' if body.get('discount_type') == 'flat' else 'percent'
        discount_value = float(body.get('discount_value') or 0)
        if not code or discount_value < 0.01:
            return jsonify({'error': 'Could not create coupon'}), 500

        doc = {
            'code': code,
            'description': str(body.get('description') or ''),
            'discount_type': discount_type,
            'discount_value': discount_value,
            'min_order_value': float(body.get('min_order_value') or 0),
            'max_discount': float(body['max_discount']) if body.get('max_discount') is not None else None,
            'is_active': bool(body.get('is_active', True)),
            'created_at': now_utc(),
        }
        res = col('coupons').insert_one(doc)
        return jsonify(serialize_doc({**doc, '_id': res.inserted_id})), 201
    except DuplicateKeyError:
        return jsonify({'error': 'That coupon code already exists'}), 409
    except Exception:
        return jsonify({'error': 'Could not create coupon'}), 500


@admin_bp.patch('/coupons/<coupon_id>')
@require_admin
def update_coupon(coupon_id: str):
    try:
        oid = parse_object_id(coupon_id)
        if not oid:
            return jsonify({'error': 'Could not update coupon'}), 500
        body = request.get_json(silent=True) or {}
        updated = col('coupons').find_one_and_update(
            {'_id': oid},
            {'$set': {'is_active': bool(body.get('is_active'))}},
            return_document=ReturnDocument.AFTER,
        )
        return jsonify(serialize_doc(updated))
    except Exception:
        return jsonify({'error': 'Could not update coupon'}), 500


@admin_bp.delete('/coupons/<coupon_id>')
@require_admin
def delete_coupon(coupon_id: str):
    try:
        oid = parse_object_id(coupon_id)
        if oid:
            col('coupons').find_one_and_delete({'_id': oid})
        return jsonify({'ok': True})
    except Exception:
        return jsonify({'error': 'Could not delete coupon'}), 500


@admin_bp.post('/categories')
@require_admin
def create_category():
    try:
        body = request.get_json(silent=True) or {}
        slug = str(body.get('slug') or '').strip()
        name = str(body.get('name') or '').strip()
        if not slug or not name:
            return jsonify({'error': 'Could not create category (name may already exist)'}), 500

        doc = {
            'slug': slug,
            'name': name,
            'description': str(body.get('description') or ''),
            'image_url': body.get('image_url'),
            'display_order': int(body.get('display_order') or 0),
            'created_at': now_utc(),
        }
        res = col('categories').insert_one(doc)
        return jsonify(serialize_doc({**doc, '_id': res.inserted_id})), 201
    except Exception:
        return jsonify({'error': 'Could not create category (name may already exist)'}), 500


@admin_bp.patch('/reviews/<rev_id>')
@require_admin
def update_review(rev_id: str):
    try:
        oid = parse_object_id(rev_id)
        if not oid:
            return jsonify({'error': 'Could not update review'}), 500
        body = request.get_json(silent=True) or {}
        updated = col('reviews').find_one_and_update(
            {'_id': oid},
            {'$set': {'is_approved': bool(body.get('is_approved'))}},
            return_document=ReturnDocument.AFTER,
        )
        return jsonify(serialize_doc(updated))
    except Exception:
        return jsonify({'error': 'Could not update review'}), 500


@admin_bp.delete('/reviews/<rev_id>')
@require_admin
def delete_review(rev_id: str):
    try:
        oid = parse_object_id(rev_id)
        if oid:
            col('reviews').find_one_and_delete({'_id': oid})
        return jsonify({'ok': True})
    except Exception:
        return jsonify({'error': 'Could not delete review'}), 500
