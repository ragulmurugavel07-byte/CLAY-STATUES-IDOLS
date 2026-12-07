import os
import re
from pathlib import Path
from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parents[3]
load_dotenv(ROOT_DIR / '.env', override=False)

IS_PRODUCTION = (os.getenv('FLASK_ENV') or os.getenv('NODE_ENV') or '').strip().lower() == 'production'

# In production, never silently fall back to localhost: that address points to
# the Render container itself, not to MongoDB Atlas.
_raw_mongodb_uri = (os.getenv('MONGODB_URI') or '').strip()
if not _raw_mongodb_uri and IS_PRODUCTION:
    raise RuntimeError(
        'MONGODB_URI is missing. Set it in Render > Web Service > Environment '
        'to your MongoDB Atlas connection string.'
    )
MONGODB_URI = _raw_mongodb_uri or 'mongodb://127.0.0.1:27017/clay_statues_idols'

PORT = int((os.getenv('PORT') or '').strip() or 5000)

_raw_jwt_secret = (os.getenv('JWT_SECRET') or '').strip()
if not _raw_jwt_secret and IS_PRODUCTION:
    raise RuntimeError(
        'JWT_SECRET is missing. Set a long random secret in Render > Environment.'
    )
JWT_SECRET = _raw_jwt_secret or 'clay-statues-idols-dev-jwt-secret-change-in-prod'

ADMIN_EMAILS = ['ragulmurugavel07@gmail.com']


def _parse_admin_phones(raw: str) -> list[str]:
    phones: list[str] = []
    for item in (raw or '').split(','):
        digits = re.sub(r'\D', '', item)
        digits = re.sub(r'^91', '', digits)
        digits = re.sub(r'^0', '', digits)
        if re.fullmatch(r'[6-9]\d{9}', digits):
            phones.append(digits)
    return phones


ADMIN_PHONES = _parse_admin_phones((os.getenv('ADMIN_PHONES') or '').strip())

SMTP_HOST = (os.getenv('SMTP_HOST') or '').strip()
SMTP_PORT = int((os.getenv('SMTP_PORT') or '').strip() or 587)
SMTP_USER = (os.getenv('SMTP_USER') or '').strip()
SMTP_PASS = (os.getenv('SMTP_PASS') or '').strip()
SMTP_FROM = (os.getenv('SMTP_FROM') or '').strip() or SMTP_USER or 'no-reply@claystatues.in'

TWILIO_ACCOUNT_SID = (os.getenv('TWILIO_ACCOUNT_SID') or '').strip()
TWILIO_AUTH_TOKEN = (os.getenv('TWILIO_AUTH_TOKEN') or '').strip()
TWILIO_FROM = (os.getenv('TWILIO_FROM') or '').strip()

