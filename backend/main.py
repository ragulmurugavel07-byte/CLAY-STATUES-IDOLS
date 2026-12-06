import argparse
from pathlib import Path
import socket
import sys

BACKEND_DIR = Path(__file__).resolve().parent
ROOT_DIR = BACKEND_DIR.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from flask import Flask, jsonify, send_from_directory  # noqa: E402
from flask_cors import CORS  # noqa: E402
from waitress import serve  # noqa: E402
from werkzeug.exceptions import RequestEntityTooLarge  # noqa: E402

from app.config.env import PORT  # noqa: E402
from app.config.seed import seed_catalog  # noqa: E402
from app.db.mongo import check_db_connected, col, connect_db, disconnect_db, now_utc  # noqa: E402
from app.routes.admin import admin_bp  # noqa: E402
from app.routes.auth import auth_bp  # noqa: E402
from app.routes.customer import customer_bp  # noqa: E402
from app.routes.public import public_bp  # noqa: E402
from app.utils.resolve_image_url import resolve_image_urls  # noqa: E402

UPLOADS_DIR = BACKEND_DIR / 'uploads'
DIST_DIR = ROOT_DIR / 'dist'


def create_app() -> Flask:
    app = Flask(__name__, static_folder=None)
    app.config['MAX_CONTENT_LENGTH'] = 15 * 1024 * 1024  # 15 MB matches Express limit
    CORS(app)

    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

    app.register_blueprint(auth_bp)
    app.register_blueprint(customer_bp)
    app.register_blueprint(public_bp)
    app.register_blueprint(admin_bp)

    @app.errorhandler(RequestEntityTooLarge)
    def handle_too_large(_err):
        return jsonify({'error': 'Payload too large (max 15 MB)'}), 413

    @app.get('/api/health')
    def health():
        connected = check_db_connected()
        return jsonify({
            'ok': connected,
            'db': 'connected' if connected else 'disconnected',
        })

    @app.get('/uploads/<path:filename>')
    def serve_upload(filename: str):
        return send_from_directory(UPLOADS_DIR, filename)

    @app.get('/')
    def serve_root():
        index_file = DIST_DIR / 'index.html'
        if index_file.is_file():
            response = send_from_directory(DIST_DIR, 'index.html')
            response.headers['Cache-Control'] = 'no-cache'
            return response
        return jsonify({
            'error': 'Frontend build not found in dist/. Run "npm run build" once to build frontend assets.'
        }), 404

    @app.get('/<path:req_path>')
    def serve_spa(req_path: str):
        if req_path == 'api' or req_path.startswith('api/') or req_path.startswith('uploads/'):
            return jsonify({'error': 'Not found'}), 404

        target = DIST_DIR / req_path
        if target.is_file():
            return send_from_directory(DIST_DIR, req_path)

        index_file = DIST_DIR / 'index.html'
        if index_file.is_file():
            response = send_from_directory(DIST_DIR, 'index.html')
            response.headers['Cache-Control'] = 'no-cache'
            return response
        return jsonify({'error': 'Frontend build not found in dist/'}), 404

    return app


def bootstrap() -> None:
    try:
        connect_db()
        print('Connected to MongoDB.', flush=True)
        seed_catalog()
        print('Catalog seed verified.', flush=True)

        products = list(col('products').find({'images.0': {'$exists': True}}))
        for prod in products:
            current = list(prod.get('images') or [])
            next_images = resolve_image_urls(current)
            if next_images != current:
                col('products').update_one(
                    {'_id': prod['_id']},
                    {'$set': {'images': next_images, 'updated_at': now_utc()}},
                )
                print(f"Resolved image URLs for product: {prod.get('name', '')}", flush=True)
    except Exception as exc:
        print(f'MongoDB connection error: {type(exc).__name__}', file=sys.stderr, flush=True)
        print('Check MONGODB_URI and the database network access settings.', file=sys.stderr, flush=True)


def _get_lan_ip() -> str | None:
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(('8.8.8.8', 80))
            return s.getsockname()[0]
    except Exception:
        return None


def main() -> None:
    parser = argparse.ArgumentParser(description='Clay Statues & Idols Python Flask Server')
    parser.add_argument('--api-only', action='store_true', help='Bind only the API port (default 5000)')
    parser.add_argument('--web-port', type=int, default=5173, help='Secondary web port for direct browser access')
    args = parser.parse_args()

    bootstrap()
    app = create_app()

    ports = [PORT]
    if not args.api_only and args.web_port and args.web_port != PORT:
        ports.append(args.web_port)

    listen_spec = ' '.join(f'*:{p}' for p in ports)
    lan_ip = _get_lan_ip()

    print('Python Flask server starting...', flush=True)
    for p in ports:
        print(f'  -> Local:   http://localhost:{p}/', flush=True)
        print(f'  -> Loopback: http://127.0.0.1:{p}/', flush=True)
        if lan_ip:
            print(f'  -> Network: http://{lan_ip}:{p}/', flush=True)

    try:
        serve(app, listen=listen_spec, threads=8)
    finally:
        disconnect_db()


if __name__ == '__main__':
    main()
