"""Публикация: всё, что нужно страницам сайта, должно копироваться в _site (deploy.yml)."""
import re

from test_site import ROOT


def test_deploy_copies_everything_the_site_uses():
    workflow = (ROOT / ".github/workflows/deploy.yml").read_text(encoding="utf-8")
    line = re.search(r"^\s*cp -r (.+) _site/\s*$", workflow, re.M)
    assert line, "В deploy.yml не найдена команда cp -r … _site/"
    copied = set(line.group(1).split())
    needed = {"labs"}
    # страницы корня и подключённые к ним локальные файлы
    for page in ["index.html", "section.html", "video.html"]:
        needed.add(page)
        html = (ROOT / page).read_text(encoding="utf-8")
        for ref in re.findall(r'(?:src|href)="([^":#?]+)"', html):
            needed.add(ref.split("/")[0])
    videos_js = (ROOT / "videos.js").read_text(encoding="utf-8")
    needed.update(path.split("/")[0] for path in re.findall(r'video:\s*"([^"]+)"', videos_js))
    missing = sorted(needed - copied)
    assert not missing, f"deploy.yml не копирует на сайт: {missing}"
    # и то, что просим скопировать, существует
    absent = sorted(n for n in copied if not (ROOT / n).exists())
    assert not absent, f"deploy.yml копирует несуществующее: {absent}"
