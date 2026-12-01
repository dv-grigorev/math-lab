// Каталог видеоразборов. Новый ролик = новая запись в массиве.
// id — постоянный номер (не менять). taskNo — номер задания ЕГЭ (профиль); null — пока не известен.
// condition — условие в записи LaTeX ($…$), answer — ответ в той же записи.
// lab — связанный тренажёр: id записи из catalog.js; необязательно task (id задачи внутри него)
// и query (адрес этой задачи в тренажёре, например t=circle-line&tab=practice&task=b.cl-1).
// note — необязательная подпись под плеером.
// video — прямая ссылка на MP4 из GitHub Releases.
window.VIDEOS = [
  {
    id: "video-001",
    section: "videos",
    video: "https://github.com/dv-grigorev/math-lab/releases/download/media-pilot-001/video-001.mp4",
    title: "Параметр: одна полуокружность и прямая через точку (8; 4)",
    taskNo: 18,
    topics: ["parameters"],
    condition:
      "Найдите все значения параметра $a$, при каждом из которых уравнение $\\sqrt{7 + 6x - x^2} + 8a = ax + 4$ имеет единственный корень.",
    answer: "$a \\in \\{0\\} \\cup \\left(\\tfrac{4}{9};\\ 4\\right]$",
    lab: { id: "lab-parameters", task: "cl-1", query: "t=circle-line&tab=practice&task=b.cl-1" },
  },
  {
    id: "video-002",
    section: "videos",
    video: "https://github.com/dv-grigorev/math-lab/releases/download/media-pilot-001/video-002.mp4",
    note: "В ролике сказано «задача 14». По нумерации ЕГЭ это задание 13 (так принято на этой платформе).",
    title: "Косинусы сокращаются, отбор на окружности",
    taskNo: 13,
    topics: ["trigonometry"],
    condition:
      "а) Решите уравнение $4\\cos\\left(x + \\tfrac{\\pi}{6}\\right) + 2\\sqrt{3}\\cos(\\pi + x) = 1$.\nб) Найдите все корни этого уравнения, принадлежащие отрезку $\\left[\\tfrac{9\\pi}{2};\\ 6\\pi\\right]$.",
    answer:
      "а) $-\\tfrac{\\pi}{6} + 2\\pi k$; $-\\tfrac{5\\pi}{6} + 2\\pi k$, $k \\in \\mathbb{Z}$;\nб) $\\tfrac{31\\pi}{6}$; $\\tfrac{35\\pi}{6}$",
    lab: { id: "lab-trig-circle" },
  },
  {
    id: "video-003",
    section: "videos",
    video: "https://github.com/dv-grigorev/math-lab/releases/download/media-pilot-001/video-003.mp4",
    title: "Логарифм — равносильным переходом, отбор на окружности",
    taskNo: 13,
    topics: ["mixed-equations"],
    condition:
      "а) Решите уравнение $\\log_2\\left(\\sqrt{2}\\cos\\left(x - \\tfrac{\\pi}{2}\\right) - \\cos\\left(x - \\tfrac{\\pi}{4}\\right)\\right) = -0{,}5$.\nб) Найдите все корни этого уравнения, принадлежащие отрезку $\\left[-6\\pi;\\ -\\tfrac{9\\pi}{2}\\right]$.",
    answer:
      "а) $\\tfrac{\\pi}{2} + 2\\pi k$; $\\pi + 2\\pi k$, $k \\in \\mathbb{Z}$;\nб) $-\\tfrac{11\\pi}{2}$; $-5\\pi$",
    lab: { id: "lab-trig-expr" },
  },
  {
    id: "video-005",
    section: "videos",
    video: "https://github.com/dv-grigorev/math-lab/releases/download/media-pilot-001/video-005.mp4",
    title: "Метод вспомогательного угла — треугольник 24, 7, 25",
    taskNo: 13,
    topics: ["trigonometry"],
    condition:
      "а) Решите уравнение $24\\sin 2x - 7\\cos 2x = 15$.\nб) Найдите все корни этого уравнения, принадлежащие отрезку $[-3\\pi;\\ -2\\pi]$.",
    answer:
      "а) $\\tfrac{1}{2}\\arcsin\\tfrac{7}{25} + \\tfrac{1}{2}\\arcsin\\tfrac{3}{5} + \\pi k$; $\\tfrac{\\pi}{2} + \\tfrac{1}{2}\\arcsin\\tfrac{7}{25} - \\tfrac{1}{2}\\arcsin\\tfrac{3}{5} + \\pi k$, $k \\in \\mathbb{Z}$;\nб) $-3\\pi + \\tfrac{1}{2}\\arcsin\\tfrac{7}{25} + \\tfrac{1}{2}\\arcsin\\tfrac{3}{5}$; $-\\tfrac{5\\pi}{2} + \\tfrac{1}{2}\\arcsin\\tfrac{7}{25} - \\tfrac{1}{2}\\arcsin\\tfrac{3}{5}$",
    lab: { id: "lab-trig-expr" },
  },
];
