"""No real Playwright is imported and no browser is started, even on an unrestricted Mac."""
import asyncio
import os
from pathlib import Path
import subprocess
import sys
import unittest
from unittest.mock import patch

import browser_preflight as guard

HERE = Path(__file__).resolve().parent


class GuardTests(unittest.TestCase):
    def test_webkit_and_chrome_restrictions(self):
        for blocked in guard.SERVICES:
            with self.subTest(blocked=blocked):
                why = guard.reason('darwin', {}, lambda s: int(s == blocked), lambda: True)
                self.assertIn(blocked.decode(), why)

    def test_no_console(self):
        self.assertTrue(guard.reason('darwin', {}, lambda _: 0, lambda: False))

    def test_legacy_indicator(self):
        self.assertTrue(guard.reason('darwin', {'CODEX_SANDBOX':'seatbelt'}, None, None))

    def test_no_access_result(self):
        for failure in (lambda _: -1, lambda _: 1/0, lambda _: None):
            self.assertTrue(guard.reason('darwin', {}, failure, lambda: True))

    def test_supported_routes_without_launch(self):
        self.assertIsNone(guard.reason('linux', {}, None, None))
        self.assertIsNone(guard.reason('darwin', {}, lambda _: 0, lambda: True))

    def test_launch_uses_gate_for_each_browser_type(self):
        if not (HERE / 'browser.py').exists():
            self.skipTest('Run from the game test directory')
        import browser
        class NeverLaunch:
            def __getattr__(self, name):
                raise AssertionError('Browser was accessed: ' + name)
        for name in ['webkit','chromium']:
            with patch.object(browser,'NAME',name), patch.object(guard,'reason',return_value='simulated denial'):
                with self.assertRaises(SystemExit) as err:
                    asyncio.run(browser.launch(NeverLaunch()))
                self.assertEqual(err.exception.code, 77)

    def test_node_timeout_and_unknown_status(self):
        script = """
const {probe}=require('./preflight.cjs');
const assert=require('node:assert/strict');
for (const r of [{status:null,signal:'SIGTERM'}, {status:2}, {status:77}, {error:Error('timeout')}])
  assert.match(probe('darwin',()=>r), /SKIP 77/);
assert.match(probe('darwin',()=>{throw Error('unavailable')}),/SKIP 77/);
assert.equal(probe('darwin',()=>({status:0})),'');
assert.equal(probe('linux',()=>{throw Error()}),'');
"""
        subprocess.run(['node','-e',script], check=True, cwd=HERE, timeout=10)

    def test_standalone_command_denied_before_import(self):
        # Even if the preflight regresses, the fake module aborts instead of loading a browser.
        script = """
const M = require('node:module'), orig = M._load;
M._load = function(id,...args){
  if (id === 'playwright' || id === './runtime') throw Error('unsafe import');
  return orig.call(this,id,...args);
};
Object.defineProperty(process,'platform',{value:'darwin'});
require('node:child_process').spawnSync=()=>({status:77,stderr:'SKIP 77: simulated GUI denial'});
process.argv[2]=process.argv[1];
require('./check-browser.cjs');
"""
        for engine in ('webkit', 'chromium'):
            r = subprocess.run(['node','-e',script,engine],cwd=HERE,text=True,capture_output=True,timeout=10)
            self.assertEqual(r.returncode,77,r.stderr)
            self.assertIn('SKIP 77',r.stderr)


if __name__ == '__main__':
    unittest.main(verbosity=2)
