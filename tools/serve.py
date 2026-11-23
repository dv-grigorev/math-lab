"""Локальный сервер для просмотра сайта: python3 tools/serve.py [порт].

Отличие от `python3 -m http.server`: умеет отдавать файл по частям (HTTP Range).
Без этого браузер не может перематывать видео. На GitHub Pages это уже работает; нужен только для локального просмотра.
"""
import functools
import http.server
import os
import re
import sys


class RangeHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Accept-Ranges", "bytes")   # браузер увидит, что перематывать можно
        super().end_headers()

    def send_head(self):
        path = self.translate_path(self.path)
        match = re.fullmatch(r"bytes=(\d*)-(\d*)", (self.headers.get("Range") or "").strip())
        if not match or not os.path.isfile(path):
            return super().send_head()
        size = os.path.getsize(path)
        first, last = match.groups()
        if first == "":                      # «последние N байт»
            if last == "":
                return super().send_head()
            start, end = max(0, size - int(last)), size - 1
        else:
            start, end = int(first), int(last) if last else size - 1
        end = min(end, size - 1)
        if start > end:
            self.send_error(416, "Requested Range Not Satisfiable")
            return None
        f = open(path, "rb")
        f.seek(start)
        self._left = end - start + 1
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(path))
        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Length", str(self._left))
        self.end_headers()
        return f

    def copyfile(self, source, outputfile):
        left = getattr(self, "_left", None)
        self._left = None
        if left is None:
            return super().copyfile(source, outputfile)
        while left > 0:
            chunk = source.read(min(64 * 1024, left))
            if not chunk:
                break
            outputfile.write(chunk)
            left -= len(chunk)


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # папка проекта, откуда бы ни запустили
    server = http.server.ThreadingHTTPServer(("", port), functools.partial(RangeHandler, directory=root))
    print(f"Сайт: http://localhost:{port}/  (остановить: Ctrl+C)")
    server.serve_forever()
