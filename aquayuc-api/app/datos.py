"""Carga de datos oficiales de CONAGUA: base CASUB 2012-2025 (Excel) y series anuales (Tablas 24 y 25)."""
from __future__ import annotations

import math
from functools import lru_cache
from pathlib import Path

import pandas as pd

DATA = Path(__file__).resolve().parent.parent / "data"
XLSX = DATA / "Calidad_del_Agua_Subterr_nea_p_2012-2025.xlsx"
SERIES = DATA / "series_anuales_yucatan.csv"
ESTADO = "YUCATÁN"

# clave: (nombre, unidad, columna de valor, columna de calidad, texto de la escala)
INDICADORES = {
    "no3": ("Nitratos (N-NO₃)", "mg/L", "N_NO3_mg/L", "CALIDAD_N_NO3", "NITROGENO DE NITRATOS"),
    "as": ("Arsénico", "mg/L", "AS_TOT_mg/L", "CALIDAD_AS", "ARSENICO"),
    "cd": ("Cadmio", "mg/L", "CD_TOT_mg/L", "CALIDAD_CD", "CADMIO"),
    "cr": ("Cromo", "mg/L", "CR_TOT_mg/L", "CALIDAD_CR", "CROMO"),
    "hg": ("Mercurio", "mg/L", "HG_TOT_mg/L", "CALIDAD_HG", "MERCURIO"),
    "pb": ("Plomo", "mg/L", "PB_TOT_mg/L", "CALIDAD_PB", "PLOMO"),
    "mn": ("Manganeso", "mg/L", "MN_TOT_mg/L", "CALIDAD_MN", "MANGANESO"),
    "fe": ("Hierro", "mg/L", "FE_TOT_mg/L", "CALIDAD_FE", "HIERRO"),
    "cf": ("Coliformes fecales", "NMP/100 mL", "COLI_FEC_NMP/100_mL", "CALIDAD_COLI_FEC", "COLIFORMES FECALES"),
}
# Indicadores con serie anual (tabla del informe de CONAGUA) y referencias tomadas de las escalas oficiales.
SERIE_TABLA = {"no3": "nit", "cf": "col"}
REFERENCIAS = {
    "no3": [(5, "Excelente ≤ 5"), (11, "No apta como FAAP > 11")],
    "cf": [(200, "Buena calidad ≤ 200"), (1000, "Aceptable ≤ 1000"), (10000, "Contaminada ≤ 10000")],
}
ESCALA = {"no3": "lineal", "cf": "log"}


def _num(v):
    """(valor, no_detectado) para celdas numéricas o de texto con «<»."""
    if v is None or (isinstance(v, float) and math.isnan(v)):
        return None, False
    if isinstance(v, str):
        t = v.strip()
        try:
            return float(t.lstrip("<").replace(",", ".")), t.startswith("<")
        except ValueError:
            return None, False
    return float(v), False


@lru_cache(maxsize=1)
def sitios() -> list[dict]:
    """Sitios de Yucatán con valor 2012-2025, clasificación oficial, semáforo y contaminantes."""
    d = pd.read_excel(XLSX, sheet_name=0)
    d = d[d["ESTADO"].astype(str).str.upper() == ESTADO]
    filas = []
    for _, r in d.iterrows():
        x = {
            "clave": str(r["CLAVE SITIO"]).strip(),
            "sitio": str(r["SITIO"]).strip(),
            "municipio": str(r["MUNICIPIO"]).strip(),
            "subtipo": str(r["SUBTIPO"]).strip(),
            "lat": round(float(r["LATITUD"]), 5),
            "lon": round(float(r["LONGITUD"]), 5),
            "semaforo": str(r["SEMÁFORO"]).strip(),
            "contaminantes": "" if pd.isna(r["CONTAMINANTES"]) else str(r["CONTAMINANTES"]).strip(),
        }
        for k, (_, _, col, qcol, _) in INDICADORES.items():
            v, nd = _num(r[col])
            if v is not None:
                x[k] = f"<{v:.3g}" if nd else float(f"{v:.4g}")
            if isinstance(r[qcol], str) and r[qcol].strip():
                x[f"q_{k}"] = r[qcol].strip()
        filas.append(x)
    return filas


@lru_cache(maxsize=1)
def criterios() -> dict[str, list[list[str]]]:
    e = pd.read_excel(XLSX, sheet_name=2, header=None)
    escalas, actual = {}, None
    for _, fila in e.iterrows():
        a, b = (None if (isinstance(v, float) and math.isnan(v)) else str(v).strip() for v in fila.iloc[:2])
        if a and a.upper().startswith("CALIDAD DEL AGUA PARA"):
            actual = a.upper()
            escalas[actual] = []
        elif actual and a and b:
            escalas[actual].append([a, b])
    return {k: next(v for n, v in escalas.items() if t[4] in n) for k, t in INDICADORES.items()}


def filtrar(municipio: str = "", subtipo: str = "") -> list[dict]:
    return [s for s in sitios() if (not municipio or s["municipio"] == municipio) and (not subtipo or s["subtipo"] == subtipo)]


@lru_cache(maxsize=1)
def _series_df() -> pd.DataFrame:
    return pd.read_csv(SERIES)


def serie(indicador: str, municipio: str = "", subtipo: str = "") -> dict:
    """Evolución anual 2012-2022: mediana de los sitios con dato cada año y la línea de cada sitio."""
    meta = {s["clave"]: s for s in filtrar(municipio, subtipo)}
    d = _series_df()
    d = d[(d["tabla"] == SERIE_TABLA[indicador]) & d["clave"].isin(meta)]
    anios = list(range(2012, 2023))
    med, n = [], []
    for a in anios:
        v = d.loc[d["anio"] == a, "valor"]
        med.append(float(f"{v.median():.4g}") if len(v) else None)
        n.append(int(len(v)))
    lineas = []
    for clave, g in d.groupby("clave"):
        lineas.append({
            "clave": clave, "sitio": meta[clave]["sitio"], "municipio": meta[clave]["municipio"],
            "puntos": [[int(a), float(v), bool(nd)] for a, v, nd in zip(g["anio"], g["valor"], g["no_detectado"])],
        })
    nombre, unidad = INDICADORES[indicador][:2]
    return {
        "indicador": indicador, "nombre": nombre, "unidad": unidad, "escala": ESCALA[indicador],
        "anios": anios, "mediana": med, "n": n, "sitios": lineas,
        "referencias": [{"valor": v, "etiqueta": e} for v, e in REFERENCIAS[indicador]],
        "nota": "Mediana de los sitios con dato cada año; la cobertura cambia entre años. Valores «<» se grafican en su límite de detección.",
    }
