"use strict";

import { supabasePublico } from "./supabase-publico.js";

// =================================
// CONFIGURACIÓN GENERAL
// =================================

const claveCarrito = "carritoDanielYamaha";
const telefono = "50576426828";

const productos = new Map();
const paquetes = new Map();

let carrito = [];
let carritoPendiente = null;
let catalogoDisponible = false;
let cargandoCatalogo = false;
let firmaCatalogo = null;

// =================================
// FUNCIONES AUXILIARES
// =================================

const porId = id => document.getElementById(id);

const dinero = valor => "$" + Number(valor).toFixed(2);

const claveRitmo = id => "ritmo:" + id;

const clavePaquete = id => "paquete:" + id;

const enlaceWhatsApp = texto =>
    "https://api.whatsapp.com/send?phone=" +
    telefono +
    "&text=" +
    encodeURIComponent(texto);

// =================================
// ELEMENTOS DEL DOCUMENTO HTML
// =================================

const contenedor = porId("contenedor-ritmos");

const contenedorPaquetes =
    document.querySelector(".contenedor-paquetes");

const botonCarrito =
    document.querySelector(".carrito");

const panel = porId("panel-carrito");
const lista = porId("lista-carrito");
const pedido = porId("finalizar-pedido");
const buscador = porId("buscador-ritmos");
const filtro = porId("filtro-genero");

// =================================
// GUARDAR CARRITO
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
// COMPROBAR RITMOS INCLUIDOS
// =================================

function paqueteQueIncluye(id) {

    return carrito
        .map(clave => paquetes.get(clave))
        .find(paquete =>
            paquete && paquete.incluidos.has(id)
        );

}

function paquetesSuperpuestos(paquete) {

    return carrito
        .map(id => paquetes.get(id))
        .filter(otro =>

            otro &&
            otro.id !== paquete.id &&

            [...paquete.incluidos].some(
                id => otro.incluidos.has(id)
            )

        );

}

// =================================
// RECUPERAR CARRITO
// =================================

function recuperarCarrito() {

    try {

        const datos = JSON.parse(
            localStorage.getItem(claveCarrito) || "[]"
        );

        if (!Array.isArray(datos)) return;

        // Compatibilidad con el carrito anterior

        const claves = datos.map(id => {

            if (typeof id === "number") {

                return id === 1001
                    ? clavePaquete(id)
                    : claveRitmo(id);

            }

            return id;

        });

        const validos = [...new Set(claves)]
            .filter(id => productos.has(id));

        const seleccionados = [];
        const cubiertos = new Set();

        // Registrar paquetes sin ritmos repetidos

        for (const id of validos) {

            const paquete = paquetes.get(id);

            if (!paquete) continue;

            const repetido =
                [...paquete.incluidos].some(
                    ritmo => cubiertos.has(ritmo)
                );

            if (repetido) continue;

            seleccionados.push(id);

            paquete.incluidos.forEach(
                ritmo => cubiertos.add(ritmo)
            );

        }

        // Registrar ritmos individuales

        for (const id of validos) {

            if (
                !paquetes.has(id) &&
                !cubiertos.has(id)
            ) {

                seleccionados.push(id);

            }

        }

        carrito = seleccionados;

        guardarCarrito();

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

    botonCarrito.disabled = !catalogoDisponible;

    document.querySelectorAll(".btn-agregar")
        .forEach(boton => {

            const id = boton.dataset.id;

            const agregado =
                carrito.includes(id);

            const cubierto =
                Boolean(paqueteQueIncluye(id));

            boton.disabled =

                !catalogoDisponible ||
                agregado ||
                !productos.has(id);

            if (agregado) {

                boton.textContent = "✓ Agregado";

            } else if (cubierto) {

                boton.textContent = "Ya incluido";

            } else if (paquetes.has(id)) {

                boton.textContent =
                    "🛒 Agregar paquete al carrito";

            } else {

                boton.textContent = "+ Agregar";

            }

        });

}

// =================================
// APLICAR CAMBIOS AL CARRITO
// =================================

function aplicarCarrito(ids) {

    carrito = ids.filter(
        id => productos.has(id)
    );

    guardarCarrito();

    actualizarContador();

    if (panel.open) {

        mostrarCarrito();

    }

}

// =================================
// CALCULAR TOTAL
// =================================

function calcularTotal(ids) {

    const centavos = ids.reduce(
        (suma, id) =>

            suma + Math.round(
                (productos.get(id)?.precio || 0) * 100
            ),

        0
    );

    return centavos / 100;

}

// =================================
// MODAL DE CONFIRMACIÓN
// =================================

const modalPaquete = porId("modal-paquete");
const modalProductos = porId("modal-productos");
const modalTotalActual = porId("modal-total-actual");
const modalTotalNuevo = porId("modal-total-nuevo");
const modalBeneficio = porId("modal-beneficio");

// =================================
// MOSTRAR MODAL DEL PAQUETE
// =================================

function mostrarModalPaquete(
    paquete,
    reemplazados,
    nuevos
) {

    carritoPendiente = nuevos;

    modalProductos.replaceChildren();

    modalPaquete.querySelector(
        ".modal-descripcion"
    ).textContent =

        paquete.nombre +
        " ya incluye los siguientes productos de tu carrito.";

    reemplazados.forEach(id => {

        const producto = productos.get(id);

        const elemento =
            document.createElement("div");

        elemento.className = "modal-producto";

        elemento.textContent =
            "🥁 " + producto.nombre;

        modalProductos.appendChild(elemento);

    });

    const totalActual =
        calcularTotal(carrito);

    const totalNuevo =
        calcularTotal(nuevos);

    const diferencia =
        Math.round(
            (totalNuevo - totalActual) * 100
        ) / 100;

    const adicionales =
        paquete.incluidos.size -
        reemplazados.length;

    modalTotalActual.textContent =
        dinero(totalActual);

    modalTotalNuevo.textContent =
        dinero(totalNuevo);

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

    modalPaquete.showModal();

}

// =================================
// EVENTOS DEL MODAL
// =================================

porId("confirmar-paquete")
    .addEventListener("click", () => {

        if (
            carritoPendiente === null ||
            !catalogoDisponible
        ) return;

        aplicarCarrito(carritoPendiente);

        modalPaquete.close();

    });

porId("cancelar-paquete")
    .addEventListener("click", () => {

        modalPaquete.close();

    });

porId("cerrar-modal")
    .addEventListener("click", () => {

        modalPaquete.close();

    });

modalPaquete.addEventListener("close", () => {

    carritoPendiente = null;

});

// =================================
// AGREGAR PRODUCTOS
// =================================

function agregarProducto(id) {

    if (!catalogoDisponible) return;

    if (!productos.has(id)) return;

    if (carrito.includes(id)) return;

    const paqueteExistente =
        paqueteQueIncluye(id);

    if (paqueteExistente) {

        mostrarNotificacion(

            productos.get(id).nombre +
            " ya está incluido en " +
            paqueteExistente.nombre + ".",

            "advertencia"

        );

        return;

    }

    const paquete = paquetes.get(id);

    if (paquete) {

        const superpuestos =
            paquetesSuperpuestos(paquete);

        if (superpuestos.length) {

            mostrarNotificacion(

                "Este paquete comparte ritmos con otro " +
                "paquete de tu carrito. Retira el anterior " +
                "para continuar.",

                "advertencia"

            );

            return;

        }

        const reemplazados = carrito.filter(
            clave => paquete.incluidos.has(clave)
        );

        if (reemplazados.length) {

            const nuevos = carrito.filter(
                clave => !paquete.incluidos.has(clave)
            );

            nuevos.push(id);

            mostrarModalPaquete(
                paquete,
                reemplazados,
                nuevos
            );

            return;

        }

    }

    aplicarCarrito([...carrito, id]);

    mostrarNotificacion(

        productos.get(id).nombre +
        " agregado al carrito.",

        "exito"

    );

}

// =================================
// DETECTAR CLIC EN AGREGAR
// =================================

document.addEventListener("click", evento => {

    const boton =
        evento.target.closest(".btn-agregar");

    if (boton && !boton.disabled) {

        agregarProducto(boton.dataset.id);

    }

});

// =================================
// FINALIZAR PEDIDO POR WHATSAPP
// =================================

function actualizarPedidoWhatsApp(total) {

    pedido.hidden =

        carrito.length === 0 ||
        !catalogoDisponible;

    if (pedido.hidden) {

        pedido.removeAttribute("href");

        return;

    }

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

    pedido.href = enlaceWhatsApp(mensaje);

}

// =================================
// MOSTRAR CARRITO
// =================================

function mostrarCarrito() {

    lista.replaceChildren();

    if (!catalogoDisponible) {

        lista.textContent =
            "No se pudo verificar el catálogo. " +
            "Intenta nuevamente.";

        actualizarPedidoWhatsApp(0);

        return;

    }

    if (!carrito.length) {

        lista.textContent =
            "Tu carrito está vacío.";

    }

    for (const id of carrito) {

        const item = productos.get(id);

        if (!item) continue;

        const fila =
            document.createElement("div");

        fila.className = "producto-carrito";

        fila.innerHTML =

            '<div><h4></h4><p></p></div>' +
            '<button type="button" class="btn-eliminar">' +
            'Eliminar</button>';

        fila.querySelector("h4").textContent =
            item.nombre;

        fila.querySelector("p").textContent =
            dinero(item.precio);

        fila.querySelector("button").dataset.id =
            id;

        lista.appendChild(fila);

    }

    const total = calcularTotal(carrito);

    porId("total-carrito").textContent =
        dinero(total);

    actualizarPedidoWhatsApp(total);

}

// =================================
// ABRIR Y CERRAR CARRITO
// =================================

botonCarrito.addEventListener("click", () => {

    mostrarCarrito();

    panel.showModal();

});

porId("cerrar-carrito").addEventListener(
    "click",
    () => panel.close()
);

// =================================
// ELIMINAR PRODUCTOS
// =================================

lista.addEventListener("click", evento => {

    const boton =
        evento.target.closest(".btn-eliminar");

    if (!boton) return;

    const id = boton.dataset.id;

    const producto = productos.get(id);

    if (!producto) return;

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
// CREAR TARJETAS DE RITMOS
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

    tarjeta.querySelector(".genero").textContent =
        ritmo.genero;

    tarjeta.querySelector("h3").textContent =
        ritmo.nombre;

    tarjeta.querySelector("p").textContent =
        "Formato: ." + ritmo.formato;

    const audio =
        tarjeta.querySelector("audio");

    if (ritmo.audio) {

        audio.src = ritmo.audio;

    } else {

        audio.hidden = true;

        const aviso = document.createElement("p");

        aviso.textContent =
            "Demostración próximamente.";

        audio.after(aviso);

    }

    tarjeta.querySelector(".precio").textContent =
        dinero(ritmo.precio);

    tarjeta.querySelector("button").dataset.id =
        ritmo.id;

    contenedor.appendChild(tarjeta);

}

// =================================
// CREAR TARJETAS DE PAQUETES
// =================================

function crearTarjetaPaquete(paquete) {

    const tarjeta =
        document.createElement("article");

    tarjeta.className = "tarjeta-paquete";

    const ritmos = [...paquete.incluidos]
        .map(id => productos.get(id))
        .filter(Boolean);

    const cantidad = ritmos.length;

    if (!cantidad) return;

    const precioIndividual = calcularTotal(
        [...paquete.incluidos]
    );

    const ahorro = Math.round(
        (precioIndividual - paquete.precio) * 100
    ) / 100;

    const porcentaje = precioIndividual > 0

        ? Math.round(
            ahorro / precioIndividual * 100
        )

        : 0;

    const precioUnitario =
        paquete.precio / cantidad;

    tarjeta.innerHTML = `

        <span class="insignia-paquete"></span>

        <h3></h3>

        <p class="descripcion-pack"></p>

        <div class="precio-individual">

            <p>Precio por separado:</p>

            <p><del></del></p>

        </div>

        <div class="precio-paquete">

            <strong></strong>

            <span class="moneda">USD</span>

        </div>

        <span class="ahorro"></span>

        <p class="precio-unitario-pack">

            Precio promedio por ritmo:

            <strong></strong>

        </p>

        <details class="detalle-paquete">

            <summary>
                Ver ritmos incluidos
            </summary>

            <div class="lista-ritmos-pack"></div>

        </details>

        <ul class="beneficios-paquete">

            <li class="cantidad-pack"></li>

            <li>✓ Formato .STY</li>

            <li>✓ Entrega digital</li>

            <li>✓ Para teclados Yamaha</li>

        </ul>

        <button class="btn-agregar btn-paquete"
                type="button">

            🛒 Agregar paquete al carrito

        </button>

    `;

    tarjeta.querySelector("h3").textContent =
        paquete.nombre;

    tarjeta.querySelector(
        ".descripcion-pack"
    ).textContent = paquete.descripcion || "";

    tarjeta.querySelector(
        ".insignia-paquete"
    ).textContent = ahorro > 0

        ? "OFERTA ESPECIAL"
        : "PAQUETE DE RITMOS";

    tarjeta.querySelector(
        ".precio-individual del"
    ).textContent = dinero(precioIndividual);

    tarjeta.querySelector(
        ".precio-paquete strong"
    ).textContent = dinero(paquete.precio);

    const etiquetaAhorro =
        tarjeta.querySelector(".ahorro");

    etiquetaAhorro.hidden = ahorro <= 0;

    if (ahorro > 0) {

        etiquetaAhorro.textContent =

            "Ahorras " +
            dinero(ahorro) +
            " USD (" +
            porcentaje +
            "%)";

    } else {

        tarjeta.querySelector(
            ".precio-individual"
        ).hidden = true;

    }

    tarjeta.querySelector(
        ".precio-unitario-pack strong"
    ).textContent = dinero(precioUnitario) + " USD";

    tarjeta.querySelector(
        ".cantidad-pack"
    ).textContent =

        "✓ " + cantidad + " ritmos seleccionados";

    const listaRitmos =
        tarjeta.querySelector(".lista-ritmos-pack");

    // Mostrar nombres reales de los ritmos

    for (const ritmo of ritmos) {

        const fila =
            document.createElement("div");

        fila.className = "ritmo-pack";

        const nombre =
            document.createElement("span");

        nombre.textContent =
            "🥁 " + ritmo.nombre;

        const numero =
            document.createElement("strong");

        numero.textContent = "1";

        fila.append(nombre, numero);

        listaRitmos.appendChild(fila);

    }

    const total =
        document.createElement("div");

    total.className = "total-ritmos-pack";

    const etiqueta =
        document.createElement("span");

    etiqueta.textContent = "Total de ritmos";

    const numero =
        document.createElement("strong");

    numero.textContent = cantidad;

    total.append(etiqueta, numero);

    listaRitmos.appendChild(total);

    tarjeta.querySelector("button").dataset.id =
        paquete.id;

    contenedorPaquetes.appendChild(tarjeta);

}

// =================================
// CONTROL DE REPRODUCCIÓN
// =================================

function detenerAudio(audio) {

    if (!audio) return;

    if (!audio.paused) {

        audio.pause();

    }

    if (audio.currentTime > 0) {

        audio.currentTime = 0;

    }

}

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
// NORMALIZAR TEXTO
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
            tarjeta.dataset.id
        );

        if (!ritmo) continue;

        const coincide =

            normalizarTexto(ritmo.nombre)
                .includes(texto) ||

            normalizarTexto(ritmo.genero)
                .includes(texto);

        tarjeta.hidden =

            !coincide ||

            (
                filtro.value !== "" &&
                filtro.value !== ritmo.genero
            );

        if (tarjeta.hidden) {

            detenerAudio(
                tarjeta.querySelector("audio")
            );

        } else {

            cantidad++;

        }

    }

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
// CONSULTAR CATÁLOGO EN SUPABASE
// =================================

async function consultarCatalogo() {

    const respuestas = await Promise.all([

        supabasePublico
            .from("ritmos")
            .select(
                "id,nombre,genero,descripcion,precio,formato,audio"
            )
            .eq("activo", true)
            .order("id"),

        supabasePublico
            .from("paquetes")
            .select(
                "id,nombre,descripcion,precio"
            )
            .eq("activo", true)
            .order("id"),

        supabasePublico
            .from("paquete_ritmos")
            .select("paquete_id,ritmo_id")
            .order("paquete_id")
            .order("ritmo_id")

    ]);

    for (const respuesta of respuestas) {

        if (respuesta.error) {

            throw respuesta.error;

        }

    }

    return {

        ritmos: respuestas[0].data || [],

        paquetes: respuestas[1].data || [],

        relaciones: respuestas[2].data || []

    };

}

// =================================
// VALIDAR PRECIOS
// =================================

function validarPrecio(valor) {

    const precio = Number(valor);

    if (
        !Number.isFinite(precio) ||
        precio < 0
    ) {

        throw new Error("Precio inválido.");

    }

    return precio;

}

// =================================
// CARGAR CATÁLOGO DINÁMICO
// =================================

async function cargarRitmos() {

    if (cargandoCatalogo) return false;

    cargandoCatalogo = true;

    try {

        const datos = await consultarCatalogo();

        const firma = JSON.stringify(datos);

        // Evitar reconstruir tarjetas y detener
        // audios cuando no existen cambios

        if (firma === firmaCatalogo) {

            catalogoDisponible = true;

            actualizarContador();

            if (panel.open) {

                mostrarCarrito();

            }

            return true;

        }

        const nuevosProductos = new Map();
        const nuevosPaquetes = new Map();
        const generos = new Set();

        // Registrar ritmos publicados

        for (const registro of datos.ritmos) {

            const ritmo = {

                ...registro,

                id: claveRitmo(registro.id),

                precio: validarPrecio(
                    registro.precio
                )

            };

            nuevosProductos.set(ritmo.id, ritmo);

            generos.add(ritmo.genero);

        }

        // Registrar paquetes publicados

        for (const registro of datos.paquetes) {

            const incluidos = new Set(

                datos.relaciones

                    .filter(relacion =>

                        relacion.paquete_id ===
                        registro.id

                    )

                    .map(relacion =>

                        claveRitmo(relacion.ritmo_id)

                    )

            );

            if (!incluidos.size) continue;

            const contenidoValido =
                [...incluidos].every(
                    id => nuevosProductos.has(id)
                );

            if (!contenidoValido) continue;

            const paquete = {

                ...registro,

                id: clavePaquete(registro.id),

                precio: validarPrecio(
                    registro.precio
                ),

                incluidos

            };

            nuevosProductos.set(
                paquete.id,
                paquete
            );

            nuevosPaquetes.set(
                paquete.id,
                paquete
            );

        }

        // Cerrar confirmaciones desactualizadas

        if (modalPaquete.open) {

            modalPaquete.close();

        }

        // Detener audios antes de reconstruir

        contenedor.querySelectorAll("audio")
            .forEach(detenerAudio);

        productos.clear();

        paquetes.clear();

        nuevosProductos.forEach(
            (valor, id) => productos.set(id, valor)
        );

        nuevosPaquetes.forEach(
            (valor, id) => paquetes.set(id, valor)
        );

        const generoAnterior = filtro.value;

        contenedor.replaceChildren();

        contenedorPaquetes.replaceChildren();

        filtro.options.length = 1;

        // Generar catálogo

        for (const producto of productos.values()) {

            if (!paquetes.has(producto.id)) {

                crearTarjeta(producto);

            }

        }

        // Generar paquetes

        for (const paquete of paquetes.values()) {

            crearTarjetaPaquete(paquete);

        }

        if (!paquetes.size) {

            contenedorPaquetes.textContent =
                "Próximamente nuevos paquetes.";

        }

        // Generar filtros

        for (const genero of [...generos].sort(
            (a, b) => a.localeCompare(b, "es")
        )) {

            filtro.add(
                new Option(genero, genero)
            );

        }

        filtro.value = generos.has(generoAnterior)
            ? generoAnterior
            : "";

        // Recuperar y validar carrito

        recuperarCarrito();

        catalogoDisponible = true;

        firmaCatalogo = firma;

        filtrarRitmos();

        actualizarContador();

        if (panel.open) {

            mostrarCarrito();

        }

        return true;

    } catch (error) {

        console.error(
            "Error al consultar Supabase:",
            error
        );

        catalogoDisponible = false;

        firmaCatalogo = null;

        if (modalPaquete.open) {

            modalPaquete.close();

        }

        contenedor.textContent =

            "No se pudo cargar el catálogo. " +
            "Comprueba tu conexión a internet.";

        contenedorPaquetes.textContent =

            "No se pudieron cargar los paquetes.";

        porId("contador-resultados").textContent =
            "";

        actualizarContador();

        if (panel.open) {

            mostrarCarrito();

        }

        return false;

    } finally {

        cargandoCatalogo = false;

    }

}

// =================================
// VERIFICAR PEDIDO ANTES DE ENVIAR
// =================================

pedido.addEventListener("click", async evento => {

    evento.preventDefault();

    if (
        !catalogoDisponible ||
        cargandoCatalogo ||
        !carrito.length
    ) return;

    const firmaAnterior = firmaCatalogo;

    const verificado = await cargarRitmos();

    if (!verificado) {

        mostrarNotificacion(

            "No se pudo verificar tu pedido. " +
            "Intenta nuevamente.",

            "advertencia"

        );

        return;

    }

    if (firmaAnterior !== firmaCatalogo) {

        mostrarNotificacion(

            "El catálogo se actualizó. " +
            "Revisa tu carrito antes de continuar.",

            "advertencia"

        );

        return;

    }

    mostrarCarrito();

    if (carrito.length && pedido.href) {

        window.location.assign(pedido.href);

    }

});

// =================================
// VERIFICADOR DE COMPATIBILIDAD
// =================================

const modeloTeclado =
    porId("modelo-teclado");

const resultado =
    porId("resultado-compatibilidad");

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

porId("formulario-compatibilidad")
    .addEventListener("submit", evento => {

        evento.preventDefault();

        const original =
            modeloTeclado.value.trim();

        if (!original) return;

        const modelo = original

            .toUpperCase()

            .replace(/[\s-]/g, "")

            .replace(/^YAMAHA/, "")

            .replace(/^PSR/, "");

        if (modelosCompatibles.includes(modelo)) {

            resultado.className =
                "modelo-compatible";

            resultado.textContent =

                "✓ Yamaha PSR-" + modelo +
                " es compatible según nuestro catálogo de ritmos.";

            return;

        }

        resultado.className =
            "modelo-consultar";

        resultado.textContent =

            "No tenemos registrado este modelo. " +
            "Consúltanos para confirmar su compatibilidad.";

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

botonMenu.addEventListener("click", () => {

    cambiarEstadoMenu(
        !botonMenu.classList.contains("activo")
    );

});

document.addEventListener("click", evento => {

    if (botonMenu.contains(evento.target)) return;

    if (

        !menu.contains(evento.target) ||

        evento.target.closest("a")

    ) {

        cambiarEstadoMenu(false);

    }

});

document.addEventListener("keydown", evento => {

    if (

        evento.key === "Escape" &&

        botonMenu.classList.contains("activo")

    ) {

        cambiarEstadoMenu(false);

        botonMenu.focus();

    }

});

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

    const dialogos =
        document.querySelectorAll("dialog[open]");

    const dialogoActivo =
        dialogos[dialogos.length - 1];

    const destino =
        dialogoActivo || document.body;

    if (notificacion.parentElement !== destino) {

        destino.appendChild(notificacion);

    }

    notificacion.className =
        "notificacion " + tipo;

    if (tipo === "exito") {

        notificacionIcono.textContent = "✓";

    } else if (tipo === "advertencia") {

        notificacionIcono.textContent = "⚠";

    } else {

        notificacionIcono.textContent = "✕";

    }

    notificacionMensaje.textContent = mensaje;

    notificacion.classList.add("visible");

    temporizadorNotificacion = setTimeout(() => {

        notificacion.classList.remove("visible");

    }, 3000);

}

// =================================
// ACTUALIZACIÓN AUTOMÁTICA DEL CATÁLOGO
// =================================

setInterval(() => {

    if (!document.hidden) {

        cargarRitmos();

    }

}, 60000);

document.addEventListener(
    "visibilitychange",
    () => {

        if (!document.hidden) {

            cargarRitmos();

        }

    }
);

window.addEventListener("online", () => {

    cargarRitmos();

});

// =================================
// INICIALIZACIÓN DE LA PÁGINA
// =================================

contenedor.textContent =
    "Cargando ritmos...";

contenedorPaquetes.textContent =
    "Cargando paquetes...";

actualizarContador();

cargarRitmos();
// =================================
// DETECCIÓN DEL NAVEGADOR DE TIKTOK
// =================================

function detectarNavegadorTikTok() {

    const navegador = navigator.userAgent || "";

    return /TikTok|musical_ly|BytedanceWebview|ByteLocale|aweme|trill/i
        .test(navegador);

}

// =================================
// MOSTRAR AVISOS PARA TIKTOK
// =================================

function configurarAvisosTikTok() {

    const desdeTikTok = detectarNavegadorTikTok();

    const avisos = [
        document.getElementById("aviso-tiktok"),
        document.getElementById("aviso-tiktok-carrito")
    ];

    avisos.forEach(aviso => {

        if (aviso) {

            aviso.hidden = !desdeTikTok;

        }

    });

}

configurarAvisosTikTok();