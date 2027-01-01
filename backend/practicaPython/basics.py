
import sys

file_finish = "salir"

# Solicitar nombre del archivo
file_name = input("Enter filename: ")

if len(file_name) == 0:
    print("Next time please enter something")
    sys.exit()

# Abrir archivo para escribir
try:
    file = open(file_name, "w", encoding="utf-8")

except IOError:
    print("There was an error writing to", file_name)
    sys.exit()

print("Enter '", file_finish, "' When finished")

# Ciclo para escribir texto
while True:

    file_text = input("Enter text: ")

    if file_text == file_finish:
        file.close()
        break

    file.write(file_text)
    file.write("\n")

# Abrir archivo para leer
try:
    file = open(file_name, "r", encoding="utf-8")

except IOError:
    print("There was an error reading file")
    sys.exit()

file_text = file.read()
file.close()

# Mostrar contenido
print("\nFile content:")
print(file_text)



import sys

file_finish = "salir"

# Solicitar nombre del archivo
file_name = input("Enter filename: ")

if len(file_name) == 0:
    print("Next time please enter something")
    sys.exit()

# Abrir archivo para escribir
try:
    file = open(file_name, "w", encoding="utf-8")

except IOError:
    print("There was an error writing to", file_name)
    sys.exit()

print("Enter '", file_finish, "' When finished")

# Ciclo para escribir texto
while True:

    file_text = input("Enter text: ")

    if file_text == file_finish:
        file.close()
        break

    file.write(file_text)
    file.write("\n")

# Abrir archivo para leer
try:
    file = open(file_name, "r", encoding="utf-8")

except IOError:
    print("There was an error reading file")
    sys.exit()

file_text = file.read()
file.close()

# Mostrar contenido
print("\nFile content:")
print(file_text)
