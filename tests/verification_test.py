"""Regression checks for stale verification and unsupported pass claims."""
import importlib.util
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('verification', Path(__file__).resolve().parents[1] / 'tools/verification.py')
verification = importlib.util.module_from_spec(spec)
spec.loader.exec_module(verification)


class VerificationTests(unittest.TestCase):
    def test_permanent_downloads_match_the_verified_android_artifact(self):
        with tempfile.TemporaryDirectory() as directory:
            apk = Path(directory) / 'Brujula-2.0.0.apk'
            apk.write_bytes(b'current release')
            alias = apk.with_name('Brujula.apk')
            alias.write_bytes(b'previous release')
            expected = verification.digest(apk)
            verification.write_download_alias(apk, expected)
            self.assertEqual(alias.read_bytes(), apk.read_bytes())
            self.assertEqual(apk.with_name('Brujula.apk.sha256').read_text(), expected + '  Brujula.apk\n')
            apk.write_bytes(b'changed after verification')
            with self.assertRaises(ValueError):
                verification.write_download_alias(apk, expected)
            self.assertEqual(verification.digest(alias), expected)

    def test_fingerprint_detects_source_changes_and_is_order_independent(self):
        output = Path(__file__).resolve().parents[1] / 'output' / 'verification-tests'
        output.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=output) as directory:
            root = Path(directory)
            self.assertTrue(root.resolve().is_relative_to(output.resolve()))
            (root / 'runtime.js').write_text('before', encoding='utf-8')
            (root / 'test.js').write_text('checks', encoding='utf-8')
            before = verification.fingerprint(root, ['runtime.js', 'test.js'])
            self.assertEqual(before, verification.fingerprint(root, ['test.js', 'runtime.js']))
            (root / 'runtime.js').write_text('after', encoding='utf-8')
            self.assertNotEqual(before, verification.fingerprint(root, ['runtime.js', 'test.js']))

    def test_incomplete_receipts_cannot_authorize_packaging(self):
        with self.assertRaisesRegex(ValueError, 'complete current'):
            verification.validate({'schema': 1, 'status': 'incomplete'})

    def test_debug_build_and_skipped_lint_cannot_attest_release(self):
        self.assertFalse(verification.valid_command('android-release', ['gradle.bat', 'testDebugUnitTest', 'assembleDebug']))
        self.assertFalse(verification.valid_command('android-release', ['gradle.bat', '--no-daemon', '--console=plain', 'assembleRelease', 'bundleRelease', 'testReleaseUnitTest']))
        self.assertTrue(verification.valid_command('android-release', ['gradle.bat', '--no-daemon', '--console=plain', 'assembleRelease', 'bundleRelease', 'testReleaseUnitTest', 'lintRelease']))

    def test_receipt_checks_require_the_actual_suite_command(self):
        self.assertFalse(verification.valid_command('core', ['node', '-e', 'console.log("passed")']))
        self.assertFalse(verification.valid_command('core', ['node', '--test', 'tests/core.test.cjs']))
        self.assertTrue(verification.valid_command('core', ['node', '--test', 'tests/*.test.cjs']))
        self.assertFalse(verification.valid_command('unknown', ['node', '--test', 'tests/core.test.cjs']))


if __name__ == '__main__':
    unittest.main()
