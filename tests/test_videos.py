"""Страница видеоразбора (video.html) и ссылки ролик ↔ тренажёр."""
import re

import pytest

from test_site import ROOT, WIDTHS, assert_no_horizontal_scroll, open_page

VIDEO_IDS = re.findall(r'id:\s*"(video-[^"]+)"', (ROOT / "videos.js").read_text(encoding="utf-8"))


@pytest.mark.parametrize("width", WIDTHS)
@pytest.mark.parametrize("vid", VIDEO_IDS)
def test_video_page(browser, base_url, vid, width):
    page, errors = open_page(browser, f"{base_url}/video.html?id={vid}", width)
    assert page.locator("h1").inner_text() != "Разбор не найден"
    assert page.locator(".card h2").all_text_contents()[:3] == ["Условие", "Ответ", "Видеоразбор"]
    # формулы нарисованы KaTeX, а не торчат как $…$
    assert page.locator(".katex").count() > 0, "KaTeX не отрисовал формулы"
    assert "$" not in page.locator("main").inner_text(), "В тексте остались необработанные $…$"
    # ответ скрыт, пока ученик не нажал кнопку
    answer = page.locator("details.answer")
    assert not answer.evaluate("d => d.open")
    page.locator("details.answer summary").click()
    assert answer.evaluate("d => d.open")
    assert page.locator("video").get_attribute("src").startswith("videos/")
    assert_no_horizontal_scroll(page)
    assert not errors, "\n".join(errors)
    page.close()


def test_unknown_video_shows_message(browser, base_url):
    page, errors = open_page(browser, f"{base_url}/video.html?id=nope", 375)
    assert page.locator("h1").inner_text() == "Разбор не найден"
    assert not errors, "\n".join(errors)
    page.close()


def test_video001_links_to_task_cl1(browser, base_url):
    page, _ = open_page(browser, f"{base_url}/video.html?id=video-001", 375)
    href = page.locator(".card a.btn").get_attribute("href")
    assert href == "labs/parameters/index.html?t=circle-line&tab=practice&task=b.cl-1"
    page.close()
    # и ссылка действительно открывает задачу cl-1 в тренажёре
    page, errors = open_page(browser, f"{base_url}/{href}", 375)
    assert "единственный корень" in page.locator("body").inner_text()
    assert not errors, "\n".join(errors)
    page.close()


@pytest.mark.parametrize("lab_id,expected", [
    ("parameters", ["video-001"]),
    ("trig-circle", ["video-002"]),
    ("trig-expr", ["video-003", "video-005"]),
    ("graph-shifts", []),
])
def test_lab_links_back_to_videos(browser, base_url, lab_id, expected):
    page, errors = open_page(browser, f"{base_url}/labs/{lab_id}/index.html", 375)
    hrefs = page.eval_on_selector_all(".video-links a", "els => els.map(a => a.getAttribute('href'))")
    assert hrefs == [f"../../video.html?id={i}" for i in expected]
    assert not errors, "\n".join(errors)
    page.close()
