(() => {
  const { urlState } = Lab;
  const theory = window.DerivativeTheory;
  const { exercises, normalizeDecimal } = window.DerivativeApplications;
  const tasks = [...window.FormulaExercises, ...exercises];
  const topics = [
    { id: "formulas", title: "Формулы производных" },
    { id: "segment", title: "Наибольшее и наименьшее значения" },
    { id: "extrema", title: "Точки максимума и минимума" },
  ];
  const skills = [{ id: "", title: "Все правила" }, ...theory.slice(0, 6)];
  const methods = [
    { id: "", title: "Все способы" },
    { id: "derivative", title: "Через производную" },
    { id: "algebra", title: "Без производной" },
  ];
  const methodOf = task => task.method ?? "derivative";
  const $ = id => document.getElementById(id);
  const tabs = [...$("tabs").querySelectorAll("button")];
  const validTabs = tabs.map(button => button.dataset.tab);
  const defaultState = {
    tab: "theory", lesson: "basic", topic: "formulas", skill: "", method: "", task: "",
    choice: null, answer: "", submitted: false, step: 0,
  };
  const state = { ...defaultState };
  const valid = (value, items, fallback) => items.includes(value) ? value : fallback;
  state.lesson = valid(urlState.get("lesson", ""), theory.map(lesson => lesson.id), state.lesson);
  state.topic = valid(urlState.get("topic", ""), topics.map(topic => topic.id), state.topic);
  state.skill = valid(urlState.get("skill", ""), skills.map(skill => skill.id), state.skill);
  state.method = valid(urlState.get("method", ""), methods.map(method => method.id), state.method);
  const linkedTask = tasks.find(task => task.id === urlState.get("task", ""));
  state.tab = valid(urlState.get("tab", ""), validTabs, linkedTask ? "practice" : state.tab);
  if (linkedTask) {
    state.topic = linkedTask.topic;
    if (state.skill && state.skill !== linkedTask.skill) state.skill = "";
    if (state.method && state.method !== methodOf(linkedTask)) state.method = "";
    state.task = linkedTask.id;
  }

  const tex = value => "$" + value + "$";
  function math(element, text) {
    element.textContent = text;
    renderMathInElement(element, {
      delimiters: [{ left: "$", right: "$", display: false }],
      strict: "ignore",
    });
    return element;
  }
  const node = (tag, text) => math(document.createElement(tag), text);

  const renderedOptions = new WeakMap();
  function setOptions(select, options, value) {
    if (renderedOptions.get(select) !== options) {
      select.replaceChildren(...options.map(option => new Option(option.title, option.id)));
      renderedOptions.set(select, options);
    }
    select.value = value;
  }

  function showLesson(lesson) {
    $("lesson-title").textContent = lesson.title;
    const blocks = [];
    if (lesson.formulas) {
      const formulas = document.createElement("div");
      formulas.className = "trainer-formulas";
      for (const row of lesson.formulas) {
        const line = document.createElement("div");
        line.append(...row.map(formula => node("span", tex(formula))));
        formulas.append(line);
      }
      blocks.push(formulas);
    }
    blocks.push(...(lesson.paragraphs ?? []).map(paragraph => node("p", paragraph)));
    $("lesson-body").replaceChildren(...blocks);
  }

  function signTable(rows) {
    const table = document.createElement("table");
    table.className = "trainer-signs";
    table.setAttribute("aria-label", "Знаки производной на интервалах");
    const header = table.createTHead().insertRow();
    header.append(node("th", "Интервал"), node("th", "$f'$"), node("th", "Почему такой знак"));
    for (const cell of header.cells) cell.scope = "col";
    const body = table.createTBody();
    for (const [interval, sign, explanation] of rows) {
      const row = body.insertRow();
      const label = node("th", tex(interval));
      label.scope = "row";
      row.append(label, node("td", tex(sign) + (sign === "+" ? "  ↗" : "  ↘")), node("td", explanation));
    }
    return table;
  }

  function numberLine(rows, task) {
    const figure = document.createElement("figure");
    figure.className = "trainer-number-line";
    figure.setAttribute("aria-label", "Числовая прямая со знаками производной и поведением функции");
    const track = document.createElement("div");
    track.className = "trainer-line-track";
    track.classList.toggle("many-intervals", rows.length >= 4);
    track.dataset.intervals = rows.length;
    track.setAttribute("aria-hidden", "true");
    figure.append(track);
    const intervals = rows.map(([interval]) => interval.slice(1, -1).split(";"));
    const bounds = [intervals[0][0], ...intervals.map(([, right]) => right)];
    const axis = document.createElement("div");
    axis.className = "trainer-line-axis";
    track.append(axis);

    function place(element, className, position) {
      element.className = className;
      element.style.setProperty("--position", `${100 * position / rows.length}%`);
      track.append(element);
    }

    place(node("span", "$f'(x)$"), "trainer-line-label trainer-line-sign", 0);
    place(node("span", "$f(x)$"), "trainer-line-label trainer-line-motion", 0);
    place(node("span", "$x$"), "trainer-line-label trainer-line-x", rows.length);

    rows.forEach(([, sign], index) => {
      const positive = sign === "+";
      const color = positive ? " positive" : " negative";
      place(node("span", positive ? "+" : "−"), "trainer-line-sign" + color, index + 0.5);
      const motion = document.createElement("span");
      const arrow = node("span", positive ? "↗" : "↘");
      arrow.className = "trainer-line-arrow";
      const label = node("span", positive ? "возрастает" : "убывает");
      label.className = "trainer-line-description";
      if (positive) label.classList.add("trainer-line-long");
      motion.append(arrow, label);
      if (positive) {
        const short = node("span", "растёт");
        short.className = "trainer-line-description trainer-line-short";
        motion.append(short);
      }
      place(motion, "trainer-line-motion" + color, index + 0.5);
    });

    bounds.forEach((bound, index) => {
      if (bound.endsWith(String.raw`\infty`)) return;
      const edge = index === 0 || index === bounds.length - 1;
      const kind = task.marks?.[bound] ?? (edge ? (task.bounds ? "end" : "open") : "critical");
      const marker = document.createElement("span");
      place(marker, "trainer-line-marker " + kind, index);
      place(node("span", tex(bound)), "trainer-line-value", index);
      const before = rows[index - 1]?.[1];
      const after = rows[index]?.[1];
      if (!edge && kind !== "open" && before !== after) {
        const maximum = before === "+";
        const label = node("span", maximum ? "максимум" : "минимум");
        place(label, "trainer-line-extreme" + (maximum ? "" : " minimum"), index);
      }
    });

    const captions = [];
    if (task.bounds) {
      track.classList.add("bounded");
      captions.push(`Выделен отрезок ${tex("[" + task.bounds.join(";") + "]")}.`);
    }
    if (Object.values(task.marks ?? {}).includes("corner")) {
      captions.push("Ромб отмечает точку, где функция определена и производная не существует.");
    }
    if (captions.length) figure.append(node("figcaption", captions.join(" ")));
    return figure;
  }

  function signAnalysis(rows, task) {
    const group = document.createDocumentFragment();
    group.append(
      node("p", "Между отмеченными точками производная непрерывна и не обращается в ноль. На каждом интервале определим её знак."),
      signTable(rows),
      numberLine(rows, task),
    );
    return group;
  }

  function showTask(task) {
    const skill = skills.find(skill => skill.id === task.skill);
    $("task-title").textContent = skill?.title ?? task.skill;
    const target = task.extreme === "max";
    const interval = task.bounds ? "[" + task.bounds.join(";") + "]" : task.interval;
    let question = "Найдите производную функции.";
    if (task.topic === "segment") {
      question = `Найдите ${target ? "наибольшее" : "наименьшее"} значение функции на отрезке ${tex(interval)}.`;
    }
    if (task.topic === "extrema") {
      const restriction = interval ? " на промежутке " + tex(interval) : "";
      question = `Найдите точку ${target ? "максимума" : "минимума"} функции${restriction}.`;
    }
    math($("question"), question);
    math($("expression"), tex("f(x)=" + task.expression));

    $("choices").replaceChildren(...(task.choices ?? []).map(({ formula }, index) => {
      const button = node("button", tex(formula));
      button.type = "button";
      button.className = "btn opt";
      button.dataset.choice = index;
      return button;
    }));
    const steps = task.choices ? task.steps.map(step => [step]) : task.steps;
    $("steps").replaceChildren(...steps.map(([title, ...details]) => {
      const item = document.createElement("li");
      item.append(node("strong", title), ...details.map(detail =>
        Array.isArray(detail) ? signAnalysis(detail, task) : node("p", detail)));
      return item;
    }));
  }

  function currentList() {
    return tasks.filter(task => task.topic === state.topic &&
      (state.topic === "formulas"
        ? !state.skill || task.skill === state.skill
        : !state.method || methodOf(task) === state.method) &&
      (state.tab !== "examples" || task.example));
  }
  function practiceFor(example) {
    const alternatives = tasks.filter(task => task.id !== example.id && task.topic === example.topic &&
      methodOf(task) === methodOf(example));
    const similar = alternatives.filter(task => task.skill === example.skill);
    const choices = similar.length ? similar : alternatives;
    return {
      task: choices.find(task => !task.example) ?? choices[0],
      similar: similar.length > 0,
    };
  }
  function selectTask(id = "") {
    Object.assign(state, { task: id, choice: null, answer: "", submitted: false, step: 0 });
  }

  let renderedLesson = "";
  let renderedTask = "";
  let statusKey = "";
  function update() {
    const inTheory = state.tab === "theory";
    const inPractice = state.tab === "practice";
    $("lesson").hidden = !inTheory;
    $("task").hidden = inTheory;
    const formulas = state.topic === "formulas";
    $("skill-label").hidden = inTheory;
    $("filter-label").textContent = formulas ? "Подтема" : "Способ решения";
    for (const button of tabs) {
      const active = button.dataset.tab === state.tab;
      button.classList.toggle("on", active);
      button.setAttribute("aria-pressed", active);
    }
    setOptions($("topic"), inTheory ? theory : topics, inTheory ? state.lesson : state.topic);
    setOptions($("skill"), formulas ? skills : methods, formulas ? state.skill : state.method);

    if (inTheory) {
      if (renderedLesson !== state.lesson) {
        showLesson(theory.find(lesson => lesson.id === state.lesson));
        renderedLesson = state.lesson;
      }
    } else {
      const list = currentList();
      const index = Math.max(0, list.findIndex(task => task.id === state.task));
      const task = list[index];
      state.task = task.id;
      if (renderedTask !== task.id) {
        showTask(task);
        renderedTask = task.id;
      }

      $("counter").textContent = `${index + 1} из ${list.length}`;
      $("previous").disabled = index === 0;
      $("next").disabled = index === list.length - 1;
      $("practice").hidden = !inPractice;
      $("choices").hidden = !task.choices;
      $("answer-form").hidden = Boolean(task.choices);
      if ($("answer").value !== state.answer) $("answer").value = state.answer;

      let message = "";
      let statusClass = "";
      if (inPractice && task.choices && state.choice !== null) {
        const correct = task.answerIndex === state.choice;
        message = correct ? "Верно." : "Пока неверно. " + task.choices[state.choice].feedback;
        statusClass = correct ? "win" : "miss";
      }
      if (inPractice && !task.choices && state.submitted) {
        const value = normalizeDecimal(state.answer);
        const correct = value === String(task.answer);
        message = correct ? "Верно." : value === null
          ? "Введите целое число или десятичную дробь."
          : "Пока неверно. Проверьте вычисления и что именно требуется найти.";
        statusClass = correct ? "win" : "miss";
      }
      const feedbackKey = task.id + "|" + message;
      if (statusKey !== feedbackKey) {
        math($("status"), message);
        $("status").className = "status " + statusClass;
        statusKey = feedbackKey;
      }
      for (const button of $("choices").children) {
        const selected = Number(button.dataset.choice) === state.choice;
        button.setAttribute("aria-pressed", selected);
        button.classList.toggle("right", selected && statusClass === "win");
        button.classList.toggle("wrong", selected && statusClass === "miss");
      }

      const shown = state.step;
      $("steps").hidden = shown === 0;
      $("reveal").textContent = shown ? "Скрыть решение" : inPractice ? "Показать решение" : "Начать разбор";
      $("reveal").setAttribute("aria-expanded", shown > 0);
      $("next-step").hidden = inPractice || shown === 0 || shown === task.steps.length;
      $("try-similar").hidden = inPractice || shown < task.steps.length;
      if (!$("try-similar").hidden) {
        $("try-similar").textContent = practiceFor(task).similar ? "Похожее задание" : "К практике";
      }
      [...$("steps").children].forEach((item, index) => {
        item.hidden = index >= shown;
        item.classList.toggle("cur", !inPractice && index === shown - 1);
      });
    }

    urlState.set({
      tab: inTheory ? null : state.tab,
      lesson: inTheory && state.lesson !== "basic" ? state.lesson : null,
      topic: inTheory ? null : state.topic,
      skill: !inTheory && state.topic === "formulas" ? state.skill || null : null,
      method: !inTheory && !formulas ? state.method || null : null,
      task: inTheory ? null : state.task,
    });
  }

  $("tabs").addEventListener("click", event => {
    const tab = event.target.closest("button")?.dataset.tab;
    if (!tab || state.tab === tab) return;
    state.tab = tab;
    selectTask();
    update();
  });
  $("topic").addEventListener("change", event => {
    if (state.tab === "theory") state.lesson = event.target.value;
    else {
      state.topic = event.target.value;
      state.skill = "";
      selectTask();
    }
    update();
  });
  $("skill").addEventListener("change", event => {
    if (state.topic === "formulas") state.skill = event.target.value;
    else state.method = event.target.value;
    selectTask();
    update();
  });
  function goFromLesson(tab) {
    const applied = state.lesson === "segment" || state.lesson === "extrema";
    state.tab = tab;
    const algebra = state.lesson === "algebra";
    state.topic = algebra ? "segment" : applied ? state.lesson : "formulas";
    state.skill = applied || algebra ? "" : state.lesson;
    state.method = algebra ? "algebra" : "";
    selectTask();
    update();
  }
  $("lesson-example").addEventListener("click", () => goFromLesson("examples"));
  $("lesson-practice").addEventListener("click", () => goFromLesson("practice"));
  $("reset").addEventListener("click", () => {
    Object.assign(state, defaultState);
    update();
  });
  Lab.copyLink($("copy"));
  function move(direction) {
    const list = currentList();
    const index = list.findIndex(task => task.id === state.task);
    selectTask(list[index + direction].id);
    update();
    $("task-title").focus();
  }
  $("previous").addEventListener("click", () => move(-1));
  $("next").addEventListener("click", () => move(1));
  $("choices").addEventListener("click", event => {
    const button = event.target.closest("[data-choice]");
    if (button) {
      state.choice = Number(button.dataset.choice);
      update();
    }
  });
  $("answer").addEventListener("input", event => {
    state.answer = event.target.value;
    if (state.submitted) {
      state.submitted = false;
      update();
    }
  });
  $("answer-sign").addEventListener("click", () => {
    const value = state.answer.trim();
    state.answer = /^[-−]/.test(value) ? value.slice(1) : "-" + value.replace(/^\+/, "");
    state.submitted = false;
    update();
    $("answer").focus();
  });
  $("answer-form").addEventListener("submit", event => {
    event.preventDefault();
    state.submitted = true;
    update();
  });
  $("reveal").addEventListener("click", () => {
    const task = tasks.find(task => task.id === state.task);
    state.step = state.step ? 0 : state.tab === "practice" ? task.steps.length : 1;
    update();
  });
  $("next-step").addEventListener("click", () => {
    state.step++;
    update();
    if ($("next-step").hidden) $("try-similar").focus();
  });
  $("try-similar").addEventListener("click", () => {
    const example = tasks.find(task => task.id === state.task);
    state.tab = "practice";
    if (example.choices) state.skill = example.skill;
    else state.method = methodOf(example);
    selectTask(practiceFor(example).task?.id);
    update();
    $("task-title").focus();
  });

  update();
})();
