
from typing import Any, Annotated
from datetime import datetime
from pydantic import BaseModel, PositiveInt



def get_full_name(firts_name, last_name):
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
print(get_full_name2("ñunezana", "álvarez"))  # Salida: 2 Álvarez


plantilla = "Hola {}, tu saldo es {}."
mensaje = plantilla.format("Juan", "100.50")
print(mensaje)  # Salida: Hola Juan, tu saldo es 100.5.
print("______________________________")
print("______________________________")


def get_name_with_age(name: str, age: int):
    name_with_age = name + "  is this old: " + str(age)
    return name_with_age


# Esto generará un error porque se está intentando concatenar un entero con una cadena.
get_name_with_age("Juan", 25)


print("______________________________")


def some_function(data: Any) -> None:
    print(data)


some_function("Hello")  # Salida: Hello
some_function(42)       # Salida: 42
some_function([1, 2, 3])  # Salida: [1, 2, 3]

# def two_valor(datos: str|int):
#     print(datos)


def two_valor(datos: str | int) -> None:
    if not isinstance(datos, (str, int)):
        # raise TypeError("El argumento debe ser de tipo str o int.")
        print(datos)


two_valor("Hello")  # Salida: Hello
two_valor(42)       # Salida: 42
# Esto generará un error porque la lista no es de tipo str ni int.
two_valor([1, 2, 3])
print("______________________________")
print("______________________________")


def say_hi(name: str | None = None):
    if name is None:
        print("Hello, stranger!")
    else:
        print(f"Hello, {name}!")


say_hi("Alice")  # Salida: Hello, Alice!
say_hi()         # Salida: Hello, stranger!
print("______________________________")
print("             Clases            ")
print("______________________________")


class Person:
    def __init__(self, name: str):
        self.name = name


# nombre = Person("Juan")
# print(nombre.name)  # Salida: Juan
# nombre2 = Person(22)
# print(nombre2.name)  # Salida: 22

def get_person_name(one_person: Person):
    return one_person.name


print(get_person_name(Person("Jeisson")))  # Salida: Juan


print("______________________________")
print("     Pydantic models     ")
print("______________________________")


class User(BaseModel):
    #     id: int
    #     name: str = "John Doe"
    #     signup_ts: datetime | None = None
    #     friends: list[int] = []


    # # Fuera de la clase (sin sangría)
    # external_data = {
    #     "id": 123,
    #     "signup_ts": "2024-06-01 12:00",
    #     "friends": [1, "2", 3],
    # }
                id: int
                name: str = 'John Doe'
                signup_ts: datetime | None
                tastes: dict[str, PositiveInt]
                
                
                
            
external_data = {
                    'id': 123,
                    'signup_ts': '2019-06-01 12:22',
                    'tastes': {
                        'wine': 9,
                        b'cheese': 7,
                        'cabbage': '1',
                    },
}
user = User(**external_data)
print(user.id)
# > 123
print(user.model_dump())


print("_______________________________________")
print(" Type Hints whith Metadata Annotations ")
print("_______________________________________")


def say_hello(name: Annotated[str, "this is just metadata"]) -> str:
    return f"Hello {name}"
