

name = "Jeisson"

age = 40

text = f"Me llamo {name} y tengo {age} años"
print(text)

a = 5
b = 3

print(f"La suma de {a} y {b} es {a + b}")


price = 59
# si pongo la f al inicio del string no lo va a cambiar luego sino toma el primera variable declarada
text = "El precio es {price} dolares"
print(text.format(price=49))

txt ="Oferta por solo {price:.2f} dolares"
print(txt.format(price = 60))