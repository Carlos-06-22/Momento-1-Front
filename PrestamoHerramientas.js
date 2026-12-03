const fs = require("fs");

const USUARIO_BODEGA_PRESTAMO = "C4l1ch3";
const CLAVE_BODEGA_PRESTAMO = "Jun10-22";
const MAX_INTENTOS_ACCESO = 3;

const TARIFA_DIARIA_POR_HERRAMIENTA = 5000; // 
const RECARGO_DIARIO_POR_RETRASO = 2500;    

const INVENTARIOhERRAMIENTAS = [
    { nombre: "Taladro percutor", total: 4, disponibles: 4 },
    { nombre: "Escalera de aluminio", total: 3, disponibles: 3 },
    { nombre: "Pulidora angular", total: 2, disponibles: 2 },
    { nombre: "Kit de llaves", total: 6, disponibles: 6 }
];

let totalRecaudadoPrestamos = 0;
let totalRecaudadoRecargos = 0;
let cantidadPrestamosRegistrados = 0;

function Opcion(mensaje) {
    process.stdout.write(mensaje);
    const bytes = [];
    const buffer = Buffer.alloc(1);

    while (true) {
        let leidos = 0;
        try {
            leidos = fs.readSync(0, buffer, 0, 1, null);
        } catch (error) {
            if (error.code === "EAGAIN") continue;
            if (error.code === "EOF") leidos = 0;
            else throw error;
        }

        if (leidos === 0) {
            console.log("\n[Bodega] Entrada finalizada. Cerrando sistema.");
            process.exit(0);
        }
        if (buffer[0] === 10) break;      // Enter
        if (buffer[0] !== 13) bytes.push(buffer[0]);
    }
    return Buffer.from(bytes).toString("utf8").trim();
}

function FiltroPositivo(mensaje) {
    let valido = false;
    let numero = 0;
    while (!valido) {
        numero = Number(Opcion(mensaje));
        if (Number.isInteger(numero) && numero > 0) {
            valido = true;
        } else {
            console.log("Ingresa un número entero mayor que 0.");
        }
    }
    return numero;
}

function SeleccionHerramienta() {
    INVENTARIOhERRAMIENTAS.forEach((herramienta, indice) => {
        console.log(`  ${indice + 1}. ${herramienta.nombre} (disponibles: ${herramienta.disponibles}/${herramienta.total})`);
    });
    const posicion = Number(Opcion("Número de herramienta: "));
    if (Number.isInteger(posicion) && posicion >= 1 && posicion <= INVENTARIOhERRAMIENTAS.length) {
        return INVENTARIOhERRAMIENTAS[posicion - 1];
    }
    console.log("Herramienta no existe en el inventario.");
    return null;
}

const CostoPrestamo = (cantidad, diasPrestamo, tarifaDiaria) =>
    cantidad * diasPrestamo * tarifaDiaria;

const RecargoPrestamo = (cantidad, diasRetraso, recargoDiario) =>
    cantidad * diasRetraso * recargoDiario;

const PorcentajeDisponible = (disponibles, total) =>
    (disponibles / total) * 100;


const validarAccesoBodega = () => {
    let intentosUsados = 0;
    let accesoConcedido = false;

    console.log("=== BODEGA COMUNITARIA DE PRÉSTAMO DE HERRAMIENTAS ===");

    while (intentosUsados < MAX_INTENTOS_ACCESO && !accesoConcedido) {
        intentosUsados++;
        const usuarioIngresado = Opcion("Usuario: ");
        const claveIngresada = Opcion("Contraseña: ");

        if (usuarioIngresado === USUARIO_BODEGA_PRESTAMO && claveIngresada === CLAVE_BODEGA_PRESTAMO) {
            accesoConcedido = true;
            console.log("\nAcceso concedido. Bienvenido(a), ${usuarioIngresado}.\n");
        } else {
            const intentosRestantes = MAX_INTENTOS_ACCESO - intentosUsados;
            if (intentosRestantes > 0) {
                console.log("Credenciales incorrectas. Te quedan ${intentosRestantes} intento(s).\n");
            }
        }
    }

    if (!accesoConcedido) {
        console.log("Bodega bloqueada: agotaste los 3 intentos de acceso.");
    }
    return accesoConcedido;
};

function bodega() {
    let opcion = "";

    do {
        console.log("------------- MENÚ DE LA BODEGA -------------");
        console.log("1. Ver inventario y disponibilidad");
        console.log("2. Registrar préstamo de herramienta");
        console.log("3. Registrar devolución de herramienta");
        console.log("4. Ver resumen de caja del turno");
        console.log("5. Salir");
        opcion = Opcion("Elige una opción: ");

        switch (opcion) {
            case "1":
                inventario();
                break;
            case "2":
                registroPrestamo();
                break;
            case "3":
                devolucion();
                break;
            case "4":
                caja();
                break;
            case "5":
                console.log("\nCerrando la bodega. ¡Hasta pronto!");
                break;
            default:
                console.log("Opción no válida. Elige un número del 1 al 5.\n");
        }
    } while (opcion !== "5");
}

function inventario() {
    console.log("\n--- Inventario de herramientas ---");
    for (const herramienta of INVENTARIOhERRAMIENTAS) {
        const porcentaje = PorcentajeDisponible(herramienta.disponibles, herramienta.total);
        console.log(`${herramienta.nombre}: ${herramienta.disponibles} de ${herramienta.total} disponibles (${porcentaje.toFixed(0)}%)`);
    }
    console.log("");
}

function registroPrestamo() {
    console.log("\n--- Registrar préstamo ---");
    const herramienta = SeleccionHerramienta();
    if (herramienta === null) {
        console.log("");
        return;
    }

    const cantidad = FiltroPositivo("Cantidad de unidades a prestar: ");
    if (cantidad > herramienta.disponibles) {
        console.log(`✘ Solo hay ${herramienta.disponibles} unidad(es) disponible(s) de ${herramienta.nombre}.\n`);
        return;
    }

    const dias = FiltroPositivo("Días de préstamo: ");
    const costo = CostoPrestamo(cantidad, dias, TARIFA_DIARIA_POR_HERRAMIENTA);

    herramienta.disponibles -= cantidad;
    totalRecaudadoPrestamos += costo;
    cantidadPrestamosRegistrados++;

    console.log(`Préstamo registrado: ${cantidad} x ${herramienta.nombre} por ${dias} día(s).`);
    console.log(`Costo del préstamo: $${costo}\n`);
}

function devolucion() {
    console.log("\n--- Registrar devolución ---");
    const herramienta = SeleccionHerramienta();
    if (herramienta === null) {
        console.log("");
        return;
    }

    const prestadas = herramienta.total - herramienta.disponibles;
    if (prestadas === 0) {
        console.log(`ℹ No hay unidades de ${herramienta.nombre} prestadas.\n`);
        return;
    }

    const cantidad = FiltroPositivo("Cantidad de unidades devueltas: ");
    if (cantidad > prestadas) {
        console.log(`✘ Solo hay ${prestadas} unidad(es) de ${herramienta.nombre} en préstamo.\n`);
        return;
    }

    const textoRetraso = Opcion("Días de retraso (0 si llegó a tiempo): ");
    const diasRetraso = Number(textoRetraso);
    if (!Number.isInteger(diasRetraso) || diasRetraso < 0) {
        console.log("✘ Días de retraso inválidos. Devolución cancelada.\n");
        return;
    }

    herramienta.disponibles += cantidad;

    if (diasRetraso > 0) {
        const recargo = RecargoPrestamo(cantidad, diasRetraso, RECARGO_DIARIO_POR_RETRASO);
        totalRecaudadoRecargos += recargo;
        console.log(`Devolución con retraso de ${diasRetraso} día(s). Recargo a cobrar: $${recargo}\n`);
    } else {
        console.log("Devolución a tiempo. Sin recargos.\n");
    }
}

function caja() {
    const totalGeneral = totalRecaudadoPrestamos + totalRecaudadoRecargos;
    console.log("\n--- Resumen de caja del turno ---");
    console.log(`Préstamos registrados: ${cantidadPrestamosRegistrados}`);
    console.log(`Recaudado por préstamos: $${totalRecaudadoPrestamos}`);
    console.log(`Recaudado por recargos: $${totalRecaudadoRecargos}`);
    console.log(`TOTAL: $${totalGeneral}\n`);
}

function iniciarBodegaHerramientas() {
    const accesoExitoso = validarAccesoBodega();
    if (accesoExitoso) {
        bodega();
    }
}

iniciarBodegaHerramientas();