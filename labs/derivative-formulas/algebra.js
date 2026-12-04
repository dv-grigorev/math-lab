window.DerivativeAlgebra = (() => {
  const t = String.raw;
  const n = value => String(value).replace(".", "{,}");
  const signed = (value, term = "") => value === 0 ? "" : `${value > 0 ? "+" : "-"}${term && Math.abs(value) === 1 ? "" : n(Math.abs(value))}${term}`;
  const at = value => `(${n(value)})`;
  const wrap = (type, argument) => ({
    root: t`\sqrt{${argument}}`,
    cube: t`\sqrt[3]{${argument}}`,
    log: t`\log_2(${argument})`,
    logDown: t`\log_{0{,}5}(${argument})`,
    inverse: t`\frac1{${argument}}`,
  })[type];

  const types = {
    root: ["Квадратный корень возрастает при неотрицательном аргументе.", Math.sqrt],
    cube: ["Кубический корень возрастает при любом аргументе.", Math.cbrt],
    log: ["Логарифм по основанию 2 возрастает при положительном аргументе.", Math.log2],
    logDown: ["Логарифм по основанию 0,5 убывает при положительном аргументе.", value => -Math.log2(value)],
    inverse: ["Обратная пропорциональность убывает при положительном аргументе: у большего числа обратное меньше.", value => 1 / value],
  };

  function build({ id, coefficients: [a, b, c], type, extreme, bounds, domain, example = false, expanded = true, additional = false }) {
    const h = -b / (2 * a);
    const k = a * h ** 2 + b * h + c;
    const topic = bounds ? "segment" : "extrema";
    const [monotonicity, evaluateOuter] = types[type];
    const increasing = type !== "logDown" && type !== "inverse";
    const wantMax = (extreme === "max") === increasing;
    const target = wantMax ? "наибольший" : "наименьший";
    const coefficient = signed(a, "x^2").replace(/^\+/, "");
    const polynomial = coefficient + signed(b, "x") + signed(c);
    const binomial = `x${signed(-h)}`;
    const square = `${signed(a, `(${binomial})^2`).replace(/^\+/, "")}${signed(k)}`;
    const inside = !bounds || (bounds[0] <= h && h <= bounds[1]);
    const takeVertex = inside && (wantMax === (a < 0));
    const evaluateInner = x => a * x ** 2 + b * x + c;
    const endpoint = bounds?.reduce((best, x) => (wantMax ? evaluateInner(x) > evaluateInner(best) : evaluateInner(x) < evaluateInner(best)) ? x : best);
    const x = takeVertex ? h : endpoint;
    const argument = evaluateInner(x);
    const answer = bounds ? evaluateOuter(argument) : x;
    const opposite = a > 0 ? "вверх" : "вниз";
    const vertexType = a > 0 ? "наименьшее" : "наибольшее";
    const polynomialAt = value => `${n(a)}${at(value)}^2${signed(b, at(value))}${signed(c)}`;
    const squareAt = value => t`${n(a)}\cdot(${n(value)}${signed(-h)})^2${signed(k)}`;
    function compareEnds(substitute) {
      if (takeVertex) return t`В точке $x=${n(h)}$ получаем нужный аргумент $q(${n(h)})=${n(k)}$.`;
      const [left, right] = bounds;
      return t`Считаем значения в концах: $q(${n(left)})=${substitute(left)}=${n(evaluateInner(left))}$ и $q(${n(right)})=${substitute(right)}=${n(evaluateInner(right))}$. Нужный аргумент равен $${n(argument)}$, он достигается при $x=${n(x)}$.`;
    }
    const vertexLocation = !bounds
      ? ""
      : inside
        ? t`Вершина $x=${n(h)}$ принадлежит отрезку $[${bounds.map(n).join(";")}]$.`
        : t`Вершина $x=${n(h)}$ лежит за пределами отрезка $[${bounds.map(n).join(";")}]$. На всём отрезке парабола монотонна, поэтому проверяем концы.`;
    const normalized = `x^2${signed(b / a, "x")}`;
    const group = a === 1 ? "" : n(a);
    const squareSteps = !expanded || b === 0
      ? [t`В аргументе уже выделен квадрат: $q(x)=${square}$.`]
      : [
          t`Смотрим на часть $${normalized}$ после вынесения коэффициента при $x^2$. Половина коэффициента при $x$ равна $${n(b / (2 * a))}$, её квадрат равен $${n(h ** 2)}$.`,
          t`По формуле квадрата двучлена $${normalized}=(${binomial})^2-${n(h ** 2)}$. Подставляем в аргумент: $q(x)=${group}(\,(${binomial})^2-${n(h ** 2)}\,)${signed(c)}$. После раскрытия внешних скобок получаем $q(x)=${square}$.`,
        ];
    const squareChoice = takeVertex
      ? t`Квадрат $(${binomial})^2$ неотрицателен и равен нулю только при $x=${n(h)}$. Коэффициент $a=${n(a)}$ ${a > 0 ? "положителен, поэтому при нулевом квадрате аргумент наименьший" : "отрицателен, поэтому при нулевом квадрате аргумент наибольший"}.`
      : t`На отрезке квадрат $(${binomial})^2$ сравниваем по расстоянию от точки $${n(h)}$. ${inside ? "Самая дальняя точка от вершины находится на одном из концов." : "Все точки отрезка лежат с одной стороны от вершины, поэтому крайние расстояния достигаются в концах."}`;
    const endpointChoice = bounds && inside && !takeVertex
      ? "Нужно значение, противоположное значению в вершине. На каждой стороне от вершины оно может достигаться только в крайней точке отрезка."
      : "";
    const vertexSubstitution = polynomialAt(h);
    const qShown = expanded ? polynomial : square;
    const expand = expanded ? [] : [
      t`По формуле квадрата двучлена $(${binomial})^2=${normalized}${signed(h ** 2)}$. Подставляем и приводим подобные: $q(x)=${polynomial}$.`,
    ];
    return {
      id, topic, extreme, bounds: bounds?.map(n), method: "algebra", additional, example,
      skill: "Без производной · квадратичный аргумент",
      expression: wrap(type, qShown), answer,
      steps: [
        ["Определим, какое значение аргумента искать.",
          t`Обозначим аргумент через $q(x)=${qShown}$.`,
          `${monotonicity} Поэтому для ${extreme === "max" ? "максимума" : "минимума"} исходной функции ищем ${target} аргумент.`],
        ["Способ 1. Выделим полный квадрат.", ...squareSteps, squareChoice, ...[vertexLocation].filter(Boolean), compareEnds(squareAt)],
        ["Способ 2. Найдём вершину параболы.", ...expand,
          t`Записываем аргумент в стандартном виде: $q(x)=${polynomial}$. Здесь $a=${n(a)}$, $b=${n(b)}$, $c=${n(c)}$. Ветви направлены ${opposite}, поэтому в вершине ${vertexType} значение аргумента.`,
          t`Абсцисса вершины $x_0=-\frac{b}{2a}=-\frac{${at(b)}}{2\cdot${at(a)}}=${n(h)}$.`,
          t`Подставляем её в исходный трёхчлен: $q(${n(h)})=${vertexSubstitution}=${n(a * h ** 2)}${signed(b * h)}${signed(c)}=${n(k)}$.`,
          ...[vertexLocation, endpointChoice].filter(Boolean), compareEnds(polynomialAt)],
        ["Проверим допустимость и запишем ответ.", domain[0].toUpperCase() + domain.slice(1) + ".", bounds
          ? t`Подставляем найденный аргумент в исходную функцию: $f(${n(x)})=${wrap(type, n(argument))}=${n(answer)}$. Ответ $${n(answer)}$.`
          : t`При $x=${n(x)}$ нужное значение аргумента достигается в допустимой точке. Монотонность внешней функции даёт требуемую точку экстремума. Записываем её абсциссу $${n(answer)}$.`],
      ],
    };
  }

  const original = [
    { id: "segment-root", coefficients: [1, -2, 10], type: "root", extreme: "min", bounds: [-2, 5],
      domain: "Подкоренное выражение не меньше 9 на всём отрезке", example: true, expanded: false },
    { id: "segment-nondifferentiable", coefficients: [1, -2, 1], type: "cube", extreme: "min", bounds: [-1, 4],
      domain: "Кубический корень определён на всём отрезке, в том числе при нулевом аргументе", expanded: false },
    { id: "extrema-square-root", coefficients: [1, 4, 5], type: "root", extreme: "min",
      domain: "подкоренное выражение не меньше 1 при любом $x$", expanded: false },
    { id: "extrema-nondifferentiable", coefficients: [1, 6, 9], type: "cube", extreme: "min",
      domain: "кубический корень вычисляется при любом действительном аргументе", expanded: false },
  ].map(build);

  const extra = [
    { id: "segment-algebra-square", coefficients: [2, -8, 24], type: "root", extreme: "min", bounds: [-1, 4],
      domain: "Подкоренное выражение $2(x-2)^2+16$ положительно на всём отрезке", example: true },
    { id: "segment-algebra-concave", coefficients: [-1, 2, 15], type: "root", extreme: "max", bounds: [-3, 5],
      domain: "Из $16-(x-1)^2\u22650$ получаем $|x-1|\u22644$. Это как раз заданный отрезок", example: true },
    { id: "segment-algebra-outside", coefficients: [1, -8, 21], type: "root", extreme: "min", bounds: [0, 2],
      domain: "Подкоренное выражение $(x-4)^2+5$ положительно на всём отрезке", example: true },
    { id: "segment-algebra-far-end", coefficients: [1, 2, 1], type: "root", extreme: "max", bounds: [-3, 4],
      domain: "Подкоренное выражение — квадрат, поэтому функция определена на всём отрезке" },
    { id: "segment-algebra-log", coefficients: [-1, 2, 7], type: "log", extreme: "max", bounds: [0, 3],
      domain: "На отрезке $|x-1|\\le2$, поэтому $8-(x-1)^2\\ge4>0$", example: true },
    { id: "segment-algebra-inverse", coefficients: [1, -4, 6], type: "inverse", extreme: "max", bounds: [0, 5],
      domain: "Знаменатель $(x-2)^2+2$ больше нуля на всём отрезке" },
    { id: "extrema-algebra-log", coefficients: [-1, -4, 5], type: "log", extreme: "max",
      domain: t`из $9-(x+2)^2>0$ получаем $|x+2|<3$, то есть $-5<x<1$`, example: true },
    { id: "extrema-algebra-log-down", coefficients: [1, -3, 4], type: "logDown", extreme: "max",
      domain: "наименьший возможный аргумент положителен, поскольку дискриминант $9-16=-7<0$ и старший коэффициент положителен", example: true },
    { id: "extrema-algebra-concave", coefficients: [-2, -4, 16], type: "root", extreme: "max",
      domain: t`из $18-2(x+1)^2\ge0$ получаем $|x+1|\le3$, то есть $-4\le x\le2$` },
    { id: "extrema-algebra-inverse", coefficients: [2, 10, 15], type: "inverse", extreme: "max",
      domain: "дискриминант знаменателя $100-120=-20<0$, а его старший коэффициент положителен" },
  ].map(item => build({ ...item, additional: true }));

  return { original: Object.fromEntries(original.map(task => [task.id, task])), extra };
})();
