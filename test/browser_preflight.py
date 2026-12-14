"""Read-only macOS preflight for local Playwright. Exit 77 = no browser was started."""
import os
import sys

SERVICES = (b'com.apple.windowserver.active', b'com.apple.coreservices.launchservicesd')
SKIP = 77


def mach_access(service):
    # Same process-level service checks as the Tsameret preflight from Dec 12.
    import ctypes
    check = ctypes.CDLL('/usr/lib/libsandbox.1.dylib').sandbox_check
    check.argtypes = (ctypes.c_int, ctypes.c_char_p, ctypes.c_int)
    check.restype = ctypes.c_int
    return check(os.getpid(), b'mach-lookup', 2, ctypes.c_char_p(service))


def active_console():
    # A positive permission result alone does not imply a GUI login. No AppKit.
    import subprocess
    uid = os.geteuid()
    if uid == 0 or os.stat('/dev/console').st_uid != uid:
        return False
    return subprocess.run(['/bin/launchctl', 'print', 'gui/' + str(uid)],
                          stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
                          stderr=subprocess.DEVNULL, timeout=2, check=False).returncode == 0


def reason(platform, env, access, console):
    if platform != 'darwin':
        return None
    if env.get('CODEX_SANDBOX') == 'seatbelt':
        return 'restricted macOS session'
    try:
        for service in SERVICES:
            result = access(service)
            if result != 0:
                return service.decode() + (' unavailable' if result == 1 else ' access could not be verified')
        if not console():
            return 'no verified macOS GUI session'
    except Exception as err:
        return 'cannot verify macOS GUI access (' + type(err).__name__ + ')'
    return None


def require_gui():
    why = reason(sys.platform, os.environ, mach_access, active_console)
    if why:
        print('SKIP 77: browser NOT RUN. ' + why, file=sys.stderr, flush=True)
        raise SystemExit(SKIP)


if __name__ == '__main__':
    require_gui()
