"""API FastAPI de AquaYuc. Ejecutar: uvicorn app.main:app --reload"""
from pathlib import Path

from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from . import datos

app = FastAPI(title="AquaYuc API", version="1.0",
              description="Calidad del agua subterránea de Yucatán con datos oficiales de CONAGUA (solo lectura).")
STATIC = Path(__file__).resolve().parent / "static"


@app.get("/api/salud")
def salud():
    return {"estado": "ok", "sitios": len(datos.sitios())}


@app.get("/api/filtros")
def filtros():
    s = datos.sitios()
    return {
        "municipios": sorted({x["municipio"] for x in s}),
        "subtipos": sorted({x["subtipo"] for x in s}),
        "indicadores": {k: {"nombre": v[0], "unidad": v[1], "serie_anual": k in datos.SERIE_TABLA} for k, v in datos.INDICADORES.items()},
    }


@app.get("/api/sitios")
def sitios(municipio: str = "", subtipo: str = ""):
    return datos.filtrar(municipio, subtipo)


@app.get("/api/criterios")
def criterios():
    return datos.criterios()


@app.get("/api/serie/{indicador}")
def serie(indicador: str, municipio: str = Query(""), subtipo: str = Query("")):
    if indicador not in datos.SERIE_TABLA:
        raise HTTPException(404, "Este indicador no tiene serie anual; solo nitratos (no3) y coliformes fecales (cf).")
    return datos.serie(indicador, municipio, subtipo)


@app.get("/")
def inicio():
    return FileResponse(STATIC / "index.html")


app.mount("/", StaticFiles(directory=STATIC), name="static")
