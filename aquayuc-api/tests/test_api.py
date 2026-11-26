from fastapi.testclient import TestClient

from app.main import app

c = TestClient(app)


def test_salud_y_sitios():
    assert c.get("/api/salud").json() == {"estado": "ok", "sitios": 121}
    s = c.get("/api/sitios").json()
    assert {x["semaforo"] for x in s} == {"VERDE", "AMARILLO", "ROJO"}
    assert len(c.get("/api/sitios", params={"municipio": "MÉRIDA"}).json()) < 121


def test_serie_nitratos():
    d = c.get("/api/serie/no3").json()
    assert d["anios"][0] == 2012 and d["anios"][-1] == 2022
    assert len(d["sitios"]) == 85 and sum(d["n"]) == 421
    assert any(r["valor"] == 11 for r in d["referencias"])


def test_serie_valor_conocido():
    d = c.get("/api/serie/no3").json()
    s = next(x for x in d["sitios"] if x["clave"] == "OCPYU4890")
    assert [2013, 4.1347, False] in s["puntos"]


def test_serie_coliformes_y_error():
    assert c.get("/api/serie/cf").json()["escala"] == "log"
    assert c.get("/api/serie/fe").status_code == 404


def test_criterios_y_filtros():
    assert set(c.get("/api/criterios").json()) == set(c.get("/api/filtros").json()["indicadores"])
    assert c.get("/").status_code == 200
