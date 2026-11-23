"""Главная страница: разделы, общий поиск, фильтр по теме."""
import pytest

from test_site import WIDTHS, assert_no_horizontal_scroll, open_page


def ids(page):
    return page.eval_on_selector_all(".lab-card", "els => els.map(e => e.dataset.id)")


@pytest.mark.parametrize("width", WIDTHS)
def test_home_sections_search_filter(browser, base_url, width):
    page, errors = open_page(browser, f"{base_url}/index.html", width)
    counts = page.evaluate("({labs: CATALOG.length, videos: VIDEOS.length})")

    # два раздела, в каждом столько карточек, сколько в каталоге
    assert page.locator("h2.section-title").all_inner_texts() == ["Тренажёры", "Видеоразборы"]
    assert len(ids(page)) == counts["labs"] + counts["videos"]
    # все карточки — ссылки; ролики ведут на video.html?id=…
    assert page.locator("a.lab-card").count() == counts["labs"] + counts["videos"]
    assert page.locator('a.lab-card[data-id="video-002"]').get_attribute("href") == "video.html?id=video-002"

    # поиск по номеру задания находит ролики 002, 003, 005
    page.fill("#q", "задание 13")
    assert sorted(ids(page)) == ["video-002", "video-003", "video-005"]
    page.fill("#q", "абракадабра")
    assert ids(page) == [] and page.locator(".empty").count() == 1
    page.fill("#q", "")

    # фильтр по теме: тренажёр и ролик с параметром; повторный клик снимает фильтр
    chip = page.locator('button[data-topic="parameters"]')
    chip.click()
    assert sorted(ids(page)) == ["lab-parameters", "video-001"]
    assert page.locator('button[data-topic="parameters"]').get_attribute("aria-pressed") == "true"
    # поиск и тема работают вместе
    page.fill("#q", "задание")
    assert ids(page) == ["video-001"]
    page.fill("#q", "")
    page.locator('button[data-topic="parameters"]').click()
    assert len(ids(page)) == counts["labs"] + counts["videos"]

    # тем без материалов среди кнопок нет
    chips = page.eval_on_selector_all("#topics button", "els => els.map(e => e.dataset.topic)")
    assert "stereometry" not in chips and "trigonometry" in chips

    assert_no_horizontal_scroll(page)
    assert not errors, "\n".join(errors)
    page.close()
