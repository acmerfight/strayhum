import base64
import hashlib
import unittest

from verify_homepage import matches_release


class HomepageTest(unittest.TestCase):
    token = "ab" * 16
    page = b"<html><body>strayhum\n</body></html>\n"
    sri = base64.b64encode(hashlib.sha512(b"test fixture").digest()).decode()
    tag = (f'<script defer src="https://static.cloudflareinsights.com/beacon.min.js/v0123abc" '
           f'integrity="sha512-{sri}" data-cf-beacon=\'{{"version":"2025.1.0","r":1,'
           f'"server_timing":{{"name":{{"cfEdge":true}},"location_startswith":null}},"token":"{token}"}}\' '
           'crossorigin="anonymous"></script>').encode()

    def matches(self, tag):
        return matches_release(self.page, self.page.replace(b"</body>", tag + b"</body>"), self.token)

    def test_release_and_auto_injection(self):
        self.assertTrue(matches_release(self.page, self.page, ""))
        self.assertTrue(self.matches(self.tag))
        module = self.tag.replace(b" defer ", b' type="module" ').replace(b'"r":1', b'"r":1,"spa":2')
        self.assertTrue(self.matches(module + b"\n"))

    def test_region_hint(self):
        template = self.page.replace(b"<html>", b'<html data-edge-region="">')
        for region in (b"cn", b"global"):
            live = template.replace(b'=""', b'="' + region + b'"')
            self.assertTrue(matches_release(template, live, ""))
            self.assertTrue(matches_release(template, live.replace(b"</body>", self.tag + b"</body>"), self.token))
        self.assertFalse(matches_release(template, template, ""))
        self.assertFalse(matches_release(template, template.replace(b'=""', b'="unknown"'), ""))

    def test_reject_other_differences(self):
        for changed in [self.tag * 2, self.tag + b"<p></p>", self.tag.replace(b"></script>", b">text</script>"),
                        self.tag.replace(b" defer ", b' title="extra" '), self.tag.replace(b" defer ", b" defer defer "),
                        self.tag.replace(b".com/", b".net/"), self.tag.replace(b"sha512-", b"sha256-"),
                        self.tag.replace(self.token.encode(), b"cd" * 16),
                        self.tag.replace(b'"r":1', b'"extra":1'), self.tag.replace(b'"r":1', b'"spa":3')]:
            with self.subTest(changed=changed):
                self.assertFalse(self.matches(changed))
        live = self.page.replace(b"</body>", self.tag + b"</body>")
        self.assertFalse(matches_release(self.page, live, ""))
        self.assertFalse(matches_release(self.page, live.replace(b"strayhum", b"changed"), self.token))
        self.assertFalse(matches_release(self.page, live.rstrip(), self.token))
        self.assertFalse(matches_release(self.page, self.tag + self.page, self.token))
