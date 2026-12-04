"""Независимый численный счёт и проверки интерфейса тренажёра."""
import math
import re
from collections import Counter
from itertools import combinations

import pytest

from test_site import assert_no_horizontal_scroll, open_page

LAB = "/labs/derivative-formulas/index.html"
FUNCTIONS = {name: getattr(math, name) for name in ("sin", "cos", "tan", "log", "sqrt")}
FUNCTIONS.update(ln=math.log, tg=math.tan, ctg=lambda n: 1 / math.tan(n),
                 cbrt=lambda n: math.copysign(abs(n) ** (1 / 3), n),
                 logtwo=math.log2, loghalf=lambda n: -math.log2(n))
NUMBER = r"\d+(?:\.\d+)?"
ATOM = r"x|" + NUMBER


def evaluator(formula):
    """Переводит используемый в банке поднабор TeX в численное выражение."""
    text = formula.replace("{,}", ".").replace(" ", "").replace(r"\left", "").replace(r"\right", "")
    text = re.sub(r"\\operatorname\{(ctg|tg)\}", r"\\\1", text)
    text = re.sub(r"\\log_(\d)(x)", r"(ln(\2)/ln(\1))", text)
    text = text.replace(r"\log_{0.5}(", "loghalf(").replace(r"\log_2(", "logtwo(")
    text = re.sub(r"\\(sin|cos)\^(\d)(x)", r"(\1(\3)^\2)", text)

    def tex_group(index):
        if text[index] == "\\":
            command = re.match(r"\\[a-z]+", text[index:])[0]
            return command, index + len(command)
        if text[index] != "{":
            return text[index], index + 1
        depth = 1
        for end in range(index + 1, len(text)):
            depth += (text[end] == "{") - (text[end] == "}")
            if depth == 0:
                return text[index + 1:end], end + 1
        raise AssertionError(text)

    for command, arity in ((r"\frac", 2), (r"\sqrt[3]", 1), (r"\sqrt", 1)):
        while command in text:
            start = text.index(command)
            left, end = tex_group(start + len(command))
            if arity == 2:
                right, end = tex_group(end)
                expression = f"(({left})/({right}))"
            else:
                func = "cbrt" if "[3]" in command else "sqrt"
                expression = f"{func}({left})"
            text = text[:start] + expression + text[end:]

    text = re.sub(r"\\(sin|cos|tg|ctg|ln)(" + ATOM + ")", r"\1(\2)", text)
    for name in ("sin", "cos", "ln"):
        text = text.replace("\\" + name, name)
    text = text.replace(r"\pi", "pi").replace("{", "(").replace("}", ")").replace("^", "**")
    function = "|".join(sorted(FUNCTIONS, key=len, reverse=True))
    token_pattern = re.compile(rf"{NUMBER}|{function}|pi|[xe()+*/-]")
    tokens = token_pattern.findall(text)
    assert "".join(tokens) == text, (formula, text)
    output = [tokens[0]]
    for left, right in zip(tokens, tokens[1:]):
        if (left[0].isdigit() or left in {"x", "e", "pi", ")"}) and (
            right[0].isdigit() or right in {"x", "e", "pi", "("} or right in FUNCTIONS
        ):
            output.append("*")
        output.append(right)
    code = compile("".join(output), "<formula>", "eval")
    return lambda x: eval(code, {"__builtins__": {}}, {**FUNCTIONS, "pi": math.pi, "e": math.e, "x": x})


@pytest.fixture(scope="module")
def bank(browser, base_url):
    page = browser.new_page()
    page.goto(base_url + LAB)
    result = page.evaluate("({ formulas: window.FormulaExercises, applications: window.DerivativeApplications.exercises })")
    page.close()
    return result


def test_formula_answers_and_distractors(bank):
    positions = set()
    for task in bank["formulas"]:
        f = evaluator(task["expression"])
        options = [evaluator(choice["formula"]) for choice in task["choices"]]
        samples = []
        h = 1e-4
        for x in (0.25, 0.63, 1.33, 2.24, 3.17):
            expected = (f(x - 2*h) - 8*f(x - h) + 8*f(x + h) - f(x + 2*h)) / (12*h)
            values = [option(x) for option in options]
            assert values[task["answerIndex"]] == pytest.approx(expected, rel=2e-6, abs=1e-6), task["id"]
            samples.append(values)
        assert len(options) == 4, task["id"]
        for left, right in combinations(range(4), 2):
            assert any(not math.isclose(values[left], values[right], rel_tol=1e-8, abs_tol=1e-8)
                       for values in samples), (task["id"], left, right)
        positions.add(task["answerIndex"])
    assert positions == {0, 1, 2, 3}


def test_expanded_bank_size_and_methods(bank):
    tasks = bank["formulas"] + bank["applications"]
    assert len({task["id"] for task in tasks}) == len(tasks) == 119
    assert Counter(task["topic"] for task in tasks if not task.get("additional")) == {
        "formulas": 46, "segment": 32, "extrema": 31,
    }
    assert sum(task.get("additional", False) for task in tasks) == 10
    algebra = [task for task in tasks if task.get("method") == "algebra"]
    assert {"segment-root", "extrema-square-root"} <= {task["id"] for task in algebra}
    for task in algebra:
        titles = [step[0] for step in task["steps"]]
        assert "Способ 1. Выделим полный квадрат." in titles
        assert "Способ 2. Найдём вершину параболы." in titles


def test_application_answers(bank):
    ids = set()
    for task in bank["applications"]:
        assert task["id"] not in ids
        ids.add(task["id"])
        f = evaluator(task["expression"])
        answer = task["answer"]
        assert re.fullmatch(r"-?\d+(?:\.\d+)?", str(answer))
        objective = max if task["extreme"] == "max" else min
        rows = next((step[1] for step in task["steps"] if isinstance(step[1], list)), [])
        if task.get("method") == "algebra":
            assert not rows
            if task["topic"] == "segment":
                a, b = [evaluator(bound)(0) for bound in task["bounds"]]
                values = [f(a + (b - a) * index / 12000) for index in range(12001)]
                assert objective(values) == pytest.approx(answer, abs=3e-4), task["id"]
            else:
                center = f(answer)
                neighbors = [f(answer - 0.03), f(answer + 0.03)]
                assert center == objective(center, *neighbors) and center not in neighbors, task["id"]
            continue
        intervals = [interval[1:-1].split(";") for interval, _, _ in rows]
        assert all(right == next_left for (_, right), (next_left, _) in zip(intervals, intervals[1:]))

        def as_number(end):
            if end.endswith(r"\infty"):
                return -10 if end.startswith("-") else 10
            return evaluator(end.replace("{,}", "."))(0)

        for (start, end), (_, sign, _) in zip(intervals, rows):
            left, right = map(as_number, (start, end))
            assert left < right, task["id"]
            for weight in (0.2, 0.5, 0.8):
                x = left + (right-left)*weight
                delta = f(x + 1e-5) - f(x - 1e-5)
                assert (delta > 0) == (sign == "+") and delta != 0, (task["id"], start, end)

        if task["topic"] == "segment":
            assert [intervals[0][0], intervals[-1][1]] == task["bounds"]
            a, b = map(as_number, task["bounds"])
            values = [f(a + (b - a) * index / 12000) for index in range(12001)]
            assert objective(values) == pytest.approx(answer, abs=3e-4), task["id"]
            # Compare the endpoint selected by monotonicity on each piece.
            candidates = [as_number(end if (sign == "+") == (task["extreme"] == "max") else start)
                          for (start, end), (_, sign, _) in zip(intervals, rows)]
            assert objective(map(f, candidates)) == pytest.approx(answer), task["id"]
        else:
            assert f(answer) == objective(f(answer - 0.03), f(answer), f(answer + 0.03)), task["id"]
            assert f(answer) != f(answer - 0.03) and f(answer) != f(answer + 0.03), task["id"]
            matching = ("+", "-") if task["extreme"] == "max" else ("-", "+")
            points = [as_number(boundary)
                      for index, (_, boundary) in enumerate(intervals[:-1])
                      if task.get("marks", {}).get(boundary) != "open"
                      and (rows[index][1], rows[index+1][1]) == matching]
            assert points == [answer], task["id"]


@pytest.mark.parametrize("width", [375, 1280])
def test_derivative_formulas_workflow(browser, base_url, width):
    page, errors = open_page(browser, base_url + LAB, width)
    topic = page.locator("#topic")
    topic.select_option("chain")
    page.get_by_role("button", name="К разбору").click()
    page.get_by_role("button", name="Начать разбор").click()
    assert page.locator("#steps li:visible").count() == 1
    while page.locator("#next-step").is_visible():
        page.locator("#next-step").click()
    example_url = page.url
    page.get_by_role("button", name="Похожее задание").click()
    assert page.locator("#skill").input_value() == "chain"
    assert page.url != example_url
    assert page.locator("#choices button").count() == 4
    page.reload()
    task_id = page.evaluate("new URL(location.href).searchParams.get('task')")
    index = page.evaluate("(id) => FormulaExercises.find(task => task.id === id).answerIndex", task_id)
    page.locator("#choices button").nth((index + 1) % 4).click()
    assert page.locator("#status").inner_text().startswith("Пока неверно.")
    page.locator("#choices button").nth(index).click()
    assert page.locator("#status").inner_text() == "Верно."
    page.get_by_role("button", name="Показать решение").click()
    assert page.locator("#steps li:visible").count() >= 2
    assert_no_horizontal_scroll(page)

    page.goto(base_url + LAB + "?tab=examples&task=root")
    page.get_by_role("button", name="Начать разбор").click()
    page.get_by_role("button", name="Следующий шаг").click()
    assert page.locator("#steps li:visible").count() == 2

    page.goto(base_url + LAB + "?task=extrema-log")
    answer = page.locator("#answer")
    check = page.get_by_role("button", name="Проверить")
    answer.fill("-1/2")
    check.click()
    assert "десятичную" in page.locator("#status").inner_text()
    answer.fill("0,500")
    page.locator("#answer-sign").click()
    check.click()
    assert page.locator("#status").inner_text() == "Верно."
    page.get_by_role("button", name="Показать решение").click()
    assert page.get_by_role("table", name="Знаки производной на интервалах").locator("tbody tr").count() == 2
    assert_no_horizontal_scroll(page)
    page.goto(base_url + LAB + "?tab=examples&task=segment-ends")
    page.get_by_role("button", name="Начать разбор").click()
    diagram = page.get_by_role("figure", name="Числовая прямая со знаками производной и поведением функции")
    assert not diagram.is_visible()
    page.locator("#next-step").click()
    page.locator("#next-step").click()
    assert diagram.is_visible()
    assert diagram.locator(".trainer-line-marker.end").count() == 2
    assert diagram.locator(".trainer-line-marker.critical").count() == 2
    assert page.get_by_role("table", name="Знаки производной на интервалах").is_visible()
    assert_no_horizontal_scroll(page)
    while page.locator("#next-step").is_visible():
        page.locator("#next-step").click()
    page.get_by_role("button", name="К практике", exact=True).click()
    assert page.locator("#topic").input_value() == "segment"
    assert page.locator("#skill").input_value() == "derivative"
    page.get_by_role("button", name="Сбросить").click()
    topic.select_option("algebra")
    page.get_by_role("button", name="К разбору").click()
    assert page.locator("#skill").input_value() == "algebra"
    page.get_by_role("button", name="Начать разбор").click()
    while page.locator("#next-step").is_visible():
        page.locator("#next-step").click()
    assert "Способ 1. Выделим полный квадрат." in page.locator("#steps").inner_text()
    assert "Способ 2. Найдём вершину параболы." in page.locator("#steps").inner_text()
    assert not diagram.count()
    page.get_by_role("button", name="Похожее задание").click()
    assert page.locator("#skill").input_value() == "algebra"
    assert "method=algebra" in page.url
    page.reload()
    assert page.locator("#skill").input_value() == "algebra"
    page.get_by_role("button", name="Сбросить").click()
    assert page.locator("#lesson-body p").count() == 0
    assert page.locator("#lesson-body .katex").count() > 0
    assert page.locator("#lesson-title").text_content() == "Базовые формулы"
    assert not errors, errors
    page.close()


def test_all_derivative_formulas_content_renders_on_phone(browser, base_url, bank):
    page, errors = open_page(browser, base_url + LAB, 375)
    for lesson in page.locator("#topic option").evaluate_all("options => options.map(o => o.value)"):
        page.locator("#topic").select_option(lesson)
        assert_no_horizontal_scroll(page)
        assert not page.locator(".katex-error:visible").count(), lesson

    for topic in ("formulas", "segment", "extrema"):
        page.goto(base_url + LAB + "?tab=practice&topic=" + topic)
        tasks_by_id = {task["id"]: task for entries in bank.values() for task in entries
                       if task["topic"] == topic}
        count = len(tasks_by_id)
        for index in range(count):
            assert page.locator("#counter").inner_text() == f"{index+1} из {count}"
            page.get_by_role("button", name="Показать решение").click()
            assert_no_horizontal_scroll(page)
            assert not page.locator(".katex-error:visible").count(), page.url
            diagram = page.locator(".trainer-number-line:visible")
            task_id = page.url.split("task=")[-1]
            task = tasks_by_id[task_id]
            has_diagram = topic != "formulas" and task.get("method") != "algebra"
            assert diagram.count() == int(has_diagram), page.url
            if has_diagram:
                size = page.locator(".trainer-signs tbody tr").count()
                assert diagram.locator(".trainer-line-sign:not(.trainer-line-label)").count() == size
                assert diagram.locator(".trainer-line-arrow").count() == size
                assert diagram.locator(".trainer-line-marker.end").count() == (2 if topic == "segment" else 0)
                url = page.url
                if "task=extrema-quotient" in url:
                    assert diagram.locator(".trainer-line-marker.open").count() == 1
                if task_id in {"segment-cusp-with-linear", "extrema-shift-in-cusp-signs"}:
                    assert diagram.locator(".trainer-line-marker.corner").count() == 1
                if task_id == "extrema-two-poles":
                    labels = diagram.locator(".trainer-line-description:visible").evaluate_all(
                        "labels => labels.map(node => node.getBoundingClientRect().toJSON())")
                    assert all(left["right"] <= right["left"] for left, right in zip(labels, labels[1:]))
            if index < count-1:
                page.locator("#next").click()
    assert not errors, errors
    page.close()
