"""Loopback-only public reader preview with byte ranges. No cloud calls from this server."""
import sys,re,os,shutil
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
class Reader(SimpleHTTPRequestHandler):
    def send_head(self):
        self.remaining=None
        rng=self.headers.get('Range')
        f=Path(self.translate_path(self.path))
        if not rng or not f.is_file():return super().send_head()
        size=f.stat().st_size
        match=re.fullmatch(r'bytes=(\d*)-(\d*)',rng)
        if not match or not any(match.groups()):self.send_error(416);return
        a,b=match.groups()
        low=int(a) if a else max(0,size-int(b))
        high=min(size-1,int(b)) if a and b else size-1
        if low>high:self.send_error(416);return
        self.remaining=high-low+1
        self.send_response(206)
        self.send_header('Content-Range',f'bytes {low}-{high}/{size}')
        self.send_header('Accept-Ranges','bytes')
        self.send_header('Content-Type',self.guess_type(str(f)))
        self.send_header('Content-Length',str(self.remaining))
        self.end_headers()
        stream=f.open('rb')
        stream.seek(low)
        return stream
    def copyfile(self,src,dst):
        if self.remaining is None:return shutil.copyfileobj(src,dst)
        while self.remaining:
            chunk=src.read(min(self.remaining,65536))
            if not chunk:break
            dst.write(chunk)
            self.remaining-=len(chunk)
    def end_headers(self):
        self.send_header('Content-Security-Policy',"default-src 'self' blob: data:; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' blob: data:; form-action 'none'; object-src 'none'")
        super().end_headers()
if __name__=='__main__':
    os.chdir(sys.argv[1])
    if not Path('Daily-AI-Brief-Compiler/index.html').is_file():raise SystemExit('Reader missing')
    print('http://127.0.0.1:8765/Daily-AI-Brief-Compiler/',flush=True)
    ThreadingHTTPServer(('127.0.0.1',8765),Reader).serve_forever()
