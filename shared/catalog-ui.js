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
    a.innerHTML = '<span class="tag"></span><span class="tag"></span><h3></h3><p></p>';
    const tags = a.querySelectorAll(".tag");
    tags[0].textContent = topicTitle(m.topics[0]);
    if (isVideo) {
      tags[1].textContent = m.taskNo ? "Задание " + m.taskNo : "Видео";
      a.querySelector("p").textContent = "Условие, ответ под кнопкой и видео";
    } else {
      tags[1].textContent = m.grade + " класс";
      a.querySelector("p").textContent = m.description;
    }
    a.querySelector("h3").textContent = m.title;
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

  return { topicTitle, materials, searchText, card, FILTERS };
})();
