"""Главная страница: разделы, общий поиск, фильтр по теме. Ожидания считаются из каталога, а не зашиты числами."""
import pytest

from test_site import WIDTHS, assert_no_horizontal_scroll, open_page


def ids(page):
    return page.eval_on_selector_all(".lab-card", "els => els.map(e => e.dataset.id)")


@pytest.mark.parametrize("width", WIDTHS)
def test_home_sections_search_filter(browser, base_url, width):
    page, errors = open_page(browser, f"{base_url}/index.html", width)
    data = page.evaluate("({labs: CATALOG, videos: VIDEOS, sections: SECTIONS})")
    everything = [m["id"] for m in data["labs"] + data["videos"]]

    # разделы — те, что в sections.js (и в них есть материалы), в том же порядке
    expected_titles = [s["title"] for s in data["sections"]
                       if any(m["section"] == s["id"] for m in data["labs"] + data["videos"])]
    assert page.locator("h2.section-title").all_inner_texts() == expected_titles
    assert sorted(ids(page)) == sorted(everything)

    # все карточки — ссылки: тренажёр → labs/<slug>/, ролик → video.html?id=…
    for m in data["labs"]:
        assert page.locator(f'a.lab-card[data-id="{m["id"]}"]').get_attribute("href") == f"labs/{m['slug']}/index.html"
    for m in data["videos"]:
        assert page.locator(f'a.lab-card[data-id="{m["id"]}"]').get_attribute("href") == f"video.html?id={m['id']}"

    # поиск по номеру задания находит ровно ролики с этим номером
    number = next(v["taskNo"] for v in data["videos"] if v["taskNo"])
    page.fill("#q", f"задание {number}")
    assert sorted(ids(page)) == sorted(v["id"] for v in data["videos"] if v["taskNo"] == number)
    page.fill("#q", "абракадабра")
    assert ids(page) == [] and page.locator(".empty").count() == 1
    page.fill("#q", "")

    # фильтр по теме: все материалы с темой; повторный клик снимает фильтр
    topic = data["videos"][0]["topics"][0]
    with_topic = sorted(m["id"] for m in data["labs"] + data["videos"] if topic in m["topics"])
    page.locator(f'button[data-topic="{topic}"]').click()
    assert sorted(ids(page)) == with_topic
    assert page.locator(f'button[data-topic="{topic}"]').get_attribute("aria-pressed") == "true"
    # фокус остался на кнопке темы (иначе с клавиатуры не нажать повторно)
    assert page.evaluate("document.activeElement.dataset.topic") == topic
    # поиск и тема работают вместе
    page.fill("#q", "абракадабра")
    assert ids(page) == []
    page.fill("#q", "")
    page.locator(f'button[data-topic="{topic}"]').click()
    assert sorted(ids(page)) == sorted(everything)

    # кнопки тем: ровно те темы, где есть материалы
    used = {t for m in data["labs"] + data["videos"] for t in m["topics"]}
    chips = page.eval_on_selector_all("#topics button", "els => els.map(e => e.dataset.topic)")
    assert set(chips) == used

    assert_no_horizontal_scroll(page)
    assert not errors, "\n".join(errors)
    page.close()


def test_back_from_card_keeps_list_and_search_consistent(browser, base_url):
    """После «Назад» список должен соответствовать тому, что в поле поиска."""
    page, errors = open_page(browser, f"{base_url}/index.html", 375)
    page.fill("#q", "задание 13")
    shown = sorted(ids(page))
    assert 0 < len(shown) < page.evaluate("CATALOG.length + VIDEOS.length")
    page.locator(".lab-card").first.click()
    page.wait_for_load_state("networkidle")
    page.go_back()
    page.wait_for_load_state("networkidle")
    q = page.input_value("#q")
    if q:
        assert sorted(ids(page)) == shown, "После «Назад» в поле поиск, а список показывает другое"
    else:
        assert len(ids(page)) == page.evaluate("CATALOG.length + VIDEOS.length")
    assert not errors, "\n".join(errors)
    page.close()
