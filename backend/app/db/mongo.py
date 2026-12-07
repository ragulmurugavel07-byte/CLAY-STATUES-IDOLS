from datetime import datetime, timezone
from bson import ObjectId
from bson.errors import InvalidId
from pymongo import ASCENDING, DESCENDING, MongoClient
from pymongo.errors import OperationFailure

from app.config.env import MONGODB_URI

client: MongoClient | None = None
_db = None


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def as_utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def format_iso(dt: datetime) -> str:
    utc_dt = as_utc(dt)
    assert utc_dt is not None
    return utc_dt.isoformat(timespec='milliseconds').replace('+00:00', 'Z')


def parse_object_id(raw_id) -> ObjectId | None:
    try:
        return ObjectId(str(raw_id))
    except (InvalidId, TypeError, ValueError):
        return None


def _ensure_index(col, keys, **kwargs) -> None:
    try:
        info = col.index_information()
        key_list = list(keys)
        for name, spec in info.items():
            if spec.get('key') == key_list:
                if kwargs.get('sparse') and not spec.get('sparse'):
                    col.drop_index(name)
                    break
                return
        col.create_index(keys, **kwargs)
    except OperationFailure:
        pass


def get_db():
    global client, _db
    if _db is None:
        client = MongoClient(MONGODB_URI, serverSelectionTimeoutMS=5000, tz_aware=True)
        _db = client.get_default_database(default='clay_statues_idols')
    return _db


def connect_db():
    db = get_db()
    db.command('ping')
    _ensure_index(db['users'], [('email', ASCENDING)], unique=True, sparse=True)
    _ensure_index(db['users'], [('phone', ASCENDING)], unique=True, sparse=True)
    _ensure_index(db['otpcodes'], [('identifier', ASCENDING)])
    _ensure_index(db['otpcodes'], [('expires_at', ASCENDING)], expireAfterSeconds=0)
    _ensure_index(db['categories'], [('slug', ASCENDING)], unique=True)
    _ensure_index(db['products'], [('slug', ASCENDING)], unique=True)
    _ensure_index(db['products'], [('category_slug', ASCENDING)])
    _ensure_index(db['products'], [('is_active', ASCENDING)])
    _ensure_index(db['reviews'], [('product_id', ASCENDING)])
    _ensure_index(db['coupons'], [('code', ASCENDING)], unique=True)
    _ensure_index(db['orders'], [('order_number', ASCENDING)], unique=True)
    _ensure_index(db['orders'], [('user_id', ASCENDING)])
    _ensure_index(db['newslettersubscribers'], [('email', ASCENDING)], unique=True)
    return db


def disconnect_db() -> None:
    global client, _db
    if client is not None:
        client.close()
    client = None
    _db = None


def check_db_connected() -> bool:
    try:
        get_db().command('ping')
        return True
    except Exception:
        return False


def col(name: str):
    return get_db()[name]


def _serialize_value(value):
    if isinstance(value, ObjectId):
        return str(value)
    if isinstance(value, datetime):
        return format_iso(value)
    if isinstance(value, list):
        return [_serialize_value(item) for item in value]
    if isinstance(value, dict):
        return serialize_doc(value)
    return value


def serialize_doc(doc, *, hide_password: bool = False):
    if doc is None:
        return None
    if isinstance(doc, list):
        return [serialize_doc(item, hide_password=hide_password) for item in doc]
    out: dict = {}
    for key, value in doc.items():
        if key == '__v':
            continue
        if hide_password and key == 'password_hash':
            continue
        if key == '_id':
            out['id'] = str(value)
            continue
        out[key] = _serialize_value(value)
    return out


def to_auth_user(user_doc: dict) -> dict:
    doc = serialize_doc(user_doc, hide_password=True)
    return {
        'id': doc['id'],
        'email': doc.get('email') or '',
        'phone': doc.get('phone') or '',
        'full_name': doc.get('full_name') or 'Customer',
        'role': doc.get('role') or 'customer',
    }
