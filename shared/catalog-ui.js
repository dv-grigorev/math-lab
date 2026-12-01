// Общее для главной и страницы папки: карточки материалов, поиск, фильтры.
// Нужны topics.js, sections.js, catalog.js, videos.js (подключаются на странице до этого файла).
window.Catalog = (function () {
  const topicTitle = id => ((window.TOPICS || []).find(t => t.id === id) || {}).title || "";
  const materials = () => [...window.CATALOG, ...window.VIDEOS];

  // Всё, по чему ищем: название, темы, номер задания (для роликов), описание и теги (для тренажёров)
  function searchText(m) {
    const no = m.taskNo ? `задание ${m.taskNo} №${m.taskNo}` : "";
    return [m.title, m.description, no, ...m.topics.map(topicTitle), ...(m.tags || [])].join(" ").toLowerCase();
  }

  // Карточка-ссылка: тренажёр → labs/<slug>/, ролик → video.html?id=…
  function card(m) {
    const isVideo = m.section === "videos";
    const a = document.createElement("a");
    a.className = "lab-card";
    a.dataset.id = m.id;
    a.href = isVideo ? "video.html?id=" + m.id : "labs/" + m.slug + "/index.html";
    const tagsHtml = '<span class="tag"></span><span class="tag"></span>';
    if (isVideo) {
      // На карточке ролика — само условие (формулы $…$ рисует mathLine); название — подсказка и для чтения с экрана
      a.innerHTML = tagsHtml + '<div class="card-cond"></div>';
      a.title = m.title;
      for (const line of m.condition.split("\n")) a.querySelector(".card-cond").appendChild(mathLine(line));
    } else {
      a.innerHTML = tagsHtml + "<h3></h3><p></p>";
      a.querySelector("h3").textContent = m.title;
      a.querySelector("p").textContent = m.description;
    }
    const tags = a.querySelectorAll(".tag");
    tags[0].textContent = topicTitle(m.topics[0]);
    tags[1].textContent = isVideo ? (m.taskNo ? "Задание " + m.taskNo : "Видео") : m.grade + " класс";
    return a;
  }

  // Фильтры внутри папки. У раздела в sections.js поле filter — имя одного из них.
  // values(ms) — что предложить в списке (по материалам раздела), match — подходит ли материал.
  const FILTERS = {
    topic: {
      label: "Тема", all: "Все темы",
      values: ms => window.TOPICS.map(t => t.id).filter(id => ms.some(m => m.topics.includes(id))),
      text: topicTitle,
      match: (m, v) => m.topics.includes(v),
    },
    taskNo: {
      label: "Задание", all: "Все задания",
      values: ms => [...new Set(ms.map(m => m.taskNo).filter(Boolean))].sort((a, b) => a - b).map(String),
      text: v => "Задание " + v,
      match: (m, v) => String(m.taskNo) === v,
    },
  };

  // Строка текста с формулами $…$ → абзац <p>. Каждая формула вместе со знаком после неё (точка, запятая…)
  // — цельный кусок: на новую строку не переносится. Нужен KaTeX (shared/katex), подключённый на странице;
  // опечатка в формуле не ломает страницу, а подсвечивается красным.
  function mathLine(text) {
    const p = document.createElement("p");
    p.className = "math-line";
    const re = /\$([^$]+)\$([.,;:!?)]*)/g;
    let last = 0, m;
    while ((m = re.exec(text))) {
      p.append(text.slice(last, m.index));
      const piece = document.createElement("span");
      piece.className = "mf";
      const f = document.createElement("span");
      katex.render(m[1], f, { throwOnError: false });
      piece.append(f, m[2]);
      p.appendChild(piece);
      last = re.lastIndex;
    }
    p.append(text.slice(last));
    return p;
  }

  return { topicTitle, materials, searchText, card, mathLine, FILTERS };
})();
