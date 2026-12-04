"""Проверки банка и основных режимов тренажёра по производной."""

import re

import pytest
from playwright.sync_api import expect


PATH = "/labs/derivative-graphs/"


@pytest.mark.parametrize("width", [375, 1280])
def test_derivative_graphs_workflow(browser, base_url, width):
    page = browser.new_page(viewport={"width": width, "height": 900}, has_touch=width == 375)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(f"{base_url}{PATH}?lesson=sign-f&x=4")
    expect(page.locator("#reading annotation").nth(1)).to_contain_text("f'(x_{0}) = 0")
    expect(page.locator("#reading")).to_contain_text("возрастает")
    page.locator("#point-slider input").fill("-3")
    expect(page.locator("#reading")).to_contain_text("максимума")
    page.locator("#predict").check()
    expect(page.locator("#reading")).to_contain_text("Предскажите")
    page.reload()
    expect(page.locator("#predict")).to_be_checked()
    expect(page.locator("#point-slider input")).to_have_value("-3")

    page.get_by_role("button", name="Разборы").click()
    expect(page.locator("#topic option")).to_have_text([
        "Касательная и её наклон", "Дан график функции f", "Дан график производной f′",
    ])
    page.locator("#topic").select_option("derivative")
    page.get_by_role("button", name="Дальше").click()
    page.get_by_role("button", name="Начать разбор").click()
    while page.get_by_role("button", name="Следующий шаг").count():
        page.get_by_role("button", name="Следующий шаг").click()
    expect(page.locator(".dg-shading")).to_have_count(2)
    expect(page.locator("#steps")).to_contain_text("Их сумма равна")
    expect(page.locator("#steps annotation").last).to_contain_text("-2")

    page.get_by_role("button", name="Практика").click()
    page.locator("#topic").select_option("tangent")
    page.locator("#answer").fill("0")
    page.get_by_role("button", name="Проверить").click()
    expect(page.locator("#status")).to_contain_text("Пока нет")
    page.locator("#answer").fill("3/2")
    page.locator("#answer").press("Enter")
    expect(page.locator("#status")).to_have_text("Верно.")
    expect(page.locator(".dg-triangle")).to_have_count(2)
    page.get_by_role("button", name="Дальше").click()
    expect(page.locator("#answer")).to_have_value("")
    expect(page.locator("#counter")).to_have_text(re.compile(r"^2 из \d+$"))
    assert "task=grid-slope-3" in page.url
    page.reload()
    expect(page.locator("#counter")).to_have_text(re.compile(r"^2 из \d+$"))
    page.locator("#answer").fill("0,25")
    page.locator("#answer").press("Enter")
    expect(page.locator("#status")).to_have_text("Верно.")

    page.goto(f"{base_url}{PATH}?tab=practice&group=parameter-b&task=parameter-b-2")
    expect(page.locator("#topic")).to_have_value("tangent")
    expect(page.locator("#stage")).to_be_hidden()
    answer = page.locator("#answer")
    sign = page.get_by_role("button", name="Сменить знак ответа")
    press_sign = sign.tap if width == 375 else sign.click
    press_sign()
    expect(answer).to_be_focused()
    expect(answer).to_have_value("−")
    answer.press("4")
    expect(answer).to_have_value("−4")
    press_sign()
    expect(answer).to_have_value("4")
    press_sign()
    expect(answer).to_have_value("−4")
    page.get_by_role("button", name="Проверить").click()
    expect(page.locator("#status")).to_have_text("Верно.")
    page.get_by_role("button", name="Сбросить").click()
    expect(page.locator("#heading")).to_have_text("Наклон касательной")
    plot = page.locator("#plot")
    box = plot.bounding_box()
    plot.click(position={"x": box["width"] * 0.785, "y": box["height"] / 2})
    expect(page.locator("#point-slider input")).to_have_value("4")
    page.get_by_role("button", name="Практика по теме").click()
    expect(page.locator("#topic")).to_have_value("tangent")

    page.get_by_role("button", name="Теория").click()
    page.locator("#topic").select_option("paired")
    upper = page.locator("#plot")
    lower = page.locator("#plot-derivative")
    expect(upper).to_be_visible()
    expect(lower).to_be_visible()
    page.locator("#point-slider input").fill("-1")
    expect(page.locator("#reading annotation").nth(1)).to_contain_text("f'(x_{0}) = -2")
    assert upper.locator(".dg-probe").get_attribute("cx") == lower.locator(".dg-probe").get_attribute("cx")
    box = lower.bounding_box()
    lower.click(position={"x": box["width"] * 0.785, "y": box["height"] / 2})
    expect(page.locator("#point-slider input")).to_have_value("4")
    expect(page.locator("#reading annotation").nth(1)).to_contain_text("f'(x_{0}) = 0")
    expect(page.locator("#reading")).to_contain_text("возрастает")
    assert upper.locator(".dg-probe").get_attribute("cx") == lower.locator(".dg-probe").get_attribute("cx")

    page.locator("#topic").select_option("powers")
    expect(page.locator("#heading")).to_have_text("Производные степенных функций")
    expect(page.locator("#stage")).to_be_hidden()
    theory = page.locator("#body")
    expect(theory.locator("annotation", has_text=r"(x^{n})' = n")).to_have_count(1)
    expect(theory.locator("annotation", has_text="(x)' = 1")).to_have_count(1)
    expect(theory.locator(".mfrac")).to_have_count(3)
    expect(theory.locator("annotation", has_text="f'(x_{0}) = g'(x_{0})")).to_have_count(1)
    expect(theory.locator("annotation", has_text="f(x_{0}) = g(x_{0})")).to_have_count(1)
    page.get_by_role("button", name="Практика по теме").click()
    expect(page.locator("#heading")).to_have_text("Точка касания по двум уравнениям")
    page.get_by_role("button", name="Показать решение").click()
    page.get_by_role("button", name="Следующий шаг").click()
    expect(page.locator("#steps annotation", has_text="f'(x_{0}) = g'(x_{0})")).to_have_count(1)
    expect(page.locator("#steps annotation", has_text="f(x_{0}) = g(x_{0})")).to_have_count(1)
    page.goto(f"{base_url}{PATH}?tab=practice&task=grid-slope-2")
    page.get_by_role("button", name="Показать решение").click()
    page.get_by_role("button", name="Следующий шаг").click()
    expect(page.locator("#steps .mfrac")).to_have_count(2)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert errors == []
    page.close()


def test_derivative_bank_math(browser, base_url):
    page = browser.new_page()
    page.goto(f"{base_url}{PATH}")
    checked = page.evaluate("""
      () => {
        const { groups } = DerivativeBank;
        const M = DerivativeGraphs;
        const bad = [];
        const ids = new Set();
        for (const { id, variants } of groups) {
          if (variants.length < 4) bad.push(id + ' has too few practice tasks');
          for (const { id, answer, steps, graph } of variants) {
            if (ids.has(id) || !Number.isFinite(answer) || steps.length < 2) bad.push(id);
            if (steps.some(step => /NaN|undefined|при нет/.test(step))) bad.push(id);
            ids.add(id);
            if (/^(algebra-tangent|parameter-[abc])-/.test(id)) {
              if (!steps[0].includes("f′(x)") || !steps[0].includes("g′(x)") ||
                  !steps[1].includes("f′(x₀) = g′(x₀)") || !steps[1].includes("f(x₀) = g(x₀)")) {
                bad.push(id + ' missing tangency system');
              }
            }
            if (!graph) continue;
            const { model, tangent, tangentPoints } = graph;
            const { min, max, d, f } = model;
            for (let i = 1; i < 80; i++) {
              const x = min + (max - min) * i / 80, h = 1e-5;
              const slope = (f(x + h) - f(x - h)) / (2 * h);
              if (Math.abs(slope - d(x)) > 1e-5) bad.push(id + ' graph slope');
            }
            if (tangentPoints?.length === 2) {
              const [a, b] = tangentPoints;
              const tangentY = x => f(tangent) + d(tangent) * (x - tangent);
              if (![a, b, tangentY(a), tangentY(b)].every(Number.isInteger)) bad.push(id + ' tangent grid');
            }
            if (graph.level !== undefined) {
              for (const x of graph.solutionXs) {
                if (!M.close(d(x), graph.level)) bad.push(id + ' level');
              }
            }
          }
        }
        return { bad, count: ids.size };
      }
    """)
    assert checked["bad"] == []
    assert checked["count"] >= 100
    # From the plotted signs and the domain endpoints, independently of the bank generator.
    expected = {
        "interval-sum": [-2, -2, 12, 3, -8, -5, 10, -7],
        "interval-length-d": [5, 3, 3, 5, 3, 6, 4, 3],
        "local-x-d": [-2, 0, 1, 2, 3, 5],
        "absolute": [-2, 0, -1, 2, 2, 4, 3, 1, 0],
        "absolute-ends": [5, -6, 5, -6],
    }
    answers = page.evaluate("""
      ids => Object.fromEntries(DerivativeBank.groups
        .filter(group => ids.includes(group.id))
        .map(group => [group.id, group.variants.map(task => task.answer)]))
    """, list(expected))
    assert answers == expected
    page.close()
