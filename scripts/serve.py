#!/usr/bin/env python3
"""Serve public/ at /aprovado/ so the Pages base path can be checked locally."""

from __future__ import annotations

import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlparse

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "public"))
PREFIX = "/aprovado"
TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".webmanifest": "application/manifest+json",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".txt": "text/plain; charset=utf-8",
}


class Handler(BaseHTTPRequestHandler):
    def do_GET(self) -> None:
        path = unquote(urlparse(self.path).path)
        if path == "/":
            self.send_response(302)
            self.send_header("Location", PREFIX + "/")
            self.end_headers()
            return
        if path in {PREFIX, PREFIX + "/"}:
            rel = "index.html"
        elif path.startswith(PREFIX + "/"):
            rel = path[len(PREFIX) + 1 :]
        else:
            self.send_error(404)
            return
        if rel.endswith("/"):
            rel += "index.html"
        fs_path = os.path.normpath(os.path.join(ROOT, rel))
        if not fs_path.startswith(ROOT) or not os.path.isfile(fs_path):
            self.send_error(404)
            return
        body = open(fs_path, "rb").read()
        ext = os.path.splitext(fs_path)[1].lower()
        self.send_response(200)
        self.send_header("Content-Type", TYPES.get(ext, "application/octet-stream"))
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, fmt: str, *args) -> None:
        print(fmt % args)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "4173"))
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"http://127.0.0.1:{port}{PREFIX}/")
    server.serve_forever()
