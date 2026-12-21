"""Решение треугольника: независимый подсчёт длин по координатам и практика."""
import math

import pytest
from test_site import open_page, assert_no_horizontal_scroll


def length(p, q):
    return math.dist(p, q)


def midpoint(p, q):
    return tuple((x + y) / 2 for x, y in zip(p, q))


def expected(sides):
    a, b, c = sides
    x = (b*b + c*c - a*a) / (2*c)
    vertices = [(0, 0), (c, 0), (x, math.sqrt(b*b-x*x))]
    result = dict(zip('abc', sides))
    perimeter = sum(sides)
    area = c * vertices[2][1] / 2
    center = (c/2, (b*b-c*x)/(2*vertices[2][1]))
    result.update(P=perimeter, p=perimeter/2, S=area, R=length(center, vertices[0]))
    incenter = tuple(sum(w*p[k] for w, p in zip(sides, vertices))/perimeter for k in (0, 1))
    result['r'] = incenter[1]
    for i, n in enumerate('abc'):
        v, q, z = [vertices[(i+j)%3] for j in range(3)]
        u = tuple(x-y for x, y in zip(q, v))
        w = tuple(x-y for x, y in zip(z, v))
        cosine = sum(x*y for x, y in zip(u, w))/(math.hypot(*u)*math.hypot(*w))
        deg = math.degrees(math.acos(max(-1, min(1, cosine))))
        result[n.upper()] = round(deg) if any(abs(deg-t)<1e-8 for t in (30, 45, 60, 90, 120, 135, 150)) else cosine
        result['h_'+n] = 2*area/length(q, z)
        result['m_'+n] = length(v, midpoint(q, z))
        ratio = length(v, q) / (length(v, q)+length(v, z))
        foot = tuple(x+(y-x)*ratio for x, y in zip(q, z))
        result['l_'+n] = length(v, foot)
    return result


def test_exact_answers(browser, base_url):
    page, errors = open_page(browser, base_url+'/labs/triangle-solving/', 1280)
    models = page.evaluate('Triangle.bank.map(Triangle.model)')
    assert len(models) == 6
    triangles = [[13,14,15], [6,6*math.sqrt(3),12], [6,8,10], [5,5,6], [3,8,7], [7,3,5]]
    for m, sides in zip(models, triangles):
        assert len(m['fields']) == 20
        answers = expected(sides)
        for field in m['fields']:
            assert field['value'] == pytest.approx(answers[field['key']])
            value = page.evaluate('f => TE.evalInput(f.input)', field)
            assert value == pytest.approx(answers[field['key']])
            assert page.evaluate('f => Triangle.check(f.input,f)', field)
            assert not page.evaluate('f => Triangle.check("999",f)', field)
            page.evaluate('f => katex.renderToString(f.formula, {throwOnError: true})', field)
            if field.get('segments'):
                segments = field['segments']
                i = field['vertex']
                a,b,c = (sides[(i+j)%3] for j in range(3))
                assert segments['first'] + segments['second'] == pytest.approx(a)
                assert segments['first']/segments['second'] == pytest.approx(c/b)
                assert field['value']**2 == pytest.approx(b*c-segments['first']*segments['second'])
    assert page.evaluate('Triangle.check("0,6", Triangle.model(Triangle.bank[0]).fields[3])')
    assert not page.evaluate('Triangle.check("0.5076923077", Triangle.model(Triangle.bank[0]).fields[4])')
    assert not page.evaluate('Triangle.check("0.6°", Triangle.model(Triangle.bank[0]).fields[3])')
    assert not errors
    page.close()


@pytest.mark.parametrize('width', [375,1280])
def test_practice_and_example(browser, base_url, width):
    page, errors = open_page(browser, base_url+'/labs/triangle-solving/', width)
    assert page.get_by_text('Одна площадь — разные способы').count() == 0
    assert page.locator('#area-form').count() == 0
    page.locator('summary', has_text='Биссектрисы').click()
    assert page.locator('.bisector-theory-diagram').is_visible()
    assert_no_horizontal_scroll(page)
    page.locator('[data-tab="example"]').click()
    page.locator('#all-steps').click()
    assert page.locator('.steps li').count() == 18
    assert not page.locator('#next-step').is_visible()
    assert page.locator('.steps li').last.get_by_text('Найдём отрезки', exact=False).is_visible()
    page.locator('#previous-step').click()
    assert page.locator('#next-step').is_visible()
    page.locator('#next-step').click()
    assert not page.locator('#next-step').is_visible()
    assert_no_horizontal_scroll(page)
    page.locator('[data-tab="practice"]').click()
    for i in range(1,6):
        page.locator(f'[data-task="{i}"]').click()
        counts = [page.locator(f'[data-angle="{j}"]').count() for j in range(3)]
        if i == 3:
            assert counts == [1,1,2]
        if i == 4 or i == 5:
            assert counts == [1,2,3]
        fields = page.evaluate('i => Triangle.model(Triangle.bank[i]).fields.filter(f => !f.given)',i)
        for field in fields:
            page.locator(f'[data-answer="{field["key"]}"]').fill(field['input'])
        blocks = page.locator('.answer-block').filter(has=page.locator('[data-action="check"]'))
        first = blocks.first
        first.locator('[data-action="check"]').click()
        assert page.locator('.answer-item.correct').count() == first.locator('[data-answer]').count()
        first.locator('[data-action="hint"]').click()
        assert first.locator('.hint-box').is_visible()
        for block in blocks.all():
            block.locator('[data-action="check"]').click()
            block.locator('[data-action="reveal"]').click()
            assert block.locator('.group-solution').is_visible()
        assert page.locator('.answer-item.correct').count() == len(fields)
        assert not page.locator('#next-step').is_visible()
        assert_no_horizontal_scroll(page)
    assert not errors
    page.close()


def test_symbols_stay_in_their_block(browser, base_url):
    page, errors = open_page(browser, base_url+'/labs/triangle-solving/?tab=practice&task=asa', 375)
    side = page.locator('[data-group="Стороны"]')
    height = page.locator('[data-group="Высоты"]')
    side.locator('[data-answer="b"]').fill('6')
    height.locator('[data-answer="h_a"]').fill('2')
    side.locator('[data-symbol="√"]').click()
    side.locator('[data-answer="b"]').press('End')
    side.locator('[data-symbol="/"]').click()
    side.locator('[data-symbol="−"]').click()
    assert side.locator('[data-answer="b"]').input_value() == '6√/−'
    assert height.locator('[data-answer="h_a"]').input_value() == '2'
    assert_no_horizontal_scroll(page)
    assert not errors
    page.close()
