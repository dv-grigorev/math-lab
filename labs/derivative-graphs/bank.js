window.DerivativeBank = (() => {
  const M = window.DerivativeGraphs;
  const n = value => Lab.fmt(value, 6);
  const x = value => `x = ${n(value)}`;
  const list = values => values.length ? values.map(n).join("; ") : "нет";
  const signed = value => value < 0 ? ` − ${n(-value)}` : value > 0 ? ` + ${n(value)}` : "";
  const term = (k, variable = "x") => (k === 1 ? "" : k === -1 ? "−" : n(k)) + variable;
  const span = (a, b, left = false, right = false) =>
    `${left ? "[" : "("}${n(a)}; ${n(b)}${right ? "]" : ")"}`;
  const direction = sign => sign > 0 ? "возрастает" : "убывает";
  const directionNoun = sign => sign > 0 ? "возрастания" : "убывания";
  const slopeSign = sign => sign > 0 ? "положительна" : sign < 0 ? "отрицательна" : "равна нулю";
  const position = sign => sign > 0 ? "выше оси $Ox$" : sign < 0 ? "ниже оси $Ox$" : "на оси $Ox$";
  const onRange = (value, [a, b], open = false) => open ? a < value && value < b : a <= value && value <= b;
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const pointsText = (values, marked, hits) =>
    marked ? hits.map(t => `x${"₀₁₂₃₄₅₆₇₈₉"[values.indexOf(t) + 1]}`).join(", ") || "ни одной"
      : list(hits);

  const profiles = [
    M.profile([[-6, 2], [-5, 0], [-4, -2], [-2, 0], [-1, 2], [0, 0], [1, 2], [3, 0], [4, -1], [6, -2]], 1),
    M.profile([[-5, -2], [-3, 0], [-2, 3], [0, 0], [1, -2], [2, 0], [4, -3], [5, 0], [7, 2]], 2),
    M.profile([[-7, 2], [-5, 0], [-4, -3], [-2, 0], [-1, -1], [1, 0], [2, 2], [4, 0], [6, -2]], -1),
    M.profile([[-6, -1], [-4, 0], [-2, 2], [-1, 0], [0, -3], [2, 0], [3, 2], [4, 0], [6, 3]], 2),
  ];
  const simple = [
    M.profile([[-5, 3], [-3, 1], [-1, 0], [1, 2], [3, 1], [5, 2]], -6),
    M.profile([[-6, -2], [-3, -1], [0, 0], [2, -2], [4, -1]], 5),
    M.profile([[-4, -2], [-2, -1], [1, 0], [3, -1], [6, -2]], 5),
    M.profile([[-5, 1], [-2, 2], [2, 0], [4, 2], [6, 1]], -5),
  ];
  const groups = [];
  const group = (id, title, variants) => groups.push({ id, title, variants });
  const task = (question, answer, steps, graph) => ({ question, answer, steps, graph });
  const graphOf = (model, kind = "f", options = {}) => ({ model, kind, ...options });
  const header = (model, kind, ends = []) => `Дан график $y = ${kind}(x)$. Функция $f$ определена на $${span(model.min, model.max, ...ends)}$. `;
  const signAt = (model, t) => M.close(model.d(t), 0) ? 0 : Math.sign(model.d(t));
  const graphMethod = kind => kind === "f"
    ? "Идём слева направо по графику $f$. На подъёме наклон положительный, на спуске отрицательный. У горизонтальной касательной наклон 0."
    : "Смотрим на высоту графика $f′$ относительно оси $Ox$. Выше оси $f′ > 0$, ниже оси $f′ < 0$.";

  function tangentTask({ at, height, k, bend, offset = 0, delta = 1, mode, text, answer, steps = [] }) {
    const min = -6, max = 6;
    const f = t => height + k * (t - at) + bend * (t - at) ** 2;
    const d = t => k + 2 * bend * (t - at);
    const points = [at + offset, at + offset + delta];
    const y = t => height + k * (t - at);
    const b = height - k * at;
    const equation = `y = ${k === 0 ? n(b) : term(k) + signed(b)}`;
    let known = "На графике $f$ проведена касательная в точке с абсциссой $x₀$. ";
    let explanation = [
      `На касательной берём две узловые точки $(${n(points[0])}; ${n(y(points[0]))})$ и $(${n(points[1])}; ${n(y(points[1]))})$.`,
      `При движении слева направо $Δx = ${n(delta)}$, $Δy = ${n(k * delta)}$. Поэтому $f′(x₀) = \\dfrac{Δy}{Δx} = \\dfrac{${n(k * delta)}}{${n(delta)}} = ${n(k)}$.`,
    ];
    if (mode === "equation") {
      known += `Уравнение касательной $${equation}$. `;
      explanation = [
        `В уравнении прямой $${equation}$ угловой коэффициент равен ${n(k)}.`,
        `Производная в точке касания равна этому коэффициенту. Значит, $f′(x₀) = ${n(k)}$.`,
      ];
    }
    if (mode === "origin") {
      known = `Прямая через начало координат касается графика $f$ при $x₀ = ${n(at)}$. `;
      explanation = [
        `Касательная проходит через начало координат и точку касания $(${n(at)}; ${n(height)})$.`,
        `Её наклон $\\dfrac{Δy}{Δx}$ равен $\\dfrac{${n(height)}}{${n(at)}} = ${n(k)}$. Это значение $f′(${n(at)})$.`,
      ];
    }
    return task(known + (text ?? "Найдите $f′(x₀)$."), answer ?? k, [...explanation, ...steps],
      graphOf({ min, max, f, d }, "f", {
        tangent: at, tangentPoints: mode === "equation" ? [] : mode === "origin" ? [0] : points,
        graphNote: mode === "equation" ? `Касательная $${equation}$` : "",
      }));
  }

  const tangents = [
    { at: 0, height: 2, k: -0.5, bend: 0.13, offset: -4, delta: 6 },
    { at: 1, height: -1, k: 1.5, bend: -0.19, offset: -4, delta: 6 },
    { at: -1, height: 2, k: 0.25, bend: -0.14, offset: -4, delta: 8 },
    { at: 2, height: 1, k: -1.25, bend: 0.18, offset: -4, delta: 4 },
    { at: -2, height: -2, k: 0, bend: 0.17, offset: -2, delta: 6 },
  ];
  group("grid-slope", "Наклон касательной по клеткам", tangents.map(tangentTask));
  group("origin-slope", "Касательная через начало координат", [
    [4, 2, -.16], [-4, 3, .11], [3, -3, .20], [-2, -3, -.15],
  ].map(([at, height, bend]) => tangentTask({ at, height, k: height / at, bend, mode: "origin" })));
  group("line-slope", "Производная по уравнению касательной", tangents.slice(0, 4)
    .map(t => tangentTask({ ...t, mode: "equation" })));

  function zeroTask(model, outcome, bounds, style) {
    const roots = model.crossings().filter(t => !bounds || onRange(t, bounds));
    const domain = bounds ? ` на отрезке $${span(...bounds, true, true)}$` : "";
    const ask = style === "parallel" ? `Сколько касательных параллельны прямой $y = ${n(outcome)}$ или совпадают с ней?`
      : style === "root" ? "Найдите корень уравнения $f′(x) = 0$."
      : `Сколько решений уравнения $f′(x) = 0$${domain}?`;
    return task(header(model, "f") + ask, style === "root" ? roots[0] : roots.length, [
      style === "parallel" ? `Прямая $y = ${n(outcome)}$ горизонтальна. Нужен такой же наклон, то есть $f′(x) = 0$.`
        : "Условие $f′(x) = 0$ означает, что касательная к графику $f$ горизонтальна.",
      roots.length ? `Горизонтальные касательные${domain} видны при $x = ${list(roots)}$. Проверяем и точки, через которые график продолжает подниматься или опускаться.`
        : `Горизонтальных касательных${domain} нет.`,
      style === "root" ? `Корень уравнения $${x(roots[0])}$.` : `Подходящих точек — ${roots.length}.`,
    ], graphOf(model, "f", { bracket: bounds, solutionXs: roots, solutionTangents: roots }));
  }
  group("horizontal-f", "Горизонтальная касательная по графику $f$", [
    zeroTask(profiles[0], 5, null, "parallel"),
    zeroTask(simple[0], -3, null, "parallel"),
    zeroTask(profiles[2], 2, null, "parallel"),
    zeroTask(M.profile([[-6, 2], [-3, 0], [-1, -2], [1, 0], [3, 2], [6, 1]]), -1, null, "parallel"),
    zeroTask(M.profile([[-5, 2], [0, 1], [6, 2]], -5), 4, null, "parallel"),
  ]);
  group("zeros-f", "Нули производной по графику $f$", [
    ...profiles.map((model, i) => zeroTask(model, 0, [[-4, 3], [-2, 2], [-5, 4], [-5, -4.5]][i])),
    ...simple.map(model => zeroTask(model, 0, null, "root")),
  ]);

  function parallelTask(model, k, count, axis = false) {
    const hits = model.crossings(k);
    const line = k ? `прямой $y = ${term(k)}${signed(3 - k)}$` : axis ? "оси $Ox$" : "прямой $y = 4$";
    return task(header(model, "f′") + (count ? "Сколько точек графика $f$ имеют касательную, которая параллельна "
      : "При каком $x$ касательная к графику $f$ параллельна ") + `${line} или совпадает с ней?`,
      count ? hits.length : hits[0], [
        `У заданной прямой наклон ${n(k)}, поэтому ищем решения $f′(x) = ${n(k)}$.`,
        `На графике $f′$ проводим горизонталь $y = ${n(k)}$. Точки пересечения ${count ? "отмечены на рисунке" : "дают $" + x(hits[0]) + "$"}.`,
        count ? `Таких точек — ${hits.length}.` : `Абсцисса точки касания $${x(hits[0])}$.`,
      ], graphOf(model, "f′", { level: k, solutionXs: hits }));
  }
  const lines = [
    M.profile([[-5, -3], [-2, 0], [1, 2], [5, 4]]),
    M.profile([[-6, 4], [-3, 1], [0, 0], [2, -2], [6, -4]]),
    M.profile([[-4, 3], [-1, 2], [2, 0], [6, -3]]),
  ];
  group("parallel-x", "Абсцисса точки по наклону и графику $f′$", [
    parallelTask(lines[0], 2, false), parallelTask(lines[1], -2, false),
    ...lines.map(model => parallelTask(model, 0, false, true)),
  ]);
  group("parallel-count", "Сколько касательных имеют заданный наклон", [
    ...profiles.map((model, i) => parallelTask(model, [1, -1, 1, -2][i], true)),
    parallelTask(profiles[1], 3, true),
  ]);

  function countTask(model, kind, sign, marked, strict, bounds) {
    const all = range(model.min + 1, model.max - 1);
    const values = marked ? all.filter((_, i) => all.length <= 8 || i % 3 !== 2).slice(0, 9) : all;
    const hits = values.filter(t => (!bounds || onRange(t, bounds)) &&
      (strict ? signAt(model, t) === sign : M.behavior(model, t) === sign));
    const target = marked ? "отмеченных" : "целых";
    const region = bounds ? ` на отрезке $${span(...bounds, true, true)}$` : "";
    const property = strict ? `производная $f′$ ${slopeSign(sign)}` : `функция $f$ ${direction(sign)} в окрестности точки`;
    return task(header(model, kind) + `В скольких из ${target} точек${region} ${property}?`, hits.length, [
      graphMethod(kind),
      strict ? "Проверяем именно строгий знак. Точки с нулевой производной пропускаем."
        : "Если производная равна нулю, проверяем поведение слева и справа. Монотонность может сохраняться через такую точку.",
      `Подходящие точки — ${hits.length ? "$" + pointsText(values, marked, hits) + "$" : "ни одной"}. Их количество — ${hits.length}.`,
    ], graphOf(model, kind, {
      marks: marked ? values : [], numbered: marked, bracket: bounds, solutionXs: hits,
    }));
  }
  group("marked-f", "Знак производной в отмеченных точках графика $f$",
    profiles.flatMap((model, i) => [
      countTask(model, "f", i % 2 ? -1 : 1, true, true),
      countTask(model, "f", i % 2 ? 1 : -1, true, false),
    ]));
  group("integer-f", "Знак производной в целых точках графика $f$",
    profiles.flatMap((model, i) => [
      countTask(model, "f", i % 2 ? -1 : 1, false, true),
      countTask(model, "f", i % 2 ? 1 : -1, false, false, [model.min + 1, model.max - 2]),
    ]));
  group("marked-d", "Поведение $f$ в отмеченных точках по графику $f′$",
    profiles.flatMap(model => [1, -1].map(sign => countTask(model, "f′", sign, true, false))));

  function compareTask(model, marks, high) {
    const slopes = marks.map(t => model.d(t));
    const value = (high ? Math.max : Math.min)(...slopes);
    const chosen = marks[slopes.indexOf(value)];
    return task(header(model, "f") + `В какой из точек $${list(marks)}$ производная принимает ${high ? "наибольшее" : "наименьшее"} значение?`, chosen, [
      "Представляем касательную в каждой из отмеченных точек и сравниваем наклоны.",
      "Положительный наклон больше нулевого и отрицательного. Среди отрицательных меньше тот, который даёт более крутой спуск.",
      `По наклону касательной выбираем $${x(chosen)}$.`,
    ], graphOf(model, "f", { marks, solutionXs: [chosen], solutionTangents: marks }));
  }
  group("compare", "Сравнение наклонов по графику $f$", [
    compareTask(profiles[0], [-4, -2, -1, 4], false),
    compareTask(profiles[1], [-4, -2, 1, 3], true),
    compareTask(profiles[2], [-4, -2, -1, 2], false),
    compareTask(profiles[3], [-2, -1, 1, 5], true),
    compareTask(profiles[3], [-3, -1, 1, 4], false),
  ]);

  function intervalTask(model, kind, sign, sumPoints, ends = []) {
    const parts = M.intervals(model, sign);
    const display = parts.map(([a, b]) => span(a, b, a !== model.min || ends[0], b !== model.max || ends[1]));
    const hits = range(model.min, model.max).filter(t =>
      (t !== model.min || ends[0]) && (t !== model.max || ends[1]) && parts.some(pair => onRange(t, pair)));
    const lengths = parts.map(([a, b]) => b - a);
    const ask = sumPoints ? "Запишите сумму целых $x$, входящих в эти промежутки." : "Запишите длину самого длинного из них.";
    return task(header(model, kind, ends) + `Определите промежутки ${directionNoun(sign)} $f$. ${ask}`,
      sumPoints ? M.sum(hits) : Math.max(...lengths), [
        graphMethod(kind),
        `Получаем промежутки $${display.join("$ и $")}$. Границу включаем, если функция в этой точке определена и остаётся монотонной до неё. Нуль без смены знака не разбивает промежуток.`,
        sumPoints ? `Целые $x$ — $${list(hits)}$. Их сумма равна $${n(M.sum(hits))}$.`
          : `Вычитаем левую границу из правой. Длины — $${list(lengths)}$, наибольшая — $${n(Math.max(...lengths))}$.`,
      ], graphOf(model, kind, { ends: kind === "f" ? ends : [], shading: parts, solutionXs: sumPoints ? hits : [] }));
  }
  group("interval-sum", "Сумма целых $x$ на промежутках монотонности",
    profiles.flatMap((model, i) => [1, -1].map(sign =>
      intervalTask(model, "f′", sign, true, [[false, false], [true, true], [true, false], [false, true]][i]))));
  group("interval-length-d", "Длина промежутка по графику $f′$",
    profiles.flatMap(model => [1, -1].map(sign => intervalTask(model, "f′", sign, false))));
  group("interval-length-f", "Длина промежутка по графику $f$",
    profiles.map((model, i) => intervalTask(model, "f", i % 2 ? 1 : -1, false)));

  const extremumWord = { max: "максимума", min: "минимума", all: "экстремума" };
  function localTask(model, kind, type, outcome, bounds, open = false) {
    const matches = M.extrema(model).filter(point =>
      (type === "all" || point.type === type) && (!bounds || onRange(point.x, bounds, open)));
    const hits = matches.map(point => point.x);
    const where = bounds ? ` на ${open ? "интервале" : "отрезке"} $${span(...bounds, !open, !open)}$` : "";
    const ask = outcome === "count" ? "Найдите число точек" : outcome === "sum" ? "Найдите сумму абсцисс точек" : "Найдите абсциссу точки";
    const answer = outcome === "count" ? hits.length : outcome === "sum" ? M.sum(hits) : hits[0];
    return task(header(model, kind) + `${ask} ${extremumWord[type]} функции $f$${where}.`, answer, [
      kind === "f" ? "На графике $f$ максимум — переход от подъёма к спуску, минимум — от спуска к подъёму."
        : "У максимума $f$ производная меняет знак с «+» на «−», у минимума — с «−» на «+». Касание оси без смены знака экстремума не даёт.",
      hits.length ? `Под условие подходят абсциссы $${list(hits)}$.` : "Подходящих точек нет.",
      outcome === "count" ? `Таких точек — $${answer}$.` : outcome === "sum" ? `Их сумма — $${n(answer)}$.` : `Получаем $${x(answer)}$.`,
    ], graphOf(model, kind, { bracket: bounds, openBracket: open, solutionXs: hits }));
  }
  group("local-f", "Максимумы и минимумы по графику $f$", [
    ...profiles.map((model, i) => localTask(model, "f", i % 2 ? "min" : "max", "count", [model.min + 1, model.max - 1], true)),
    ...profiles.map(model => localTask(model, "f", "all", "sum")),
  ]);
  group("local-count-d", "Число экстремумов по графику $f′$",
    ["max", "min", "all"].flatMap(type => profiles.map(model => localTask(model, "f′", type, "count", [model.min + 1, model.max - 2]))));
  group("local-x-d", "Абсцисса экстремума по графику $f′$", [
    localTask(profiles[0], "f′", "all", "x", [-3, 2]),
    localTask(profiles[1], "f′", "max", "x"),
    localTask(profiles[2], "f′", "min", "x"),
    localTask(profiles[3], "f′", "all", "x", [0, 4]),
    localTask(profiles[0], "f′", "max", "x", [1, 5]),
    localTask(profiles[1], "f′", "min", "x", [3, 6]),
  ]);

  function absoluteTask(model, type, mode, bounds) {
    const [a, b] = bounds ?? [model.min, model.max];
    const min = type === "min";
    const word = min ? "наименьшее" : "наибольшее";
    const turning = M.extrema(model).filter(p => a < p.x && p.x < b);
    const mid = turning[0]?.x;
    const best = (min ? Math.min : Math.max)(...[a, b, ...turning.map(p => p.x)].map(model.f));
    const answer = [a, b, ...turning.map(p => p.x)].find(t => M.close(model.f(t), best));
    const sign = M.behavior(model, (a + b) / 2);
    const condition = mode === "compare" ? ` Известно, что $f(${n(answer)}) ${min ? "<" : ">"} f(${n(answer === a ? b : a)})$.` : "";
    const location = span(a, b, mode !== "open", mode !== "open");
    const analysis = mode === "compare"
      ? `При $${x(mid)}$ функция имеет ${min ? "максимум" : "минимум"}. Искомое значение достигается на одном из концов. Сравнение значений на концах дано в условии.`
      : turning.length ? `До $${n(mid)}$ функция ${direction(min ? -1 : 1)}, после $${n(mid)}$ — ${direction(min ? 1 : -1)}. Поворот даёт ${word} значение на всём указанном промежутке.`
        : `На всём отрезке функция ${direction(sign)}. ${word[0].toUpperCase() + word.slice(1)} значение достигается на ${answer === a ? "левом" : "правом"} конце.`;
    return task(header(model, "f′", mode === "compare" ? [true, true] : []) +
      `При каком $x$ из $${location}$ функция $f$ принимает ${word} значение?${condition}`,
      answer, [graphMethod("f′"), analysis, `Ответ — $${x(answer)}$.`],
      graphOf(model, "f′", { bracket: bounds, solutionXs: [answer] }));
  }
  group("absolute", "Наибольшее и наименьшее значение по графику $f′$", [
    absoluteTask(profiles[0], "min", "segment", [-2, 2]),
    absoluteTask(profiles[1], "max", "segment", [0, 4]),
    absoluteTask(profiles[2], "min", "segment", [-4, -1]),
    absoluteTask(profiles[3], "min", "segment", [0, 3]),
    absoluteTask(profiles[0], "max", "segment", [-2, 2]),
    absoluteTask(profiles[1], "min", "segment", [0, 4]),
    absoluteTask(profiles[0], "max", "segment", [1, 5]),
    absoluteTask(M.profile([[-5, 2], [-2, 1], [1, 0], [3, -2], [5, -1]]), "max", "open"),
    absoluteTask(M.profile([[-6, -1], [-2, -2], [0, 0], [2, 1], [4, 2]]), "min", "open"),
  ]);
  group("absolute-ends", "Сравнение значений на концах отрезка", [
    absoluteTask(M.profile([[-5, 1], [-1, 0], [2, -3], [5, -1]]), "min", "compare"),
    absoluteTask(M.profile([[-6, 3], [-2, 0], [1, -1], [4, -1]]), "min", "compare"),
    absoluteTask(M.profile([[-4, -1], [-2, 0], [1, 2], [5, 1]]), "max", "compare"),
    absoluteTask(M.profile([[-6, -3], [-2, 0], [1, 1], [4, 1]]), "max", "compare"),
  ]);

  group("related-derivative", "Производная $g$ по касательной к $f$", [
    tangentTask({ ...tangents[0], text: "Найдите $g′(x₀)$, если $g(x) = 6f(x) − 2x + 5$.", answer: -5,
      steps: ["Дифференцируем по частям. Получаем $g′(x) = 6f′(x) − 2$.", "Подставляем наклон: $6 · (−0,5) − 2 = −5$."] }),
    tangentTask({ ...tangents[1], text: "Точка касания имеет $x₀ = 1$. Найдите $g′(1)$, если $g(x) = x² − 2f(x) + 4$.", answer: -1,
      steps: ["$g′(x) = 2x − 2f′(x)$.", "При $x = 1$ получаем $2 · 1 − 2 · 1,5 = −1$."] }),
    tangentTask({ ...tangents[2], mode: "equation", text: "Найдите $g′(x₀)$, если $g(x) = −8f(x) + 0,5x + ln 2$.", answer: -1.5,
      steps: ["Производная постоянного $ln 2$ равна нулю, поэтому $g′(x) = −8f′(x) + 0,5$.", "Подстановка даёт $−8 · 0,25 + 0,5 = −1,5$."] }),
    tangentTask({ ...tangents[3], mode: "equation", text: "Точка касания имеет $x₀ = 2$. Найдите $g′(2)$, если $g(x) = x³ + 4f(x)$.", answer: 7,
      steps: ["$g′(x) = 3x² + 4f′(x)$.", "При $x = 2$ имеем $3 · 2² + 4 · (−1,25) = 7$."] }),
    tangentTask({ ...tangents[4], mode: "equation", text: "Найдите $g′(x₀)$, если $g(x) = 3f(x) + \\frac{7}{9}$.", answer: 0,
      steps: ["Производная константы равна нулю. Значит, $g′(x) = 3f′(x)$.", "В точке касания получаем $3 · 0 = 0$."] }),
  ]);
  group("related-value", "Значение $g$ по графику $f$ и касательной", [
    tangentTask({ ...tangents[1], mode: "equation", text: "Найдите $g(x₀)$, если $g(x) = 4(f′(x) − 0,5)$.", answer: 4,
      steps: ["Подставляем $f′(x₀) = 1,5$ в выражение для $g$.", "Получаем $4 · (1,5 − 0,5) = 4$."] }),
    tangentTask({ ...tangents[0], mode: "equation", text: "Точка касания имеет $x₀ = 0$. Найдите $g(0)$, если $g(x) = f′(x) − f(x) + 3$.", answer: .5,
      steps: ["При $x₀ = 0$ касательная проходит через точку с $y = 2$. Поэтому $f(0) = 2$.", "Подставляем оба значения: $−0,5 − 2 + 3 = 0,5$."] }),
    tangentTask({ ...tangents[2], mode: "equation", text: "Точка касания имеет $x₀ = −1$. Найдите $g(−1)$, если $g(x) = 8f′(x) + 3f(x)$.", answer: 8,
      steps: ["В точке касания прямая и график имеют общую ординату. По уравнению касательной $f(−1) = 0,25 · (−1) + 2,25 = 2$.", "Подставляем: $8 · 0,25 + 3 · 2 = 8$."] }),
    tangentTask({ ...tangents[3], mode: "equation", text: "Найдите $g(x₀)$, если $g(x) = 2 − 4f′(x)$.", answer: 7,
      steps: ["Подставляем число $−1,25$ вместо $f′(x₀)$.", "Получаем $2 − 4 · (−1,25) = 7$."] }),
  ]);

  function algebraTask(question, answer, steps) {
    return task(question, answer, steps);
  }
  group("algebra-parallel", "Касательная параллельна прямой — задачи с формулой", [
    algebraTask("Касательная к параболе $y = x² + 3x − 2$ параллельна прямой $y = 7x + 1$. Найдите абсциссу точки касания.", 2,
      ["Обозначим параболу через $f$, прямую через $g$. Находим производные $f′(x) = 2x + 3$ и $g′(x) = 7$.",
       "При параллельности наклоны равны, поэтому $f′(x₀) = g′(x₀)$. Получаем $2x₀ + 3 = 7$, откуда $x₀ = 2$."]),
    algebraTask("Касательная к параболе $y = 2x² − x + 4$ параллельна прямой $y = −5x + 3$. Найдите абсциссу точки касания.", -1,
      ["Для параболы $f′(x) = 4x − 1$. Для прямой $g′(x) = −5$.",
       "По условию параллельности $f′(x₀) = g′(x₀)$. Решаем $4x₀ − 1 = −5$ и получаем $x₀ = −1$."]),
    algebraTask("Касательная к параболе $y = −x² + 5x + 2$ параллельна оси $Ox$. Найдите абсциссу точки касания.", 2.5,
      ["Для параболы $f′(x) = −2x + 5$. Ось $Ox$ задана функцией $g(x) = 0$, поэтому $g′(x) = 0$.",
       "Приравниваем производные $f′(x₀) = g′(x₀)$. Решаем $−2x₀ + 5 = 0$ и получаем $x₀ = 2,5$."]),
    algebraTask("Касательная к параболе $y = 4x² + 2$ параллельна прямой $y = 6x − 1$. Найдите абсциссу точки касания.", .75,
      ["Для параболы $f′(x) = 8x$. Для прямой $g′(x) = 6$.",
       "У параллельных прямых одинаковые наклоны, поэтому $f′(x₀) = g′(x₀)$. Из $8x₀ = 6$ получаем $x₀ = 0,75$."]),
  ]);

  function tangencySteps(fDerivative, k, derivativesEquation, valuesEquation) {
    return [
      `Обозначим функцию, к графику которой проведена касательная, через $f$, а прямую через $g$. Находим производные $f′(x) = ${fDerivative}$ и $g′(x) = ${n(k)}$.`,
      `Пусть $x₀$ — абсцисса точки касания. Составляем систему из двух уравнений.
1) $f′(x₀) = g′(x₀)$, то есть $${derivativesEquation}$.
2) $f(x₀) = g(x₀)$, то есть $${valuesEquation}$.`,
    ];
  }

  group("algebra-tangent", "Точка касания по двум уравнениям", [
    [1, 1, 2], [1, 4, 1], [1, -1, -1], [-1, 3, -2],
  ].map(([a, c, at]) => {
    const k = 3 * a * at ** 2, d = c - 2 * a * at ** 3;
    const value = a * at ** 3 + c;
    return algebraTask(`Прямая $y = ${term(k)}${signed(d)}$ касается графика $y = ${term(a, "x³")}${signed(c)}$. Найдите абсциссу точки касания.`, at, [
      ...tangencySteps(term(3 * a, "x²"), k,
        `${term(3 * a, "x₀²")} = ${n(k)}`, `${term(a, "x₀³")}${signed(c)} = ${term(k, "x₀")}${signed(d)}`),
      `Из первого уравнения получаем $x₀² = ${n(at ** 2)}$, значит, $x₀ = ±${n(Math.abs(at))}$.`,
      `Во втором уравнении при $x₀ = ${n(at)}$ получаем $f(${n(at)}) = g(${n(at)}) = ${n(value)}$. При $x₀ = ${n(-at)}$ значения $f(${n(-at)}) = ${n(-a * at ** 3 + c)}$ и $g(${n(-at)}) = ${n(-k * at + d)}$ различаются. Ответ $x₀ = ${n(at)}$.`,
    ]);
  }));
  group("parameter-a", "Коэффициент при $x²$ в условии касания", [
    [2, 1, 1, 2], [4, -2, -1, -1], [3, 2, 2, -1], [-2, 3, 4, 1],
  ].map(([a, b, c, at]) => {
    const k = 2 * a * at + b, d = c - a * at ** 2;
    return algebraTask(`Прямая $y = ${term(k)}${signed(d)}$ касается графика $y = ax²${b === 1 ? " + x" : signed(b) + "x"}${signed(c)}$. Найдите $a$.`, a, [
      ...tangencySteps(`2ax${signed(b)}`, k, `2ax₀${signed(b)} = ${n(k)}`,
        `ax₀²${b === 1 ? " + " : signed(b)}x₀${signed(c)} = ${term(k, "x₀")}${signed(d)}`),
      `Из первого уравнения получаем $2ax₀ = ${n(k - b)}$, значит $ax₀ = ${n(a * at)}$.`,
      `Во втором уравнении заменяем $ax₀²$ на $(ax₀) · x₀ = ${term(a * at, "x₀")}$. После переноса слагаемых получаем $${term(a * at, "x₀")} = ${n(c - d)}$, откуда $x₀ = ${n(at)}$.`,
      `Подставляем $x₀ = ${n(at)}$ в $ax₀ = ${n(a * at)}$. Получаем $a = ${n(a)}$.`,
    ]);
  }));
  group("parameter-c", "Свободный член в условии касания", [
    [2, 1, 3, 2], [3, -2, -4, -1], [1, 4, 5, -3], [4, -3, 6, 1],
  ].map(([a, b, c, at]) => {
    const k = 2 * a * at + b, d = c - a * at ** 2;
    const fWithoutC = a * at ** 2 + b * at;
    return algebraTask(`Прямая $y = ${term(k)}${signed(d)}$ касается графика $y = ${term(a, "x²")}${b === 1 ? " + x" : signed(b) + "x"} + c$. Найдите $c$.`, c, [
      ...tangencySteps(`${term(2 * a)}${signed(b)}`, k, `${term(2 * a, "x₀")}${signed(b)} = ${n(k)}`,
        `${term(a, "x₀²")}${b === 1 ? " + " : signed(b)}x₀ + c = ${term(k, "x₀")}${signed(d)}`),
      `Из первого уравнения получаем $${term(2 * a, "x₀")} = ${n(k - b)}$, откуда $x₀ = ${n(at)}$.`,
      `Подставляем $x₀ = ${n(at)}$ во второе уравнение. Получаем $${n(fWithoutC)} + c = ${n(k * at + d)}$, откуда $c = ${n(c)}$.`,
    ]);
  }));
  group("parameter-b", "Коэффициент при $x$ и выбор точки касания", [
    [2, 3, 1, 2], [3, -4, 5, 1], [1, 2, -2, -3], [4, -1, 7, -2],
  ].map(([a, b, c, at]) => {
    const k = 2 * a * at + b, d = c - a * at ** 2;
    const side = at > 0 ? "положительна" : "отрицательна";
    return algebraTask(`Прямая $y = ${term(k)}${signed(d)}$ касается графика $y = ${term(a, "x²")} + bx${signed(c)}$. Абсцисса касания ${side}. Найдите $b$.`, b, [
      ...tangencySteps(`${term(2 * a)} + b`, k, `${term(2 * a, "x₀")} + b = ${n(k)}`,
        `${term(a, "x₀²")} + bx₀${signed(c)} = ${term(k, "x₀")}${signed(d)}`),
      `Из первого уравнения выражаем $b = ${n(k)} − ${term(2 * a, "x₀")}$.`,
      `Подставляем $b$ во второе уравнение. Получаем $${term(a, "x₀²")} + (${n(k)} − ${term(2 * a, "x₀")}) · x₀${signed(c)} = ${term(k, "x₀")}${signed(d)}$. Слагаемые с $x₀$ в первой степени сокращаются, остаётся $${term(a, "x₀²")} = ${n(c - d)}$. Значит, $x₀² = ${n(at ** 2)}$ и $x₀ = ±${n(Math.abs(at))}$.`,
      `Из двух корней выбираем $x₀ = ${n(at)}$ по условию о знаке абсциссы. Подставляем его в $b = ${n(k)} − ${term(2 * a, "x₀")}$ и получаем $b = ${n(b)}$.`,
    ]);
  }));

  for (const { id, variants } of groups) {
    variants.forEach((entry, i) => { entry.id = `${id}-${i + 1}`; });
  }
  return { groups };
})();
