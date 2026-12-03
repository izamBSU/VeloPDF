import os
import shutil
import subprocess
import uuid
from fastapi import FastAPI, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pdf2docx import Converter
from starlette.background import BackgroundTask

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

TMP = os.path.join(os.path.expanduser("~"), "pdftoolkit_tmp")
os.makedirs(TMP, exist_ok=True)

ALLOWED_LEVELS = {"ebook", "screen", "printer", "prepress"}


class BackgroundCleanup:
    """Delete temporary files or job folders after the response is sent."""
    def __init__(self, paths):
        self.paths = paths

    def __call__(self):
        for p in self.paths:
            if os.path.isdir(p):
                shutil.rmtree(p, ignore_errors=True)
            elif os.path.exists(p):
                os.remove(p)


@app.post("/compress")
async def compress(files: list[UploadFile], level: str = Form("ebook")):
    if level not in ALLOWED_LEVELS:
        raise HTTPException(status_code=400, detail="Invalid compression level")
    if not files:
        raise HTTPException(status_code=400, detail="No file uploaded")

    gs_cmd = shutil.which("gswin64c") or shutil.which("gs")
    if not gs_cmd:
        raise HTTPException(status_code=500, detail="Ghostscript is not installed or not on PATH")

    in_path = os.path.join(TMP, f"{uuid.uuid4()}.pdf")
    out_path = os.path.join(TMP, f"{uuid.uuid4()}_out.pdf")

    with open(in_path, "wb") as f:
        f.write(await files[0].read())

    try:
        result = subprocess.run(
            [
                gs_cmd,
                "-sDEVICE=pdfwrite",
                f"-dPDFSETTINGS=/{level}",
                "-dNOPAUSE",
                "-dQUIET",
                "-dBATCH",
                f"-sOutputFile={out_path}",
                in_path,
            ],
            capture_output=True,
            text=True,
            timeout=120,
        )
    except Exception as e:
        BackgroundCleanup([in_path, out_path])()
        raise HTTPException(status_code=500, detail=f"Ghostscript execution error: {e}")

    if result.returncode != 0 or not os.path.exists(out_path):
        err_msg = (result.stderr or result.stdout or "Unknown Ghostscript error").strip()
        BackgroundCleanup([in_path, out_path])()
        raise HTTPException(status_code=500, detail=f"Ghostscript error: {err_msg}")

    return FileResponse(
        out_path,
        filename="compressed.pdf",
        background=BackgroundTask(BackgroundCleanup([in_path, out_path])),
    )


@app.post("/pdf2word")
async def pdf2word(files: list[UploadFile]):
    if not files:
        raise HTTPException(status_code=400, detail="No file uploaded")

    job = os.path.join(TMP, str(uuid.uuid4()))
    os.makedirs(job, exist_ok=True)
    in_path = os.path.join(job, "input.pdf")
    out_path = os.path.join(job, "input.docx")

    with open(in_path, "wb") as f:
        f.write(await files[0].read())

    try:
        cv = Converter(in_path)
        cv.convert(out_path)
        cv.close()
    except Exception as e:
        BackgroundCleanup([job])()
        raise HTTPException(status_code=500, detail=f"PDF to Word conversion failed: {e}")

    if not os.path.exists(out_path) or os.path.getsize(out_path) == 0:
        BackgroundCleanup([job])()
        raise HTTPException(status_code=500, detail="Converted DOCX file was empty")

    return FileResponse(
        out_path,
        filename="velopdf-converted.docx",
        background=BackgroundTask(BackgroundCleanup([job])),
    )


@app.post("/word2pdf")
async def word2pdf(files: list[UploadFile]):
    if not files:
        raise HTTPException(status_code=400, detail="No file uploaded")

    soffice_cmd = shutil.which("soffice") or shutil.which("libreoffice")
    if not soffice_cmd:
        raise HTTPException(status_code=500, detail="LibreOffice is not installed or not on PATH")

    orig_name = files[0].filename or "document.docx"
    ext = os.path.splitext(orig_name)[1].lower()
    if ext not in {".doc", ".docx"}:
        raise HTTPException(status_code=400, detail="Only .doc and .docx files are supported")

    job = os.path.join(TMP, str(uuid.uuid4()))
    os.makedirs(job, exist_ok=True)
    in_path = os.path.join(job, f"input{ext}")
    out_path = os.path.join(job, "input.pdf")

    with open(in_path, "wb") as f:
        f.write(await files[0].read())

    try:
        result = subprocess.run(
            [
                soffice_cmd,
                "--headless",
                "--nologo",
                "--nofirststartwizard",
                f"-env:UserInstallation=file://{job}/lo_profile",
                "--convert-to",
                "pdf",
                "--outdir",
                job,
                in_path,
            ],
            capture_output=True,
            text=True,
            timeout=120,
        )
    except Exception as e:
        BackgroundCleanup([job])()
        raise HTTPException(status_code=500, detail=f"Word to PDF conversion error: {e}")

    if result.returncode != 0 or not os.path.exists(out_path) or os.path.getsize(out_path) == 0:
        err_msg = (result.stderr or result.stdout or "Unknown LibreOffice error").strip()
        BackgroundCleanup([job])()
        raise HTTPException(status_code=500, detail=f"LibreOffice error: {err_msg}")

    return FileResponse(
        out_path,
        filename="velopdf-converted.pdf",
        background=BackgroundTask(BackgroundCleanup([job])),
    )