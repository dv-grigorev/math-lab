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


def test_video_cards_show_condition_not_title(browser, base_url):
    """На карточках роликов — условие задания с нарисованными формулами, а не название."""
    page, errors = open_page(browser, f"{base_url}/section.html?id=videos", 375)
    videos = page.evaluate("VIDEOS")
    for v in videos:
        card = page.locator(f'a.lab-card[data-id="{v["id"]}"]')
        assert card.locator("h3").count() == 0, "На карточке ролика не должно быть названия-заголовка"
        assert card.locator(".katex").count() > 0, f"{v['id']}: формулы условия не нарисованы"
        assert card.locator(".katex-error").count() == 0
        assert "$" not in card.inner_text()
        assert card.locator(".card-cond p").count() == len(v["condition"].split("\n"))
        assert card.get_attribute("title") == v["title"]
    assert_no_horizontal_scroll(page)
    assert not errors, "\n".join(errors)
    page.close()
    # то же в результатах поиска на главной
    page, errors = open_page(browser, f"{base_url}/index.html", 375)
    page.fill("#q", "задание 18")
    assert page.locator('#results a.lab-card[data-id="video-001"] .katex').count() > 0
    assert page.locator("#results").inner_text().count("$") == 0
    assert not errors, "\n".join(errors)
    page.close()


@pytest.mark.parametrize("width", WIDTHS)
def test_long_formula_stays_inside_card(browser, base_url, width):
    page, _ = open_page(browser, f"{base_url}/section.html?id=videos", width)
    out = page.evaluate("""() => [...document.querySelectorAll('a.lab-card')].filter(c => {
        const r = c.getBoundingClientRect();
        return [...c.querySelectorAll('.katex')].some(k => k.getBoundingClientRect().right > r.right + 1 && !['auto', 'scroll'].includes(getComputedStyle(k.closest('p')).overflowX));
    }).map(c => c.dataset.id)""")
    assert out == [], f"Формула вылезает за карточку и не прокручивается: {out}"
    page.close()


@pytest.mark.parametrize("width", WIDTHS)
@pytest.mark.parametrize("url", ["section.html?id=videos", "video.html?id=video-003", "video.html?id=video-005"])
def test_formulas_are_never_split_across_lines(browser, base_url, url, width):
    """Каждая формула — на одной строке: все её части («базы» KaTeX) лежат на одной высоте."""
    page, _ = open_page(browser, f"{base_url}/{url}", width)
    if url.startswith("video.html"):
        page.locator("details.answer summary").click()
    split = page.evaluate("""() => [...document.querySelectorAll('.katex-html')].filter(h => {
        const tops = [...h.querySelectorAll(':scope > .base')].map(b => Math.round(b.getBoundingClientRect().top));
        return tops.length && Math.max(...tops) - Math.min(...tops) > 2;
    }).map(h => h.textContent.slice(0, 40))""")
    assert split == [], f"Формула разорвана на несколько строк: {split}"
    page.close()


def test_punctuation_after_formula_sticks_to_it(browser, base_url):
    """Точка после формулы идёт в одном куске с ней и не остаётся одна на новой строке."""
    page, _ = open_page(browser, f"{base_url}/section.html?id=videos", 375)
    ends = page.evaluate("""() => [...document.querySelectorAll('[data-id=video-002] .mf')].map(e => e.lastChild.nodeType === 3 ? e.lastChild.textContent : '')""")
    assert "." in ends, f"Точка после формулы должна быть внутри куска .mf: {ends}"
    page.close()
