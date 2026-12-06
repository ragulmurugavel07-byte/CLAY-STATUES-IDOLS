import sys
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.db import mongo


class MongoLifecycleTests(unittest.TestCase):
    def test_disconnect_closes_client_and_resets_database_cache(self):
        client = Mock()
        database = object()

        with (
            patch.object(mongo, 'client', client),
            patch.object(mongo, '_db', database),
        ):
            mongo.disconnect_db()

            client.close.assert_called_once_with()
            self.assertIsNone(mongo.client)
            self.assertIsNone(mongo._db)

    def test_disconnect_without_initialized_client_is_safe(self):
        with (
            patch.object(mongo, 'client', None),
            patch.object(mongo, '_db', object()),
        ):
            mongo.disconnect_db()

            self.assertIsNone(mongo.client)
            self.assertIsNone(mongo._db)


if __name__ == '__main__':
    unittest.main()
