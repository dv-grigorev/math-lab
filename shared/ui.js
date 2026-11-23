// Общие функции для всех тренажёров лаборатории.
window.Lab = (function () {
  const MINUS = "−";

  // Число по-школьному: −2,5 вместо -2.5
  function fmt(x, digits = 2) {
    if (Math.abs(x) < 1e-9) x = 0;
    let s = (+x.toFixed(digits)).toString().replace(".", ",");
    return s.replace("-", MINUS);
  }

  // Параметры в адресной строке: ?f=quad&p=2
  const urlState = {
    get(key, fallback) {
      const v = new URLSearchParams(location.search).get(key);
      return v === null ? fallback : v;
    },
    getNum(key, fallback, min = -Infinity, max = Infinity) {
      const n = parseFloat(this.get(key, ""));
      return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
    },
    set(obj) {
      const params = new URLSearchParams(location.search);
      for (const [k, v] of Object.entries(obj)) {
        if (v === null || v === undefined) params.delete(k); else params.set(k, v);
      }
      const qs = params.toString();
      try { history.replaceState(null, "", qs ? "?" + qs : location.pathname); } catch (e) {}
    },
  };

  // Ползунок с подписью и значением.
  // Lab.slider(container, {label, min, max, step, value, onInput}) -> {get, set, hint}
  function slider(container, opts) {
    const id = "s" + Math.random().toString(36).slice(2, 8);
    const wrap = document.createElement("div");
    wrap.className = "slider";
    wrap.innerHTML =
      `<div class="slider-top"><label for="${id}"></label><output></output></div>` +
      `<input type="range" id="${id}">` +
      `<div class="hint"></div>`;
    wrap.querySelector("label").innerHTML = opts.label;
    const input = wrap.querySelector("input");
    const out = wrap.querySelector("output");
    const hint = wrap.querySelector(".hint");
    input.min = opts.min; input.max = opts.max; input.step = opts.step;
    input.value = opts.value;
    const show = () => (out.textContent = fmt(+input.value));
    input.addEventListener("input", () => { show(); opts.onInput && opts.onInput(+input.value); });
    show();
    container.appendChild(wrap);
    return {
      get: () => +input.value,
      set(v) { input.value = v; show(); },
      hint: (html) => (hint.innerHTML = html),
      el: wrap,
    };
  }

  // Кнопка «Скопировать ссылку»: копирует адрес с текущими настройками (?f=…&p=…)
  function copyLink(button) {
    const label = button.textContent;
    button.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(location.href); button.textContent = "Скопировано ✓"; }
      catch (e) { button.textContent = "Скопируйте из адресной строки"; }
      setTimeout(() => (button.textContent = label), 1800);
    });
  }

  // Дробь для HTML: Lab.frac("5π", 6) → <span class="frac">…</span> (стиль .frac в style.css)
  const frac = (top, bottom) => `<span class="frac"><span>${top}</span><span>${bottom}</span></span>`;

  // Ссылки на видеоразборы этого тренажёра под заголовком (нужен <script src="../../videos.js">
  // перед ui.js; без него ничего не делает). Тренажёр определяется по последнему в адресе labs/<slug>/.
  function videoLinks() {
    const m = location.pathname.match(/^.*\/labs\/([^/]+)\//);
    const header = document.querySelector(".lab-header");
    if (!m || !header || !window.VIDEOS) return;
    const videos = window.VIDEOS.filter(v => v.lab && v.lab.id === "lab-" + m[1]);
    if (!videos.length) return;
    const p = document.createElement("p");
    p.className = "video-links";
    p.append("Видеоразборы: ");
    videos.forEach((v, i) => {
      if (i) p.append(" · ");
      const a = document.createElement("a");
      a.href = "../../video.html?id=" + v.id;
      a.textContent = (v.taskNo ? "Задание " + v.taskNo + " — " : "") + v.title;
      p.appendChild(a);
    });
    header.appendChild(p);
  }
  videoLinks();

  return { fmt, urlState, slider, copyLink, frac, MINUS };
})();
