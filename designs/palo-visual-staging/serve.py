import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import mimetypes
from pathlib import Path
import shutil
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import build_opener, HTTPRedirectHandler, Request

ROOT = Path(__file__).resolve().parent / "site"
HOST = "paloframework.org"
mimetypes.add_type("text/javascript", ".mjs")

class SameOriginRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, message, headers, new_url):
        target = urlsplit(new_url)
        if target.scheme != "https" or target.netloc != HOST:
            raise HTTPError(req.full_url, 502, "Different host", headers, fp)
        return super().redirect_request(req, fp, code, message, headers, new_url)

UPSTREAM = build_opener(SameOriginRedirect())

class Preview(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(ROOT),**kwargs)

    def end_headers(self):
        self.send_header("X-Robots-Tag", "noindex")
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_head(self):
        route = urlsplit(self.path)
        local = Path(self.translate_path(route.path))
        if local.is_file() or (local.is_dir() and (local/"index.html").is_file()):
            return super().send_head()
        if route.scheme or route.netloc or not route.path.startswith("/") or route.path.startswith("/assets/visual-system/"):
            self.send_error(404)
            return
        headers = {"User-Agent":"Mozilla/5.0 (PALO local staging)"}
        if self.headers.get("Range"):
            headers["Range"] = self.headers["Range"]
        request = Request(f"https://{HOST}{route.path}",headers=headers,method=self.command)
        try:
            response = UPSTREAM.open(request,timeout=12)
        except (HTTPError,URLError,TimeoutError) as err:
            self.send_error(getattr(err,"code",502))
            return
        self.send_response(response.status)
        for key in ("Content-Type","Content-Length","Content-Range","Accept-Ranges"):
            if key in response.headers:
                self.send_header(key,response.headers[key])
        self.end_headers()
        if self.command=="HEAD":
            response.close()
            return
        return response

    def copyfile(self, source, outputfile):
        try:
            shutil.copyfileobj(source,outputfile,64*1024)
        except (BrokenPipeError,ConnectionResetError):
            return

def main():
    parser = argparse.ArgumentParser(description="Serve the PALO visual staging preview.")
    parser.add_argument("--port", type=int, default=8775, help="Local port (default: 8775)")
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", args.port), Preview) as server:
        print(f"Open http://127.0.0.1:{server.server_port}/review.html", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
