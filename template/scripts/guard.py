import os
import re
import shutil
import signal
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path.cwd()


def require(ok, reason):
    if not ok:
        raise SystemExit(reason)


def resources():
    require(shutil.disk_usage(ROOT).free >= 5 * 1024**3, 'Disk tersisa kurang dari 5 GiB')
    if not Path('/proc/meminfo').exists():
        return None
    mem = {k: int(v) // 1024 for k, v in re.findall(r'^(\w+):\s+(\d+)', Path('/proc/meminfo').read_text(), re.M)}
    available = mem['MemAvailable']
    require(not mem['SwapTotal'] or mem['SwapFree'] >= 150, 'Swap tersisa kurang dari 150 MiB')
    base = Path('/sys/fs/cgroup')
    if (base / 'memory.swap.max').exists():
        limit = (base / 'memory.swap.max').read_text().strip()
        if limit.isdigit() and int(limit):
            require(int(limit) - int((base / 'memory.swap.current').read_text()) >= 150 * 1024**2, 'Swap cgroup kurang dari 150 MiB')
    for limit, used in [('memory.max', 'memory.current'), ('memory/memory.limit_in_bytes', 'memory/memory.usage_in_bytes')]:
        if (base / limit).exists():
            cap = (base / limit).read_text().strip()
            if cap.isdigit():
                available = min(available, (int(cap) - int((base / used).read_text())) // 1024**2)
    require(available >= 100, 'RAM kritis, pekerjaan dihentikan')
    return available



def main():
    minimum = int(sys.argv[1])
    for retry in range(4):
        ram = resources()
        if ram is None or ram >= minimum:
            break
        require(retry < 3, f'RAM tersedia {ram} MiB, perlu {minimum} MiB. Tunda render.')
        time.sleep(30)
    if len(sys.argv) == 2:
        return
    start = time.monotonic()
    low = ram
    with subprocess.Popen(sys.argv[2:], start_new_session=os.name == 'posix') as proc:
        try:
            while proc.poll() is None:
                try:
                    proc.wait(timeout=1)
                except subprocess.TimeoutExpired:
                    current = resources()
                    if current is not None:
                        low = min(low, current)
        except BaseException:
            if proc.poll() is None:
                if os.name == 'posix':
                    os.killpg(proc.pid, signal.SIGKILL)
                else:
                    proc.kill()
            raise
    available = f'{low} MiB' if low is not None else 'tidak diukur'
    print(f'Waktu {time.monotonic()-start:.2f} s, RAM tersedia minimum {available}', file=sys.stderr)
    sys.exit(proc.returncode)


if __name__ == '__main__':
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(143))
    main()
