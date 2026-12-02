window.drawDerivativeGraph = (() => {
  const width = 540;
  const n = value => Lab.fmt(value, 3);
  const namespace = "http://www.w3.org/2000/svg";
  const subscripts = "₀₁₂₃₄₅₆₇₈₉";

  return function draw(svg, graph, show = false) {
    const { model, kind, marks = [], numbered, tangent, tangentPoints = [],
      bracket, openBracket, level, solutionXs = [], solutionTangents = [],
      shading = [], ends = [], probe, triangle, paired } = graph;
    const height = paired ? 230 : 340;
    const inset = { l: 43, r: 23, t: 20, b: paired ? 20 : 42 };
    const clipId = `${svg.id}-clip`;
    const value = kind === "f" ? model.f : model.d;
    const xMin = model.min - 0.6, xMax = model.max + 0.6;
    const samples = Array.from({ length: 241 }, (_, i) =>
      i === 240 ? model.max : model.min + (model.max - model.min) * i / 240);
    const xs = [...new Set([...samples, ...(model.knots ?? []).map(([t]) => t), ...marks,
      ...solutionXs, ...(tangent === undefined ? [] : [tangent]), ...(probe === undefined ? [] : [probe])])]
      .filter(x => x >= model.min && x <= model.max).sort((a, b) => a - b);
    const heights = [0, ...xs.map(value)];
    const along = (at, x) => model.f(at) + model.d(at) * (x - at);
    if (tangent !== undefined && tangentPoints.length) {
      // Keep one-unit squares readable in questions that require counting grid steps.
      const keyHeights = [0, model.f(tangent), ...tangentPoints.map(x => along(tangent, x))];
      const low = Math.min(...keyHeights) - 2, high = Math.max(...keyHeights) + 2;
      for (let i = 0; i < heights.length; i++) heights[i] = Math.max(low, Math.min(high, heights[i]));
      heights.push(...keyHeights);
    }
    if (level !== undefined) heights.push(level);
    const lo = Math.min(...heights), hi = Math.max(...heights);
    const tick = tangentPoints.length ? 1 : Math.max(1, Math.ceil((hi - lo) / 15));
    const yMin = Math.floor(lo / tick) * tick - .65 * tick;
    const yMax = Math.ceil(hi / tick) * tick + .65 * tick;
    const plotWidth = width - inset.l - inset.r, plotHeight = height - inset.t - inset.b;
    const X = x => inset.l + plotWidth * (x - xMin) / (xMax - xMin);
    const Y = y => inset.t + plotHeight * (yMax - y) / (yMax - yMin);
    const bottom = height - inset.b, right = width - inset.r;
    const axisX = X(Math.max(xMin, Math.min(0, xMax))), axisY = Y(0);
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.setAttribute("aria-label", `Координатный график y = ${kind}(x)${tangent !== undefined || (probe !== undefined && kind === "f") ? " с касательной" : ""}`);
    svg.replaceChildren();
    function node(tag, attrs, content, parent = svg) {
      const element = document.createElementNS(namespace, tag);
      for (const [key, val] of Object.entries(attrs)) element.setAttribute(key, val);
      if (content !== undefined) element.textContent = content;
      parent.append(element);
      return element;
    }
    const line = (x1, y1, x2, y2, cls, parent = svg) =>
      node("line", { x1, y1, x2, y2, class: cls }, undefined, parent);
    const dot = (x, y, cls, r = 3.5) => node("circle", { cx: X(x), cy: Y(y), r, class: cls });
    const label = (x, y, caption, cls = "dg-tick", align = "middle") =>
      node("text", { x, y, "text-anchor": align, class: cls }, caption);
    const defs = node("defs", {});
    const clip = node("clipPath", { id: clipId }, undefined, defs);
    node("rect", { x: inset.l, y: inset.t, width: plotWidth, height: plotHeight }, undefined, clip);
    if (show) for (const [a, b] of shading) {
      node("rect", { x: X(a), y: inset.t, width: X(b) - X(a), height: plotHeight, class: "dg-shading" });
    }
    for (let x = Math.ceil(xMin); x <= xMax; x++) {
      line(X(x), inset.t, X(x), bottom, "dg-grid");
      if (!numbered && x !== 0 && x !== tangent) {
        label(X(x), axisY + (axisY > bottom - 16 ? -8 : 17), n(x));
      }
    }
    for (let y = Math.ceil(yMin / tick) * tick; y <= yMax; y += tick) {
      line(inset.l, Y(y), right, Y(y), "dg-grid");
      if (y !== 0) label(axisX - 7, Y(y) + 4, n(y), "dg-tick", "end");
    }
    line(inset.l, axisY, right + 7, axisY, "dg-axis");
    line(axisX, bottom, axisX, inset.t - 7, "dg-axis");
    node("path", { d: `M${right+1},${axisY-4} l7,4 l-7,4 M${axisX-4},${inset.t-1} l4,-7 l4,7`, class: "dg-axis" });
    label(right + 7, axisY - 8, "x", "dg-axis-label");
    label(axisX + 10, inset.t - 6, "y", "dg-axis-label");
    if (xMin < 0 && xMax > 0) label(axisX - 6, axisY + 17, "0", "dg-tick", "end");

    const clipped = node("g", { "clip-path": `url(#${clipId})` });
    const path = xs.map((x, i) => `${i ? "L" : "M"}${X(x).toFixed(2)},${Y(value(x)).toFixed(2)}`).join(" ");
    node("path", { d: path, class: "dg-curve" }, undefined, clipped);

    if (bracket) {
      const [a, b] = bracket, y = bottom + 21;
      line(X(a), y, X(b), y, "dg-region");
      for (const x of bracket) {
        line(X(x), inset.t, X(x), y, "dg-region-guide");
        label(X(x), y + 15, n(x), "dg-region-label");
        node("circle", { cx: X(x), cy: y, r: 3.5, class: openBracket ? "dg-region-open" : "dg-region-end" });
      }
    }

    for (const [i, x] of [model.min, model.max].entries()) {
      if (value(x) > yMin && value(x) < yMax) dot(x, value(x), ends[i] ? "dg-point" : "dg-open");
    }

    function guide(x, cls) {
      line(X(x), axisY, X(x), Y(value(x)), cls);
    }

    function tangentLine(at, css, a = xMin, b = xMax) {
      line(X(a), Y(along(at, a)), X(b), Y(along(at, b)), css, clipped);
    }

    if (tangent !== undefined) {
      tangentLine(tangent, "dg-tangent");
      for (const x of tangentPoints) dot(x, along(tangent, x), "dg-tangent-point");
      guide(tangent, "dg-guide");
      dot(tangent, value(tangent), "dg-point", 4.5);
      if (tangent === 0) {
        label(X(tangent) + 8, axisY + 17, "x₀", "dg-axis-label", "start");
      } else {
        label(X(tangent), axisY + 17, "x₀", "dg-axis-label");
      }
      if (show && tangentPoints.length === 2) {
        const [a, b] = tangentPoints;
        const ay = along(tangent, a), by = along(tangent, b);
        line(X(a), Y(ay), X(b), Y(ay), "dg-triangle");
        line(X(b), Y(ay), X(b), Y(by), "dg-triangle");
      }
    }

    marks.forEach((x, i) => {
      guide(x, "dg-guide");
      dot(x, value(x), "dg-point");
      if (numbered) {
        node("circle", { cx: X(x), cy: axisY, r: 2.4, class: "dg-axis-point" });
        label(X(x), axisY + (value(x) < 0 ? -9 : 18), "x" + subscripts[i + 1], "dg-axis-label");
      }
    });
    if (show) {
      if (level !== undefined) line(inset.l, Y(level), right, Y(level), "dg-level");
      for (const at of solutionTangents) tangentLine(at, "dg-tangent", at - .32, at + .32);
      for (const x of solutionXs) dot(x, value(x), "dg-match", 5.2);
    }
    if (probe !== undefined) {
      if (paired) {
        line(X(probe), inset.t, X(probe), bottom, "dg-shared-guide");
      } else {
        guide(probe, "dg-guide");
      }
      dot(probe, value(probe), "dg-point dg-probe", 5);
      if (kind === "f") {
        tangentLine(probe, "dg-tangent");
        if (triangle) {
          const next = probe > model.max - 1 ? probe - 1 : probe + 1;
          const y = model.f(probe), end = along(probe, next);
          line(X(probe), Y(y), X(next), Y(y), "dg-triangle", clipped);
          line(X(next), Y(y), X(next), Y(end), "dg-triangle", clipped);
          label((X(probe) + X(next)) / 2, Y(y) - 8, "Δx", "dg-tick dg-delta");
          if (Math.abs(Y(end) - Y(y)) >= 15 && Y(end) >= inset.t && Y(end) <= bottom) {
            label(X(next) + (next > probe ? 9 : -9), (Y(y) + Y(end)) / 2 + 5, "Δy", "dg-tick dg-delta", next > probe ? "start" : "end");
          }
        }
      }
    }
    return { xMin, xMax, inset: inset.l, plotWidth, width };
  };
})();
