"""Compare release bytes, allowing one Cloudflare Web Analytics tag before </body>."""
import json
import os
import re
import sys
from pathlib import Path

# Only quoted values and bare boolean attributes are used by the edge snippet.
ATTRIBUTE = re.compile(r"""\s+([a-z-]+)(?:=(?:"([^"<>&]*)"|'([^'<>&]*)'))?""", re.ASCII)
SOURCE = re.compile(r"https://static\.cloudflareinsights\.com/beacon\.min\.js(?:/v[0-9a-f]+)?")
INTEGRITY = re.compile(r"sha512-[A-Za-z0-9+/]{85}[AQgw]==")
BODY_END = b"</body>"


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("duplicate property")
        result[key] = value
    return result


def is_beacon(insertion, site_token):
    if not re.fullmatch(r"[0-9a-f]{32}", site_token):
        return False
    try:
        tag = insertion.decode("ascii")
    except UnicodeDecodeError:
        return False
    match = re.fullmatch(r"<script([^<>]*)></script>(?:\r?\n)?", tag)
    if not match:
        return False
    raw = match[1]
    attributes = {}
    pos = 0
    while pos < len(raw):
        attr = ATTRIBUTE.match(raw, pos)
        if not attr or attr[1] in attributes:
            return False
        attributes[attr[1]] = attr[2] if attr[2] is not None else attr[3]
        pos = attr.end()

    if attributes.keys() - {"src", "defer", "type", "integrity", "crossorigin", "data-cf-beacon"}:
        return False
    if ("defer" in attributes and attributes["defer"] not in (None, "", "defer")
            or "type" in attributes and attributes["type"] != "module"):
        return False
    if not SOURCE.fullmatch(attributes.get("src") or "") or not INTEGRITY.fullmatch(attributes.get("integrity") or ""):
        return False
    if attributes.get("crossorigin") != "anonymous":
        return False
    try:
        config = json.loads(attributes.get("data-cf-beacon") or "", object_pairs_hook=unique_object)
    except ValueError:
        return False
    if not isinstance(config, dict) or config.get("token") != site_token:
        return False
    if config.keys() - {"token", "version", "r", "spa", "server_timing"}:
        return False
    if "version" in config and not re.fullmatch(r"\d+\.\d+\.\d+", str(config["version"])):
        return False
    if "r" in config and (type(config["r"]) is not int or config["r"] != 1):
        return False
    if "spa" in config and (type(config["spa"]) is not int or config["spa"] != 2):
        return False
    timing = config.get("server_timing", {})
    if not isinstance(timing, dict) or timing.keys() - {"name", "location_startswith"}:
        return False
    names = timing.get("name", {})
    return (timing.get("location_startswith") is None and isinstance(names, dict)
            and all(re.fullmatch(r"cf[A-Za-z0-9]+", key) and isinstance(value, bool)
                    for key, value in names.items()))


def matches_release(expected, live, site_token):
    # Only the two edge-rendered forms of the release placeholder are valid.
    marker = b'data-edge-region=""'
    if marker in expected:
        for region in (b'cn', b'global'):
            rendered = expected.replace(marker, b'data-edge-region="' + region + b'"', 1)
            if live.startswith(rendered.split(BODY_END, 1)[0]):
                expected = rendered
                break
        else:
            return False
    if expected == live:
        return True
    if expected.count(BODY_END) != 1:
        return False
    offset = expected.index(BODY_END)
    suffix = expected[offset:]
    if not live.startswith(expected[:offset]) or not live.endswith(suffix):
        return False
    return is_beacon(live[offset:-len(suffix)], site_token)


if __name__ == "__main__":
    expected, live = (Path(name).read_bytes() for name in sys.argv[1:])
    sys.exit(0 if matches_release(expected, live, os.environ.get("CF_WEB_ANALYTICS_SITE_TOKEN", "")) else 1)
