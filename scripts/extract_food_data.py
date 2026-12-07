#!/usr/bin/env python3
"""
Extract and normalize Indian food nutrition data from:
  1. IFCT 2017 PDF (ICMR-NIN Indian Food Composition Tables, 528 raw foods)
  2. Anuvaad INDB 2024.11 XLSX (1,014 cooked/prepared Indian dishes & beverages)
  3. Existing curated Indian entries in data/processed/curated-indian-foods.json

Outputs:
  - data/processed/ifct-2017-extracted.json
  - data/processed/indian-foods-dataset.json
  - Annamalavu-UI-main/src/data/indianFoodsDataset.json
"""

from __future__ import annotations

import json
import math
import re
from pathlib import Path
from typing import Any

import pandas as pd
import pdfplumber

ROOT = Path(__file__).resolve().parent.parent
PDF_PATH = ROOT / "data" / "raw" / "ifct-2017-icmr-nin-food-composition.pdf"
XLSX_PATH = ROOT / "data" / "raw" / "anuvaad-indb-2024-11-indian-nutrients.xlsx"
CURATED_TS_PATH = ROOT / "Annamalavu-UI-main" / "src" / "data" / "indianFoods.ts"

OUT_IFCT_JSON = ROOT / "data" / "processed" / "ifct-2017-extracted.json"
OUT_DATASET_JSON = ROOT / "data" / "processed" / "indian-foods-dataset.json"
APP_DATASET_JSON = ROOT / "Annamalavu-UI-main" / "src" / "data" / "indianFoodsDataset.json"

CODE_RE = re.compile(r"^[A-Z]\d{3}$")
NUM_RE = re.compile(r"^(\d+(?:\.\d+)?)")

IFCT_GROUP_MAP = {
    "A": "Cereals & Millets",
    "B": "Grain Legumes",
    "C": "Green Leafy Vegetables",
    "D": "Other Vegetables",
    "E": "Fruits",
    "F": "Roots & Tubers",
    "G": "Condiments & Spices (Fresh)",
    "H": "Condiments & Spices (Dry)",
    "I": "Nuts & Oil Seeds",
    "J": "Sugars",
    "K": "Mushrooms",
    "L": "Miscellaneous Foods",
    "M": "Milk & Milk Products",
    "N": "Egg & Egg Products",
    "O": "Poultry",
    "P": "Animal Meat",
    "Q": "Marine Fish",
    "R": "Marine Shellfish",
    "S": "Marine Mollusks",
    "T": "Fresh Water Fish & Shellfish",
}


def slugify(text: str) -> str:
    s = text.lower().strip()
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")


def clean_float(val: Any, decimals: int = 1) -> float:
    if val is None or (isinstance(val, float) and math.isnan(val)):
        return 0.0
    try:
        return round(float(val), decimals)
    except (TypeError, ValueError):
        return 0.0


def parse_ifct_table_pages(
    pdf: pdfplumber.PDF,
    start_p: int,
    end_p: int,
    col_codes: list[str],
    capture_names: bool = False,
) -> dict[str, dict[str, Any]]:
    rows: dict[str, dict[str, Any]] = {}
    for pno in range(start_p - 1, end_p):
        page = pdf.pages[pno]
        words = page.extract_words()
        col_x: dict[str, float] = {}
        for w in words:
            if w["top"] < 210 and w["text"] in col_codes:
                col_x[w["text"]] = (w["x0"] + w["x1"]) / 2.0
        if not col_x:
            continue

        min_col_x = min(col_x.values())
        header_bottom = max(
            w["bottom"] for w in words if w["top"] < 210 and w["text"] in col_codes
        )

        lines: list[list[dict[str, Any]]] = []
        for w in sorted(words, key=lambda x: (x["top"], x["x0"])):
            if not lines or abs(w["top"] - lines[-1][0]["top"]) > 4.0:
                lines.append([w])
            else:
                lines[-1].append(w)
        for line in lines:
            line.sort(key=lambda x: x["x0"])

        for idx, line in enumerate(lines):
            if line[0]["top"] <= header_bottom + 2:
                continue
            code_word = next(
                (w for w in line if w["x0"] < 115 and CODE_RE.match(w["text"])),
                None,
            )
            if not code_word:
                continue

            code = code_word["text"]
            name_min_x = code_word["x1"] + 2

            # Regions column ("No. of Regions", values 1..6) sits immediately left of first data column.
            # Find any standalone single integer 1..9 before min_col_x - 28 to mark exact name end.
            regions_word = next(
                (
                    w
                    for w in line
                    if w["x0"] >= name_min_x
                    and w["x0"] < min_col_x - 20
                    and re.match(r"^[1-6]$", w["text"])
                ),
                None,
            )
            name_max_x = regions_word["x0"] - 2 if regions_word else min_col_x - 42

            vals: dict[str, float] = {}
            for w in line:
                if w["x0"] >= min_col_x - 32:
                    cx = (w["x0"] + w["x1"]) / 2.0
                    best_col = min(col_x.keys(), key=lambda c: abs(col_x[c] - cx))
                    if abs(col_x[best_col] - cx) < 42:
                        m = NUM_RE.match(w["text"])
                        if m:
                            vals[best_col] = float(m.group(1))

            if capture_names:
                name_words = [
                    w["text"] for w in line if name_min_x <= w["x0"] < name_max_x
                ]
                if idx > 0:
                    prev_line = lines[idx - 1]
                    if (
                        prev_line[0]["top"] > header_bottom + 2
                        and not any(
                            w["x0"] < 115 and CODE_RE.match(w["text"])
                            for w in prev_line
                        )
                        and not any(w["x0"] >= min_col_x - 35 for w in prev_line)
                        and abs(code_word["top"] - prev_line[0]["top"]) < 14
                        and not (
                            len(prev_line[0]["text"]) == 1
                            and prev_line[0]["text"].isalpha()
                        )
                    ):
                        prev_name = [
                            w["text"]
                            for w in prev_line
                            if name_min_x <= w["x0"] < name_max_x
                        ]
                        if prev_name:
                            name_words = prev_name + name_words
                if idx + 1 < len(lines):
                    next_line = lines[idx + 1]
                    if (
                        not any(
                            w["x0"] < 115 and CODE_RE.match(w["text"])
                            for w in next_line
                        )
                        and not any(w["x0"] >= min_col_x - 35 for w in next_line)
                        and abs(next_line[0]["top"] - code_word["top"]) < 14
                        and not (
                            len(next_line[0]["text"]) == 1
                            and next_line[0]["text"].isalpha()
                        )
                    ):
                        next_name = [
                            w["text"]
                            for w in next_line
                            if name_min_x <= w["x0"] < name_max_x
                        ]
                        if next_name:
                            name_words = name_words + next_name

                full_name = re.sub(r"\s+", " ", " ".join(name_words)).strip()
                rows[code] = {
                    "code": code,
                    "group": IFCT_GROUP_MAP.get(code[0], "Other"),
                    "name": full_name,
                    "vals": vals,
                }
            else:
                rows[code] = vals
    return rows


def parse_ifct_regional_aliases(pdf: pdfplumber.PDF) -> dict[str, list[str]]:
    """Extract regional Indian names from IFCT 2017 Food Picture & Description pages (475-546)."""
    aliases_by_code: dict[str, list[str]] = {}
    lang_prefix_re = re.compile(
        r"(?:^|;\s*)(?:A|B|G|H|Kan|Kash|Kh|Mal|M|Mar|N|O|P|S|Tam|Tel|U)\.\s*([^;\n.]+)"
    )

    for pno in range(474, min(546, len(pdf.pages))):
        page = pdf.pages[pno]
        mid_x = page.width / 2.0
        for box in [(0, 0, mid_x, page.height), (mid_x, 0, page.width, page.height)]:
            col_text = page.within_bbox(box).extract_text() or ""
            # Split blocks starting with "A001."
            blocks = re.split(r"(?=\b[A-T]\d{3}\.\s)", col_text)
            for block in blocks:
                m = re.match(r"^([A-T]\d{3})\.\s+(.+)", block, re.S)
                if not m:
                    continue
                code = m.group(1)
                body = re.sub(r"\s+", " ", m.group(2))
                # Stop before [Place of collection
                body = body.split("[Place of collection")[0]
                found: list[str] = []
                for lm in lang_prefix_re.finditer(body):
                    raw_alias = lm.group(1).strip()
                    for part in raw_alias.split("/"):
                        cleaned = re.sub(r"\([^)]*\)", "", part).strip(" ,.;:")
                        if 2 <= len(cleaned) <= 40 and cleaned.lower() not in [
                            f.lower() for f in found
                        ]:
                            found.append(cleaned)
                if found:
                    aliases_by_code.setdefault(code, [])
                    for item in found:
                        if item.lower() not in [
                            x.lower() for x in aliases_by_code[code]
                        ]:
                            aliases_by_code[code].append(item)
    return aliases_by_code


def map_ifct_category(code: str, name: str) -> str:
    prefix = code[0]
    lower = name.lower()
    if prefix in ("A", "B"):
        return "Rice & Grains" if prefix == "A" else "Dals & Curries"
    if prefix in ("C", "D", "E", "F", "K"):
        return "Fruits & Vegetables"
    if prefix in ("G", "H", "J", "L"):
        return "Ingredients & Spices"
    if prefix == "I":
        return "Breakfast & Snacks" if "almond" in lower or "cashew" in lower or "peanut" in lower or "walnut" in lower else "Ingredients & Spices"
    if prefix == "M":
        return "Dairy & Protein"
    if prefix in ("N", "O", "P", "Q", "R", "S", "T"):
        return "Meat, Fish & Eggs"
    return "Ingredients & Spices"


def infer_ifct_portion_and_oil(code: str, name: str, category: str) -> dict[str, Any]:
    prefix = code[0]
    lower = name.lower()

    # Whole fruits, eggs, small countable items
    if prefix == "N" and "egg" in lower and ("whole" in lower or "boiled" in lower):
        return {
            "measurementType": "countable",
            "standardServingLabel": "1 Whole Egg (50g)",
            "standardServingGrams": 50,
            "pieceGrams": 50,
            "pieceLabel": "Egg",
            "servingUnitName": "egg",
            "oilProfile": {"showProminent": True, "defaultLevel": "none", "baseOilGramsPerServing": 0},
        }

    if prefix == "E":
        piece_g = 100
        piece_label = "Serving"
        if "banana" in lower:
            piece_g, piece_label = 110, "Banana"
        elif "apple" in lower:
            piece_g, piece_label = 150, "Apple"
        elif "orange" in lower or "mosambi" in lower or "sweet lime" in lower:
            piece_g, piece_label = 130, "Piece"
        elif "mango" in lower:
            piece_g, piece_label = 150, "Mango"
        elif "guava" in lower:
            piece_g, piece_label = 100, "Guava"
        elif "dates" in lower or "fig" in lower:
            piece_g, piece_label = 15, "Piece"
        elif "grape" in lower or "pomegranate" in lower or "papaya" in lower or "watermelon" in lower:
            return {
                "measurementType": "bowl_liquid",
                "standardServingLabel": "1 Katori · 150g",
                "standardServingGrams": 150,
                "bowlGrams": {"katori": 150, "smallBowl": 110, "mediumBowl": 180, "largeBowl": 250, "tbsp": 15},
                "servingUnitName": "bowl",
                "oilProfile": {"showProminent": False, "defaultLevel": "none", "baseOilGramsPerServing": 0},
            }
        return {
            "measurementType": "countable",
            "standardServingLabel": f"1 {piece_label} ({piece_g}g)",
            "standardServingGrams": piece_g,
            "pieceGrams": piece_g,
            "pieceLabel": piece_label,
            "servingUnitName": piece_label.lower(),
            "oilProfile": {"showProminent": False, "defaultLevel": "none", "baseOilGramsPerServing": 0},
        }

    # Milk & curd
    if prefix == "M":
        if "paneer" in lower or "cheese" in lower or "khoa" in lower:
            return {
                "measurementType": "countable",
                "standardServingLabel": "100g Portion",
                "standardServingGrams": 100,
                "pieceGrams": 50,
                "pieceLabel": "50g Cube",
                "servingUnitName": "portion",
                "oilProfile": {"showProminent": False, "defaultLevel": "none", "baseOilGramsPerServing": 0},
            }
        return {
            "measurementType": "bowl_liquid",
            "standardServingLabel": "1 Cup · 200ml (200g)",
            "standardServingGrams": 200,
            "bowlGrams": {"katori": 150, "smallBowl": 110, "mediumBowl": 180, "largeBowl": 250, "tbsp": 15},
            "servingUnitName": "cup",
            "oilProfile": {"showProminent": False, "defaultLevel": "none", "baseOilGramsPerServing": 0},
        }

    # Nuts, seeds, dry spices, sugars -> tbsp / small bowl
    if prefix in ("G", "H", "I", "J"):
        katori_g = 30 if prefix in ("H", "I") else 100
        tbsp_g = 10 if prefix in ("H", "I") else 15
        return {
            "measurementType": "bowl_liquid",
            "standardServingLabel": f"1 Tbsp ({tbsp_g}g)",
            "standardServingGrams": tbsp_g,
            "bowlGrams": {
                "katori": katori_g,
                "smallBowl": max(20, round(katori_g * 0.8)),
                "mediumBowl": max(40, round(katori_g * 1.4)),
                "largeBowl": katori_g * 2,
                "tbsp": tbsp_g,
            },
            "servingUnitName": "tablespoon",
            "oilProfile": {"showProminent": False, "defaultLevel": "none", "baseOilGramsPerServing": 0},
        }

    # Raw grains, dals, vegetables, meats -> bowl/grams
    return {
        "measurementType": "bowl_liquid",
        "standardServingLabel": "100g Edible Portion",
        "standardServingGrams": 100,
        "bowlGrams": {"katori": 100, "smallBowl": 100, "mediumBowl": 150, "largeBowl": 200, "tbsp": 15},
        "servingUnitName": "100g",
        "oilProfile": {"showProminent": False, "defaultLevel": "none", "baseOilGramsPerServing": 0},
    }


def extract_ifct_2017() -> list[dict[str, Any]]:
    print("Reading IFCT 2017 PDF...")
    with pdfplumber.open(PDF_PATH) as pdf:
        t1 = parse_ifct_table_pages(
            pdf, 41, 68,
            ["WATER", "PROTCNT", "ASH", "FATCE", "FIBTG", "FIBINS", "FIBSOL", "CHOAVLDF", "ENERC"],
            capture_names=True,
        )
        t2 = parse_ifct_table_pages(
            pdf, 71, 98,
            ["THIA", "RIBF", "NIA", "PANTAC", "VITB6A", "BIOT", "FOLSUM", "VITC"],
        )
        t3 = parse_ifct_table_pages(pdf, 101, 128, ["ERGCAL", "VITE", "VITK1"])
        t4 = parse_ifct_table_pages(
            pdf, 131, 149,
            ["LUTN", "ZEA", "LYCPN", "CRYPXB", "CARTG", "CARTA", "CARTB", "CARTOID"],
        )
        # Table 5 alternates Part A (odd pages) and Part B (even pages) across 151..206
        t5a = parse_ifct_table_pages(
            pdf, 151, 206, ["AL", "AS", "CD", "CA", "CR", "CO", "CU", "FE", "PB", "LI"]
        )
        t5b = parse_ifct_table_pages(
            pdf, 151, 206, ["MG", "MN", "HG", "MO", "NI", "P", "K", "SE", "NA", "ZN"]
        )
        t6 = parse_ifct_table_pages(
            pdf, 209, 224, ["STARCH", "FRUS", "GLUS", "SUCS", "MALS", "Sugars"]
        )
        aliases_map = parse_ifct_regional_aliases(pdf)

    print(
        f"IFCT counts -> T1:{len(t1)} T2:{len(t2)} T3:{len(t3)} T4:{len(t4)} T5A:{len(t5a)} T5B:{len(t5b)} T6:{len(t6)} Aliases:{len(aliases_map)}"
    )

    items: list[dict[str, Any]] = []
    for code in sorted(t1.keys()):
        base = t1[code]
        vals = base["vals"]
        v2 = t2.get(code, {})
        v3 = t3.get(code, {})
        v4 = t4.get(code, {})
        v5a = t5a.get(code, {})
        v5b = t5b.get(code, {})
        v6 = t6.get(code, {})

        energy_kj = vals.get("ENERC", 0.0)
        calories = round(energy_kj / 4.184)
        protein = clean_float(vals.get("PROTCNT"), 1)
        carbs = clean_float(vals.get("CHOAVLDF"), 1)
        fat = clean_float(vals.get("FATCE"), 1)
        sugar_g = clean_float(
            v6.get(
                "Sugars",
                v6.get("FRUS", 0.0)
                + v6.get("GLUS", 0.0)
                + v6.get("SUCS", 0.0)
                + v6.get("MALS", 0.0),
            ),
            1,
        )

        # Clean scientific name from display name if desired, keep both in aliases
        raw_name = base["name"]
        short_name = re.sub(r"\s*\([^)]*\)\s*$", "", raw_name).strip() or raw_name
        sci_match = re.search(r"\(([^)]+)\)\s*$", raw_name)
        aliases = list(aliases_map.get(code, []))
        if raw_name != short_name:
            aliases.insert(0, raw_name)
        if sci_match:
            aliases.append(sci_match.group(1))
        aliases.append(code.lower())
        aliases.append(base["group"].lower())

        # Deduplicate aliases
        seen_a = set()
        clean_aliases = []
        for a in aliases:
            al = a.strip()
            if al and al.lower() not in seen_a:
                seen_a.add(al.lower())
                clean_aliases.append(al)

        category = map_ifct_category(code, short_name)
        portion_info = infer_ifct_portion_and_oil(code, short_name, category)

        cartb_ug = v4.get("CARTB", 0.0)
        ergcal_ug = v3.get("ERGCAL", 0.0)

        micros = {
            "fiber": clean_float(vals.get("FIBTG"), 1),
            "sodium": round(clean_float(v5b.get("NA"), 1)),
            "iron": clean_float(v5a.get("FE"), 1),
            "calcium": round(clean_float(v5a.get("CA"), 1)),
            "potassium": round(clean_float(v5b.get("K"), 1)),
            "vitaminA": round(cartb_ug / 12.0),  # beta-carotene ug -> RAE mcg
            "vitaminC": clean_float(v2.get("VITC"), 1),
            "vitaminD": round(ergcal_ug * 40.0),  # ug -> IU
            "vitaminB12": 0.0,
        }

        item = {
            "id": f"ifct-{code.lower()}-{slugify(short_name)[:40]}",
            "foodCode": code,
            "source": "ifct_2017",
            "sourceReference": "ICMR-NIN IFCT 2017 (Raw / Edible Portion)",
            "name": short_name,
            "aliases": clean_aliases[:16],
            "category": category,
            "per100g": {
                "calories": calories,
                "protein": protein,
                "carbs": carbs,
                "fat": fat,
                "sugar_g": sugar_g,
            },
            "microsPer100g": micros,
            **portion_info,
        }
        items.append(item)

    return items


def classify_indb_dish(name: str, unit: str) -> tuple[str, dict[str, Any]]:
    """Classify cooked Indian dish category, measurementType, portion weights, and oil profile."""
    lower = name.lower()
    u = unit.lower().strip()

    # 1. Category classification
    if any(k in lower for k in ["dosa", "idli", "vada", "uttapam", "upma", "sambar", "rasam", "pongal", "appam", "pesarattu", "puttu", "bonda", "medu", "curd rice", "thayir"]):
        category = "South Indian"
    elif any(k in lower for k in ["roti", "chapati", "chapatti", "phulka", "parantha", "paratha", "naan", "kulcha", "bhakri", "thepla", "poori", "puri", "bhatura", "missi", "khakhra"]):
        category = "Breads & Rotis"
    elif any(k in lower for k in ["tea", "chai", "coffee", "lassi", "buttermilk", "chaas", "milkshake", "juice", "cooler", "lemonade", "smoothie", "cocoa", "nimbu", "sharbat", "panna", "shake", "squash", "soup"]):
        if "soup" in lower:
            category = "Dals & Curries"
        else:
            category = "Beverages"
    elif any(k in lower for k in ["ladoo", "laddu", "halwa", "kheer", "payasam", "gulab jamun", "jalebi", "barfi", "burfi", "rasgulla", "rasmalai", "peda", "cake", "pastry", "cookie", "biscuit", "brownie", "pudding", "ice cream", "kulfi", "tart", "pie", "flan", "muffin", "donut", "chocolate", "shrikhand", "mithai", "sweet", "gunjia", "gujiya", "malpua", "rabri", "mysore pak"]):
        category = "Sweets & Desserts"
    elif any(k in lower for k in ["rice", "biryani", "pulao", "pulav", "khichdi", "khichri", "tahiri", "jeera rice"]):
        category = "Rice & Grains"
    elif any(k in lower for k in ["dal", "dahl", "rajma", "chole", "chana", "kadhi", "curry", "masala", "makhani", "korma", "kofta", "sabzi", "sabji", "bhaji", "palak", "paneer", "matar", "aloo", "bhindi", "baingan", "gobi", "gobhi", "mushroom", "chicken", "mutton", "fish", "prawn", "egg curry", "keema", "kheema", "stew", "gravy", "saag", "sarson"]):
        if "omelette" in lower or "boiled egg" in lower or "scrambled" in lower or "poached" in lower:
            category = "Dairy & Protein"
        elif any(k in lower for k in ["tandoori chicken", "chicken tikka", "fish fry", "kebab", "kabab", "roast chicken", "grilled"]):
            category = "Meat, Fish & Eggs"
        else:
            category = "Dals & Curries"
    elif any(k in lower for k in ["paneer", "curd", "dahi", "yogurt", "raita", "milk", "egg", "omelette", "bhurji", "tofu", "soya"]):
        category = "Dairy & Protein"
    elif any(k in lower for k in ["chicken", "mutton", "lamb", "fish", "prawn", "shrimp", "meat", "keema", "pork", "beef"]):
        category = "Meat, Fish & Eggs"
    elif any(k in lower for k in ["salad", "fruit", "apple", "banana", "mango", "papaya"]):
        category = "Fruits & Vegetables"
    else:
        category = "Breakfast & Snacks"

    # 2. Serving grams (filled later from Excel, fallback defaults here)
    UNIT_FALLBACK_GRAMS = {
        "bowl": 150,
        "small bowl": 120,
        "curry bowl": 180,
        "soup bowl": 200,
        "plate": 200,
        "small plate": 130,
        "dish": 180,
        "shallow dish": 160,
        "casserole dish": 220,
        "piece": 50,
        "large piece": 90,
        "triangle": 55,
        "toasted triangle": 55,
        "sandwich": 110,
        "slice": 40,
        "large slice": 80,
        "biscuit": 15,
        "cookie": 20,
        "cup": 200,
        "tea cup": 180,
        "glass": 250,
        "tall glass": 300,
        "juice glass": 220,
        "sundae glass": 180,
        "tablespoon": 15,
        "teaspoon": 5,
        "roti": 40,
        "chapati": 40,
        "parantha": 85,
        "naan": 90,
        "bhatura": 80,
        "poori": 30,
        "dosa": 120,
        "uttapam": 140,
        "appam": 70,
        "cheela": 90,
        "pesarattu": 110,
        "thepla": 45,
        "khakhra": 20,
        "idli": 50,
        "vada": 55,
        "samosa": 75,
        "kachori": 65,
        "pakora": 35,
        "cutlet": 60,
        "ladoo": 45,
        "burfi": 35,
        "gulab jamun": 50,
        "egg": 50,
        "omelette": 95,
        "kabab": 55,
        "kebab": 55,
        "roll": 140,
        "kaathi roll": 180,
        "dhokla": 45,
        "bonda": 55,
        "tikki": 55,
        "pancake": 75,
    }
    fallback_g = UNIT_FALLBACK_GRAMS.get(u, 100)
    return category, {"fallbackGrams": fallback_g, "unit": u}


def extract_anuvaad_indb() -> list[dict[str, Any]]:
    print("Reading Anuvaad INDB 2024.11 XLSX...")
    df = pd.read_excel(XLSX_PATH)
    items: list[dict[str, Any]] = []

    flat_units = {
        "roti", "chapati", "parantha", "naan", "bhatura", "dosa", "uttapam",
        "appam", "cheela", "pesarattu", "thepla", "khakhra", "pancake",
    }
    bowl_units = {
        "bowl", "small bowl", "curry bowl", "soup bowl", "dish",
        "shallow dish", "casserole dish", "small casserole dish",
        "tablespoon", "teaspoon", "souffle dish", "souffle cup",
        "ice cream cup", "ice-cream cup", "jar", "glass jar",
    }

    for _, row in df.iterrows():
        code = str(row["food_code"]).strip()
        name = str(row["food_name"]).strip()
        if not name or name == "nan":
            continue

        unit_raw = row.get("servings_unit")
        unit = str(unit_raw).strip() if pd.notna(unit_raw) and str(unit_raw).strip() else ""
        u_lower = unit.lower()

        kcal_100 = clean_float(row.get("energy_kcal"), 1)
        prot_100 = clean_float(row.get("protein_g"), 1)
        carb_100 = clean_float(row.get("carb_g"), 1)
        fat_100 = clean_float(row.get("fat_g"), 1)
        sugar_100 = clean_float(row.get("freesugar_g"), 1)

        # Derive actual serving weight in grams from unit_serving_energy_kcal / energy_kcal * 100
        serving_g = None
        u_kcal = row.get("unit_serving_energy_kcal")
        if pd.notna(u_kcal) and pd.notna(row.get("energy_kcal")) and float(row["energy_kcal"]) > 0:
            derived = float(u_kcal) / float(row["energy_kcal"]) * 100.0
            if 2 <= derived <= 1500:
                serving_g = round(derived)

        category, meta = classify_indb_dish(name, u_lower)
        if serving_g is None:
            serving_g = meta["fallbackGrams"]

        # Micros per 100g
        vit_d_ug = clean_float(row.get("vitd2_ug"), 2) + clean_float(row.get("vitd3_ug"), 2)
        micros = {
            "fiber": clean_float(row.get("fibre_g"), 1),
            "sodium": round(clean_float(row.get("sodium_mg"), 1)),
            "iron": clean_float(row.get("iron_mg"), 1),
            "calcium": round(clean_float(row.get("calcium_mg"), 1)),
            "potassium": round(clean_float(row.get("potassium_mg"), 1)),
            "vitaminA": round(clean_float(row.get("vita_ug"), 1) + clean_float(row.get("carotenoids_ug"), 1) / 12.0),
            "vitaminC": clean_float(row.get("vitc_mg"), 1),
            "vitaminD": round(vit_d_ug * 40.0),
            "vitaminB12": 0.0,
        }

        # Aliases: extract parenthetical Hindi/alternate names
        aliases: list[str] = [code.lower()]
        for pm in re.findall(r"\(([^)]+)\)", name):
            for sub in pm.split("/"):
                s = sub.strip()
                if s and s.lower() not in [a.lower() for a in aliases]:
                    aliases.append(s)
        clean_title = re.sub(r"\s*\([^)]*\)", "", name).strip()
        if clean_title and clean_title != name:
            aliases.insert(0, clean_title)

        # Determine measurementType and portion weights
        if u_lower in flat_units:
            measurement_type = "flat"
            med_g = max(15, serving_g)
            portion_fields: dict[str, Any] = {
                "measurementType": "flat",
                "standardServingLabel": f"1 Medium {unit.title()} ({med_g}g)",
                "standardServingGrams": med_g,
                "flatGrams": {
                    "small": max(10, round(med_g * 0.75)),
                    "medium": med_g,
                    "large": round(med_g * 1.35),
                },
                "servingUnitName": u_lower,
            }
        elif u_lower in bowl_units or (
            u_lower == "" and category in ("Dals & Curries", "Rice & Grains")
        ):
            measurement_type = "bowl_liquid"
            if u_lower == "tablespoon":
                tbsp_g = max(5, min(30, serving_g))
                std_g = tbsp_g
                katori_g = tbsp_g * 10
                large_g = round(katori_g * 1.65)
                std_label = f"1 Tbsp ({std_g}g)"
            elif u_lower == "teaspoon":
                tbsp_g = max(10, min(25, serving_g * 3))
                std_g = max(3, serving_g)
                katori_g = 120
                large_g = 200
                std_label = f"1 Tsp ({std_g}g)"
            elif u_lower == "small bowl":
                katori_g = max(80, min(200, serving_g))
                large_g = round(katori_g * 1.65)
                tbsp_g = max(10, round(katori_g / 10))
                std_g = katori_g
                std_label = f"1 Katori ({katori_g}g)"
            else:
                katori_g = 150
                large_g = max(220, min(350, serving_g)) if u_lower in ("curry bowl", "soup bowl") else 250
                tbsp_g = 15
                std_g = katori_g if u_lower in ("", "bowl") else serving_g
                unit_title = unit.title() if unit else "Katori"
                std_label = f"1 {unit_title} ({std_g}g)"

            portion_fields = {
                "measurementType": "bowl_liquid",
                "standardServingLabel": std_label,
                "standardServingGrams": std_g,
                "bowlGrams": {
                    "katori": katori_g,
                    "smallBowl": max(80, round(katori_g * 0.75)),
                    "mediumBowl": max(140, round(katori_g * 1.2)),
                    "largeBowl": large_g,
                    "tbsp": tbsp_g,
                },
                "servingUnitName": u_lower or "bowl",
            }
        else:
            # Countable (pieces, plates, cups, glasses, samosas, pooris, sandwiches, etc.)
            piece_g = max(5, serving_g)
            piece_label = unit.title() if unit and u_lower not in ("", "gm", "ml") else "Serving"
            if piece_label.lower() == "gm":
                piece_label = "Serving"
                piece_g = 100
            portion_fields = {
                "measurementType": "countable",
                "standardServingLabel": f"1 {piece_label} ({piece_g}g)",
                "standardServingGrams": piece_g,
                "pieceGrams": piece_g,
                "pieceLabel": piece_label,
                "servingUnitName": piece_label.lower(),
            }
            # Rice, grains, dals, curries, and snacks served by plate/dish also support Katori & Bowls
            if category in ("Rice & Grains", "Dals & Curries", "South Indian", "Breakfast & Snacks") and u_lower in ("plate", "small plate", "dish", "portion", ""):
                portion_fields["measurementType"] = "bowl_liquid"
                portion_fields["bowlGrams"] = {
                    "katori": 150,
                    "smallBowl": 110,
                    "mediumBowl": 180,
                    "largeBowl": 250,
                    "tbsp": 15,
                }
                portion_fields["standardServingLabel"] = "1 Katori · 150ml (150g)"
                portion_fields["standardServingGrams"] = 150

        # Smart oil profile
        lower_name = name.lower()
        no_oil_cats = {"Beverages", "Fruits & Vegetables"}
        no_oil_keywords = ["boiled", "steamed", "tea", "chai", "coffee", "lassi", "buttermilk", "juice", "cooler", "milkshake", "biscuit", "cookie", "ice cream", "kulfi", "cake", "pastry", "bread", "toast", "jam", "chutney", "pickle", "raita", "curd", "salad"]
        dry_default_keywords = ["roti", "chapati", "chapatti", "phulka", "idli", "steamed rice", "boiled egg", "puttu", "appam", "dhokla"]

        if category in no_oil_cats or any(k in lower_name for k in no_oil_keywords):
            oil_profile = {"showProminent": False, "defaultLevel": "none", "baseOilGramsPerServing": 0}
        elif any(k in lower_name for k in dry_default_keywords) and "butter" not in lower_name and "ghee" not in lower_name and "fried" not in lower_name:
            oil_profile = {"showProminent": True, "defaultLevel": "none", "baseOilGramsPerServing": 0}
        elif category == "Sweets & Desserts":
            oil_profile = {"showProminent": False, "defaultLevel": "none", "baseOilGramsPerServing": 0}
        else:
            # Estimate base cooking oil/ghee per serving (~35% of dish fat capped between 2g and 10g)
            fat_per_serving = (fat_100 * portion_fields["standardServingGrams"]) / 100.0
            est_oil = round(max(2.0, min(10.0, fat_per_serving * 0.45)), 1)
            oil_profile = {"showProminent": True, "defaultLevel": "standard", "baseOilGramsPerServing": est_oil}

        item = {
            "id": f"indb-{code.lower()}-{slugify(name)[:42]}",
            "foodCode": code,
            "source": "anuvaad_indb",
            "sourceReference": "Anuvaad INDB 2024.11",
            "name": name,
            "aliases": aliases[:12],
            "category": category,
            "per100g": {
                "calories": round(kcal_100),
                "protein": prot_100,
                "carbs": carb_100,
                "fat": fat_100,
                "sugar_g": sugar_100,
            },
            "microsPer100g": micros,
            "oilProfile": oil_profile,
            **portion_fields,
        }
        items.append(item)

    return items


CURATED_SUGAR_PER_100G: dict[str, float] = {
    "masala-dosa": 1.6,
    "plain-dosa": 0.9,
    "idli": 0.4,
    "medu-vada": 0.8,
    "onion-uttapam": 1.8,
    "upma": 1.2,
    "sambar": 1.8,
    "curd-rice": 2.2,
    "chapati-roti": 1.0,
    "phulka": 0.8,
    "aloo-paratha": 1.4,
    "plain-paratha": 1.1,
    "besan-chilla": 1.3,
    "jowar-bhakri": 0.6,
    "tandoori-roti": 1.0,
    "steamed-basmati-rice": 0.1,
    "jeera-rice": 0.2,
    "moong-dal-khichdi": 0.9,
    "chicken-biryani": 1.2,
    "veg-pulao": 1.5,
    "dal-tadka": 1.4,
    "dal-makhani": 1.8,
    "rajma-masala": 2.1,
    "chole-masala": 2.2,
    "paneer-butter-masala": 3.4,
    "palak-paneer": 1.6,
    "chicken-curry": 1.2,
    "bhindi-masala": 2.0,
    "aloo-gobi": 1.9,
    "baingan-bharta": 2.3,
    "kanda-poha": 1.6,
    "samosa": 1.5,
    "khaman-dhokla": 3.8,
    "sprouts-chaat": 1.7,
    "roasted-makhana": 0.5,
    "masala-oats": 1.1,
    "banana": 12.2,
    "soaked-almonds": 4.4,
    "dahi-curd": 4.7,
    "boiled-egg": 0.4,
    "paneer-bhurji": 1.8,
    "tandoori-chicken": 0.8,
    "paneer-tikka": 1.6,
    "filter-coffee": 5.0,
    "masala-chai": 5.6,
    "masala-chaas": 1.8,
    "sweet-lassi": 11.5,
    "fryums-wheel-chips": 1.2,
    "vadagam": 1.8,
    "vatthal": 2.6,
}

EXTRA_CURATED_INDIAN_SNACKS: list[dict[str, Any]] = [
    {
        "id": "fryums-wheel-chips",
        "name": "Fryums / Wheel Chips (Fried)",
        "aliases": ["fryums", "wheel chips", "farfar", "nalli", "bobby", "crispy fryums", "fried snack"],
        "category": "Breakfast & Snacks",
        "measurementType": "bowl_liquid",
        "per100g": {"calories": 478, "protein": 5.2, "carbs": 64.5, "fat": 22.0, "sugar_g": 1.2},
        "microsPer100g": {"fiber": 2.1, "sodium": 920, "iron": 1.2, "calcium": 24, "potassium": 165},
        "standardServingLabel": "1 Katori · 10 Pieces (30g)",
        "standardServingGrams": 30,
        "bowlGrams": {"katori": 30, "smallBowl": 25, "mediumBowl": 40, "largeBowl": 55, "tbsp": 5},
        "pieceGrams": 3,
        "pieceLabel": "Piece",
        "servingUnitName": "katori",
        "oilProfile": {"showProminent": True, "defaultLevel": "standard", "baseOilGramsPerServing": 6.5},
        "source": "curated",
        "sourceReference": "Annam Alavu Curated Indian Portions",
    },
    {
        "id": "vadagam",
        "name": "Vadagam (Fried Crisp / Vadam)",
        "aliases": ["vadagam", "vadam", "koozh vadam", "onion vadagam", "rice vadam", "appalam"],
        "category": "Breakfast & Snacks",
        "measurementType": "bowl_liquid",
        "per100g": {"calories": 452, "protein": 4.8, "carbs": 62.0, "fat": 20.4, "sugar_g": 1.8},
        "microsPer100g": {"fiber": 2.8, "sodium": 860, "iron": 1.6, "calcium": 32, "potassium": 190},
        "standardServingLabel": "1 Katori · ~3 Pieces (35g)",
        "standardServingGrams": 35,
        "bowlGrams": {"katori": 35, "smallBowl": 30, "mediumBowl": 45, "largeBowl": 60, "tbsp": 8},
        "pieceGrams": 12,
        "pieceLabel": "Piece",
        "servingUnitName": "katori",
        "oilProfile": {"showProminent": True, "defaultLevel": "standard", "baseOilGramsPerServing": 7.0},
        "source": "curated",
        "sourceReference": "Annam Alavu Curated Indian Portions",
    },
    {
        "id": "vatthal",
        "name": "Vatthal (Fried Sun-Dried Vathal)",
        "aliases": ["vatthal", "vathal", "sundakkai vathal", "manathakkali vathal", "mor milagai", "kothavarangai vathal"],
        "category": "Breakfast & Snacks",
        "measurementType": "bowl_liquid",
        "per100g": {"calories": 418, "protein": 6.4, "carbs": 49.5, "fat": 21.8, "sugar_g": 2.6},
        "microsPer100g": {"fiber": 6.8, "sodium": 980, "iron": 3.1, "calcium": 92, "potassium": 410},
        "standardServingLabel": "1 Katori · 5 Pieces (25g)",
        "standardServingGrams": 25,
        "bowlGrams": {"katori": 25, "smallBowl": 20, "mediumBowl": 35, "largeBowl": 50, "tbsp": 6},
        "pieceGrams": 5,
        "pieceLabel": "Piece",
        "servingUnitName": "katori",
        "oilProfile": {"showProminent": True, "defaultLevel": "standard", "baseOilGramsPerServing": 5.5},
        "source": "curated",
        "sourceReference": "Annam Alavu Curated Indian Portions",
    },
]


def load_curated_indian_foods() -> list[dict[str, Any]]:
    """Load the canonical curated Indian entries from dataset/curated JSON."""
    curated_cache = ROOT / "data" / "processed" / "curated-indian-foods.json"
    items: list[dict[str, Any]] = []
    if curated_cache.exists():
        items = json.loads(curated_cache.read_text(encoding="utf-8"))
    elif OUT_DATASET_JSON.exists():
        existing = json.loads(OUT_DATASET_JSON.read_text(encoding="utf-8"))
        items = [f for f in existing.get("foods", []) if f.get("source") == "curated"]

    existing_ids = {it["id"] for it in items}
    for extra in EXTRA_CURATED_INDIAN_SNACKS:
        if extra["id"] not in existing_ids:
            items.append(extra)
            existing_ids.add(extra["id"])

    for it in items:
        it["per100g"]["sugar_g"] = CURATED_SUGAR_PER_100G.get(it["id"], 0.0)
        if it.get("bowlGrams"):
            bg = it["bowlGrams"]
            k = bg.get("katori", 150)
            bg.setdefault("smallBowl", max(20, round(k * 0.75)))
            bg.setdefault("mediumBowl", max(35, round(k * 1.2)))
            bg.setdefault("largeBowl", max(50, round(k * 1.65)))
            bg.setdefault("tbsp", max(3, round(k / 10)))
    if items:
        curated_cache.write_text(
            json.dumps(items, indent=2, ensure_ascii=False), encoding="utf-8"
        )
    return items


def build_cafe_fast_foods() -> list[dict[str, Any]]:
    """Curated non-Indian, cafe, wrap, burger, bowl, salad, sauce, pastry, and drink items."""
    raw_items: list[dict[str, Any]] = [
        # Fries & Sides
        {
            "id": "french-fries",
            "name": "French Fries (Classic Salted)",
            "aliases": ["fries", "chips", "potato fries", "mcdonalds fries", "salted fries", "finger chips"],
            "category": "Wraps, Burgers & Fast Food",
            "measurementType": "flat",
            "per100g": {"calories": 312, "protein": 3.4, "carbs": 41.4, "fat": 14.7, "sugar_g": 0.3},
            "microsPer100g": {"fiber": 3.8, "sodium": 385, "iron": 0.8, "calcium": 18, "potassium": 579, "vitaminC": 4.7},
            "standardServingLabel": "1 Medium Pack (120g)",
            "standardServingGrams": 120,
            "flatGrams": {"small": 85, "medium": 120, "large": 165},
            "servingUnitName": "pack",
            "oilProfile": {"showProminent": True, "defaultLevel": "standard", "baseOilGramsPerServing": 9.0},
        },
        {
            "id": "french-fries-with-ketchup",
            "name": "French Fries with Ketchup Dip",
            "aliases": ["fries with ketchup", "french fries dip", "fries tomato sauce", "fries"],
            "category": "Wraps, Burgers & Fast Food",
            "measurementType": "flat",
            "per100g": {"calories": 288, "protein": 3.1, "carbs": 39.2, "fat": 13.0, "sugar_g": 2.9},
            "microsPer100g": {"fiber": 3.4, "sodium": 475, "iron": 0.8, "calcium": 18, "potassium": 540, "vitaminC": 5.2},
            "standardServingLabel": "1 Medium + Dip (135g)",
            "standardServingGrams": 135,
            "flatGrams": {"small": 95, "medium": 135, "large": 185},
            "servingUnitName": "pack",
            "oilProfile": {"showProminent": True, "defaultLevel": "standard", "baseOilGramsPerServing": 9.0},
        },
        {
            "id": "peri-peri-fries",
            "name": "Peri-Peri French Fries",
            "aliases": ["peri peri fries", "masala fries", "spicy french fries", "fries"],
            "category": "Wraps, Burgers & Fast Food",
            "measurementType": "flat",
            "per100g": {"calories": 324, "protein": 3.5, "carbs": 42.6, "fat": 15.4, "sugar_g": 0.8},
            "microsPer100g": {"fiber": 4.0, "sodium": 620, "iron": 1.1, "calcium": 20, "potassium": 590, "vitaminC": 5.0},
            "standardServingLabel": "1 Medium Pack (120g)",
            "standardServingGrams": 120,
            "flatGrams": {"small": 85, "medium": 120, "large": 165},
            "servingUnitName": "pack",
            "oilProfile": {"showProminent": True, "defaultLevel": "standard", "baseOilGramsPerServing": 9.5},
        },
        {
            "id": "sweet-potato-fries",
            "name": "Baked Sweet Potato Fries",
            "aliases": ["sweet potato fries", "baked fries", "shakarkand fries"],
            "category": "Wraps, Burgers & Fast Food",
            "measurementType": "flat",
            "per100g": {"calories": 195, "protein": 2.4, "carbs": 31.8, "fat": 6.6, "sugar_g": 6.4},
            "microsPer100g": {"fiber": 4.2, "sodium": 290, "iron": 0.9, "calcium": 36, "potassium": 440, "vitaminA": 680, "vitaminC": 12.0},
            "standardServingLabel": "1 Medium Portion (120g)",
            "standardServingGrams": 120,
            "flatGrams": {"small": 85, "medium": 120, "large": 165},
            "servingUnitName": "portion",
            "oilProfile": {"showProminent": True, "defaultLevel": "low", "baseOilGramsPerServing": 4.0},
        },
        # Wraps & Rolls
        {
            "id": "paneer-wrap",
            "name": "Paneer Wrap",
            "aliases": ["paneer wrap", "cottage cheese wrap", "paneer roll", "tortilla wrap", "cafe paneer wrap"],
            "category": "Wraps, Burgers & Fast Food",
            "measurementType": "countable",
            "per100g": {"calories": 228, "protein": 9.6, "carbs": 24.8, "fat": 9.8, "sugar_g": 2.6},
            "microsPer100g": {"fiber": 2.6, "sodium": 470, "iron": 1.4, "calcium": 165, "potassium": 195, "vitaminA": 48, "vitaminC": 4.5},
            "standardServingLabel": "1 Standard Wrap (220g)",
            "standardServingGrams": 220,
            "pieceGrams": 220,
            "pieceLabel": "Wrap",
            "servingUnitName": "wrap",
            "oilProfile": {"showProminent": True, "defaultLevel": "standard", "baseOilGramsPerServing": 6.0},
        },
        {
            "id": "grilled-paneer-tikka-wrap",
            "name": "Grilled Paneer Tikka Wrap",
            "aliases": ["grilled paneer wrap", "paneer tikka wrap", "paneer kathi wrap"],
            "category": "Wraps, Burgers & Fast Food",
            "measurementType": "countable",
            "per100g": {"calories": 212, "protein": 10.4, "carbs": 23.2, "fat": 8.4, "sugar_g": 2.2},
            "microsPer100g": {"fiber": 2.8, "sodium": 450, "iron": 1.5, "calcium": 175, "potassium": 210, "vitaminA": 55, "vitaminC": 6.0},
            "standardServingLabel": "1 Grilled Wrap (210g)",
            "standardServingGrams": 210,
            "pieceGrams": 210,
            "pieceLabel": "Wrap",
            "servingUnitName": "wrap",
            "oilProfile": {"showProminent": True, "defaultLevel": "low", "baseOilGramsPerServing": 4.0},
        },
        {
            "id": "grilled-chicken-wrap",
            "name": "Grilled Chicken Wrap",
            "aliases": ["chicken wrap", "grilled chicken wrap", "chicken shawarma wrap", "chicken roll"],
            "category": "Wraps, Burgers & Fast Food",
            "measurementType": "countable",
            "per100g": {"calories": 198, "protein": 13.8, "carbs": 21.4, "fat": 6.2, "sugar_g": 1.9},
            "microsPer100g": {"fiber": 2.2, "sodium": 490, "iron": 1.3, "calcium": 48, "potassium": 240, "vitaminC": 4.0, "vitaminB12": 0.4},
            "standardServingLabel": "1 Standard Wrap (220g)",
            "standardServingGrams": 220,
            "pieceGrams": 220,
            "pieceLabel": "Wrap",
            "servingUnitName": "wrap",
            "oilProfile": {"showProminent": True, "defaultLevel": "standard", "baseOilGramsPerServing": 4.5},
        },
        {
            "id": "veggie-hummus-wrap",
            "name": "Veggie & Hummus Wrap",
            "aliases": ["veg wrap", "veggie wrap", "falafel hummus wrap", "mediterranean wrap"],
            "category": "Wraps, Burgers & Fast Food",
            "measurementType": "countable",
            "per100g": {"calories": 176, "protein": 6.1, "carbs": 25.5, "fat": 5.4, "sugar_g": 2.4},
            "microsPer100g": {"fiber": 4.4, "sodium": 395, "iron": 1.8, "calcium": 56, "potassium": 265, "vitaminA": 85, "vitaminC": 11.0},
            "standardServingLabel": "1 Standard Wrap (210g)",
            "standardServingGrams": 210,
            "pieceGrams": 210,
            "pieceLabel": "Wrap",
            "servingUnitName": "wrap",
            "oilProfile": {"showProminent": True, "defaultLevel": "low", "baseOilGramsPerServing": 3.5},
        },
        {
            "id": "egg-cheese-wrap",
            "name": "Scrambled Egg & Cheese Breakfast Wrap",
            "aliases": ["egg wrap", "breakfast wrap", "omelette wrap"],
            "category": "Wraps, Burgers & Fast Food",
            "measurementType": "countable",
            "per100g": {"calories": 224, "protein": 11.2, "carbs": 20.6, "fat": 10.6, "sugar_g": 1.5},
            "microsPer100g": {"fiber": 1.6, "sodium": 465, "iron": 1.5, "calcium": 115, "potassium": 155, "vitaminD": 28, "vitaminB12": 0.7},
            "standardServingLabel": "1 Breakfast Wrap (190g)",
            "standardServingGrams": 190,
            "pieceGrams": 190,
            "pieceLabel": "Wrap",
            "servingUnitName": "wrap",
            "oilProfile": {"showProminent": True, "defaultLevel": "standard", "baseOilGramsPerServing": 5.0},
        },
        # Burgers, Sandwiches & Pizza
        {
            "id": "veg-cheese-burger",
            "name": "Classic Veg Cheese Burger",
            "aliases": ["veg burger", "aloo tikki burger", "veggie cheeseburger", "burger"],
            "category": "Wraps, Burgers & Fast Food",
            "measurementType": "countable",
            "per100g": {"calories": 254, "protein": 7.6, "carbs": 31.2, "fat": 10.9, "sugar_g": 4.2},
            "microsPer100g": {"fiber": 2.4, "sodium": 540, "iron": 1.6, "calcium": 105, "potassium": 215},
            "standardServingLabel": "1 Burger (185g)",
            "standardServingGrams": 185,
            "pieceGrams": 185,
            "pieceLabel": "Burger",
            "servingUnitName": "burger",
            "oilProfile": {"showProminent": True, "defaultLevel": "standard", "baseOilGramsPerServing": 6.5},
        },
        {
            "id": "crispy-chicken-burger",
            "name": "Crispy Chicken Burger",
            "aliases": ["chicken burger", "zinger burger", "fried chicken burger", "burger"],
            "category": "Wraps, Burgers & Fast Food",
            "measurementType": "countable",
            "per100g": {"calories": 268, "protein": 13.4, "carbs": 26.8, "fat": 11.8, "sugar_g": 3.5},
            "microsPer100g": {"fiber": 1.6, "sodium": 610, "iron": 1.4, "calcium": 65, "potassium": 230, "vitaminB12": 0.4},
            "standardServingLabel": "1 Burger (200g)",
            "standardServingGrams": 200,
            "pieceGrams": 200,
            "pieceLabel": "Burger",
            "servingUnitName": "burger",
            "oilProfile": {"showProminent": True, "defaultLevel": "standard", "baseOilGramsPerServing": 8.0},
        },
        {
            "id": "grilled-chicken-club-sandwich",
            "name": "Grilled Chicken Club Sandwich",
            "aliases": ["club sandwich", "chicken sandwich", "grilled sandwich"],
            "category": "Wraps, Burgers & Fast Food",
            "measurementType": "countable",
            "per100g": {"calories": 218, "protein": 12.6, "carbs": 23.4, "fat": 8.1, "sugar_g": 2.8},
            "microsPer100g": {"fiber": 2.2, "sodium": 510, "iron": 1.5, "calcium": 75, "potassium": 230, "vitaminB12": 0.35},
            "standardServingLabel": "1 Sandwich · 2 Halves (210g)",
            "standardServingGrams": 210,
            "pieceGrams": 210,
            "pieceLabel": "Sandwich",
            "servingUnitName": "sandwich",
            "oilProfile": {"showProminent": True, "defaultLevel": "standard", "baseOilGramsPerServing": 4.5},
        },
        {
            "id": "grilled-cheese-corn-sandwich",
            "name": "Grilled Cheese & Corn Sandwich",
            "aliases": ["cheese sandwich", "corn cheese toastie", "veg grilled sandwich"],
            "category": "Wraps, Burgers & Fast Food",
            "measurementType": "countable",
            "per100g": {"calories": 248, "protein": 8.4, "carbs": 27.6, "fat": 11.5, "sugar_g": 3.1},
            "microsPer100g": {"fiber": 2.1, "sodium": 520, "iron": 1.2, "calcium": 155, "potassium": 165},
            "standardServingLabel": "1 Sandwich (160g)",
            "standardServingGrams": 160,
            "pieceGrams": 160,
            "pieceLabel": "Sandwich",
            "servingUnitName": "sandwich",
            "oilProfile": {"showProminent": True, "defaultLevel": "standard", "baseOilGramsPerServing": 5.5},
        },
        {
            "id": "margherita-pizza-slice",
            "name": "Margherita Pizza (Thin Crust)",
            "aliases": ["pizza", "cheese pizza", "margherita pizza", "pizza slice"],
            "category": "Wraps, Burgers & Fast Food",
            "measurementType": "countable",
            "per100g": {"calories": 258, "protein": 10.6, "carbs": 31.5, "fat": 9.8, "sugar_g": 3.2},
            "microsPer100g": {"fiber": 2.0, "sodium": 560, "iron": 1.6, "calcium": 185, "potassium": 180},
            "standardServingLabel": "1 Regular Slice (105g)",
            "standardServingGrams": 105,
            "pieceGrams": 105,
            "pieceLabel": "Slice",
            "servingUnitName": "slice",
            "oilProfile": {"showProminent": True, "defaultLevel": "standard", "baseOilGramsPerServing": 3.0},
        },
        {
            "id": "garlic-bread-slices",
            "name": "Toasted Garlic Bread",
            "aliases": ["garlic bread", "garlic toast", "cheese garlic bread"],
            "category": "Wraps, Burgers & Fast Food",
            "measurementType": "countable",
            "per100g": {"calories": 342, "protein": 8.4, "carbs": 44.5, "fat": 14.2, "sugar_g": 2.8},
            "microsPer100g": {"fiber": 2.2, "sodium": 530, "iron": 1.9, "calcium": 48, "potassium": 115},
            "standardServingLabel": "1 Piece (45g)",
            "standardServingGrams": 45,
            "pieceGrams": 45,
            "pieceLabel": "Slice",
            "servingUnitName": "slice",
            "oilProfile": {"showProminent": True, "defaultLevel": "standard", "baseOilGramsPerServing": 4.5},
        },
        # Sauces, Dips & Chutneys
        {
            "id": "tomato-ketchup",
            "name": "Tomato Ketchup / Dip",
            "aliases": ["ketchup", "tomato sauce", "sauce", "dip", "fries dip"],
            "category": "Ingredients & Spices",
            "measurementType": "bowl_liquid",
            "per100g": {"calories": 112, "protein": 1.2, "carbs": 25.8, "fat": 0.2, "sugar_g": 22.8},
            "microsPer100g": {"fiber": 0.3, "sodium": 907, "iron": 0.4, "calcium": 14, "potassium": 280, "vitaminC": 4.0},
            "standardServingLabel": "1 Tbsp (15g)",
            "standardServingGrams": 15,
            "bowlGrams": {"katori": 100, "largeBowl": 180, "tbsp": 15},
            "servingUnitName": "tablespoon",
            "oilProfile": {"showProminent": False, "defaultLevel": "none", "baseOilGramsPerServing": 0},
        },
        {
            "id": "sweet-tamarind-chutney",
            "name": "Sweet Tamarind Chutney (Imli)",
            "aliases": ["imli chutney", "meethi chutney", "tamarind sauce", "chaat chutney", "chutney"],
            "category": "Ingredients & Spices",
            "measurementType": "bowl_liquid",
            "per100g": {"calories": 168, "protein": 0.9, "carbs": 41.2, "fat": 0.2, "sugar_g": 36.0},
            "microsPer100g": {"fiber": 1.8, "sodium": 420, "iron": 1.1, "calcium": 28, "potassium": 210},
            "standardServingLabel": "1 Tbsp (15g)",
            "standardServingGrams": 15,
            "bowlGrams": {"katori": 100, "largeBowl": 180, "tbsp": 15},
            "servingUnitName": "tablespoon",
            "oilProfile": {"showProminent": False, "defaultLevel": "none", "baseOilGramsPerServing": 0},
        },
        # Pasta, Bowls & Salads
        {
            "id": "penne-arrabbiata-pasta",
            "name": "Penne Arrabbiata (Red Sauce Pasta)",
            "aliases": ["pasta", "red sauce pasta", "arrabbiata pasta", "penne pasta"],
            "category": "Wraps, Burgers & Fast Food",
            "measurementType": "bowl_liquid",
            "per100g": {"calories": 148, "protein": 4.6, "carbs": 23.8, "fat": 3.8, "sugar_g": 3.4},
            "microsPer100g": {"fiber": 2.5, "sodium": 380, "iron": 1.1, "calcium": 28, "potassium": 245, "vitaminC": 7.5},
            "standardServingLabel": "1 Large Bowl · 250g",
            "standardServingGrams": 250,
            "bowlGrams": {"katori": 150, "largeBowl": 250, "tbsp": 15},
            "servingUnitName": "bowl",
            "oilProfile": {"showProminent": True, "defaultLevel": "standard", "baseOilGramsPerServing": 5.0},
        },
        {
            "id": "creamy-alfredo-chicken-pasta",
            "name": "Creamy Alfredo Chicken Pasta",
            "aliases": ["white sauce pasta", "alfredo pasta", "chicken pasta"],
            "category": "Wraps, Burgers & Fast Food",
            "measurementType": "bowl_liquid",
            "per100g": {"calories": 186, "protein": 9.8, "carbs": 18.2, "fat": 8.1, "sugar_g": 2.1},
            "microsPer100g": {"fiber": 1.4, "sodium": 410, "iron": 0.9, "calcium": 95, "potassium": 190, "vitaminB12": 0.35},
            "standardServingLabel": "1 Large Bowl · 250g",
            "standardServingGrams": 250,
            "bowlGrams": {"katori": 150, "largeBowl": 250, "tbsp": 15},
            "servingUnitName": "bowl",
            "oilProfile": {"showProminent": True, "defaultLevel": "standard", "baseOilGramsPerServing": 6.5},
        },
        {
            "id": "quinoa-chickpea-power-bowl",
            "name": "Quinoa & Chickpea Power Bowl",
            "aliases": ["quinoa bowl", "buddha bowl", "protein bowl", "salad bowl"],
            "category": "Breakfast & Snacks",
            "measurementType": "bowl_liquid",
            "per100g": {"calories": 142, "protein": 5.6, "carbs": 20.4, "fat": 4.2, "sugar_g": 1.8},
            "microsPer100g": {"fiber": 4.1, "sodium": 230, "iron": 1.9, "calcium": 44, "potassium": 295, "vitaminC": 9.0},
            "standardServingLabel": "1 Large Bowl · 280g",
            "standardServingGrams": 280,
            "bowlGrams": {"katori": 160, "largeBowl": 280, "tbsp": 15},
            "servingUnitName": "bowl",
            "oilProfile": {"showProminent": True, "defaultLevel": "low", "baseOilGramsPerServing": 4.0},
        },
        {
            "id": "burrito-rice-bean-bowl",
            "name": "Mexican Burrito Rice & Bean Bowl",
            "aliases": ["burrito bowl", "rice bowl", "mexican bowl", "rajma bowl"],
            "category": "Rice & Grains",
            "measurementType": "bowl_liquid",
            "per100g": {"calories": 154, "protein": 6.2, "carbs": 22.8, "fat": 4.1, "sugar_g": 1.6},
            "microsPer100g": {"fiber": 3.9, "sodium": 340, "iron": 1.7, "calcium": 58, "potassium": 280, "vitaminC": 8.0},
            "standardServingLabel": "1 Large Bowl · 300g",
            "standardServingGrams": 300,
            "bowlGrams": {"katori": 165, "largeBowl": 300, "tbsp": 15},
            "servingUnitName": "bowl",
            "oilProfile": {"showProminent": True, "defaultLevel": "standard", "baseOilGramsPerServing": 4.5},
        },
        {
            "id": "grilled-chicken-caesar-salad",
            "name": "Grilled Chicken Caesar Salad",
            "aliases": ["caesar salad", "chicken salad", "protein salad", "salad"],
            "category": "Fruits & Vegetables",
            "measurementType": "bowl_liquid",
            "per100g": {"calories": 134, "protein": 11.4, "carbs": 5.6, "fat": 7.4, "sugar_g": 1.2},
            "microsPer100g": {"fiber": 1.8, "sodium": 360, "iron": 1.0, "calcium": 78, "potassium": 265, "vitaminA": 115, "vitaminC": 10.0},
            "standardServingLabel": "1 Large Bowl · 240g",
            "standardServingGrams": 240,
            "bowlGrams": {"katori": 140, "largeBowl": 240, "tbsp": 15},
            "servingUnitName": "bowl",
            "oilProfile": {"showProminent": True, "defaultLevel": "standard", "baseOilGramsPerServing": 6.0},
        },
        {
            "id": "greek-feta-cucumber-salad",
            "name": "Greek Feta & Cucumber Salad",
            "aliases": ["greek salad", "feta salad", "cucumber tomato salad", "fresh salad"],
            "category": "Fruits & Vegetables",
            "measurementType": "bowl_liquid",
            "per100g": {"calories": 88, "protein": 3.4, "carbs": 4.8, "fat": 6.2, "sugar_g": 2.1},
            "microsPer100g": {"fiber": 1.6, "sodium": 295, "iron": 0.6, "calcium": 108, "potassium": 215, "vitaminA": 95, "vitaminC": 14.0},
            "standardServingLabel": "1 Large Bowl · 220g",
            "standardServingGrams": 220,
            "bowlGrams": {"katori": 130, "largeBowl": 220, "tbsp": 15},
            "servingUnitName": "bowl",
            "oilProfile": {"showProminent": True, "defaultLevel": "low", "baseOilGramsPerServing": 4.0},
        },
        # Everyday Breakfast, Pastries, Snacks & Cafe Beverages
        {
            "id": "avocado-egg-toast",
            "name": "Avocado & Boiled Egg Sourdough Toast",
            "aliases": ["avocado toast", "egg toast", "sourdough toast", "breakfast toast"],
            "category": "Breakfast & Snacks",
            "measurementType": "countable",
            "per100g": {"calories": 216, "protein": 8.9, "carbs": 19.8, "fat": 11.4, "sugar_g": 1.5},
            "microsPer100g": {"fiber": 4.1, "sodium": 310, "iron": 1.6, "calcium": 42, "potassium": 310, "vitaminD": 22},
            "standardServingLabel": "1 Slice (135g)",
            "standardServingGrams": 135,
            "pieceGrams": 135,
            "pieceLabel": "Toast",
            "servingUnitName": "toast",
            "oilProfile": {"showProminent": False, "defaultLevel": "none", "baseOilGramsPerServing": 0},
        },
        {
            "id": "peanut-butter-banana-toast",
            "name": "Peanut Butter & Banana Whole-Wheat Toast",
            "aliases": ["peanut butter toast", "pb banana toast", "breakfast toast"],
            "category": "Breakfast & Snacks",
            "measurementType": "countable",
            "per100g": {"calories": 244, "protein": 8.2, "carbs": 31.6, "fat": 9.8, "sugar_g": 8.2},
            "microsPer100g": {"fiber": 4.4, "sodium": 220, "iron": 1.5, "calcium": 36, "potassium": 325},
            "standardServingLabel": "1 Slice (115g)",
            "standardServingGrams": 115,
            "pieceGrams": 115,
            "pieceLabel": "Toast",
            "servingUnitName": "toast",
            "oilProfile": {"showProminent": False, "defaultLevel": "none", "baseOilGramsPerServing": 0},
        },
        {
            "id": "overnight-oats-chia-bowl",
            "name": "Overnight Oats & Chia Berry Bowl",
            "aliases": ["overnight oats", "oats bowl", "chia oats", "oatmeal"],
            "category": "Breakfast & Snacks",
            "measurementType": "bowl_liquid",
            "per100g": {"calories": 132, "protein": 4.8, "carbs": 19.6, "fat": 3.9, "sugar_g": 5.4},
            "microsPer100g": {"fiber": 3.8, "sodium": 55, "iron": 1.4, "calcium": 118, "potassium": 195},
            "standardServingLabel": "1 Large Bowl · 240g",
            "standardServingGrams": 240,
            "bowlGrams": {"katori": 150, "largeBowl": 240, "tbsp": 15},
            "servingUnitName": "bowl",
            "oilProfile": {"showProminent": False, "defaultLevel": "none", "baseOilGramsPerServing": 0},
        },
        {
            "id": "chocolate-truffle-pastry",
            "name": "Chocolate Truffle Pastry",
            "aliases": ["pastry", "chocolate cake", "cake slice", "bakery pastry", "dessert"],
            "category": "Sweets & Desserts",
            "measurementType": "countable",
            "per100g": {"calories": 388, "protein": 4.8, "carbs": 48.2, "fat": 19.6, "sugar_g": 28.5},
            "microsPer100g": {"fiber": 2.4, "sodium": 220, "iron": 2.1, "calcium": 54, "potassium": 180},
            "standardServingLabel": "1 Slice (95g)",
            "standardServingGrams": 95,
            "pieceGrams": 95,
            "pieceLabel": "Pastry",
            "servingUnitName": "pastry",
            "oilProfile": {"showProminent": False, "defaultLevel": "none", "baseOilGramsPerServing": 0},
        },
        {
            "id": "butter-croissant",
            "name": "Butter Croissant",
            "aliases": ["croissant", "bakery croissant", "pastry", "french croissant"],
            "category": "Sweets & Desserts",
            "measurementType": "countable",
            "per100g": {"calories": 406, "protein": 8.2, "carbs": 45.8, "fat": 21.0, "sugar_g": 11.2},
            "microsPer100g": {"fiber": 2.6, "sodium": 467, "iron": 2.0, "calcium": 37, "potassium": 118},
            "standardServingLabel": "1 Croissant (65g)",
            "standardServingGrams": 65,
            "pieceGrams": 65,
            "pieceLabel": "Croissant",
            "servingUnitName": "croissant",
            "oilProfile": {"showProminent": False, "defaultLevel": "none", "baseOilGramsPerServing": 0},
        },
        {
            "id": "glazed-donut",
            "name": "Classic Glazed Donut",
            "aliases": ["donut", "doughnut", "glazed donut", "sweet snack"],
            "category": "Sweets & Desserts",
            "measurementType": "countable",
            "per100g": {"calories": 421, "protein": 4.9, "carbs": 51.0, "fat": 22.8, "sugar_g": 23.0},
            "microsPer100g": {"fiber": 1.6, "sodium": 350, "iron": 1.4, "calcium": 42, "potassium": 105},
            "standardServingLabel": "1 Donut (60g)",
            "standardServingGrams": 60,
            "pieceGrams": 60,
            "pieceLabel": "Donut",
            "servingUnitName": "donut",
            "oilProfile": {"showProminent": False, "defaultLevel": "none", "baseOilGramsPerServing": 0},
        },
        {
            "id": "dark-chocolate-70",
            "name": "Dark Chocolate (70% Cocoa)",
            "aliases": ["dark chocolate", "chocolate", "70% cocoa", "sweet snack"],
            "category": "Sweets & Desserts",
            "measurementType": "countable",
            "per100g": {"calories": 598, "protein": 7.8, "carbs": 45.9, "fat": 42.6, "sugar_g": 24.0},
            "microsPer100g": {"fiber": 10.9, "sodium": 20, "iron": 11.9, "calcium": 73, "potassium": 715},
            "standardServingLabel": "2 Squares (20g)",
            "standardServingGrams": 20,
            "pieceGrams": 10,
            "pieceLabel": "Square",
            "servingUnitName": "square",
            "oilProfile": {"showProminent": False, "defaultLevel": "none", "baseOilGramsPerServing": 0},
        },
        {
            "id": "whey-protein-shake",
            "name": "Whey Protein Shake (1 Scoop in Water)",
            "aliases": ["protein shake", "whey protein", "whey isolate", "post workout shake"],
            "category": "Dairy & Protein",
            "measurementType": "countable",
            "per100g": {"calories": 42, "protein": 8.4, "carbs": 1.1, "fat": 0.5, "sugar_g": 0.6},
            "microsPer100g": {"fiber": 0.2, "sodium": 65, "iron": 0.2, "calcium": 55, "potassium": 75, "vitaminB12": 0.5},
            "standardServingLabel": "1 Shaker · 300ml (300g)",
            "standardServingGrams": 300,
            "pieceGrams": 300,
            "pieceLabel": "Shaker",
            "servingUnitName": "shaker",
            "oilProfile": {"showProminent": False, "defaultLevel": "none", "baseOilGramsPerServing": 0},
        },
        {
            "id": "classic-cola-soda",
            "name": "Cola / Aerated Soft Drink",
            "aliases": ["cola", "coke", "pepsi", "soda", "soft drink", "cold drink"],
            "category": "Beverages",
            "measurementType": "countable",
            "per100g": {"calories": 42, "protein": 0.0, "carbs": 10.6, "fat": 0.0, "sugar_g": 10.6},
            "microsPer100g": {"fiber": 0.0, "sodium": 10, "iron": 0.0, "calcium": 2, "potassium": 2},
            "standardServingLabel": "1 Can · 330ml (330g)",
            "standardServingGrams": 330,
            "pieceGrams": 330,
            "pieceLabel": "Can",
            "servingUnitName": "can",
            "oilProfile": {"showProminent": False, "defaultLevel": "none", "baseOilGramsPerServing": 0},
        },
        {
            "id": "lemon-lime-soda",
            "name": "Lemon-Lime Aerated Soda",
            "aliases": ["sprite", "7up", "limca", "lemon soda", "soda", "cold drink"],
            "category": "Beverages",
            "measurementType": "countable",
            "per100g": {"calories": 44, "protein": 0.0, "carbs": 11.2, "fat": 0.0, "sugar_g": 11.2},
            "microsPer100g": {"fiber": 0.0, "sodium": 14, "iron": 0.0, "calcium": 2, "potassium": 1},
            "standardServingLabel": "1 Can · 330ml (330g)",
            "standardServingGrams": 330,
            "pieceGrams": 330,
            "pieceLabel": "Can",
            "servingUnitName": "can",
            "oilProfile": {"showProminent": False, "defaultLevel": "none", "baseOilGramsPerServing": 0},
        },
        {
            "id": "iced-americano",
            "name": "Iced Americano (Unsweetened Black Coffee)",
            "aliases": ["americano", "black coffee", "iced coffee", "cold brew"],
            "category": "Beverages",
            "measurementType": "countable",
            "per100g": {"calories": 4, "protein": 0.1, "carbs": 0.5, "fat": 0.0, "sugar_g": 0.0},
            "microsPer100g": {"fiber": 0.0, "sodium": 5, "iron": 0.0, "calcium": 2, "potassium": 48},
            "standardServingLabel": "1 Tall Cup · 300ml (300g)",
            "standardServingGrams": 300,
            "pieceGrams": 300,
            "pieceLabel": "Cup",
            "servingUnitName": "cup",
            "oilProfile": {"showProminent": False, "defaultLevel": "none", "baseOilGramsPerServing": 0},
        },
        {
            "id": "cappuccino-unsweetened",
            "name": "Cappuccino (Whole Milk, No Sugar)",
            "aliases": ["cappuccino", "coffee", "espresso milk", "cafe coffee"],
            "category": "Beverages",
            "measurementType": "countable",
            "per100g": {"calories": 44, "protein": 2.3, "carbs": 3.5, "fat": 2.3, "sugar_g": 3.4},
            "microsPer100g": {"fiber": 0.0, "sodium": 32, "iron": 0.1, "calcium": 82, "potassium": 115, "vitaminB12": 0.3},
            "standardServingLabel": "1 Cup · 220ml (220g)",
            "standardServingGrams": 220,
            "pieceGrams": 220,
            "pieceLabel": "Cup",
            "servingUnitName": "cup",
            "oilProfile": {"showProminent": False, "defaultLevel": "none", "baseOilGramsPerServing": 0},
        },
        {
            "id": "cafe-latte",
            "name": "Cafe Latte (Whole Milk)",
            "aliases": ["latte", "cafe latte", "iced latte", "milk coffee"],
            "category": "Beverages",
            "measurementType": "countable",
            "per100g": {"calories": 52, "protein": 2.8, "carbs": 4.2, "fat": 2.7, "sugar_g": 4.1},
            "microsPer100g": {"fiber": 0.0, "sodium": 38, "iron": 0.1, "calcium": 98, "potassium": 128, "vitaminB12": 0.35},
            "standardServingLabel": "1 Cup · 260ml (260g)",
            "standardServingGrams": 260,
            "pieceGrams": 260,
            "pieceLabel": "Cup",
            "servingUnitName": "cup",
            "oilProfile": {"showProminent": False, "defaultLevel": "none", "baseOilGramsPerServing": 0},
        },
        {
            "id": "plain-drinking-water",
            "name": "Plain Drinking Water",
            "aliases": ["water", "paani", "mineral water", "hydration"],
            "category": "Beverages",
            "measurementType": "countable",
            "per100g": {"calories": 0, "protein": 0.0, "carbs": 0.0, "fat": 0.0, "sugar_g": 0.0},
            "microsPer100g": {"fiber": 0.0, "sodium": 2, "iron": 0.0, "calcium": 2, "potassium": 0},
            "standardServingLabel": "1 Glass · 250ml (250g)",
            "standardServingGrams": 250,
            "pieceGrams": 250,
            "pieceLabel": "Glass",
            "servingUnitName": "glass",
            "oilProfile": {"showProminent": False, "defaultLevel": "none", "baseOilGramsPerServing": 0},
        },
    ]

    for item in raw_items:
        item["source"] = "cafe_fast_food"
        item["sourceReference"] = "Annam Alavu Cafe & Everyday Foods"
    return raw_items


def main() -> None:
    curated = load_curated_indian_foods()
    cafe_fast_food = build_cafe_fast_foods()
    indb = extract_anuvaad_indb()
    ifct = extract_ifct_2017()

    OUT_IFCT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_IFCT_JSON.write_text(
        json.dumps(
            {
                "schemaVersion": "1.0.0",
                "source": "ICMR-NIN Indian Food Composition Tables 2017 (IFCT2017.pdf)",
                "count": len(ifct),
                "foods": ifct,
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )

    # Combine: curated Indian dishes + cafe/fast-food items first, then Anuvaad INDB, then IFCT 2017
    combined = curated + cafe_fast_food + indb + ifct

    # Verify unique IDs
    seen_ids: set[str] = set()
    unique_foods: list[dict[str, Any]] = []
    for item in combined:
        base_id = item["id"]
        uid = base_id
        counter = 2
        while uid in seen_ids:
            uid = f"{base_id}-{counter}"
            counter += 1
        item["id"] = uid
        seen_ids.add(uid)
        unique_foods.append(item)

    payload = {
        "schemaVersion": "1.1.0",
        "generatedAt": "2026-12-07",
        "sources": {
            "curated": len(curated),
            "cafe_fast_food": len(cafe_fast_food),
            "anuvaad_indb": len(indb),
            "ifct_2017": len(ifct),
            "total": len(unique_foods),
        },
        "foods": unique_foods,
    }

    OUT_DATASET_JSON.write_text(
        json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    # Compact JSON for Vite bundle to keep app bundle small & fast
    APP_DATASET_JSON.write_text(
        json.dumps(payload, separators=(",", ":"), ensure_ascii=False), encoding="utf-8"
    )

    print(
        f"Done! Curated={len(curated)}, Cafe/FastFood={len(cafe_fast_food)}, INDB={len(indb)}, IFCT={len(ifct)}, Total={len(unique_foods)}"
    )
    print(f"Wrote {OUT_IFCT_JSON}")
    print(f"Wrote {OUT_DATASET_JSON} ({OUT_DATASET_JSON.stat().st_size / 1024:.1f} KB)")
    print(f"Wrote {APP_DATASET_JSON} ({APP_DATASET_JSON.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
