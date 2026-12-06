import base64
from email.message import EmailMessage
import hashlib
import hmac
import re
import secrets
import smtplib
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from app.config.env import (
    IS_PRODUCTION,
    JWT_SECRET,
    SMTP_FROM,
    SMTP_HOST,
    SMTP_PASS,
    SMTP_PORT,
    SMTP_USER,
    TWILIO_ACCOUNT_SID,
    TWILIO_AUTH_TOKEN,
    TWILIO_FROM,
)

OTP_EXPIRY_SECONDS = 300  # 5 minutes
OTP_COOLDOWN_SECONDS = 30
OTP_MAX_ATTEMPTS = 5


def normalize_identifier(raw) -> dict[str, str] | None:
    text = str(raw if raw is not None else '').strip()
    if not text:
        return None

    if '@' in text:
        email = text.lower()
        if not re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+', email):
            return None
        return {'channel': 'email', 'identifier': email}

    digits = re.sub(r'\D', '', text)
    if len(digits) == 12 and digits.startswith('91'):
        digits = digits[2:]
    elif len(digits) == 11 and digits.startswith('0'):
        digits = digits[1:]

    if re.fullmatch(r'[6-9]\d{9}', digits) or re.fullmatch(r'\d{10}', digits):
        return {'channel': 'phone', 'identifier': digits}

    return None


def generate_otp_code() -> str:
    return str(secrets.randbelow(900000) + 100000)


def hash_otp(identifier: str, code: str) -> str:
    return hmac.new(
        JWT_SECRET.encode('utf-8'),
        f'{identifier}:{code}'.encode('utf-8'),
        hashlib.sha256,
    ).hexdigest()


def verify_otp_hash(identifier: str, code: str, expected_hex: str) -> bool:
    actual = hash_otp(identifier, code).lower()
    expected = str(expected_hex or '').lower()
    if len(actual) != len(expected):
        return False
    return hmac.compare_digest(actual, expected)


def deliver_otp(channel: str, identifier: str, code: str) -> dict:
    if channel == 'email' and SMTP_HOST and SMTP_USER and SMTP_PASS:
        msg = EmailMessage()
        msg['From'] = SMTP_FROM
        msg['To'] = identifier
        msg['Subject'] = 'Your Clay Statues & Idols Login OTP'
        msg.set_content(
            f'Your one-time verification code is {code}. It expires in 5 minutes. Do not share this code with anyone.'
        )
        msg.add_alternative(
            f'<p>Your one-time verification code is <strong style="font-size:20px;letter-spacing:4px;">{code}</strong>.</p>'
            '<p>It expires in 5 minutes. Do not share this code with anyone.</p>',
            subtype='html',
        )
        if SMTP_PORT == 465:
            with smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT, timeout=10) as server:
                server.login(SMTP_USER, SMTP_PASS)
                server.send_message(msg)
        else:
            with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=10) as server:
                server.starttls()
                server.login(SMTP_USER, SMTP_PASS)
                server.send_message(msg)
        return {'deliveredVia': 'email'}

    if channel == 'phone' and TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN and TWILIO_FROM:
        to_number = identifier if identifier.startswith('+') else f'+91{identifier}'
        payload = urlencode({
            'To': to_number,
            'From': TWILIO_FROM,
            'Body': f'Clay Statues & Idols: Your OTP is {code}. Valid for 5 minutes.',
        }).encode('utf-8')
        auth = base64.b64encode(f'{TWILIO_ACCOUNT_SID}:{TWILIO_AUTH_TOKEN}'.encode('utf-8')).decode('ascii')
        req = Request(
            f'https://api.twilio.com/2010-04-01/Accounts/{TWILIO_ACCOUNT_SID}/Messages.json',
            data=payload,
            method='POST',
            headers={
                'Authorization': f'Basic {auth}',
                'Content-Type': 'application/x-www-form-urlencoded',
            },
        )
        with urlopen(req, timeout=10) as res:
            if res.status < 200 or res.status >= 300:
                raise RuntimeError('SMS provider rejected message')
        return {'deliveredVia': 'sms'}

    print(f'[OTP:{channel}] {identifier} -> {code} (expires in {OTP_EXPIRY_SECONDS}s)', flush=True)
    result = {'deliveredVia': 'dev'}
    if not IS_PRODUCTION:
        result['devOtp'] = code
    return result
