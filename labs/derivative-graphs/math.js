window.DerivativeGraphs = (() => {
  const close = (a, b) => Math.abs(a - b) < 1e-8;
  const sum = values => values.reduce((total, x) => total + x, 0);

  // The derivative varies smoothly and monotonically between consecutive knots.
  // Integrate each segment exactly to draw the corresponding function.
  function profile(knots, start = 0) {
    const area = (a, b, t) => (b[0] - a[0]) *
      ((a[1] + b[1]) * t / 2 + (a[1] - b[1]) * Math.sin(Math.PI * t) / (2 * Math.PI));
    const segments = [];
    let height = start;
    for (let i = 1; i < knots.length; i++) {
      const a = knots[i - 1], b = knots[i];
      segments.push({ a, b, height });
      height += area(a, b, 1);
    }
    const min = knots[0][0], max = knots.at(-1)[0];
    const segment = x => segments.find(({ b }) => x <= b[0]) || segments.at(-1);
    const position = (x, a, b) => (x - a[0]) / (b[0] - a[0]);
    const d = x => {
      const { a, b } = segment(x);
      return (a[1] + b[1] + (a[1] - b[1]) * Math.cos(Math.PI * position(x, a, b))) / 2;
    };
    const f = x => {
      const { a, b, height } = segment(x);
      return height + area(a, b, position(x, a, b));
    };
    function crossings(level = 0) {
      const hits = knots.filter(([, y]) => close(y, level)).map(([x]) => x);
      for (const { a, b } of segments) {
        if ((a[1] - level) * (b[1] - level) < 0) {
          const t = Math.acos((2 * level - a[1] - b[1]) / (a[1] - b[1])) / Math.PI;
          hits.push(a[0] + (b[0] - a[0]) * t);
        }
      }
      return hits.sort((a, b) => a - b);
    }
    return { min, max, d, f, crossings, knots };
  }

  function behavior(model, x) {
    if (!close(model.d(x), 0)) return model.d(x) > 0 ? 1 : -1;
    const roots = model.crossings();
    const left = roots.filter(root => root < x - 1e-8).at(-1) ?? model.min;
    const right = roots.find(root => root > x + 1e-8) ?? model.max;
    if (x <= left || x >= right) return 0;
    const before = Math.sign(model.d((left + x) / 2));
    return before === Math.sign(model.d((right + x) / 2)) ? before : 0;
  }

  function extrema(model) {
    return model.crossings().filter(x => x > model.min && x < model.max && !behavior(model, x))
      .map(x => ({
        x,
        type: model.d((x + (model.crossings().findLast(root => root < x) ?? model.min)) / 2) > 0
          ? "max" : "min",
      }));
  }

  function intervals(model, sign) {
    const boundaries = [model.min, ...extrema(model).map(point => point.x), model.max];
    const roots = model.crossings();
    return boundaries.slice(1).flatMap((b, i) => {
      const a = boundaries[i];
      const firstRoot = roots.find(x => x > a && x < b);
      return Math.sign(model.d((a + (firstRoot ?? b)) / 2)) === sign ? [[a, b]] : [];
    });
  }

  function parseNumber(value) {
    const normalized = value.trim().replace(/[−–]/g, "-").replace(/,/g, ".");
    const parts = normalized.split("/").map(part => part.trim());
    if (parts.length > 2 || parts.some(part => !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(part))) {
      return NaN;
    }
    return parts.length === 2 ? Number(parts[0]) / Number(parts[1]) : Number(parts[0]);
  }

  return { close, sum, profile, behavior, extrema, intervals, parseNumber };
})();
