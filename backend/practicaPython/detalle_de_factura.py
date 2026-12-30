def main() -> None:
    total_bruto: float
    igv: float  
    total_neto: float

    total_bruto = 134.78
    igv = total_bruto * 0.19
    total_neto = total_bruto + igv
    
    print(f"La factura Productos de oficina tiene un total bruto de {total_bruto}, con un impuesto de {igv} y el monto despues de impuesto es de {total_neto}")

if __name__ == "__main__":
    main()

   