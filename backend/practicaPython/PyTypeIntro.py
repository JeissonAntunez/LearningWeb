
def  get_full_name(firts_name, last_name):
    full_name = firts_name.capitalize() + " " + last_name.title()
    return full_name


print(get_full_name("juan", "perez")
)

usuario = "  jeisson@gmail.com"
limpio = usuario.strip().replace("@gmail.com", "@outlook.com")
print(limpio)


frase = "el gato y el perro y el loro"
corregido = frase.split("y")
print(corregido)
unido = "|".join(corregido)
print(unido)

letra = "fAmar4"


print(letra.isalnum())  # Verificar si la letra es un dígito


print("______________________________")

def get_full_name2(first_name: str, last_name: str) -> str:
    cantidad_a = first_name.lower().count("a")
    full_name = f"{cantidad_a} {last_name.title()}"
    return full_name

print(get_full_name2("johnana", "doe"))      # Salida: 2 Doe
print(get_full_name2("ñunezana", "álvarez")) # Salida: 2 Álvarez
