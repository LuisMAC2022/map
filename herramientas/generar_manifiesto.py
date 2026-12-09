#!/usr/bin/env python3
"""Genera el respaldo y el inventario de funciones del sitio."""
import argparse
import hashlib
import json
from pathlib import Path
import re

RAIZ = Path(__file__).resolve().parents[1]
RUTAS = (
    "index.html", "problema.html", "problema.js", "nucleo.js", "entregas.js",
    "lector.js", "puntos.js", "mapa.js", "panel.js", "coords.js", "puntos.json",
    "verificar.html", "verificar.js", "LEEME.md",
)
SVG = "mapa_vectorizado.svg"
DECLARACION = re.compile(r"^([ \t]*)(?:\(\s*|[\w$.]+\s*=\s*)?(?:async\s+)?function\s+(\w+)\s*\(")
PROPOSITO = re.compile(r"^\s*// propósito:\s*(.*)\s*$")
EFECTOS = {
    "index.html": ("No abre la página principal.", "Las fichas siguen disponibles por URL directa."),
    "problema.html": ("No abre la ficha.", "El JSON crudo sigue disponible por URL directa."),
    "problema.js": ("No se genera la ficha.", "La ficha deja visible el respaldo estático."),
    "nucleo.js": ("Pueden faltar utilidades, marcadores y panel dinámico.", "La lista estática sigue visible y cada ficha conserva su respaldo local."),
    "entregas.js": ("No se consulta la entrega desde el cargador compartido.", "Los módulos activos pueden consultar el JSON por fetch directo."),
    "lector.js": ("No se consultan entregas desde el Worker.", "entregas.js vuelve a consultar los JSON en el hilo principal."),
    "puntos.js": ("No se comparte la carga ni la normalización de puntos.", "El mapa y el panel conservan sus puntos de respaldo cuando corresponda."),
    "mapa.js": ("No se dibujan el plano o sus marcadores.", "El panel es independiente y contiene los enlaces."),
    "panel.js": ("No se generan filtros, lista o ficha rápida.", "La lista estática y la navegación directa de los marcadores siguen disponibles."),
    "coords.js": ("No se captura o copia la posición.", "El mapa y los enlaces de los problemas siguen disponibles."),
    "verificar.html": ("No abre la vista del verificador.", "Usa herramientas/reparar.py o Git."),
    "verificar.js": ("No se ejecuta el diagnóstico web.", "Usa herramientas/reparar.py o Git."),
}
PARTICULARES = {
    ("nucleo.js", "escapeHTML"): ("No se escapa HTML con el núcleo.", "El sitio construye sus textos con nodos DOM; la prueba de contrato avisa si falta."),
    ("nucleo.js", "isNearWhite"): ("No se identifican rellenos casi blancos.", "El mapa puede conservar los rellenos originales."),
    ("nucleo.js", "ensureViewBox"): ("No se completa el viewBox de un SVG sin él.", "mapa.js calcula el viewBox a partir de las dimensiones si falta la utilidad."),
    ("problema.js", "markdown"): ("No se interpreta el formato ligero del modelo.", "La ficha muestra el texto plano del modelo."),
    ("problema.js", "renderMath"): ("No se componen las fórmulas.", "El LaTeX crudo sigue visible."),
}


# propósito: enumera los archivos de texto protegidos sin incluir carpetas archivadas.
def rutas_protegidas(raiz):
    resultados = sorted(p.relative_to(raiz).as_posix() for p in raiz.glob("data/*/resultados.json"))
    obligatorios = {"data/" + id_ + "/resultados.json" for id_ in ("agua", "basura", "estacionamiento", "fes_directo")}
    return sorted(set(RUTAS) | set(resultados) | obligatorios)


# propósito: conserva los terminadores de cada línea y evita una línea vacía artificial al final.
def partir_lineas(texto):
    return re.findall(r"[^\n]*\n|[^\n]+\Z", texto)


# propósito: delimita una declaración hasta su cierre al mismo nivel de sangría.
def fin_funcion(lineas, indice, sangria):
    if lineas[indice].strip().endswith("}"):
        return indice + 1
    cierre = re.compile(r"^" + re.escape(sangria) + r"\}(?:\)\(\)|\(\)\))?\s*;?\s*$")
    for numero, linea in enumerate(lineas[indice + 1:], indice + 2):
        if cierre.match(linea):
            return numero
        if (nueva := DECLARACION.match(linea)) and len(nueva[1]) <= len(sangria):
            return numero - 1
    return len(lineas)


# propósito: registra el nombre, rango y comentario anterior de cada declaración de función.
def funciones_de(lineas):
    resultado = []
    for indice, linea in enumerate(lineas):
        if declaracion := DECLARACION.match(linea):
            comentario = PROPOSITO.match(lineas[indice - 1]) if indice else None
            resultado.append({
                "nombre": declaracion[2], "linea": indice + 1,
                "fin": fin_funcion(lineas, indice, declaracion[1]),
                "proposito": comentario[1] if comentario else "Sin comentario de propósito.",
            })
    return resultado


# propósito: escapa las barras de una celda de Markdown.
def celda(texto):
    return texto.replace("|", r"\|").replace("\n", " ")


# propósito: genera FUNCIONES.md con las consecuencias y los respaldos del inventario.
def tabla_funciones(archivos):
    filas = [
        "# Funciones protegidas", "",
        "Inventario generado por `python3 herramientas/generar_manifiesto.py`.", "",
        "| Archivo | Función | Propósito | Qué se rompe si falta | Respaldo |",
        "| --- | --- | --- | --- | --- |",
    ]
    for entrada in archivos:
        ruta = entrada["ruta"]
        por_archivo = EFECTOS.get(ruta, ("Deja de funcionar la función.", "Restaura la versión del manifiesto o usa Git."))
        for funcion in entrada.get("funciones", []):
            nombre = funcion["nombre"]
            efecto, respaldo = PARTICULARES.get((ruta, nombre), por_archivo)
            campos = ("`" + ruta + "`", "`" + nombre + "`", funcion["proposito"], efecto, respaldo)
            filas.append("| " + " | ".join(map(celda, campos)) + " |")
    return "\n".join(filas) + "\n"


# propósito: captura el contenido textual y solo el tamaño y el hash del plano.
def generar(raiz):
    archivos = []
    for ruta in rutas_protegidas(raiz):
        original = (raiz / ruta).read_bytes()
        lineas = partir_lineas(original.decode("utf-8"))
        archivos.append({
            "ruta": ruta, "sha256": hashlib.sha256(original).hexdigest(),
            "lineas": lineas, "funciones": funciones_de(lineas),
        })
    original = (raiz / SVG).read_bytes()
    archivos.append({"ruta": SVG, "sha256": hashlib.sha256(original).hexdigest(), "tamano": len(original)})
    respaldo = raiz / "respaldo"
    respaldo.mkdir(exist_ok=True)
    (respaldo / "manifiesto.json").write_bytes(
        (json.dumps({"version": 1, "archivos": archivos}, ensure_ascii=False, indent=2) + "\n").encode()
    )
    (raiz / "FUNCIONES.md").write_bytes(tabla_funciones(archivos).encode())
    return len(archivos)


# propósito: interpreta la raíz del sitio y escribe el manifiesto.
def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--raiz", type=Path, default=RAIZ, help="Directorio del sitio.")
    args = parser.parse_args()
    try:
        total = generar(args.raiz.resolve())
    except (OSError, UnicodeError) as error:
        parser.exit(1, f"No se pudo generar el manifiesto: {error}\n")
    print(f"Manifiesto generado para {total} archivos.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
