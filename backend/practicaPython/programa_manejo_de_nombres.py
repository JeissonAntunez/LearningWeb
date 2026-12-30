"""Genera códigos a partir de nombres de familiares o amigos."""

SEPARADOR = "_"


def transformar_nombre(nombre: str) -> str:
    """Devuelve la 2.ª letra en mayúscula, un punto y las 2 últimas letras.

    >>> transformar_nombre("Andres")
    'N.es'
    """
    nombre_limpio = nombre.strip()
    if len(nombre_limpio) < 2:
        raise ValueError(f"El nombre debe tener al menos 2 caracteres: {nombre!r}")

    return f"{nombre_limpio[1].upper()}.{nombre_limpio[-2:]}"


def unir_nombres(*nombres: str) -> str:
    """Transforma cada nombre y los une en una sola cadena."""
    return SEPARADOR.join(transformar_nombre(nombre) for nombre in nombres)


def main() -> None:
    nombre_1 = "Jeisson"
    nombre_2 = "Jennifer"
    nombre_3 = "Nicol"

    nuevo_1 = transformar_nombre(nombre_1)
    nuevo_2 = transformar_nombre(nombre_2)
    nuevo_3 = transformar_nombre(nombre_3)

    print(SEPARADOR.join((nuevo_1, nuevo_2, nuevo_3)))


if __name__ == "__main__":
    main()