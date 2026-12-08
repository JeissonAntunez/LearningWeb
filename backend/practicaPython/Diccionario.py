from collections import Counter
from collections import defaultdict


persona = {
    "nombre": "Juan",
    "edad": 30,
    "ciudad": "Madrid"
}

print(persona["nombre"])  # Acceder al valor de la clave "nombre"


for clave, valor in persona.items():
    print(f"{clave}: {valor}")  # Imprimir cada clave y su valor


persona["profesion"] = "Ingeniero"  # Agregar una nueva clave-valor


print(persona)  # Imprimir el diccionario actualizado


# persona["edad"] = 31  # Modificar el valor de la clave "edad"
# persona.__setitem__("edad", 31)  # Otra forma de modificar el valor de la clave "edad"

# persona.__delitem__("ciudad")  # Eliminar la clave "ciudad" del diccionario
# persona.pop("profesion")  # Otra forma de eliminar la clave "profesion" del diccionario

# print(persona)  # Imprimir el diccionario después de las modificaciones


# persona.popitem()  # Eliminar la última clave-valor del diccionario

print("''''''''''''")  # Imprimir el diccionario después de eliminar la última clave-valor
print(persona)
persona["apellido"] = "Pérez"  # Agregar una nueva clave-valor
# Obtener el valor de la clave "apellido" sin generar error si no existe
print(persona.get("apellido"))


precios = {
    "manzana": 2.5,
    "pan": 1.2,
    "leche": 4.0,
    "maracuya": 3.5
}


for producto, precio in precios.items():
    # Imprimir cada producto y su precio
    print(f"{producto} cuesta S/ {precio}")


frase = "el gato y el perro y el loro"
palabras = frase.split()
conteo = {}
for palabra in palabras:
    if palabra in conteo:
        conteo[palabra] += 1
    else:
        conteo[palabra] = 1


print(conteo)  # Imprimir el diccionario con el conteo de palabras

print("''''''''''''")  # Imprimir el diccionario después de eliminar la última clave-valor

letras = "abracadabra"
conteo_letras = Counter(letras)
# Convertir el objeto Counter a un diccionario
conteo_frase = Counter(palabras)

print(conteo_letras)  # Imprimir el conteo de letras usando Counter

print(conteo_frase)  # Imprimir el conteo de palabras en la frase

paraInvertir = {"a": 1, "b": 2}


# Invertir las claves y valores del diccionario
invertir = {valor: clave for clave, valor in paraInvertir.items()}
print(invertir)  # Imprimir el diccionario invertido}


nuevoDicProductos = {}

for producto, precio in precios.items():
    if precio > 3.0:
        # Agregar productos con precio mayor a 3.0 al nuevo diccionario
        nuevoDicProductos[producto] = precio

print("''''''''''''")  # Imprimir el diccionario después de eliminar la última clave-valor
print("''''''''''''")  # Imprimir el diccionario después de eliminar la última clave-valor

# Imprimir el nuevo diccionario con productos filtrados
print(nuevoDicProductos)

productos = [
    {"nombre": "Laptop", "categoria": "tecnologia", "precio": 2500},
    {"nombre": "Mouse", "categoria": "tecnologia", "precio": 50},
    {"nombre": "Polo", "categoria": "ropa", "precio": 40},
    {"nombre": "Zapatillas", "categoria": "ropa", "precio": 150},
]

agrupados = {}

# for producto in productos:
#     cat = producto["categoria"]

#     if cat not in agrupados:      # ¿ya existe esa categoría?
#         agrupados[cat] = []       # si no, creo su lista vacía

#     agrupados[cat].append(producto)  # agrego el producto a su lista


agrupados = {}
for p in productos:
    agrupados.setdefault(p["categoria"], []).append(p)


print(agrupados)

print("-------------------------")

print("-------------------------")
print("-------------------------")
clientes = [
    {"cliente": "Ana", "total": 120},
    {"cliente": "Luis", "total": 150},
    {"cliente": "Ana", "total": 200}
]

datoClientes = {}


totales_clientes = sum(
    (Counter({c["cliente"]: c["total"]}) for c in clientes), Counter())
print(totales_clientes)

masGasto = max(totales_clientes, key=totales_clientes.get)
print(f"El cliente que más gastó es: {masGasto} con un total de {totales_clientes[masGasto]}")


# Resultado: Counter({'Ana': 320, 'Luis': 150})


# for c in clientes:
#     nombre = c["cliente"]
#     cantidad = c["total"]
#     datoClientes[nombre] = datoClientes.setdefault(nombre, 0) + cantidad

print(datoClientes)
# Resultado: {'Ana': 320, 'Luis': 150}

print("-------------------------")

alumnos = {
    "Luis": {"notas": [14, 16, 18], "curso": "Python"},
    "Rosa": {"notas": [10, 12, 11], "curso": "Java"},
}


for alumno, info in alumnos.items():
    promedio = sum(info["notas"]) / len(info["notas"])
    print(f"{alumno} tiene un promedio de {promedio} en el curso de {info['curso']}")
    
    

