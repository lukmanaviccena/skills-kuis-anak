import json
import os
import re
import signal
import subprocess
import sys
import time
from pathlib import Path

def session_rss(pid):
    if not Path('/proc/self/stat').is_file():
        return None
    pages = 0
    for stat in Path('/proc').glob('[0-9]*/stat'):
        try:
            fields = stat.read_bytes().rsplit(b') ', 1)[1].split()
            if int(fields[3]) == pid:
                pages += int(fields[21])
        except (OSError, IndexError, ValueError):
            continue
    return round(pages * os.sysconf('SC_PAGE_SIZE') / 1024**2, 2) if pages else None


def resources():
    try:
        return memory_sample()
    except (OSError, KeyError, ValueError):
        return None, None

def memory_sample():
    if not Path('/proc/meminfo').exists():
        return None, None
    mem = {k: int(v) // 1024 for k, v in re.findall(r'^(\w+):\s+(\d+)', Path('/proc/meminfo').read_text(), re.M)}
    available = mem['MemAvailable']
    swap = mem['SwapFree'] if mem['SwapTotal'] else None
    base = Path('/sys/fs/cgroup')
    if (base / 'memory.swap.max').exists():
        limit = (base / 'memory.swap.max').read_text().strip()
        if limit.isdigit() and int(limit):
            free = (int(limit) - int((base / 'memory.swap.current').read_text())) // 1024**2
            swap = min(swap, free) if swap is not None else free
    for limit, used in [('memory.max', 'memory.current'), ('memory/memory.limit_in_bytes', 'memory/memory.usage_in_bytes')]:
        if (base / limit).exists():
            cap = (base / limit).read_text().strip()
            if cap.isdigit():
                available = min(available, (int(cap) - int((base / used).read_text())) // 1024**2)
    return available, swap



def main():
    ram, swap = resources()
    start = time.monotonic()
    low = ram
    peak = None
    with subprocess.Popen(sys.argv[1:], start_new_session=os.name == 'posix') as proc:
        try:
            while proc.poll() is None:
                try:
                    try:
                        rss = session_rss(proc.pid)
                    except (AttributeError, OSError, ValueError, NotImplementedError):
                        rss = None
                    if rss is not None:
                        peak = max(peak or 0, rss)
                    proc.wait(timeout=.5)
                except subprocess.TimeoutExpired:
                    current, free = resources()
                    if free is not None:
                        swap = min(swap, free) if swap is not None else free
                    if current is not None:
                        low = min(low, current) if low is not None else current
        except BaseException:
            if proc.poll() is None:
                if os.name == 'posix':
                    os.killpg(proc.pid, signal.SIGKILL)
                else:
                    proc.kill()
            proc.wait()
            raise
        finally:
            if os.environ.get('QUIZ_RUN'):
                report = Path(os.environ['QUIZ_RUN']) / 'benchmark.json'
                data = json.loads(report.read_text()) if report.exists() else {}
                if not data:
                    try:
                        data['cpu'] = len(os.sched_getaffinity(0)) if hasattr(os, 'sched_getaffinity') else os.cpu_count()
                    except (AttributeError, OSError, ValueError, NotImplementedError):
                        data['cpu'] = None
                    for name in ('cpu.max', 'memory.max', 'memory.swap.max'):
                        try:
                            data[name] = (Path('/sys/fs/cgroup') / name).read_text().strip()
                        except (OSError, ValueError):
                            data[name] = None
                data[os.environ.get('QUIZ_STEP', 'process')] = dict(seconds=round(time.monotonic()-start, 3),
                    exitCode=proc.returncode, minAvailableMiB=low, minSwapFreeMiB=swap, sampledSessionRssMiB=peak)
                temp = report.with_suffix('.tmp')
                with temp.open('x') as out:
                    json.dump(data, out, indent=2)
                temp.replace(report)
    available = f'{low} MiB' if low is not None else 'tidak diukur'
    print(f'Waktu {time.monotonic()-start:.2f} s, RAM tersedia minimum {available}', file=sys.stderr)
    sys.exit(proc.returncode)


if __name__ == '__main__':
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(143))
    main()
