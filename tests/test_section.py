"""Страница папки (section.html): карточки раздела и выпадающий фильтр. Ожидания считаются из каталога."""
import pytest

from test_site import WIDTHS, assert_no_horizontal_scroll, open_page


def section_ids(page):
    return page.eval_on_selector_all("#list .lab-card", "els => els.map(e => e.dataset.id)")


@pytest.mark.parametrize("width", WIDTHS)
@pytest.mark.parametrize("sid", ["labs", "videos"])
def test_section_page(browser, base_url, sid, width):
    page, errors = open_page(browser, f"{base_url}/section.html?id={sid}", width)
    data = page.evaluate("({sections: SECTIONS, all: [...CATALOG, ...VIDEOS]})")
    sec = next(s for s in data["sections"] if s["id"] == sid)
    mine = [m for m in data["all"] if m["section"] == sid]
    assert page.locator("h1").inner_text() == sec["title"]
    assert sorted(section_ids(page)) == sorted(m["id"] for m in mine)
    assert page.locator("a.back").get_attribute("href") == "index.html"

    # выпадающий фильтр: «все» + значения, которые есть у материалов раздела
    select = page.locator("#f")
    options = select.locator("option").all_text_contents()
    assert options[0] in ("Все темы", "Все задания")
    if sec["filter"] == "taskNo":
        nums = sorted({m["taskNo"] for m in mine if m["taskNo"]})
        assert options[1:] == [f"Задание {n}" for n in nums]
        pick = str(nums[0])
        expected = [m["id"] for m in mine if str(m["taskNo"]) == pick]
    else:
        topics = page.evaluate("TOPICS")
        used = [t["title"] for t in topics if any(t["id"] in m["topics"] for m in mine)]
        assert options[1:] == used
        pick_id = next(t["id"] for t in topics if any(t["id"] in m["topics"] for m in mine))
        pick = pick_id
        expected = [m["id"] for m in mine if pick_id in m["topics"]]
    select.select_option(pick)
    assert sorted(section_ids(page)) == sorted(expected)
    assert f"f={pick}" in page.url, "Выбор фильтра должен попадать в адрес"
    # открыли ссылку с готовым фильтром — он применён
    page2, errors2 = open_page(browser, f"{base_url}/section.html?id={sid}&f={pick}", width)
    assert page2.locator("#f").input_value() == pick
    assert sorted(section_ids(page2)) == sorted(expected)
    assert not errors2, "\n".join(errors2)
    page2.close()
    select.select_option("")
    assert sorted(section_ids(page)) == sorted(m["id"] for m in mine)
    assert_no_horizontal_scroll(page)
    assert not errors, "\n".join(errors)
    page.close()


def test_videos_filter_is_by_task_number_only(browser, base_url):
    page, _ = open_page(browser, f"{base_url}/section.html?id=videos", 375)
    assert page.locator("#flabel").inner_text() == "Задание"
    page.close()
    page, _ = open_page(browser, f"{base_url}/section.html?id=labs", 375)
    assert page.locator("#flabel").inner_text() == "Тема"
    page.close()


def test_unknown_section_and_bad_filter(browser, base_url):
    page, errors = open_page(browser, f"{base_url}/section.html?id=nope", 375)
    assert page.locator("h1").inner_text() == "Раздел не найден"
    page.close()
    # неизвестное значение фильтра в адресе игнорируется: показаны все материалы
    page, errors2 = open_page(browser, f"{base_url}/section.html?id=videos&f=999", 375)
    assert page.locator("#f").input_value() == ""
    assert len(section_ids(page)) == page.evaluate("VIDEOS.length")
    assert not errors and not errors2
    page.close()
