import hashlib
import subprocess

MODEL='https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/'
MODELS={
    'model.onnx':('kokoro-v1.0.int8.onnx','6e742170d309016e5891a994e1ce1559c702a2ccd0075e67ef7157974f6406cb'),
    'voices.bin':('voices-v1.0.bin','bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d'),
}

def digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()


def checked_file(path, url, expected):
    if path.exists() and digest(path)==expected:
        return
    path.parent.mkdir(parents=True,exist_ok=True)
    partial=path.with_suffix(path.suffix+'.partial')
    subprocess.run(['curl','--fail','--silent','--show-error','--location','--retry','2','--max-time','150',url,'-o',str(partial)],check=True)
    if digest(partial)!=expected:
        raise ValueError('wrong bytes from '+url)
    partial.replace(path)
