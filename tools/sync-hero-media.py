"""Sync the public roster's skill data and hero media from an Astraryx Godot checkout."""
import argparse
import csv
import json
import re
from html import escape
from pathlib import Path

from PIL import Image


SITE = Path(__file__).resolve().parents[1]


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def localize(text, sources, english):
    return {"en": english[sources[text]], "pt-BR": text}


def texture(godot, resource, region=None):
    path = godot / resource.removeprefix("res://")
    if path.suffix == ".tres":
        definition = path.read_text(encoding="utf-8-sig")
        atlas = re.search(r'type="Texture2D" path="(res://[^"]+)"', definition)
        rect = re.search(r'\bregion = Rect2\(([^)]+)\)', definition)
        if not atlas or not rect:
            raise ValueError(f"Cannot resolve atlas and region for {path}")
        return texture(godot, atlas[1], [int(float(n)) for n in rect[1].split(",")])
    with Image.open(path) as source:
        image = source.convert("RGBA")
    if region:
        x, y, width, height = region
        image = image.crop((x, y, x + width, y + height))
    return image


def sync(godot):
    data = godot / "data"
    presentation = read_json(data / "ui/hero_presentation.json")
    icon_paths = read_json(data / "ui/skill_icons.json")["icons"]
    roster = read_json(data / "hero_roster.json")["playable_hero_ids"]
    sources = read_json(data / "localization/sources.json")
    english = read_json(data / "localization/en.json")
    with (data / "skills.csv").open(encoding="utf-8-sig", newline="") as handle:
        skills = {row["id"]: row for row in csv.DictReader(handle)}

    catalog_path = SITE / "data/hero-fichas.json"
    catalog = read_json(catalog_path)
    if set(roster) != {hero["id"] for hero in catalog["heroes"]}:
        raise ValueError("Update the portal cards and editorial fields to match the roster.")
    home = SITE / "index.html"
    markup = home.read_text(encoding="utf-8")
    for hero in catalog["heroes"]:
        identifier = hero["id"]
        entry = presentation["heroes"][identifier]
        media = SITE / "assets/heroes-360" / hero["slug"]
        inventory = entry["presentation"]["inventory"]

        atlas = texture(godot, inventory["views_path"])
        width, height = atlas.width // 4, atlas.height // 2
        if atlas.size != (width * 4, height * 2):
            raise ValueError(f"Expected eight views for {identifier}")
        bounds = []
        for index in range(8):
            x, y = index % 4 * width, index // 4 * height
            alpha = atlas.crop((x, y, x + width, y + height)).getchannel("A")
            box = alpha.point(lambda opacity: 255 if opacity > 32 else 0).getbbox()
            if not box:
                raise ValueError(f"Empty angle {index} for {identifier}")
            bounds.append(box)
        hero["cell"] = [width, height]
        hero["turntableBounds"] = [
            min(box[0] for box in bounds), min(box[1] for box in bounds),
            max(box[2] for box in bounds), max(box[3] for box in bounds),
        ]
        atlas.save(media / "vistas.webp", lossless=True, method=6)

        selector = presentation["selector_portrait_folder"] + identifier + ".png"
        texture(godot, selector).save(media / "retrato.webp", lossless=True, method=6)

        live_skills = [row for row in skills.values() if row["hero_id"] == identifier]
        if len(live_skills) != 6:
            raise ValueError(f"Expected six abilities for {identifier}")
        hero["skills"] = []
        for row in sorted(live_skills, key=lambda row: int(row["unlock_level"])):
            skill_id = row["id"]
            hero["skills"].append({
                "cooldown": float(row["cooldown_s"]),
                "description": localize(row["description"], sources, english),
                "id": skill_id,
                "level": int(row["unlock_level"]),
                "name": localize(row["name"], sources, english),
                "type": row["skill_type"],
            })
            icon = texture(godot, icon_paths[skill_id])
            icon.thumbnail((112, 112), Image.Resampling.LANCZOS)
            icon.save(media / "skills" / f"{skill_id}.webp", lossless=True, method=6)

        fallback = "\n".join(
            f"<li><strong>{escape(skill['name']['pt-BR'])}</strong> "
            f"{escape(skill['description']['pt-BR'])}</li>"
            for skill in hero["skills"]
        )
        anchor = f'<details id="heroi-{hero["slug"]}"><summary>{escape(hero["name"])}</summary><ul>'
        before, after = markup.split(anchor, 1)
        markup = before + anchor + fallback + "</ul>" + after.split("</ul>", 1)[1]

    catalog_path.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    home.write_text(markup, encoding="utf-8")
    print(f"{len(roster)} heroes, {sum(len(hero['skills']) for hero in catalog['heroes'])} abilities")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("godot", type=Path, help="Path to the Astraryx Godot project")
    sync(parser.parse_args().godot.resolve())
