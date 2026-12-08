from collections import Counter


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
print(persona.get("apellido"))  # Obtener el valor de la clave "apellido" sin generar error si no existe


precios = {
    "manzana": 2.5,
    "pan": 1.2,
    "leche": 4.0,
    "maracuya": 3.5
}


for producto, precio in precios.items():
    print(f"{producto} cuesta S/ {precio}")  # Imprimir cada producto y su precio
    
    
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
conteo_frase = Counter(palabras)  # Convertir el objeto Counter a un diccionario

print(conteo_letras)  # Imprimir el conteo de letras usando Counter

print(conteo_frase)  # Imprimir el conteo de palabras en la frase

paraInvertir = {"a": 1, "b": 2}


invertir = {valor: clave for clave, valor in paraInvertir.items()}  # Invertir las claves y valores del diccionario
print(invertir)  # Imprimir el diccionario invertido}


nuevoDicProductos ={}

for producto, precio in precios.items():
    if precio > 3.0:
        nuevoDicProductos[producto] = precio  # Agregar productos con precio mayor a 3.0 al nuevo diccionario
        
print("''''''''''''")  # Imprimir el diccionario después de eliminar la última clave-valor
print("''''''''''''")  # Imprimir el diccionario después de eliminar la última clave-valor
        
print(nuevoDicProductos)  # Imprimir el nuevo diccionario con productos filtrados

productos = [
    {"nombre": "Laptop", "categoria": "tecnologia", "precio": 2500},
    {"nombre": "Mouse", "categoria": "tecnologia", "precio": 50},
    {"nombre": "Polo", "categoria": "ropa", "precio": 40},
    {"nombre": "Zapatillas", "categoria": "ropa", "precio": 150},
]


print(productos[0])  # Imprimir la lista de productos


print("''''''''''''")  # Imprimir el diccionario después de eliminar la última clave-valor
agruparProductos = {productos[i]}  # Crear un diccionario con los nombres y precios de los productos
print(agruparProductos)  # Imprimir el diccionario con productos agrupados por nombre