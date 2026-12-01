"""Проверки единого каталога платформы: темы, разделы, тренажёры, видеоразборы.

Файлы topics.js, sections.js, catalog.js, videos.js читаются тем же способом, что и сайтом:
их выполняет браузер, из него забираются данные window.TOPICS / SECTIONS / CATALOG / VIDEOS.
"""
import re
from collections import Counter
from pathlib import Path
from urllib.parse import parse_qs, urlparse

import pytest

ROOT = Path(__file__).resolve().parent.parent
ID_FORMAT = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")


@pytest.fixture(scope="module")
def data(browser):
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    for name in ["topics.js", "sections.js", "catalog.js", "videos.js"]:
        page.add_script_tag(path=str(ROOT / name))
    result = page.evaluate(
        "({topics: window.TOPICS, sections: window.SECTIONS, labs: window.CATALOG, videos: window.VIDEOS})"
    )
    page.close()
    assert not errors, errors
    return result


def dupes(ids):
    return sorted(i for i, n in Counter(ids).items() if n > 1)


def test_lists_not_empty(data):
    for key in ["topics", "sections", "labs", "videos"]:
        assert data[key], f"Список «{key}» пуст или не подключён"


def test_topic_ids_unique_and_valid(data):
    ids = [t["id"] for t in data["topics"]]
    assert not dupes(ids), f"Повторяются id тем: {dupes(ids)}"
    bad = [i for i in ids if not ID_FORMAT.match(i)]
    assert not bad, f"Недопустимые id тем: {bad}"
    assert all(t.get("title") for t in data["topics"]), "У темы нет названия"


def test_section_ids_unique(data):
    ids = [s["id"] for s in data["sections"]]
    assert not dupes(ids), f"Повторяются id разделов: {dupes(ids)}"
    assert all(s.get("title") for s in data["sections"]), "У раздела нет названия"


def test_cards_section_hidden(data):
    # «Карточки» не показывать, пока их нет (решение учителя 2026-11-23)
    assert "cards" not in [s["id"] for s in data["sections"]], "Раздел «Карточки» ещё не готов"


def test_material_ids_unique_across_all_sections(data):
    ids = [m["id"] for m in data["labs"] + data["videos"]]
    assert not dupes(ids), f"Повторяются id материалов: {dupes(ids)}"
    bad = [i for i in ids if not ID_FORMAT.match(i)]
    assert not bad, f"Недопустимые id материалов: {bad}"


def test_material_section_and_topics_exist(data):
    sections = {s["id"] for s in data["sections"]}
    topics = {t["id"] for t in data["topics"]}
    for m in data["labs"] + data["videos"]:
        assert m.get("section") in sections, f"{m['id']}: раздела «{m.get('section')}» нет в sections.js"
        assert m.get("topics"), f"{m['id']}: не указана ни одна тема"
        unknown = [t for t in m["topics"] if t not in topics]
        assert not unknown, f"{m['id']}: темы нет в topics.js: {unknown}"


def test_materials_sit_in_right_section(data):
    assert all(m["section"] == "labs" for m in data["labs"]), "В catalog.js есть не тренажёр"
    assert all(m["section"] == "videos" for m in data["videos"]), "В videos.js есть не видеоразбор"


def test_lab_id_matches_slug(data):
    # id тренажёра постоянный, адрес тоже: связь между ними фиксируем
    for lab in data["labs"]:
        assert lab["id"] == f"lab-{lab['slug']}", f"{lab['id']}: id не совпадает с адресом labs/{lab['slug']}/"


def lab_task_ids(slug):
    """id задач в файлах тренажёра. Строки-комментарии (// …) не считаются: id в примере — не задача."""
    ids = set()
    for p in (ROOT / "labs" / slug).rglob("*.js"):
        code = "\n".join(l for l in p.read_text(encoding="utf-8").splitlines() if not l.lstrip().startswith("//"))
        ids |= set(re.findall(r'"?\bid"?:\s*"([^"]+)"', code))
    return ids


def test_video_fields(data):
    for v in data["videos"]:
        assert v.get("title") and v.get("condition") and v.get("answer"), f"{v['id']}: нет названия, условия или ответа"
        url = urlparse(v.get("video", ""))
        assert url.scheme == "https" and url.netloc == "github.com", f"{v['id']}: нужна HTTPS-ссылка на GitHub"
        prefix = "/dv-grigorev/math-lab/releases/download/"
        assert re.fullmatch(rf"{prefix}[^/]+/{v['id']}\.mp4", url.path), f"{v['id']}: нужна ссылка на MP4 своего разбора в GitHub Releases"
        for field in ("condition", "answer"):
            n = v[field].count("$")
            assert n >= 2 and n % 2 == 0, f"{v['id']}: в поле {field} формулы $…$ не закрыты (знаков $: {n})"
        n = v.get("taskNo")
        assert n is None or (isinstance(n, int) and 1 <= n <= 19), f"{v['id']}: taskNo должен быть 1–19 или null, а не {n!r}"


def test_video_links_to_labs_not_broken(data):
    labs = {l["id"]: l for l in data["labs"]}
    for v in data["videos"]:
        link = v.get("lab")
        if not link:
            continue
        assert link["id"] in labs, f"{v['id']}: связанного тренажёра «{link['id']}» нет в catalog.js"
        if link.get("task"):
            known = lab_task_ids(labs[link["id"]]["slug"])
            assert link["task"] in known, f"{v['id']}: в тренажёре {link['id']} нет задачи «{link['task']}»"
            task = parse_qs(link.get("query", "")).get("task")
            assert task == [f"b.{link['task']}"], f"{v['id']}: query ведёт на задачу {task}, а нужна «b.{link['task']}»"
