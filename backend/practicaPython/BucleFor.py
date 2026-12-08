# 1. Recorrer una lista
frutas = ["manzana", "pera", "uva"]
for fruta in frutas:
    print(fruta)

# 2. Usar range
for i in range(1, 6):
    print(i)          # 1 2 3 4 5

# 3. Acumulador: sumar números
total = 0
for n in range(1, 11):
    total += n
print(total)          # 55

# 4. enumerate
for indice, fruta in enumerate(frutas):
    print(indice, fruta)

# 5. break y continue
for n in range(1, 10):
    if n == 3:
        continue      # salta el 3
    if n == 7:
        break         # termina en 7
    print(n)          # 1 2 4 5 6

# 6. Recorrer un diccionario
edades = {"Ana": 25, "Luis": 30}
for nombre, edad in edades.items():
    print(f"{nombre} tiene {edad} años")




print("Fin de Ejemplo de Bucle For")
print("****************************************************")
print("")

for i in range(1, 21):
    print(i)

print("")

for i in range(1,50):
    if i % 2 == 0:
        print(i)

print("")
print("")


list = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]


def multiplicar_User(num):
    for i in list:
        print(f"{num} x {i} = {num * i}")


multiplicar_User(5)

print("")



# 1. Inicializamos la variable acumuladora
suma: int = 0

# 2. Ejecutamos el bucle del 1 al 100
for num in range(1, 101):
    suma += num

# 3. Mostramos el resultado final (fuera del bucle)
print(f"La suma total es: {suma}")

print("")
print("")
print("")


for i in reversed(range(1, 11)):
    print(i)

    
print("Lista de numeros para calcular promedio")

    
# 1. Definimos la lista con un nombre correcto (evita usar la palabra reservada 'list')
numeros = [1, 2, 3, 4, 5, 12, 7, 8, 9, 10]

# 2. Inicializamos los contadores en cero
sumatoria = 0
cantidad_items = 0

# 3. Recorremos la lista elemento por elemento
for elemento in numeros:
    sumatoria += elemento       # Suma el valor del número actual
    cantidad_items += 1         # Suma 1 al contador de elementos

# 4. Calculamos el promedio dividiendo el total entre la cantidad
promedio = sumatoria / cantidad_items

# Mostramos los resultados
print("Sumatoria:", sumatoria)
print("Cantidad de ítems:", cantidad_items)
print("El promedio es:", promedio)


print("")

mayor: int = 0
menor: int = 0


for  datos in numeros:
    if datos > mayor:
        mayor = datos
    if datos < menor or menor == 0:
        menor = datos

print(f"El mayor es: {mayor}")
print(f"El menor es: {menor}")

print("")
print("")


def vocales(palabra):
    global suma_vocales
    suma_vocales = 0
    for letra in palabra:
        if letra.lower() in "aeiou":
            print(letra)
            suma_vocales += 1


vocales("Hola Mundo")
print(f"La cantidad de vocales es: {suma_vocales}")



print("")
print("")



def factorial(num):
    resultado = 1
    for i in range(1, num + 1):
        resultado *= i
    return resultado


print(factorial(5))


print("")
print("")

palabras = ["Hola", "Mundo", "Python", "Bucle", "For","Alianza Lima"]


def contar_palabras(palabras):
    for palabra in palabras:
        if palabra.__len__() > 5:
            print(palabra)



contar_palabras(palabras)
print(contar_palabras.__doc__)
print(contar_palabras.__name__)
print(contar_palabras.__annotations__)
print(contar_palabras.__module__)



print("")
print("")


def finobacci(n):
    a, b = 0, 1
    for _ in range(n):
        print(a)
        a, b = b, a + b


finobacci(10)
print("Secuencia de Fibonacci: " )

print("")
print("")


def arbolAsteriscos(altura):
    for i in range(1, altura + 1):
        print(" " * (altura - i) + "*" * (2 * i - 1))


arbolAsteriscos(5)

def invertir_cadena(texto):
    cadena_invertida = ""
    # Recorremos la cadena desde el último carácter hasta el primero
    for i in range(len(texto) - 1, -1, -1):
        cadena_invertida += texto[i]
    return cadena_invertida

# Ejemplo de uso
palabra_original = "Fibonacci"
resultado = invertir_cadena(palabra_original)

print("Original:", palabra_original)
print("Invertida:", resultado)




def contar_elementos(lista):
    frecuencias = {}
    for numero in lista:
        if numero in frecuencias:
            frecuencias[numero] += 1  # Si ya existe, sumamos 1 al contador
        else:
            frecuencias[numero] = 1   # Si no existe, lo creamos con valor 1
    return frecuencias

# Ejemplo de uso
numeros = [1, 2, 2, 3, 3, 3,4,5]
resultado = contar_elementos(numeros)

print(resultado)
# Resultado: {1: 1, 2: 2, 3: 3}
