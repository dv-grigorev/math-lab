"""Страница видеоразбора (video.html) и ссылки ролик ↔ тренажёр."""
import re
from urllib.parse import parse_qs, urlparse

import pytest

from test_site import ROOT, WIDTHS, assert_no_horizontal_scroll, open_page

VIDEOS_JS = (ROOT / "videos.js").read_text(encoding="utf-8")
VIDEO_IDS = re.findall(r'id:\s*"(video-[^"]+)"', VIDEOS_JS)


def videos(page):
    return page.evaluate("VIDEOS")


@pytest.mark.parametrize("width", WIDTHS)
@pytest.mark.parametrize("vid", VIDEO_IDS)
def test_video_page(browser, base_url, vid, width):
    page, errors = open_page(browser, f"{base_url}/video.html?id={vid}", width)
    v = next(x for x in videos(page) if x["id"] == vid)
    assert page.locator("h1").inner_text() == v["title"]
    assert page.locator(".card h2").all_text_contents()[:3] == ["Условие", "Ответ", "Видеоразбор"]
    # номер задания и тема показаны один раз, без повтора в названии
    meta = page.locator("#meta").inner_text()
    assert (f"Задание {v['taskNo']}" in meta) == bool(v["taskNo"])
    assert not v["title"].lower().startswith("задание"), "Номер задания уже в подписи под названием"
    # формулы нарисованы KaTeX, без ошибок, и не торчат как $…$
    assert page.locator(".katex").count() > 0, "KaTeX не отрисовал формулы"
    assert page.locator(".katex-error").count() == 0, "В формуле опечатка: KaTeX показал ошибку"
    assert "$" not in page.locator("main").inner_text(), "В тексте остались необработанные $…$"
    # ответ скрыт, пока ученик не нажал кнопку
    answer = page.locator("details.answer")
    assert not answer.evaluate("d => d.open")
    assert page.locator("details.answer summary").inner_text() == "Показать ответ"
    page.locator("details.answer summary").click()
    assert answer.evaluate("d => d.open")
    page.wait_for_function("document.querySelector('details.answer summary').textContent === 'Скрыть ответ'")
    # плеер с кнопками, нужным файлом
    player = page.locator("video")
    assert player.evaluate("v => v.controls"), "У плеера нет кнопок управления"
    assert player.get_attribute("src") == v["video"]
    # у ролика со связанным тренажёром есть кнопка «Потренироваться» на существующую страницу
    if v.get("lab"):
        btn = page.locator(".card a.btn")
        assert btn.count() == 1, "Нет кнопки «Потренироваться»"
        href = btn.get_attribute("href")
        assert (ROOT / urlparse(href).path).is_file(), f"Кнопка ведёт на несуществующий файл: {href}"
    # подпись под плеером — только если она есть в данных
    assert (page.locator(".src-note").count() == 1) == bool(v.get("note"))
    assert_no_horizontal_scroll(page)
    assert not errors, "\n".join(errors)
    page.close()


def test_unknown_video_shows_message(browser, base_url):
    page, errors = open_page(browser, f"{base_url}/video.html?id=nope", 375)
    assert page.locator("h1").inner_text() == "Разбор не найден"
    assert not errors, "\n".join(errors)
    page.close()


def test_video_button_opens_the_exact_task(browser, base_url):
    """Кнопка у каждого ролика с задачей ведёт на эту задачу, и тренажёр её открывает."""
    page, _ = open_page(browser, f"{base_url}/video.html?id=video-001", 375)
    v = next(x for x in videos(page) if x["id"] == "video-001")
    href = page.locator(".card a.btn").get_attribute("href")
    assert href == f"labs/parameters/index.html?{v['lab']['query']}"
    assert parse_qs(urlparse(href).query)["task"] == ["b.cl-1"]
    page.close()
    page, errors = open_page(browser, f"{base_url}/{href}", 375)
    assert "единственный корень" in page.locator("body").inner_text()
    assert not errors, "\n".join(errors)
    page.close()


def test_every_lab_links_back_to_its_videos(browser, base_url):
    """Под заголовком каждого тренажёра — ссылки на его ролики (по данным videos.js)."""
    page, _ = open_page(browser, f"{base_url}/index.html", 375)
    data = page.evaluate("({labs: CATALOG, videos: VIDEOS})")
    page.close()
    for lab in data["labs"]:
        html = (ROOT / "labs" / lab["slug"] / "index.html").read_text(encoding="utf-8")
        assert '<script src="../../videos.js"></script>' in html, f"{lab['slug']}: не подключён videos.js, ролики не получат ссылку"
        expected = [v["id"] for v in data["videos"] if v.get("lab", {}).get("id") == lab["id"]]
        page, errors = open_page(browser, f"{base_url}/labs/{lab['slug']}/index.html", 375)
        hrefs = page.eval_on_selector_all(".video-links a", "els => els.map(a => a.getAttribute('href'))")
        assert hrefs == [f"../../video.html?id={i}" for i in expected], lab["slug"]
        titles = page.locator(".video-links a").all_inner_texts()
        assert all(t.count("Задание") <= 1 for t in titles), f"Повтор «Задание» в ссылке: {titles}"
        assert not errors, "\n".join(errors)
        page.close()
