import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock, patch

from flask import Flask

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.routes import auth
from app.utils.otp import hash_otp


class AuthOtpTests(unittest.TestCase):
    def setUp(self):
        self.app = Flask(__name__)
        self.app.register_blueprint(auth.auth_bp)
        self.now = datetime(2026, 12, 6, 12, 0, tzinfo=timezone.utc)

    def test_expired_otp_is_rejected_with_expiry_message(self):
        otp_doc = {
            '_id': 'otp-id',
            'identifier': 'customer@example.com',
            'code_hash': 'expired-hash',
            'attempts': 0,
        }
        collection = Mock()
        collection.find_one.side_effect = [otp_doc, None, otp_doc, None]

        with patch.object(auth, 'col', return_value=collection):
            result = auth._consume_otp('customer@example.com', '123456')

        self.assertFalse(result['ok'])
        self.assertIn('expired', result['error'].lower())
        self.assertEqual(result['status'], 401)
        active_query = collection.find_one.call_args_list[1].args[0]
        self.assertEqual(active_query['$expr'], {'$gt': ['$expires_at', '$$NOW']})
        collection.find_one_and_delete.assert_not_called()

    def test_latest_otp_is_required_after_resend(self):
        identifier = 'customer@example.com'
        latest_code = '654321'
        otp_doc = {
            '_id': 'otp-id',
            'identifier': identifier,
            'code_hash': hash_otp(identifier, latest_code),
            'attempts': 0,
        }
        collection = Mock()
        collection.find_one.side_effect = [otp_doc, {'_id': otp_doc['_id']}]
        collection.find_one_and_update.return_value = {'attempts': 1}

        with patch.object(auth, 'col', return_value=collection):
            result = auth._consume_otp(identifier, '123456')

        self.assertFalse(result['ok'])
        self.assertIn('Incorrect OTP', result['error'])
        attempted_update = collection.find_one_and_update.call_args.args[0]
        self.assertEqual(attempted_update['code_hash'], otp_doc['code_hash'])
        self.assertIn('$expr', attempted_update)
        collection.find_one_and_delete.assert_not_called()

    def test_valid_latest_otp_is_consumed_atomically(self):
        identifier = 'customer@example.com'
        code = '654321'
        otp_doc = {
            '_id': 'otp-id',
            'identifier': identifier,
            'code_hash': hash_otp(identifier, code),
            'attempts': 0,
        }
        collection = Mock()
        collection.find_one.side_effect = [otp_doc, {'_id': otp_doc['_id']}]
        collection.find_one_and_delete.return_value = otp_doc

        with patch.object(auth, 'col', return_value=collection):
            result = auth._consume_otp(identifier, code)

        self.assertTrue(result['ok'])
        consume_query = collection.find_one_and_delete.call_args.args[0]
        self.assertEqual(consume_query['code_hash'], otp_doc['code_hash'])
        self.assertEqual(consume_query['$expr'], {'$gt': ['$expires_at', '$$NOW']})

    def test_resend_persists_new_hash_and_five_minute_utc_expiry(self):
        collection = Mock()
        collection.find_one.return_value = None
        delivery = {'deliveredVia': 'email'}
        expires_at = self.now + timedelta(minutes=5)

        with (
            self.app.app_context(),
            patch.object(auth, 'col', return_value=collection),
            patch.object(auth, 'now_utc', return_value=self.now),
            patch.object(auth, 'generate_otp_code', return_value='123456'),
            patch.object(auth, 'hash_otp', return_value='new-hash'),
            patch.object(auth, 'deliver_otp', return_value=delivery),
        ):
            response, status = auth._issue_otp('email', 'customer@example.com')

        self.assertEqual(status, 200)
        self.assertEqual(response.get_json()['expiresInSeconds'], 300)
        update = collection.find_one_and_update.call_args.args[1]['$set']
        self.assertEqual(update['code_hash'], 'new-hash')
        self.assertEqual(update['last_sent_at'], self.now)
        self.assertEqual(update['expires_at'], expires_at)
        self.assertEqual(update['expires_at'].tzinfo, timezone.utc)

    def test_resend_does_not_reissue_the_previous_code(self):
        identifier = 'customer@example.com'
        previous_code = '123456'
        latest_code = '654321'
        collection = Mock()
        collection.find_one.return_value = {
            'identifier': identifier,
            'code_hash': hash_otp(identifier, previous_code),
            'last_sent_at': self.now - timedelta(seconds=31),
        }
        delivery = {'deliveredVia': 'email'}

        with (
            self.app.app_context(),
            patch.object(auth, 'col', return_value=collection),
            patch.object(auth, 'now_utc', return_value=self.now),
            patch.object(auth, 'generate_otp_code', side_effect=[previous_code, latest_code]),
            patch.object(auth, 'deliver_otp', return_value=delivery) as deliver,
        ):
            response, status = auth._issue_otp('email', identifier)

        self.assertEqual(status, 200)
        self.assertEqual(deliver.call_args.args[2], latest_code)
        update = collection.find_one_and_update.call_args.args[1]['$set']
        self.assertNotEqual(update['code_hash'], hash_otp(identifier, previous_code))

    def test_resend_is_blocked_during_cooldown(self):
        collection = Mock()
        collection.find_one.return_value = {
            'identifier': 'customer@example.com',
            'last_sent_at': self.now - timedelta(seconds=10),
        }

        with (
            self.app.app_context(),
            patch.object(auth, 'col', return_value=collection),
            patch.object(auth, 'now_utc', return_value=self.now),
            patch.object(auth, 'generate_otp_code') as generate_code,
        ):
            response, status = auth._issue_otp('email', 'customer@example.com')

        self.assertEqual(status, 429)
        self.assertEqual(response.get_json()['retryAfter'], 20)
        collection.find_one_and_update.assert_not_called()
        generate_code.assert_not_called()

    def test_customer_otp_login_accepts_latest_code(self):
        identifier = 'customer@example.com'
        code = '654321'
        otp_doc = {
            '_id': 'otp-id',
            'identifier': identifier,
            'code_hash': hash_otp(identifier, code),
            'attempts': 0,
        }
        otp_collection = Mock()
        otp_collection.find_one.side_effect = [otp_doc, {'_id': otp_doc['_id']}]
        otp_collection.find_one_and_delete.return_value = otp_doc

        users_collection = Mock()
        users_collection.find_one.return_value = None
        users_collection.insert_one.return_value = SimpleNamespace(inserted_id='user-id')

        def get_collection(name):
            return otp_collection if name == 'otpcodes' else users_collection

        with patch.object(auth, 'col', side_effect=get_collection):
            response = self.app.test_client().post(
                '/api/auth/verify-otp',
                json={'identifier': identifier, 'otp': code, 'full_name': 'Clay Customer'},
            )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.get_json()['token'])
        self.assertEqual(response.get_json()['user']['email'], identifier)
        users_collection.insert_one.assert_called_once()

    def test_password_login_still_accepts_valid_credentials(self):
        identifier = 'customer@example.com'
        user_doc = {
            '_id': 'user-id',
            'email': identifier,
            'full_name': 'Clay Customer',
            'role': 'customer',
            'is_active': True,
            'password_hash': auth._hash_password('correct-password'),
        }
        users_collection = Mock()
        users_collection.find_one.return_value = user_doc

        with patch.object(auth, 'col', return_value=users_collection):
            response = self.app.test_client().post(
                '/api/auth/login',
                json={'identifier': identifier, 'password': 'correct-password'},
            )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.get_json()['token'])
        self.assertEqual(response.get_json()['user']['email'], identifier)


if __name__ == '__main__':
    unittest.main()
