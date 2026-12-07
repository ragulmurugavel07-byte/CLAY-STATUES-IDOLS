import argparse
from pathlib import Path
import subprocess
import sys

ROOT_DIR = Path(__file__).resolve().parent
BACKEND_MAIN = ROOT_DIR / 'backend' / 'main.py'
DIST_INDEX = ROOT_DIR / 'dist' / 'index.html'


def ensure_frontend_built(force_build: bool = False) -> None:
    if DIST_INDEX.is_file() and not force_build:
        return
    print('Building frontend assets into dist/...', flush=True)
    npm_cmd = 'npm.cmd' if sys.platform.startswith('win') else 'npm'
    subprocess.run([npm_cmd, 'run', 'build'], cwd=str(ROOT_DIR), check=True)


def main() -> None:
    parser = argparse.ArgumentParser(description='Run Clay Statues & Idols website and Python API')
    parser.add_argument('--build', action='store_true', help='Rebuild frontend assets before starting Python server')
    parser.add_argument('--api-only', action='store_true', help='Only bind API port without secondary port 5173')
    args = parser.parse_args()

    ensure_frontend_built(force_build=args.build)

    cmd = [sys.executable, str(BACKEND_MAIN)]
    if args.api_only:
        cmd.append('--api-only')

    raise SystemExit(subprocess.call(cmd, cwd=str(ROOT_DIR)))


if __name__ == '__main__':
    main()
