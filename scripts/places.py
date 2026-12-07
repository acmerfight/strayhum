"""Place stations that Radio Browser lists without coordinates.

Radio Browser has coordinates for under half of its stations, but many of the
rest name a city or region in their `state` field ("Dubai", "Bavaria",
"Kiangsu"), or carry a city in their name ("Radio Lima"). This module turns
those into a place, and says how precise it is:

- "city":   a GeoNames city in the station's country (shown as that city)
- "region": a first-level region (shown as the region, never as a city)

Unmatched stations stay unplaced: the record only shows lights it can put
somewhere honest.
"""

import re
import unicodedata
from collections import defaultdict

import geonamescache

# Radio Browser often spells Chinese provinces in Wade-Giles.
WADE_GILES = {
    "kiangsu": "jiangsu", "shantung": "shandong", "hopei": "hebei", "honan": "henan",
    "chekiang": "zhejiang", "szechuan": "sichuan", "szechwan": "sichuan", "kwangtung": "guangdong",
    "anhwei": "anhui", "sinkiang": "xinjiang", "kansu": "gansu", "shansi": "shanxi",
    "hupei": "hubei", "hupeh": "hubei", "fukien": "fujian", "kiangsi": "jiangxi", "kwangsi": "guangxi",
    "kweichow": "guizhou", "shensi": "shaanxi", "heilungkiang": "heilongjiang", "tsinghai": "qinghai",
    "ningsia": "ningxia", "sitsang": "tibet", "peking": "beijing", "tientsin": "tianjin",
    "inner mongolia": "inner mongolia", "jehol": "hebei",
}
# Region names Radio Browser often gives in the local language.
REGION_ALIASES = {
    "bayern": "bavaria", "nordrhein westfalen": "north rhine westphalia", "niedersachsen": "lower saxony",
    "hessen": "hesse", "sachsen": "saxony", "sachsen anhalt": "saxony anhalt", "thuringen": "thuringia",
    "rheinland pfalz": "rhineland palatinate", "mecklenburg vorpommern": "mecklenburg western pomerania",
}
# Chinese province names in characters, for station names like "江苏音乐广播".
CJK_REGIONS = {
    "北京": "beijing", "上海": "shanghai", "天津": "tianjin", "重庆": "chongqing", "河北": "hebei",
    "山西": "shanxi", "辽宁": "liaoning", "吉林": "jilin", "黑龙江": "heilongjiang", "江苏": "jiangsu",
    "浙江": "zhejiang", "安徽": "anhui", "福建": "fujian", "江西": "jiangxi", "山东": "shandong",
    "河南": "henan", "湖北": "hubei", "湖南": "hunan", "广东": "guangdong", "海南": "hainan",
    "四川": "sichuan", "贵州": "guizhou", "云南": "yunnan", "陕西": "shaanxi", "甘肃": "gansu",
    "青海": "qinghai", "内蒙古": "inner mongolia", "广西": "guangxi", "西藏": "tibet", "宁夏": "ningxia",
    "新疆": "xinjiang",
}
CJK = re.compile(r"[\u3040-\u30ff\u3400-\u9fff]")
MIN_CJK_POP = 300_000

# Words that are also city names but, inside a station name, rarely mean the city.
NAME_STOP = {
    "mobile", "surprise", "independence", "victoria", "mission", "paradise", "eden", "hope",
    "liberty", "unity", "concord", "glory", "harmony", "triumph", "progreso", "esperanza",
    "nova", "mega", "radio", "gold", "star", "sun", "rio", "san", "santa", "union", "central",
    "orange", "lincoln", "jackson", "washington", "columbia", "aurora", "florida", "georgia",
    "america", "sur", "norte", "serra", "norman", "phoenix", "aurora", "lafayette", "providence", "oriente", "real", "pop", "rock", "jazz", "soul", "max",
}
MIN_NAME_POP = 100_000


def fold(text):
    text = unicodedata.normalize("NFKD", text or "")
    text = "".join(ch for ch in text if not unicodedata.combining(ch)).casefold()
    return re.sub(r"[^\w\s]", " ", text).strip()


def strip_region_words(text):
    return re.sub(r"\b(province|provincia|prov|state|estado|region|región|oblast|county|district|governorate|of|de|do|da)\b", " ", text).strip()


class Placer:
    def __init__(self, admin1_path):
        gc = geonamescache.GeonamesCache()
        cities = list(gc.get_cities().values())
        self.primary = defaultdict(dict)  # cc -> folded official name -> biggest city by that name
        self.alias = defaultdict(dict)  # cc -> folded alternate name -> biggest city by that name
        self.name_index = defaultdict(dict)  # cc -> folded name -> big city (for station names)
        self.biggest_in = {}  # (cc, admin1) -> most populous city
        self.cjk = defaultdict(list)  # cc -> [(name in Chinese/Japanese script, city)]
        for c in cities:
            cc = c["countrycode"]
            keep = lambda table, n: n and (n not in table or c["population"] > table[n]["population"])
            n0 = fold(c["name"])
            if keep(self.primary[cc], n0):
                self.primary[cc][n0] = c
            for a in c.get("alternatenames") or []:
                n = fold(a)
                if keep(self.alias[cc], n):
                    self.alias[cc][n] = c
            if c["population"] >= MIN_CJK_POP:
                for a in c.get("alternatenames") or []:
                    if len(a) >= 2 and CJK.search(a) and not re.search(r"[A-Za-z]", a):
                        self.cjk[cc].append((a, c))
            if c["population"] >= MIN_NAME_POP and len(n0) >= 4 and n0 not in NAME_STOP:
                self.name_index[cc][n0] = c
            key = (cc, c["admin1code"])
            if key not in self.biggest_in or c["population"] > self.biggest_in[key]["population"]:
                self.biggest_in[key] = c
        self.regions = defaultdict(dict)  # cc -> folded region name -> (name, admin1 code)
        for line in open(admin1_path, encoding="utf-8"):
            code, name, ascii_name, _ = line.rstrip("\n").split("\t")
            cc, a1 = code.split(".", 1)
            for n in {fold(name), fold(ascii_name), strip_region_words(fold(ascii_name))}:
                if n:
                    self.regions[cc][n] = (name, a1)

    def from_state(self, cc, state):
        # "Mexicali, Baja California" -> try "mexicali", then "baja california".
        parts = [fold(p) for p in re.split(r"[,/;|]", state or "")]
        keys = []
        for p in parts:
            p = WADE_GILES.get(p, p)
            p = REGION_ALIASES.get(p, p)
            keys += [p, strip_region_words(p)]
        keys = [k for k in dict.fromkeys(keys) if k]
        # Kiangsi denotes the province. GeoNames also has a town named Jiangxi in Gansu.
        city_keys = keys
        if cc == "CN" and "kiangsi" in parts:
            city_keys = [key for key in keys if key != "jiangxi"]
        # An official city name wins, then a region, then a city's other names.
        for key in city_keys:
            city = self.primary[cc].get(key)
            if city and city["population"] >= 20_000:
                return self.city_place(city)
        for key in keys:
            region = self.regions[cc].get(key)
            seat = region and self.biggest_in.get((cc, region[1]))
            if seat:
                return {"lat": seat["latitude"], "lon": seat["longitude"], "label": region[0],
                        "tz": seat["timezone"], "kind": "region"}
        for key in city_keys:
            city = self.alias[cc].get(key)
            if city and city["population"] >= 50_000:
                return self.city_place(city)
        return None

    def from_cjk(self, cc, name):
        if not CJK.search(name or ""):
            return None
        hits = [c for a, c in self.cjk[cc] if a in name]
        if hits:
            return self.city_place(max(hits, key=lambda c: c["population"]))
        if cc == "CN":
            for zh, key in CJK_REGIONS.items():
                if zh in name:
                    return self.from_state(cc, key)
        return None

    def from_name(self, cc, name):
        words = fold(name).split()
        best = None
        index = self.name_index[cc]
        for size in (3, 2, 1):
            for i in range(len(words) - size + 1):
                city = index.get(" ".join(words[i:i + size]))
                if city and (best is None or city["population"] > best["population"]):
                    best = city
            if best:
                break
        if best:
            return self.city_place(best)
        # A region named in the station name ("Hebei Music").
        text = " " + " ".join(words) + " "
        for key, region in self.regions[cc].items():
            if len(key) >= 5 and key not in NAME_STOP and f" {key} " in text:
                seat = self.biggest_in.get((cc, region[1]))
                if seat:
                    return {"lat": seat["latitude"], "lon": seat["longitude"], "label": region[0],
                            "tz": seat["timezone"], "kind": "region"}
        return None

    def named(self, station):
        """The place a station's own name claims, if any."""
        cc = station["countrycode"]
        return cc and (self.from_name(cc, station["name"]) or self.from_cjk(cc, station["name"]))

    @staticmethod
    def city_place(city):
        return {"lat": city["latitude"], "lon": city["longitude"], "label": city["name"],
                "tz": city["timezone"], "kind": "city"}

    def place(self, station):
        cc = station["countrycode"]
        if not cc:
            return None
        return (self.from_state(cc, station.get("state", "")) or self.from_name(cc, station["name"])
                or self.from_cjk(cc, station["name"]))
