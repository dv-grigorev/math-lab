(() => {
  const M = window.DerivativeGraphs;
  const { groups } = window.DerivativeBank;
  const topics = [
    { id: "tangent", title: "Касательная и её наклон", groups: [
      "grid-slope", "origin-slope", "line-slope", "parallel-x", "parallel-count",
      "related-value", "related-derivative", "algebra-parallel", "algebra-tangent",
      "parameter-c", "parameter-a", "parameter-b",
    ]},
    { id: "function", title: "Дан график функции f", groups: [
      "marked-f", "integer-f", "horizontal-f", "zeros-f", "compare", "interval-length-f", "local-f",
    ]},
    { id: "derivative", title: "Дан график производной f′", groups: [
      "marked-d", "interval-sum", "interval-length-d", "local-x-d", "local-count-d", "absolute", "absolute-ends",
    ]},
  ];
  const byGroup = new Map(groups.map(group => [group.id, group]));
  const topicFor = group => topics.find(topic => topic.groups.includes(group))?.id;
  const $ = id => document.getElementById(id);
  const tabs = Array.from($("tabs").querySelectorAll("button"));
  const fmt = Lab.fmt;
  const superscripts = { "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "ⁿ": "n", "ᵃ": "a", "⁻": "-" };
  const subscripts = "₀₁₂₃₄₅₆₇₈₉";
  const symbols = { "−": "-", "′": "'", "·": "\\cdot ", "±": "\\pm ", "Δ": "\\Delta ",
    "≠": "\\ne ", "≈": "\\approx " };
  function toLatex(formula) {
    return formula
      .replace(/[¹²³⁴⁵ⁿᵃ⁻]+/g, group => "^{" + Array.from(group, char => superscripts[char]).join("") + "}")
      .replace(/[₀-₉]+/g, group => "_{" + Array.from(group, char => subscripts.indexOf(char)).join("") + "}")
      .replace(/[−′·±Δ≠≈]/g, char => symbols[char])
      .replace(/\bln(?=\s)/g, "\\ln")
      .replace(/(\d),(?=\d)/g, "$1{,}");
  }
  const displayedText = new WeakMap();
  function setMathText(element, text) {
    if (displayedText.get(element) === text) return;
    const content = document.createDocumentFragment();
    let last = 0;
    for (const match of text.matchAll(/\$([^$]+)\$([.,;:!?)]*)/g)) {
      const [marked, formula, punctuation] = match;
      content.append(text.slice(last, match.index));
      const span = document.createElement("span");
      // Keep punctuation with the last part of the formula when it wraps.
      const suffix = punctuation ? `\\text{${punctuation}}` : "";
      katex.render(toLatex(formula) + suffix, span, { throwOnError: false });
      content.append(span);
      last = match.index + marked.length;
    }
    content.append(text.slice(last));
    element.replaceChildren(content);
    displayedText.set(element, text);
  }
  const theoryModel = M.profile([[-6, 2], [-4, 1], [-3, 0], [-1, -2], [1, 0], [3, 2], [4, 0], [6, 2]], 0);
  const theory = [
    { id: "slope", title: "Наклон касательной", kind: "f", triangle: true,
      group: "grid-slope", exercise: "Предскажите знак наклона при $x = −4$, $x = −1$ и $x = 1$. Передвиньте точку по графику или ползунком и проверьте себя.", paragraphs: [
      "Производная $f′(x₀)$ равна угловому коэффициенту касательной к графику $f$ в точке с абсциссой $x₀$.",
      "Выберите на касательной две точки. При движении слева направо $Δx$ положительно. Если вторая точка ниже первой, $Δy$ отрицательно.",
      "Поделите изменение высоты на изменение абсциссы. Получите $f′(x₀) = \\frac{Δy}{Δx}$. В уравнении касательной $y = kx + b$ это число $k$.",
      "Касательная проходит через $(x₀; f(x₀))$, поэтому её можно записать как $y = f(x₀) + f′(x₀)(x − x₀)$. У параллельных прямых одинаковый угловой коэффициент.",
    ]},
    { id: "powers", title: "Производные степенных функций", group: "algebra-tangent",
      exercise: "Найдите производную $f(x) = −2x³ + 3x² − 5x + 8$. Затем составьте систему для точки касания с прямой $g(x) = −5x + 9$.",
      paragraphs: [
        "Правило степени. Для натурального $n$ на всей числовой прямой выполняется $(xⁿ)′ = n · xⁿ⁻¹$. Например, $(x)′ = 1$, $(x²)′ = 2x$, $(x³)′ = 3x²$.",
        "Для любого вещественного показателя $a$ при $x > 0$ действует $(xᵃ)′ = a · xᵃ⁻¹$. Например, $(\\sqrt{x})′ = \\frac{1}{2\\sqrt{x}}$. Для обратной степени $(\\frac{1}{x})′ = −\\frac{1}{x²}$ при $x ≠ 0$.",
        "Производная константы равна нулю. Постоянный множитель сохраняем, сумму и разность дифференцируем по слагаемым.",
        "Например, для $f(x) = 2x³ − 5x² + 4x − 7$ получаем $f′(x) = 6x² − 10x + 4$. Для прямой $g(x) = kx + b$ имеем $g′(x) = k$.",
        "В точке касания с абсциссой $x₀$ составляем систему.\n1) $f′(x₀) = g′(x₀)$ — производные равны.\n2) $f(x₀) = g(x₀)$ — значения функций равны.\nРешаем оба уравнения совместно.",
      ]},
    { id: "sign-f", title: "Знак производной по графику $f$", kind: "f",
      group: "marked-f", exercise: "При $x = −3$, $x = 1$ и $x = 4$ касательные горизонтальны. Определите, где функция продолжает возрастать, и проверьте на модели.", paragraphs: [
      "На графике $f$ смотрим на наклон. Касательная идёт вверх — $f′(x₀) > 0$. Касательная идёт вниз — $f′(x₀) < 0$. Горизонтальная касательная — $f′(x₀) = 0$.",
      "На промежутке, где $f′$ всюду положительна, функция возрастает. Где $f′$ всюду отрицательна, функция убывает.",
    ]},
    { id: "sign-d", title: "Поведение $f$ по графику $f′$", kind: "f′",
      group: "marked-d", exercise: "Определите, как ведёт себя $f$ в окрестности $x = −4$, $x = 0$ и $x = 3$. Проверьте ответ, передвинув точку по графику $f′$.", paragraphs: [
      "Высота графика $f′$ при заданном $x$ равна производной $f′(x)$. Выше оси $Ox$ производная положительна, ниже — отрицательна.",
      "Даже на нисходящем участке графика $f′$ функция $f$ возрастает, если этот участок выше оси. Посмотрите, например, на $x = −4$.",
      "Разметьте область определения по знакам $f′$. Для промежутка монотонности включайте граничную точку, если она принадлежит области определения $f$ и монотонность продолжается до неё. Изолированный нуль без смены знака не разрывает промежуток.",
    ]},
    { id: "paired", title: "Функция и её производная", kind: "f", paired: true,
      group: "marked-d", exercise: "Сравните $x = −3$, $x = 1$ и $x = 4$. В каждой точке $f′$ равна нулю. Проверьте, где $f$ меняет направление, а где продолжает возрастать.", paragraphs: [
      "Обе точки движутся по одной абсциссе $x₀$. Наверху виден наклон касательной к $f$, внизу — его числовое значение на графике $f′$.",
      "Когда касательная направлена вверх, нижняя точка выше оси $Ox$. Когда касательная направлена вниз, точка ниже оси. Горизонтальной касательной соответствует точка на оси $Ox$.",
      "Передвиньте точку ползунком или нажмите на любой из графиков. Проследите, как пересечение или касание оси на нижнем графике связано с поведением верхнего.",
    ]},
    { id: "extrema", title: "Экстремумы и концы отрезка", kind: "f′",
      group: "local-count-d", exercise: "Определите, где у $f$ максимум, а где минимум, среди точек $x = −3$, $x = 1$ и $x = 4$. Проверьте ответ на модели.", paragraphs: [
      "Переход $f′$ с «+» на «−» даёт максимум $f$. Переход с «−» на «+» даёт минимум $f$. Касание оси без смены знака не даёт экстремума.",
      "Чтобы найти наибольшее или наименьшее значение $f$ на отрезке, учитывайте и его концы. На возрастающем отрезке минимум достигается слева, максимум справа. На убывающем — наоборот.",
      "Если после анализа знаков осталось несколько возможных точек, сравните значения $f$ в них. В задачах на это сравнение могут дать дополнительное условие о значениях на концах.",
    ]},
  ];
  const url = Lab.urlState;
  const validTabs = tabs.map(button => button.dataset.tab);
  const initialTab = url.get("tab", "theory");
  const defaultState = { tab: "theory", lesson: "slope", topic: topics[0].id, taskId: "", x: -1, predict: false };
  const savedGroup = url.get("group", "");
  const firstVariant = initialTab === "practice" ? 1 : 0;
  const legacyTask = byGroup.get(savedGroup)?.variants[firstVariant].id ?? "";
  const savedTask = url.get("task", legacyTask);
  const state = {
    ...defaultState,
    tab: validTabs.includes(initialTab) ? initialTab : defaultState.tab,
    lesson: url.get("lesson", defaultState.lesson),
    topic: topicFor(savedTask.replace(/-\d+$/, "")) ?? topicFor(savedGroup) ??
      (topics.some(topic => topic.id === savedGroup) ? savedGroup : defaultState.topic),
    taskId: savedTask,
    x: url.getNum("x", defaultState.x, -5.9, 5.9),
    predict: url.get("hide", "") === "1",
  };
  if (!theory.some(lesson => lesson.id === state.lesson)) state.lesson = defaultState.lesson;
  let step = 0, solved = false, message = "", statusClass = "";
  const plots = [$("plot"), $("plot-derivative")];
  const graphLayouts = new Map();
  let selectTab = "";
  let entries = [];

  const slider = Lab.slider($("point-slider"), {
    label: "Абсцисса точки", min: -5.9, max: 5.9, value: state.x, step: 0.1,
    onInput(value) { state.x = value; update(); },
  });
  setMathText(slider.el.querySelector("label"), "Абсцисса точки $x₀$");
  setMathText($("derivative-label"), "$y = f′(x)$");
  const nearestExtremum = t => M.extrema(theoryModel).find(point => M.close(point.x, t));
  const pointBehavior = t => {
    const sign = M.behavior(theoryModel, t);
    if (sign) return sign > 0 ? "$f$ возрастает в окрестности точки." : "$f$ убывает в окрестности точки.";
    const point = nearestExtremum(t);
    return point?.type === "max" ? "Это точка максимума $f$." : "Это точка минимума $f$.";
  };

  let currentParagraphs = [];
  function setText(paragraphs) {
    if (paragraphs.length === currentParagraphs.length &&
        paragraphs.every((text, i) => text === currentParagraphs[i])) return;
    currentParagraphs = paragraphs;
    $("body").replaceChildren(...paragraphs.map(text => {
      const p = document.createElement("p");
      setMathText(p, text);
      return p;
    }));
  }

  function dropdown() {
    if (selectTab !== state.tab) {
      const options = state.tab === "theory" ? theory : topics;
      $("topic").replaceChildren(...options.map(({ id, title }) => new Option(title.replaceAll("$", ""), id)));
      selectTab = state.tab;
    }
    $("topic").value = state.tab === "theory" ? state.lesson : state.topic;
  }

  function update() {
    const inTheory = state.tab === "theory";
    const inPractice = state.tab === "practice";
    const topic = topics.find(item => item.id === state.topic);
    const lesson = theory.find(item => item.id === state.lesson);
    const paired = inTheory && Boolean(lesson.paired);
    let graph, show;
    dropdown();
    tabs.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.tab === state.tab)));
    $("lesson-task").hidden = !inTheory;
    $("navigation").hidden = inTheory;
    $("answer-form").hidden = !inPractice;
    $("reveal").hidden = inTheory;
    $("theory-controls").hidden = !inTheory;
    plots.forEach(plot => plot.classList.toggle("interactive", inTheory));
    $("paired-graph").hidden = !paired;
    $("stage").classList.toggle("paired", paired);
    if (inTheory) {
      setMathText($("heading"), lesson.title);
      setText(lesson.paragraphs);
      setMathText($("lesson-question"), lesson.exercise);
      $("steps").hidden = true;
      if (lesson.kind) {
        $("predict").checked = state.predict;
        slider.set(state.x);
        const slope = theoryModel.d(state.x);
        const relation = M.close(slope, +slope.toFixed(4)) ? "=" : "≈";
        setMathText($("reading"), state.predict ? "Предскажите знак производной и поведение функции." :
          `$x₀ = ${fmt(state.x)}$. $f′(x₀) ${relation} ${fmt(slope, 4)}$. ${pointBehavior(state.x)}`);
        graph = { model: theoryModel, kind: lesson.kind, probe: state.x, triangle: lesson.triangle, paired };
      }
    } else {
      entries = topic.groups.map(id => byGroup.get(id)).flatMap(entry => {
        const variants = inPractice ? entry.variants.slice(1) : entry.variants.slice(0, 1);
        return variants.map(task => ({ ...task, title: entry.title }));
      });
      const index = Math.max(0, entries.findIndex(entry => entry.id === state.taskId));
      const entry = entries[index];
      state.taskId = entry.id;
      setMathText($("heading"), entry.title);
      setText([entry.question]);
      $("counter").textContent = `${index + 1} из ${entries.length}`;
      $("previous").disabled = index === 0;
      $("next").disabled = index === entries.length - 1;
      $("reveal").textContent = step === 0
        ? (inPractice ? "Показать решение" : "Начать разбор")
        : step < entry.steps.length ? "Следующий шаг" : "Свернуть решение";
      $("steps").hidden = step === 0;
      $("steps").replaceChildren(...entry.steps.slice(0, step).map((text, i) => {
        const li = document.createElement("li");
        setMathText(li, text);
        li.classList.toggle("cur", i === step - 1);
        return li;
      }));
      $("status").textContent = message;
      $("status").className = `status ${statusClass}`;
      graph = entry.graph;
      show = solved || step === entry.steps.length;
    }
    $("stage").hidden = !graph;
    $("layout").classList.toggle("no-graph", !graph);
    $("layout").classList.toggle("dg-task", !inTheory && Boolean(graph));
    if (graph) {
      setMathText($("graph-label"), `$y = ${graph.kind}(x)$`);
      setMathText($("graph-note"), graph.graphNote ?? "");
      $("graph-note").hidden = !graph.graphNote;
      graphLayouts.set(plots[0], drawDerivativeGraph(plots[0], graph, show));
      if (paired) {
        graphLayouts.set(plots[1], drawDerivativeGraph(plots[1], { ...graph, kind: "f′" }));
      }
    }
    url.set({
      tab: inTheory ? null : state.tab, lesson: inTheory && state.lesson !== defaultState.lesson ? state.lesson : null,
      group: !inTheory ? state.topic : null,
      task: !inTheory ? state.taskId : null, x: inTheory && state.x !== defaultState.x ? state.x : null,
      hide: inTheory && state.predict ? 1 : null,
    });
  }

  function clearAnswer() {
    step = 0;
    solved = false;
    message = statusClass = "";
    $("answer").value = "";
  }
  $("tabs").addEventListener("click", event => {
    const tab = event.target.dataset.tab;
    if (!tab || state.tab === tab) return;
    state.tab = tab;
    state.taskId = "";
    clearAnswer();
    update();
  });
  $("lesson-practice").addEventListener("click", () => {
    state.tab = "practice";
    const { group } = theory.find(lesson => lesson.id === state.lesson);
    state.topic = topicFor(group);
    state.taskId = byGroup.get(group).variants[1].id;
    clearAnswer();
    update();
    $("heading").scrollIntoView({ block: "nearest" });
  });
  $("topic").addEventListener("change", event => {
    if (state.tab === "theory") state.lesson = event.target.value;
    else {
      state.topic = event.target.value;
      state.taskId = "";
      clearAnswer();
    }
    update();
  });
  function go(delta) {
    const index = entries.findIndex(entry => entry.id === state.taskId);
    if (!entries[index + delta]) return;
    state.taskId = entries[index + delta].id;
    clearAnswer();
    update();
  }
  $("previous").addEventListener("click", () => go(-1));
  $("next").addEventListener("click", () => go(1));
  $("reset").addEventListener("click", () => {
    Object.assign(state, defaultState);
    clearAnswer();
    update();
  });
  $("predict").addEventListener("change", event => {
    state.predict = event.target.checked;
    update();
  });
  $("reveal").addEventListener("click", () => {
    const entry = entries.find(task => task.id === state.taskId);
    step = (step + 1) % (entry.steps.length + 1);
    update();
  });
  $("answer-sign").addEventListener("click", () => {
    const input = $("answer");
    const value = input.value.trimStart();
    input.value = /^[-−–]/.test(value) ? value.slice(1) : "−" + value.replace(/^\+/, "");
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  });
  $("answer-form").addEventListener("submit", event => {
    event.preventDefault();
    const entry = entries.find(task => task.id === state.taskId);
    const answer = M.parseNumber($("answer").value);
    solved = Number.isFinite(answer) && M.close(answer, entry.answer);
    statusClass = solved ? "win" : "miss";
    message = solved ? "Верно." : Number.isFinite(answer) ? "Пока нет. Попробуйте ещё раз."
      : "Введите число. Для обыкновенной дроби разделите числитель и знаменатель косой чертой.";
    update();
  });

  function selectPoint(event) {
    const plot = event.currentTarget;
    const graphLayout = graphLayouts.get(plot);
    const { left, width } = plot.getBoundingClientRect();
    const offset = (event.clientX - left) * graphLayout.width / width;
    const t = graphLayout.xMin + (offset - graphLayout.inset) / graphLayout.plotWidth *
      (graphLayout.xMax - graphLayout.xMin);
    const value = Math.max(-5.9, Math.min(5.9, Math.round(t * 10) / 10));
    if (value !== state.x) {
      state.x = value;
      update();
    }
  }
  for (const plot of plots) {
    plot.addEventListener("pointerdown", event => {
      if (state.tab !== "theory" || !event.isPrimary || event.button !== 0) return;
      plot.setPointerCapture(event.pointerId);
      selectPoint(event);
    });
    plot.addEventListener("pointermove", event => {
      if (state.tab === "theory" && plot.hasPointerCapture(event.pointerId)) selectPoint(event);
    });
  }
  Lab.copyLink($("copy"));
  update();
})();
