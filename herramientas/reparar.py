#!/usr/bin/env python3
"""Compara los archivos protegidos y, si se solicita, los repara."""
import argparse
import difflib
import hashlib
import json
from pathlib import Path
import re
import sys

from generar_manifiesto import RAIZ, RUTAS, SVG, partir_lineas


# propósito: rechaza rutas ajenas al sitio o que atraviesan enlaces simbólicos.
def destino_seguro(raiz, ruta):
    if ruta not in (*RUTAS, SVG) and not re.fullmatch(r"data/[\w-]+/resultados\.json", ruta):
        raise ValueError(f"Ruta no protegida: {ruta}")
    destino = raiz / ruta
    if destino.resolve() != destino:
        raise ValueError(f"No se siguen enlaces simbólicos: {ruta}")
    return destino


# propósito: comprueba que el manifiesto tiene rutas únicas y respaldos con hash válido.
def cargar(raiz):
    manifiesto = json.loads((raiz / "respaldo" / "manifiesto.json").read_bytes())
    if manifiesto["version"] != 1 or not isinstance(manifiesto["archivos"], list):
        raise ValueError("Versión o formato de manifiesto no válido.")
    entradas = []
    vistas = set()
    for entrada in manifiesto["archivos"]:
        ruta, hash_ = entrada["ruta"], entrada["sha256"]
        destino = destino_seguro(raiz, ruta)
        if ruta in vistas or not re.fullmatch(r"[a-f0-9]{64}", hash_):
            raise ValueError(f"Entrada inválida: {ruta}")
        vistas.add(ruta)
        if ruta == SVG:
            if "lineas" in entrada or not isinstance(entrada["tamano"], int):
                raise ValueError(f"Entrada inválida: {ruta}")
            original = None
        else:
            lineas = entrada["lineas"]
            if not isinstance(lineas, list) or not all(isinstance(linea, str) for linea in lineas):
                raise ValueError(f"Respaldo inválido: {ruta}")
            original = "".join(lineas).encode("utf-8")
            if hashlib.sha256(original).hexdigest() != hash_:
                raise ValueError(f"El SHA-256 del respaldo no coincide: {ruta}")
        entradas.append((ruta, destino, hash_, original))
    faltan = set(RUTAS) | {SVG, *("data/" + id_ + "/resultados.json" for id_ in ("agua", "basura", "estacionamiento", "fes_directo"))}
    if not faltan <= vistas:
        raise ValueError("Faltan entradas obligatorias en el manifiesto.")
    return entradas


# propósito: imprime las diferencias textuales conservando la numeración original.
def imprimir_diff(ruta, original, actual):
    antes = partir_lineas(original.decode("utf-8"))
    despues = partir_lineas(actual.decode("utf-8", errors="replace"))
    for linea in difflib.unified_diff(antes, despues, fromfile=f"respaldo/{ruta}", tofile=ruta):
        print(linea.rstrip("\n"))


# propósito: informa daños, restaura cuando se autoriza y verifica el hash del archivo escrito.
def procesar(entradas, reparar):
    pendientes = 0
    for ruta, destino, hash_, original in entradas:
        try:
            actual = destino.read_bytes()
        except FileNotFoundError:
            actual = None
        if actual is not None and hashlib.sha256(actual).hexdigest() == hash_:
            print(f"OK · {ruta}")
            continue
        print(f"{'falta' if actual is None else 'modificado'} · {ruta}")
        if original is None:
            print(f"  Solo se conserva el hash; recupera el plano con git restore -- {ruta}.")
        elif actual is not None:
            imprimir_diff(ruta, original, actual)
        if reparar and original is not None:
            destino.parent.mkdir(parents=True, exist_ok=True)
            destino.write_bytes(original)
            if hashlib.sha256(destino.read_bytes()).hexdigest() != hash_:
                raise OSError(f"Falló la comprobación SHA-256 al restaurar {ruta}.")
            print(f"  restaurado · SHA-256 coincide: {hash_}")
        else:
            pendientes += 1
    return pendientes


# propósito: selecciona diagnóstico o reparación y guía al usuario si falta el respaldo.
def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--raiz", type=Path, default=RAIZ, help="Directorio del sitio.")
    parser.add_argument("--reparar", action="store_true", help="Restaura archivos textuales desde el manifiesto.")
    args = parser.parse_args()
    try:
        raiz = args.raiz.resolve()
        if not (raiz / "respaldo" / "manifiesto.json").is_file():
            print("Falta respaldo/manifiesto.json. Usa git diff y git restore.", file=sys.stderr)
            return 2
        pendientes = procesar(cargar(raiz), args.reparar)
    except (OSError, ValueError, KeyError, TypeError) as error:
        print(f"No se pudo verificar o reparar: {error}", file=sys.stderr)
        return 2
    return 1 if pendientes else 0


if __name__ == "__main__":
    raise SystemExit(main())
