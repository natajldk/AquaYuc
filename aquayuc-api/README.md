# AquaYuc · API y panel de agua subterránea de Yucatán (FastAPI)

API en FastAPI y panel web (HTML/CSS/JS sin CDN) con datos oficiales de CONAGUA, filtrados a Yucatán (121 sitios: pozos y cenotes).
Indicadores: nitratos, arsénico, cadmio, cromo, mercurio, plomo, manganeso, hierro y coliformes fecales (presencia de heces),
con las clasificaciones, criterios y semáforo publicados por CONAGUA.

## Uso
```
python -m venv .venv && source .venv/bin/activate     # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload                          # panel en http://127.0.0.1:8000 · docs en /docs
pytest -q
```

## Estructura
```
app/main.py        rutas de la API y archivos estáticos
app/datos.py       lectura del Excel, series anuales, criterios y referencias
app/static/        index.html, style.css, app.js (gráficas de líneas en SVG)
data/              Excel CASUB 2012-2025 y series_anuales_yucatan.csv
tests/             pruebas de la API
```

## Endpoints
- `GET /api/salud` · `GET /api/filtros` · `GET /api/criterios`
- `GET /api/sitios?municipio=&subtipo=` valor 2012-2025, clasificación, semáforo y contaminantes por sitio
- `GET /api/serie/{no3|cf}?municipio=&subtipo=` evolución anual 2012-2022: mediana por año, línea de cada sitio y referencias

## Origen de los datos
- **Valores 2012-2025 y semáforo:** Excel «Calidad del Agua Subterránea 2012-2025» (hoja CASUB), ESTADO = YUCATÁN.
- **Series anuales (nitratos y coliformes fecales, 2012-2022):** Tablas 25 y 24 de CONAGUA, que estaban como capturas de pantalla.
  Se transcribieron con lectura automática de la cuadrícula y OCR, y cada valor se validó contra el color de su clasificación oficial (862 de 862 coinciden).
  Los sitios se asignan a Yucatán por su clave en CASUB: 85 sitios; se excluyeron 2 claves ausentes de CASUB. Se compararon a mano contra las capturas los sitios OCPYU4890, OCPYU4920 y OCPYU4923; conviene revisar más antes de presentar.
- Las capturas de Campeche y Quintana Roo no se usan.

## Limitaciones
- Los metales no tienen serie anual: solo hay un valor por sitio para 2012-2025.
- La cobertura cambia entre años (2021 tiene pocos sitios): la mediana anual debe leerse junto con el n de cada año.
- El panel no calcula límites propios y cada alerta requiere validación humana.
