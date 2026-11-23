"""Математика роликов: ответы в videos.js сверяются с независимым численным счётом (правило 9).

Здесь нет формул из solution.md: условие считается перебором, ответ записан числами.
"""
from math import asin, atan, cos, log2, pi, sin, sqrt

from test_site import ROOT

# в исходнике JS каждый обратный слэш записан дважды (\\tfrac): приводим к виду, который видит ученик (\tfrac)
VIDEOS_JS = (ROOT / "videos.js").read_text(encoding="utf-8").replace("\\\\", "\\")


def roots(fn, lo, hi, n=200_000):
    xs = [lo + (hi - lo) * i / n for i in range(n + 1)]
    out = []
    for a, b in zip(xs, xs[1:]):
        fa, fb = fn(a), fn(b)
        if fa == 0 or fa * fb < 0:
            out.append(a)
    return out


def test_001_parameter_exactly_one_root():
    """√(7+6x−x²)+8a = ax+4: один корень ровно при a=0 и 4/9 < a ≤ 4."""
    def count(a, n=6000):
        f = lambda x: sqrt(max(0.0, 7 + 6 * x - x * x)) + 8 * a - a * x - 4
        xs = [-1 + 8 * i / n for i in range(n + 1)]
        v = [f(x) for x in xs]
        found = []
        for i in range(n):
            if v[i] * v[i + 1] < 0 or v[i] == 0:
                found.append(xs[i])
        if v[n] == 0:
            found.append(xs[n])
        merged = []
        for r in found:
            if not merged or r - merged[-1] > 1e-3:
                merged.append(r)
        return len(merged)

    for k in range(-20, 61):             # a от −1 до 3 с шагом 0,05, и дальше
        a = k / 20
        expected = a == 0 or 4 / 9 < a <= 4
        assert (count(a) == 1) == expected, f"a={a}: корней {count(a)}"
    for a in (4.2, 5.0, 6.0):
        assert count(a) != 1
    assert count(0.44) == 2 and count(0.45) == 1       # граница 4/9 ≈ 0,444: слева два корня, справа один
    assert count(4.0) == 1 and count(40 / 9) == 0
    assert r"\{0\} \cup \left(\tfrac{4}{9};\ 4\right]" in VIDEOS_JS


def test_002_roots_on_segment():
    f = lambda x: 4 * cos(x + pi / 6) + 2 * sqrt(3) * cos(pi + x) - 1
    found = [round(x / pi * 6, 2) for x in roots(f, 4.5 * pi, 6 * pi)]
    assert found == [31.0, 35.0], found          # 31π/6 и 35π/6
    for x0 in (-pi / 6, -5 * pi / 6):            # обе серии — решения
        for k in range(-3, 4):
            assert abs(f(x0 + 2 * pi * k)) < 1e-9
    for frag in (r"-\tfrac{\pi}{6} + 2\pi k", r"-\tfrac{5\pi}{6} + 2\pi k", r"\tfrac{31\pi}{6}", r"\tfrac{35\pi}{6}"):
        assert frag in VIDEOS_JS


def test_003_log_equation():
    def f(x):
        a = sqrt(2) * cos(x - pi / 2) - cos(x - pi / 4)
        return log2(a) + 0.5 if a > 0 else None
    for x0 in (pi / 2, pi):
        for k in range(-6, 3):
            assert abs(f(x0 + 2 * pi * k)) < 1e-9
    g = lambda x: sqrt(2) * cos(x - pi / 2) - cos(x - pi / 4) - 2 ** -0.5
    found = [round(x / pi, 2) for x in roots(g, -6 * pi, -4.5 * pi)]
    assert found == [-5.5, -5.0], found          # −11π/2 и −5π
    for frag in (r"\tfrac{\pi}{2} + 2\pi k", r"\pi + 2\pi k", r"-\tfrac{11\pi}{2}", r"-5\pi"):
        assert frag in VIDEOS_JS


def test_005_auxiliary_angle():
    f = lambda x: 24 * sin(2 * x) - 7 * cos(2 * x) - 15
    found = roots(f, -3 * pi, -2 * pi)
    claimed = [-3 * pi + asin(7 / 25) / 2 + asin(3 / 5) / 2, -5 * pi / 2 + asin(7 / 25) / 2 - asin(3 / 5) / 2]
    assert len(found) == 2 and all(abs(a - b) < 1e-3 for a, b in zip(found, claimed)), (found, claimed)
    assert all(abs(f(c)) < 1e-9 for c in claimed)
    # серии из ответа а): корни при любом k
    for k in range(-3, 4):
        assert abs(f(asin(7 / 25) / 2 + asin(3 / 5) / 2 + pi * k)) < 1e-9
        assert abs(f(pi / 2 + asin(7 / 25) / 2 - asin(3 / 5) / 2 + pi * k)) < 1e-9
    # и они совпадают с записью через арктангенс
    assert abs(asin(7 / 25) / 2 + asin(3 / 5) / 2 - atan(1 / 2)) < 1e-12
    assert r"\tfrac{1}{2}\arcsin\tfrac{7}{25}" in VIDEOS_JS and r"\tfrac{1}{2}\arcsin\tfrac{3}{5}" in VIDEOS_JS
