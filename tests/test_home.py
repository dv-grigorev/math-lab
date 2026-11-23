"""Главная: две «папки» из sections.js, поиск, возврат кнопкой «Назад». Ожидания берутся из каталога."""
import pytest

from test_site import WIDTHS, assert_no_horizontal_scroll, open_page


def ids(page):
    return page.eval_on_selector_all("#results .lab-card", "els => els.map(e => e.dataset.id)")


@pytest.mark.parametrize("width", WIDTHS)
def test_home_shows_only_folders(browser, base_url, width):
    page, errors = open_page(browser, f"{base_url}/index.html", width)
    sections = page.evaluate("SECTIONS")
    # на главной — только папки (по одной на раздел), без карточек материалов и без кнопок тем
    folders = page.locator("a.folder-card")
    assert folders.all_text_contents().__len__() == len(sections)
    for s in sections:
        f = page.locator(f'a.folder-card[data-section="{s["id"]}"]')
        assert f.get_attribute("href") == f"section.html?id={s['id']}"
        assert s["title"] in f.inner_text()
    assert page.locator(".lab-card").count() == 0, "На главной не должно быть карточек материалов"
    assert page.locator("#topics, button.chip").count() == 0, "Кнопок тем на главной быть не должно"
    # никаких «4 тренажёра»: число материалов на папках не пишем
    assert not any(ch.isdigit() for ch in page.locator("#folders").inner_text()), "На папках не должно быть чисел"
    assert_no_horizontal_scroll(page)
    assert not errors, "\n".join(errors)
    page.close()


def test_home_search_replaces_folders(browser, base_url):
    page, errors = open_page(browser, f"{base_url}/index.html", 375)
    data = page.evaluate("({labs: CATALOG, videos: VIDEOS})")
    number = next(v["taskNo"] for v in data["videos"] if v["taskNo"])
    page.fill("#q", f"задание {number}")
    assert not page.locator("#folders").is_visible()
    assert sorted(ids(page)) == sorted(v["id"] for v in data["videos"] if v["taskNo"] == number)
    # результаты — ссылки: тренажёр → labs/<slug>/, ролик → video.html?id=…
    for v in data["videos"]:
        link = page.locator(f'#results a.lab-card[data-id="{v["id"]}"]')
        if link.count():
            assert link.get_attribute("href") == f"video.html?id={v['id']}"
    page.fill("#q", data["labs"][0]["title"])
    assert data["labs"][0]["id"] in ids(page)
    page.fill("#q", "абракадабра")
    assert ids(page) == [] and page.locator(".empty").count() == 1
    page.fill("#q", "")
    assert page.locator("#folders").is_visible() and page.locator("#results").inner_text() == ""
    assert not errors, "\n".join(errors)
    page.close()


def test_back_from_card_keeps_list_and_search_consistent(browser, base_url):
    """После «Назад» результаты должны соответствовать тому, что в поле поиска."""
    page, errors = open_page(browser, f"{base_url}/index.html", 375)
    page.fill("#q", "задание 13")
    shown = sorted(ids(page))
    assert shown
    page.locator("#results .lab-card").first.click()
    page.wait_for_load_state("networkidle")
    page.go_back()
    page.wait_for_load_state("networkidle")
    if page.input_value("#q"):
        assert sorted(ids(page)) == shown, "После «Назад» в поле поиск, а список показывает другое"
    else:
        assert page.locator("#folders").is_visible()
    assert not errors, "\n".join(errors)
    page.close()
