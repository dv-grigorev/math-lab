"""Локальный сервер tools/serve.py: должен отдавать файл по частям, иначе видео не перемотать."""
import http.client
import threading

from test_site import ROOT

import importlib.util

spec = importlib.util.spec_from_file_location("serve", ROOT / "tools" / "serve.py")
serve = importlib.util.module_from_spec(spec)
spec.loader.exec_module(serve)


def test_server_supports_range_requests():
    import functools, http.server
    handler = functools.partial(serve.RangeHandler, directory=str(ROOT))
    handler.log_message = lambda *a: None
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        conn = http.client.HTTPConnection("127.0.0.1", server.server_port)
        path = "/videos/video-001.mp4"
        data = (ROOT / "videos/video-001.mp4").read_bytes()
        # обычный запрос объявляет, что части отдавать умеем
        conn.request("GET", path)
        r = conn.getresponse(); body = r.read()
        assert r.status == 200 and r.getheader("Accept-Ranges") == "bytes" and body == data
        # кусок из середины
        conn.request("GET", path, headers={"Range": "bytes=1000-1999"})
        r = conn.getresponse(); body = r.read()
        assert r.status == 206 and body == data[1000:2000]
        assert r.getheader("Content-Range") == f"bytes 1000-1999/{len(data)}"
        # хвост файла и открытый конец
        conn.request("GET", path, headers={"Range": f"bytes={len(data) - 10}-"})
        r = conn.getresponse(); assert r.status == 206 and r.read() == data[-10:]
        conn.request("GET", path, headers={"Range": "bytes=-5"})
        r = conn.getresponse(); assert r.status == 206 and r.read() == data[-5:]
        # за пределами файла
        conn.request("GET", path, headers={"Range": f"bytes={len(data) + 5}-"})
        r = conn.getresponse(); r.read(); assert r.status == 416
    finally:
        server.shutdown()
