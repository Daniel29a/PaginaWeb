"use strict";

// =================================
// CONFIGURACIÓN GENERAL
// =================================

const paquete = {

    id: 1001,

    nombre: "Paquete de 10 ritmos",

    precio: 25,

    incluidos: new Set([
        1, 2, 3, 4, 5,
        6, 7, 8, 9, 10
    ])

};

const claveCarrito = "carritoDanielYamaha";

const telefono = "50576426828";

const productos = new Map();

let carrito = [];


// =================================
// FUNCIONES AUXILIARES
// =================================

const porId = id => document.getElementById(id);

const dinero = valor => "$" + valor.toFixed(2);

const incluido = id => paquete.incluidos.has(id);

const enlaceWhatsApp = texto =>

    "https://api.whatsapp.com/send?phone=" +
    telefono +
    "&text=" +
    encodeURIComponent(texto);


// =================================
// ELEMENTOS DEL DOCUMENTO HTML
// =================================

const contenedor =
    porId("contenedor-ritmos");

const botonCarrito =
    document.querySelector(".carrito");

const panel =
    porId("panel-carrito");

const lista =
    porId("lista-carrito");

const pedido =
    porId("finalizar-pedido");

const buscador =
    porId("buscador-ritmos");

const filtro =
    porId("filtro-genero");


// =================================
// GUARDAR CARRITO EN LOCALSTORAGE
// =================================

function guardarCarrito() {

    try {

        localStorage.setItem(
            claveCarrito,
            JSON.stringify(carrito)
        );

    } catch (error) {

        console.error(
            "No se pudo guardar el carrito.",
            error
        );

    }

}


// =================================
// RECUPERAR CARRITO GUARDADO
// =================================

function recuperarCarrito() {

    try {

        const datos = JSON.parse(
            localStorage.getItem(claveCarrito) || "[]"
        );

        if (!Array.isArray(datos)) return;

        // Eliminar productos inexistentes o repetidos

        carrito = [...new Set(datos)].filter(
            id => productos.has(id)
        );

        // Evitar duplicados con el paquete

        if (carrito.includes(paquete.id)) {

            carrito = carrito.filter(
                id => !incluido(id)
            );

        }

        // Guardar las correcciones realizadas

        if (carrito.length !== datos.length) {

            guardarCarrito();

        }

    } catch (error) {

        console.error(
            "No se pudo recuperar el carrito.",
            error
        );

    }

}


// =================================
// ACTUALIZAR CONTADOR Y BOTONES
// =================================

function actualizarContador() {

    botonCarrito.textContent =
        "🛒 Carrito (" + carrito.length + ")";

    const hayPaquete =
        carrito.includes(paquete.id);

    document.querySelectorAll(".btn-agregar")
        .forEach(boton => {

            const id = Number(boton.dataset.id);

            const agregado =
                carrito.includes(id);

            const cubierto =
                hayPaquete && incluido(id);

            boton.disabled =
                agregado || !productos.has(id);

            // Producto agregado individualmente

            if (agregado) {

                boton.textContent = "✓ Agregado";

            }

            // Producto incluido en el paquete

            else if (cubierto) {

                boton.textContent = "Ya incluido";

            }

            // Botón del paquete disponible

            else if (id === paquete.id) {

                boton.textContent =
                    "🛒 Agregar paquete al carrito";

            }

            // Ritmo individual disponible

            else {

                boton.textContent = "+ Agregar";

            }

        });

}


// =================================
// APLICAR CAMBIOS AL CARRITO
// =================================

function aplicarCarrito(ids) {

    carrito = ids;

    guardarCarrito();

    actualizarContador();

    if (panel.open) {

        mostrarCarrito();

    }

}


// =================================
// CALCULAR TOTAL DEL PEDIDO
// =================================

function calcularTotal(ids) {

    return ids.reduce(

        (suma, id) =>
            suma + productos.get(id).precio,

        0

    );

}


// =================================
// ELEMENTOS DEL MODAL
// =================================

const modalPaquete =
    porId("modal-paquete");

const modalProductos =
    porId("modal-productos");

const modalTotalActual =
    porId("modal-total-actual");

const modalTotalNuevo =
    porId("modal-total-nuevo");

const modalBeneficio =
    porId("modal-beneficio");

let carritoPendiente = null;


// =================================
// MOSTRAR MODAL DEL PAQUETE
// =================================

function mostrarModalPaquete(reemplazados, nuevos) {

    carritoPendiente = nuevos;

    modalProductos.replaceChildren();

    // Mostrar ritmos incluidos

    reemplazados.forEach(id => {

        const producto = productos.get(id);

        const elemento =
            document.createElement("div");

        elemento.className = "modal-producto";

        elemento.textContent =
            "🥁 " + producto.nombre;

        modalProductos.appendChild(elemento);

    });


    // Calcular precios

    const totalActual =
        calcularTotal(carrito);

    const totalNuevo =
        calcularTotal(nuevos);

    const diferencia =
        totalNuevo - totalActual;

    const adicionales =
        paquete.incluidos.size - reemplazados.length;


    // Mostrar precios

    modalTotalActual.textContent =
        dinero(totalActual);

    modalTotalNuevo.textContent =
        dinero(totalNuevo);


    // Mostrar beneficio automáticamente

    const textoRitmos = adicionales === 1
        ? "1 ritmo más"
        : adicionales + " ritmos más";

    if (diferencia > 0) {

        modalBeneficio.textContent =

            "Por solo " +

            dinero(diferencia) +

            " USD adicionales obtienes " +

            textoRitmos + ".";

    } else if (diferencia < 0) {

        modalBeneficio.textContent =

            "¡Ahorras " +

            dinero(Math.abs(diferencia)) +

            " USD al elegir el paquete completo!";

    } else {

        modalBeneficio.textContent =

            "Obtén el paquete completo " +

            "sin pagar dinero adicional.";

    }


    // Abrir ventana personalizada

    modalPaquete.showModal();

}


// =================================
// CONFIRMAR CAMBIO DE PAQUETE
// =================================

porId("confirmar-paquete")
    .addEventListener("click", () => {

        if (carritoPendiente === null) return;

        aplicarCarrito(carritoPendiente);

        modalPaquete.close();

    });


// =================================
// CANCELAR CAMBIO DE PAQUETE
// =================================

porId("cancelar-paquete")
    .addEventListener("click", () => {

        modalPaquete.close();

    });


// Cerrar mediante la X

porId("cerrar-modal")
    .addEventListener("click", () => {

        modalPaquete.close();

    });


// Limpiar datos pendientes al cerrar

modalPaquete.addEventListener("close", () => {

    carritoPendiente = null;

});


// =================================
// AGREGAR PRODUCTOS AL CARRITO
// =================================

function agregarProducto(id) {

    if (!productos.has(id)) return;

    if (carrito.includes(id)) return;


    // Evitar compras duplicadas

    if (

        incluido(id) &&

        carrito.includes(paquete.id)

    ) {

     mostrarNotificacion(

    productos.get(id).nombre +

    " ya está incluido en tu paquete de 10 ritmos.",

    "advertencia"

);

        return;

    }


    // Comprobar productos incluidos en el paquete

    if (

        id === paquete.id &&

        carrito.some(incluido)

    ) {

        const reemplazados =
            carrito.filter(incluido);

        const nuevos = carrito.filter(
            x => !incluido(x)
        );

        nuevos.push(paquete.id);


        // Abrir ventana personalizada

        mostrarModalPaquete(
            reemplazados,
            nuevos
        );

        return;

    }


    // Agregar producto normalmente

    aplicarCarrito([...carrito, id]);
mostrarNotificacion(

    productos.get(id).nombre +

    " agregado al carrito.",

    "exito"

);
}

// =================================
// DETECTAR CLIC EN AGREGAR PRODUCTO
// =================================

document.addEventListener("click", evento => {

    const boton =
        evento.target.closest(".btn-agregar");

    if (boton && !boton.disabled) {

        agregarProducto(
            Number(boton.dataset.id)
        );

    }

});


// =================================
// FINALIZAR PEDIDO POR WHATSAPP
// =================================

function actualizarPedidoWhatsApp(total) {

    // Ocultar botón si el carrito está vacío

    pedido.hidden = carrito.length === 0;

    if (pedido.hidden) {

        pedido.removeAttribute("href");

        return;

    }


    // Construir mensaje automático

    const mensaje = [

        "Hola, Daniel Ritmos Yamaha. 👋",

        "",

        "Me interesa adquirir los siguientes ritmos:",

        ...carrito.map(id => {

            const item = productos.get(id);

            return "🥁 " +
                item.nombre +
                " — " +
                dinero(item.precio);

        }),

        "",

        "🛒 Cantidad de productos: " +
            carrito.length,

        "💰 Total: " +
            dinero(total) +
            " USD",

        "",

        "¿Cómo puedo realizar el pago?"

    ].join("\n");


    // Generar enlace de WhatsApp

    pedido.href = enlaceWhatsApp(mensaje);

}


// =================================
// MOSTRAR PRODUCTOS DEL CARRITO
// =================================

function mostrarCarrito() {

    lista.replaceChildren();

    // Comprobar si está vacío

    if (!carrito.length) {

        lista.textContent =
            "Tu carrito está vacío.";

    }


    // Recorrer productos seleccionados

    for (const id of carrito) {

        const item = productos.get(id);

        const fila =
            document.createElement("div");

        fila.className = "producto-carrito";

        fila.innerHTML =

            '<div><h4></h4><p></p></div>' +

            '<button type="button" class="btn-eliminar">' +
            'Eliminar</button>';


        // Nombre del producto

        fila.querySelector("h4").textContent =
            item.nombre;

        // Precio del producto

        fila.querySelector("p").textContent =
            dinero(item.precio);

        // Identificador del producto

        fila.querySelector("button").dataset.id =
            id;

        lista.appendChild(fila);

    }


    // Calcular total del pedido

    const total = calcularTotal(carrito);

    porId("total-carrito").textContent =
        dinero(total);

    // Actualizar pedido de WhatsApp

    actualizarPedidoWhatsApp(total);

}


// =================================
// ABRIR PANEL DEL CARRITO
// =================================

botonCarrito.addEventListener("click", () => {

    mostrarCarrito();

    panel.showModal();

});


// =================================
// CERRAR PANEL DEL CARRITO
// =================================

porId("cerrar-carrito").addEventListener(
    "click",
    () => panel.close()
);


// =================================
// ELIMINAR PRODUCTOS DEL CARRITO
// =================================

lista.addEventListener("click", evento => {

    const boton =
        evento.target.closest(".btn-eliminar");

    if (!boton) return;

    const id = Number(boton.dataset.id);

    const producto = productos.get(id);

    aplicarCarrito(

        carrito.filter(
            productoId => productoId !== id
        )

    );

    mostrarNotificacion(

        producto.nombre +

        " eliminado del carrito.",

        "eliminado"

    );

});

// =================================
// CREAR TARJETAS DEL CATÁLOGO
// =================================

function crearTarjeta(ritmo) {

    const tarjeta =
        document.createElement("article");

    tarjeta.className = "tarjeta-ritmo";

    tarjeta.dataset.id = ritmo.id;

    tarjeta.innerHTML = [

        '<span class="genero"></span>',

        '<h3></h3>',

        '<p></p>',

        '<audio controls preload="none"></audio>',

        '<div class="tarjeta-inferior">',

        '<span class="precio"></span>',

        '<button type="button" class="btn-agregar">',

        '+ Agregar',

        '</button>',

        '</div>'

    ].join("");


    // Género musical

    tarjeta.querySelector(".genero").textContent =
        ritmo.genero;

    // Nombre del ritmo

    tarjeta.querySelector("h3").textContent =
        ritmo.nombre;

    // Formato

    tarjeta.querySelector("p").textContent =
        "Formato: ." + ritmo.formato;

    // Demostración musical

    tarjeta.querySelector("audio").src =
        ritmo.audio;

    // Precio individual

    tarjeta.querySelector(".precio").textContent =
        dinero(ritmo.precio);

    // Identificador del botón

    tarjeta.querySelector("button").dataset.id =
        ritmo.id;

    contenedor.appendChild(tarjeta);

}


// =================================
// CONTROL DE REPRODUCCIÓN DE AUDIOS
// =================================

function detenerAudio(audio) {

    if (!audio.paused) {

        audio.pause();

    }

    if (audio.currentTime > 0) {

        audio.currentTime = 0;

    }

}


// Pausar y reiniciar los demás audios

document.addEventListener("play", evento => {

    if (evento.target.tagName !== "AUDIO") return;

    document.querySelectorAll("audio")
        .forEach(audio => {

            if (audio !== evento.target) {

                detenerAudio(audio);

            }

        });

}, true);


// =================================
// NORMALIZAR TEXTO DEL BUSCADOR
// =================================

function normalizarTexto(texto) {

    return texto
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();

}


// =================================
// FILTRAR RITMOS
// =================================

function filtrarRitmos() {

    const texto =
        normalizarTexto(buscador.value);

    let cantidad = 0;

    const tarjetas =
        contenedor.querySelectorAll(".tarjeta-ritmo");

    for (const tarjeta of tarjetas) {

        const ritmo = productos.get(
            Number(tarjeta.dataset.id)
        );

        // Buscar por nombre o género

        const coincide =

            normalizarTexto(ritmo.nombre)
                .includes(texto) ||

            normalizarTexto(ritmo.genero)
                .includes(texto);


        // Comprobar filtro seleccionado

        tarjeta.hidden =

            !coincide ||

            (
                filtro.value !== "" &&
                filtro.value !== ritmo.genero
            );


        // Detener audios ocultos

        if (tarjeta.hidden) {

            detenerAudio(
                tarjeta.querySelector("audio")
            );

        } else {

            cantidad++;

        }

    }


    // Actualizar contador de resultados

    porId("contador-resultados").textContent =

        cantidad === 0

            ? "No se encontraron ritmos."

            : cantidad === 1

                ? "1 ritmo encontrado"

                : cantidad + " ritmos encontrados";

}


// =================================
// EVENTOS DEL BUSCADOR
// =================================

buscador.addEventListener(
    "input",
    filtrarRitmos
);


filtro.addEventListener(
    "change",
    filtrarRitmos
);


// Limpiar filtros

porId("limpiar-filtros").addEventListener(
    "click",
    () => {

        buscador.value = "";

        filtro.value = "";

        filtrarRitmos();

        buscador.focus();

    }
);


// =================================
// CARGAR CATÁLOGO DESDE JSON
// =================================

async function cargarRitmos() {

    // Evitar compras durante la carga

    botonCarrito.disabled = true;

    actualizarContador();

    try {

        const respuesta =
            await fetch("data/ritmos.json");

        if (!respuesta.ok) {

            throw new Error(
                "HTTP " + respuesta.status
            );

        }

        const ritmos =
            await respuesta.json();

        const generos = new Set();


        // Limpiar catálogo

        contenedor.replaceChildren();

        filtro.options.length = 1;


        // Registrar ritmos individuales

        for (const ritmo of ritmos) {

            // Validar identificadores y precios

            if (

                !Number.isInteger(ritmo.id) ||

                ritmo.id === paquete.id ||

                productos.has(ritmo.id) ||

                !Number.isFinite(ritmo.precio)

            ) {

                throw new Error(

                    "Revisa el ID y precio de " +
                    ritmo.nombre

                );

            }


            productos.set(ritmo.id, ritmo);

            generos.add(ritmo.genero);

            crearTarjeta(ritmo);

        }


        // Generar géneros automáticamente

        for (const genero of [...generos].sort(
            (a, b) => a.localeCompare(b, "es")
        )) {

            filtro.add(
                new Option(genero, genero)
            );

        }


        // Registrar paquete de 10 ritmos

        productos.set(paquete.id, paquete);


        // Inicializar catálogo y carrito

        filtrarRitmos();

        recuperarCarrito();

        actualizarContador();

        botonCarrito.disabled = false;


    } catch (error) {

        console.error(
            "Error en el catálogo:",
            error
        );

        contenedor.textContent =
            "No se pudo cargar el catálogo.";

    }

}


// =================================
// VERIFICADOR DE COMPATIBILIDAD
// =================================

const modeloTeclado =
    porId("modelo-teclado");

const resultado =
    porId("resultado-compatibilidad");


// MODELOS COMPATIBLES

const modelosCompatibles = [

    // SERIE PSR-E

    "E333", "E343", "E353", "E363",
    "E373", "E383", "E423", "E433",
    "E443", "E453", "E463", "E473",
    "E483", "E583",


    // SERIE PSR-SX

    "SX600", "SX700", "SX720",
    "SX900", "SX920"

];


// COMPROBAR MODELO

porId("formulario-compatibilidad")
    .addEventListener("submit", evento => {

        evento.preventDefault();

        const original =
            modeloTeclado.value.trim();

        if (!original) return;


        // Normalizar modelo

        const modelo = original
            .toUpperCase()
            .replace(/[\s-]/g, "")
            .replace(/^YAMAHA/, "")
            .replace(/^PSR/, "");


        // Modelo compatible

        if (modelosCompatibles.includes(modelo)) {

            resultado.className =
                "modelo-compatible";

            resultado.textContent =

                "✓ Yamaha PSR-" + modelo +

                " es compatible según nuestro catálogo de ritmos.";

            return;

        }


        // Modelo pendiente de confirmar

        resultado.className =
            "modelo-consultar";

        resultado.textContent =

            "No tenemos registrado este modelo. " +

            "Consúltanos para confirmar su compatibilidad.";


        // Crear enlace de consulta

        const enlace =
            document.createElement("a");

        enlace.href = enlaceWhatsApp(

            "Hola, Daniel Ritmos Yamaha. 👋\n\n" +

            "Quisiera saber si sus ritmos son compatibles con mi teclado " +

            original + "."

        );

        enlace.target = "_blank";

        enlace.rel = "noopener noreferrer";

        enlace.className = "consultar-whatsapp";

        enlace.textContent =
            "Consultar por WhatsApp";

        resultado.appendChild(enlace);

    });


// LIMPIAR RESULTADO AL ESCRIBIR

modeloTeclado.addEventListener("input", () => {

    resultado.replaceChildren();

    resultado.className = "";

});


// =================================
// AÑO AUTOMÁTICO DEL FOOTER
// =================================

const anio = porId("anio-actual");

if (anio) {

    anio.textContent =
        new Date().getFullYear();

}


// =================================
// MENÚ HAMBURGUESA
// =================================

const botonMenu =
    porId("menu-hamburguesa");

const menu =
    porId("menu-navegacion");

document.querySelector("header")
    .classList.add("menu-habilitado");


// =================================
// ABRIR Y CERRAR MENÚ
// =================================

function cambiarEstadoMenu(abierto) {

    botonMenu.classList.toggle(
        "activo",
        abierto
    );

    menu.classList.toggle(
        "activo",
        abierto
    );

    botonMenu.setAttribute(
        "aria-expanded",
        String(abierto)
    );

    botonMenu.setAttribute(

        "aria-label",

        abierto ? "Cerrar menú" : "Abrir menú"

    );

}


// Detectar clic en el botón

botonMenu.addEventListener("click", () => {

    cambiarEstadoMenu(

        !botonMenu.classList.contains("activo")

    );

});


// =================================
// CERRAR MENÚ AL SELECCIONAR OPCIÓN
// O HACER CLIC FUERA
// =================================

document.addEventListener("click", evento => {

    if (botonMenu.contains(evento.target)) return;

    if (

        !menu.contains(evento.target) ||

        evento.target.closest("a")

    ) {

        cambiarEstadoMenu(false);

    }

});


// =================================
// CERRAR MENÚ CON ESCAPE
// =================================

document.addEventListener("keydown", evento => {

    if (

        evento.key === "Escape" &&

        botonMenu.classList.contains("activo")

    ) {

        cambiarEstadoMenu(false);

        botonMenu.focus();

    }

});


// =================================
// RESTABLECER MENÚ AL CAMBIAR PANTALLA
// =================================

window.matchMedia("(max-width: 900px)")
    .addEventListener("change", () => {

        cambiarEstadoMenu(false);

    });

// =================================
// NOTIFICACIONES PERSONALIZADAS
// =================================

const notificacion =
    porId("notificacion");

const notificacionIcono =
    porId("notificacion-icono");

const notificacionMensaje =
    porId("notificacion-mensaje");

let temporizadorNotificacion;


function mostrarNotificacion(
    mensaje,
    tipo = "exito"
) {

    clearTimeout(temporizadorNotificacion);

    // Mostrar dentro del diálogo activo si existe

    const dialogoActivo =
        document.querySelector("dialog[open]");

    const destino = dialogoActivo || document.body;

    if (notificacion.parentElement !== destino) {

        destino.appendChild(notificacion);

    }

    // Establecer tipo de notificación

    notificacion.className =
        "notificacion " + tipo;

    // Seleccionar icono

    if (tipo === "exito") {

        notificacionIcono.textContent = "✓";

    } else if (tipo === "advertencia") {

        notificacionIcono.textContent = "⚠";

    } else {

        notificacionIcono.textContent = "✕";

    }

    // Mostrar mensaje

    notificacionMensaje.textContent = mensaje;

    notificacion.classList.add("visible");

    // Ocultar después de tres segundos

    temporizadorNotificacion = setTimeout(() => {

        notificacion.classList.remove("visible");

    }, 3000);

}

// =================================
// INICIALIZACIÓN DE LA PÁGINA
// =================================

cargarRitmos();