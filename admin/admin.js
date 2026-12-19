import { supabase } from "../js/supabase.js";

// ==========================================
// DANIEL RITMOS YAMAHA
// PANEL ADMINISTRATIVO
// ==========================================

const $ = (id) => document.getElementById(id);

let ritmos = [];
let paquetes = [];
let relaciones = [];
let audioTemporal = null;
let administradorActivo = false;
let toastTimer;

// ==========================================
// FUNCIONES GENERALES
// ==========================================

function escapar(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, (c) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[c]);
}

function precio(valor) {
    return `$${Number(valor).toFixed(2)}`;
}

function audioSeguro(valor) {
    if (!valor) return "";

    try {
        const url = new URL(valor, document.baseURI);

        if (!["http:", "https:"].includes(url.protocol)) {
            return "";
        }

        return url.href;
    } catch {
        return "";
    }
}

function mensaje(id, texto = "", tipo = "") {
    const elemento = $(id);

    elemento.textContent = texto;
    elemento.className = `form-message ${tipo}`;
}

function notificar(texto, tipo = "success") {
    const toast = $("toast");

    toast.textContent = texto;
    toast.className = `toast ${tipo}`;
    toast.hidden = false;

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.hidden = true;
    }, 4000);
}

function comprobarError(resultado) {
    if (resultado.error) {
        throw resultado.error;
    }

    return resultado.data;
}

function estado(activo) {
    return activo
        ? '<span class="badge badge-active">Publicado</span>'
        : '<span class="badge badge-inactive">Oculto</span>';
}

// ==========================================
// AUTENTICACIÓN
// ==========================================

function mostrarLogin() {
    administradorActivo = false;

    $("loginScreen").hidden = false;
    $("adminPanel").hidden = true;

    ritmos = [];
    paquetes = [];
    relaciones = [];

    $("tablaRitmos").replaceChildren();
    $("recentRitmos").replaceChildren();
    $("listaPaquetes").replaceChildren();
    $("seleccionRitmos").replaceChildren();

    cerrarMenu();
    limpiarFormularioRitmo();
    limpiarFormularioPaquete();
}

async function verificarAdministrador() {
    const { data, error } = await supabase.rpc(
        "es_administrador"
    );

    if (error) throw error;

    return data === true;
}

async function iniciarPanel() {
    const autorizado = await verificarAdministrador();

    if (!autorizado) {
        await supabase.auth.signOut();

        mostrarLogin();

        mensaje(
            "loginMessage",
            "No tienes permisos de administrador.",
            "error"
        );

        return;
    }

    administradorActivo = true;

    $("loginScreen").hidden = true;
    $("adminPanel").hidden = false;

    cambiarSeccion("dashboard");

    await cargarDatos();
}

$("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    const boton = $("loginButton");

    boton.disabled = true;
    boton.textContent = "Verificando acceso...";

    mensaje("loginMessage");

    try {
        const { error } = await supabase.auth.signInWithPassword({
            email: $("loginEmail").value.trim(),
            password: $("loginPassword").value
        });

        if (error) throw error;

        $("loginPassword").value = "";

        await iniciarPanel();

    } catch (error) {
        console.error(error);

        mensaje(
            "loginMessage",
            "No se pudo iniciar sesión. Verifica tus datos y conexión.",
            "error"
        );

    } finally {
        boton.disabled = false;
        boton.textContent = "Iniciar sesión";
    }
});

$("logoutButton").addEventListener("click", async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
        notificar("No se pudo cerrar la sesión.", "error");
        return;
    }

    mostrarLogin();

    $("loginForm").reset();

    mensaje("loginMessage", "Sesión cerrada.", "success");
});

async function recuperarSesion() {
    try {
        const { data, error } = await supabase.auth.getSession();

        if (error) throw error;

        if (data.session) {
            await iniciarPanel();
        } else {
            mostrarLogin();
        }

    } catch (error) {
        console.error(error);

        mostrarLogin();

        mensaje(
            "loginMessage",
            "No se pudo verificar la sesión.",
            "error"
        );
    }
}

supabase.auth.onAuthStateChange((evento) => {
    if (evento === "SIGNED_OUT") {
        mostrarLogin();
    }
});

// ==========================================
// NAVEGACIÓN
// ==========================================

const titulos = {
    dashboard: "Dashboard",
    ritmos: "Mis ritmos",
    nuevo: "Agregar ritmo",
    paquetes: "Paquetes"
};

function cambiarSeccion(seccion) {
    if (!administradorActivo || !titulos[seccion]) return;

    document.querySelectorAll(".page-section").forEach((pagina) => {
        pagina.hidden = pagina.id !== seccion;
    });

    document.querySelectorAll(".sidebar-nav .nav-item").forEach((boton) => {
        boton.classList.toggle(
            "active",
            boton.dataset.section === seccion
        );
    });

    $("pageTitle").textContent = titulos[seccion];

    cerrarMenu();

    window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-section]").forEach((boton) => {
    boton.addEventListener("click", () => {
        if (boton.dataset.section === "nuevo") {
            limpiarFormularioRitmo();
        }

        cambiarSeccion(boton.dataset.section);
    });
});

$("menuButton").addEventListener("click", () => {
    const abierto = $("sidebar").classList.toggle("open");

    $("sidebarOverlay").hidden = !abierto;

    $("menuButton").setAttribute(
        "aria-expanded",
        String(abierto)
    );
});

function cerrarMenu() {
    $("sidebar").classList.remove("open");
    $("sidebarOverlay").hidden = true;

    $("menuButton").setAttribute(
        "aria-expanded",
        "false"
    );
}

$("sidebarOverlay").addEventListener("click", cerrarMenu);

// ==========================================
// CARGAR DATOS
// ==========================================

async function cargarDatos() {
    if (!administradorActivo) return;

    try {
        const resultados = await Promise.all([
            supabase
                .from("ritmos")
                .select("*")
                .order("id", { ascending: true }),

            supabase
                .from("paquetes")
                .select("*")
                .order("id", { ascending: true }),

            supabase
                .from("paquete_ritmos")
                .select("*")
        ]);

        const nuevosRitmos = comprobarError(resultados[0]);
        const nuevosPaquetes = comprobarError(resultados[1]);
        const nuevasRelaciones = comprobarError(resultados[2]);

        if (!administradorActivo) return;

        ritmos = nuevosRitmos;
        paquetes = nuevosPaquetes;
        relaciones = nuevasRelaciones;

        actualizarDashboard();
        renderizarRitmos();
        renderizarPaquetes();

    } catch (error) {
        console.error(error);

        notificar(
            "Error al cargar los datos del catálogo.",
            "error"
        );
    }
}

// ==========================================
// DASHBOARD
// ==========================================

function actualizarDashboard() {
    $("totalRitmos").textContent = ritmos.length;

    $("ritmosActivos").textContent =
        ritmos.filter((r) => r.activo).length;

    $("ritmosOcultos").textContent =
        ritmos.filter((r) => !r.activo).length;

    $("totalPaquetes").textContent = paquetes.length;

    const recientes = [...ritmos]
        .sort((a, b) =>
            new Date(b.creado_en) - new Date(a.creado_en)
        )
        .slice(0, 5);

    if (!recientes.length) {
        $("recentRitmos").innerHTML = `
            <div class="empty-state">
                Todavía no tienes ritmos registrados.
            </div>
        `;

        return;
    }

    $("recentRitmos").innerHTML = `
        <div class="table-container">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Nombre</th>
                        <th>Género</th>
                        <th>Precio</th>
                        <th>Estado</th>
                    </tr>
                </thead>
                <tbody>
                    ${recientes.map((r) => `
                        <tr>
                            <td>${escapar(r.nombre)}</td>
                            <td>${escapar(r.genero)}</td>
                            <td class="price">${precio(r.precio)}</td>
                            <td>${estado(r.activo)}</td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}

// ==========================================
// MOSTRAR RITMOS
// ==========================================

function renderizarRitmos() {
    const busqueda = $("buscarRitmo").value
        .trim()
        .toLowerCase();

    const filtro = $("filtroEstado").value;

    const filtrados = ritmos.filter((ritmo) => {
        const coincide =
            ritmo.nombre.toLowerCase().includes(busqueda) ||
            ritmo.genero.toLowerCase().includes(busqueda);

        const coincideEstado =
            filtro === "todos" ||
            (filtro === "activos" && ritmo.activo) ||
            (filtro === "ocultos" && !ritmo.activo);

        return coincide && coincideEstado;
    });

    if (!filtrados.length) {
        $("tablaRitmos").innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">
                    No se encontraron ritmos.
                </td>
            </tr>
        `;

        return;
    }

    $("tablaRitmos").innerHTML = filtrados.map((ritmo) => {
        const audio = audioSeguro(ritmo.audio);

        return `
            <tr>
                <td>${escapar(ritmo.nombre)}</td>

                <td>${escapar(ritmo.genero)}</td>

                <td class="price">
                    ${precio(ritmo.precio)}
                </td>

                <td>
                    ${audio ? `
                        <audio
                            controls
                            preload="none"
                            src="${escapar(audio)}">
                        </audio>
                    ` : "Sin audio"}
                </td>

                <td>${estado(ritmo.activo)}</td>

                <td>
                    <div class="table-actions">

                        <button
                            class="btn-secondary"
                            data-action="editar"
                            data-id="${ritmo.id}">
                            Editar
                        </button>

                        <button
                            class="btn-secondary"
                            data-action="estado"
                            data-id="${ritmo.id}">
                            ${ritmo.activo ? "Ocultar" : "Publicar"}
                        </button>

                        <button
                            class="btn-danger"
                            data-action="eliminar"
                            data-id="${ritmo.id}">
                            Eliminar
                        </button>

                    </div>
                </td>
            </tr>
        `;
    }).join("");
}

$("buscarRitmo").addEventListener(
    "input",
    renderizarRitmos
);

$("filtroEstado").addEventListener(
    "change",
    renderizarRitmos
);

// ==========================================
// CONTROL DE REPRODUCCIÓN
// ==========================================

document.addEventListener("play", (e) => {
    if (!(e.target instanceof HTMLAudioElement)) return;

    document.querySelectorAll("audio").forEach((audio) => {
        if (audio !== e.target) {
            audio.pause();
            audio.currentTime = 0;
        }
    });
}, true);

// ==========================================
// FORMULARIO DE RITMOS
// ==========================================

function limpiarAudioPreview() {
    const preview = $("audioPreview");

    preview.pause();
    preview.removeAttribute("src");
    preview.load();
    preview.hidden = true;

    if (audioTemporal) {
        URL.revokeObjectURL(audioTemporal);
        audioTemporal = null;
    }
}

function limpiarFormularioRitmo() {
    $("ritmoForm").reset();
    $("ritmoId").value = "";
    $("ritmoPrecio").value = "8.00";
    $("ritmoActivo").checked = true;

    $("formTitle").textContent = "Agregar nuevo ritmo";
    $("guardarRitmo").textContent = "Guardar ritmo";

    limpiarAudioPreview();

    mensaje("ritmoMessage");
    mensaje("audioMessage");
}

function validarAudio(archivo) {
    if (!archivo.name.toLowerCase().endsWith(".mp3")) {
        throw new Error("Selecciona un archivo MP3.");
    }

    if (archivo.size > 20 * 1024 * 1024) {
        throw new Error("El audio supera los 20 MB.");
    }

    if (archivo.size === 0) {
        throw new Error("El archivo está vacío.");
    }
}

$("ritmoAudio").addEventListener("change", () => {
    limpiarAudioPreview();

    const archivo = $("ritmoAudio").files[0];

    if (!archivo) return;

    try {
        validarAudio(archivo);

        audioTemporal = URL.createObjectURL(archivo);

        $("audioPreview").src = audioTemporal;
        $("audioPreview").hidden = false;

        mensaje(
            "audioMessage",
            `${archivo.name} · ${(archivo.size / 1024 / 1024).toFixed(2)} MB`,
            "success"
        );

    } catch (error) {
        $("ritmoAudio").value = "";

        mensaje("audioMessage", error.message, "error");
    }
});

// ==========================================
// SUBIR AUDIO A SUPABASE
// ==========================================

async function subirAudio(archivo) {
    validarAudio(archivo);

    const nombre = `${crypto.randomUUID()}.mp3`;

    const resultado = await supabase.storage
        .from("audios")
        .upload(nombre, archivo, {
            contentType: "audio/mpeg",
            cacheControl: "3600",
            upsert: false
        });

    comprobarError(resultado);

    const { data } = supabase.storage
        .from("audios")
        .getPublicUrl(nombre);

    return {
        ruta: nombre,
        url: data.publicUrl
    };
}

// ==========================================
// GUARDAR RITMO
// ==========================================

$("ritmoForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!administradorActivo) return;

    const boton = $("guardarRitmo");

    boton.disabled = true;
    boton.textContent = "Guardando...";

    mensaje("ritmoMessage");

    let audioSubido = null;
    let registroGuardado = false;

    try {
        const id = $("ritmoId").value;
        const archivo = $("ritmoAudio").files[0];

        const anterior = ritmos.find(
            (r) => r.id === Number(id)
        );

        const datos = {
            nombre: $("ritmoNombre").value.trim(),
            genero: $("ritmoGenero").value.trim(),
            precio: Number($("ritmoPrecio").value),
            formato: $("ritmoFormato").value,
            descripcion: $("ritmoDescripcion").value.trim(),
            activo: $("ritmoActivo").checked,
            audio: anterior?.audio || null
        };

        if (!datos.nombre || !datos.genero) {
            throw new Error("Completa el nombre y género.");
        }

        if (!Number.isFinite(datos.precio) ||
            datos.precio < 0 ||
            datos.precio > 99999999.99) {
            throw new Error("Introduce un precio válido.");
        }

        if (archivo) {
            boton.textContent = "Subiendo audio...";

            audioSubido = await subirAudio(archivo);

            datos.audio = audioSubido.url;
        }

        if (!datos.audio) {
            throw new Error("Selecciona un audio MP3.");
        }

        boton.textContent = "Guardando ritmo...";

        let resultado;

        if (id) {
            resultado = await supabase
                .from("ritmos")
                .update(datos)
                .eq("id", Number(id))
                .select("id")
                .single();
        } else {
            resultado = await supabase
                .from("ritmos")
                .insert(datos)
                .select("id")
                .single();
        }

        comprobarError(resultado);

        registroGuardado = true;

        limpiarFormularioRitmo();

        await cargarDatos();

        cambiarSeccion("ritmos");

        notificar(
            id
                ? "Ritmo actualizado correctamente."
                : "Ritmo agregado correctamente."
        );

    } catch (error) {
        console.error(error);

        if (audioSubido && !registroGuardado) {
            const limpieza = await supabase.storage
                .from("audios")
                .remove([audioSubido.ruta]);

            if (limpieza.error) {
                console.error(limpieza.error);
            }
        }

        mensaje(
            "ritmoMessage",
            error.message || "No se pudo guardar el ritmo.",
            "error"
        );

    } finally {
        boton.disabled = false;

        boton.textContent = $("ritmoId").value
            ? "Actualizar ritmo"
            : "Guardar ritmo";
    }
});

// ==========================================
// EDITAR RITMO
// ==========================================

function editarRitmo(id) {
    const ritmo = ritmos.find((r) => r.id === id);

    if (!ritmo) return;

    limpiarFormularioRitmo();

    $("ritmoId").value = ritmo.id;
    $("ritmoNombre").value = ritmo.nombre;
    $("ritmoGenero").value = ritmo.genero;
    $("ritmoPrecio").value = ritmo.precio;
    $("ritmoFormato").value = ritmo.formato;
    $("ritmoDescripcion").value = ritmo.descripcion || "";
    $("ritmoActivo").checked = ritmo.activo;

    const audio = audioSeguro(ritmo.audio);

    if (audio) {
        $("audioPreview").src = audio;
        $("audioPreview").hidden = false;

        mensaje(
            "audioMessage",
            "Audio actual. Selecciona otro MP3 si deseas reemplazarlo."
        );
    }

    $("formTitle").textContent = "Editar ritmo";
    $("guardarRitmo").textContent = "Actualizar ritmo";

    cambiarSeccion("nuevo");
}

$("cancelarRitmo").addEventListener("click", () => {
    limpiarFormularioRitmo();
    cambiarSeccion("ritmos");
});

// ==========================================
// PUBLICAR U OCULTAR RITMO
// ==========================================

async function cambiarEstadoRitmo(id) {
    const ritmo = ritmos.find((r) => r.id === id);

    if (!ritmo) return;

    try {
        if (ritmo.activo && relaciones.some(
            (rel) => rel.ritmo_id === id
        )) {
            throw new Error(
                "Este ritmo pertenece a un paquete. Retíralo del paquete antes de ocultarlo."
            );
        }

        comprobarError(
            await supabase
                .from("ritmos")
                .update({ activo: !ritmo.activo })
                .eq("id", id)
                .select("id")
                .single()
        );

        await cargarDatos();

        notificar(
            ritmo.activo
                ? "Ritmo ocultado."
                : "Ritmo publicado."
        );

    } catch (error) {
        notificar(error.message, "error");
    }
}

// ==========================================
// ELIMINAR RITMO
// ==========================================

async function eliminarRitmo(id) {
    const ritmo = ritmos.find((r) => r.id === id);

    if (!ritmo) return;

    if (relaciones.some((rel) => rel.ritmo_id === id)) {
        notificar(
            "Retira este ritmo de sus paquetes antes de eliminarlo.",
            "error"
        );

        return;
    }

    const confirmar = window.confirm(
        `¿Eliminar permanentemente "${ritmo.nombre}"?`
    );

    if (!confirmar) return;

    try {
        comprobarError(
            await supabase
                .from("ritmos")
                .delete()
                .eq("id", id)
                .select("id")
                .single()
        );

        await cargarDatos();

        notificar("Ritmo eliminado correctamente.");

    } catch (error) {
        notificar(error.message, "error");
    }
}

$("tablaRitmos").addEventListener("click", async (e) => {
    const boton = e.target.closest("[data-action]");

    if (!boton || !administradorActivo) return;

    const id = Number(boton.dataset.id);

    boton.disabled = true;

    try {
        switch (boton.dataset.action) {
            case "editar":
                editarRitmo(id);
                break;

            case "estado":
                await cambiarEstadoRitmo(id);
                break;

            case "eliminar":
                await eliminarRitmo(id);
                break;
        }
    } finally {
        boton.disabled = false;
    }
});

// ==========================================
// ADMINISTRACIÓN DE PAQUETES
// ==========================================

function obtenerRitmosPaquete(id) {
    const ids = relaciones
        .filter((r) => r.paquete_id === id)
        .map((r) => r.ritmo_id);

    return ritmos.filter((r) => ids.includes(r.id));
}

function renderizarPaquetes() {
    if (!paquetes.length) {
        $("listaPaquetes").innerHTML = `
            <div class="panel-card empty-state">
                Todavía no tienes paquetes registrados.
            </div>
        `;

        return;
    }

    $("listaPaquetes").innerHTML = paquetes.map((paquete) => {
        const incluidos = obtenerRitmosPaquete(paquete.id);

        const totalIndividual = incluidos.reduce(
            (total, r) => total + Number(r.precio),
            0
        );

        const ahorro = Math.max(
            0,
            totalIndividual - Number(paquete.precio)
        );

        return `
            <article class="package-card">

                ${estado(paquete.activo)}

                <h3>${escapar(paquete.nombre)}</h3>

                <span class="price">
                    ${precio(paquete.precio)}
                </span>

                <p>${escapar(paquete.descripcion)}</p>

                <p>${incluidos.length} ritmos incluidos</p>

                <ul>
                    ${incluidos.map((r) => `
                        <li>${escapar(r.nombre)}</li>
                    `).join("")}
                </ul>

                <p>Ahorro: ${precio(ahorro)}</p>

                <div class="table-actions">

                    <button
                        class="btn-secondary"
                        data-action="editar-paquete"
                        data-id="${paquete.id}">
                        Editar
                    </button>

                    <button
                        class="btn-secondary"
                        data-action="estado-paquete"
                        data-id="${paquete.id}">
                        ${paquete.activo ? "Ocultar" : "Publicar"}
                    </button>

                    <button
                        class="btn-danger"
                        data-action="eliminar-paquete"
                        data-id="${paquete.id}">
                        Eliminar
                    </button>

                </div>

            </article>
        `;
    }).join("");
}

function mostrarSeleccionRitmos(seleccionados = []) {
    $("seleccionRitmos").innerHTML = ritmos
        .filter((r) => r.activo || seleccionados.includes(r.id))
        .map((r) => `
            <label>
                <input
                    type="checkbox"
                    value="${r.id}"
                    ${seleccionados.includes(r.id) ? "checked" : ""}
                >
                ${escapar(r.nombre)} — ${precio(r.precio)}
            </label>
        `).join("");

    if (!$("seleccionRitmos").children.length) {
        $("seleccionRitmos").textContent =
            "Primero debes agregar ritmos publicados.";
    }
}

function limpiarFormularioPaquete() {
    $("paqueteForm").reset();
    $("paqueteId").value = "";
    $("paquetePrecio").value = "25.00";
    $("paqueteActivo").checked = true;

    $("paqueteFormTitle").textContent = "Crear paquete";

    $("paqueteFormCard").hidden = true;

    mensaje("paqueteMessage");
}

$("nuevoPaquete").addEventListener("click", () => {
    limpiarFormularioPaquete();

    mostrarSeleccionRitmos();

    $("paqueteFormCard").hidden = false;

    $("paqueteFormCard").scrollIntoView({
        behavior: "smooth"
    });
});

$("cancelarPaquete").addEventListener(
    "click",
    limpiarFormularioPaquete
);

function editarPaquete(id) {
    const paquete = paquetes.find((p) => p.id === id);

    if (!paquete) return;

    limpiarFormularioPaquete();

    $("paqueteId").value = paquete.id;
    $("paqueteNombre").value = paquete.nombre;
    $("paquetePrecio").value = paquete.precio;
    $("paqueteDescripcion").value = paquete.descripcion || "";
    $("paqueteActivo").checked = paquete.activo;

    $("paqueteFormTitle").textContent = "Editar paquete";

    mostrarSeleccionRitmos(
        obtenerRitmosPaquete(id).map((r) => r.id)
    );

    $("paqueteFormCard").hidden = false;

    $("paqueteFormCard").scrollIntoView({
        behavior: "smooth"
    });
}

// ==========================================
// GUARDAR PAQUETE
// ==========================================

$("paqueteForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!administradorActivo) return;

    const boton = e.currentTarget.querySelector(
        'button[type="submit"]'
    );

    boton.disabled = true;
    boton.textContent = "Guardando...";

    mensaje("paqueteMessage");

    try {
        const id = $("paqueteId").value;

        const seleccionados = [
            ...$("seleccionRitmos").querySelectorAll(
                "input:checked"
            )
        ].map((input) => Number(input.value));

        const nombre = $("paqueteNombre").value.trim();
        const valor = Number($("paquetePrecio").value);

        if (!nombre) {
            throw new Error("Introduce el nombre del paquete.");
        }

        if (!Number.isFinite(valor) ||
            valor < 0 ||
            valor > 99999999.99) {
            throw new Error("Introduce un precio válido.");
        }

        if (!seleccionados.length) {
            throw new Error("Selecciona al menos un ritmo.");
        }

        comprobarError(
            await supabase.rpc("guardar_paquete_admin", {
                p_id: id ? Number(id) : null,
                p_nombre: nombre,
                p_descripcion: $("paqueteDescripcion").value.trim(),
                p_precio: valor,
                p_activo: $("paqueteActivo").checked,
                p_ritmos: seleccionados
            })
        );

        limpiarFormularioPaquete();

        await cargarDatos();

        notificar("Paquete guardado correctamente.");

    } catch (error) {
        console.error(error);

        mensaje("paqueteMessage", error.message, "error");

    } finally {
        boton.disabled = false;
        boton.textContent = "Guardar paquete";
    }
});

// ==========================================
// PUBLICAR U OCULTAR PAQUETE
// ==========================================

async function cambiarEstadoPaquete(id) {
    const paquete = paquetes.find((p) => p.id === id);

    if (!paquete) return;

    try {
        const incluidos = obtenerRitmosPaquete(id);

        if (!paquete.activo && (
            !incluidos.length ||
            incluidos.some((r) => !r.activo)
        )) {
            throw new Error(
                "El paquete debe contener ritmos publicados."
            );
        }

        comprobarError(
            await supabase
                .from("paquetes")
                .update({ activo: !paquete.activo })
                .eq("id", id)
                .select("id")
                .single()
        );

        await cargarDatos();

        notificar(
            paquete.activo
                ? "Paquete ocultado."
                : "Paquete publicado."
        );

    } catch (error) {
        notificar(error.message, "error");
    }
}

// ==========================================
// ELIMINAR PAQUETE
// ==========================================

async function eliminarPaquete(id) {
    const paquete = paquetes.find((p) => p.id === id);

    if (!paquete) return;

    if (!window.confirm(
        `¿Eliminar permanentemente "${paquete.nombre}"?`
    )) return;

    try {
        comprobarError(
            await supabase
                .from("paquetes")
                .delete()
                .eq("id", id)
                .select("id")
                .single()
        );

        limpiarFormularioPaquete();

        await cargarDatos();

        notificar("Paquete eliminado correctamente.");

    } catch (error) {
        notificar(error.message, "error");
    }
}

$("listaPaquetes").addEventListener("click", async (e) => {
    const boton = e.target.closest("[data-action]");

    if (!boton || !administradorActivo) return;

    const id = Number(boton.dataset.id);

    boton.disabled = true;

    try {
        switch (boton.dataset.action) {
            case "editar-paquete":
                editarPaquete(id);
                break;

            case "estado-paquete":
                await cambiarEstadoPaquete(id);
                break;

            case "eliminar-paquete":
                await eliminarPaquete(id);
                break;
        }
    } finally {
        boton.disabled = false;
    }
});

// ==========================================
// INICIAR APLICACIÓN
// ==========================================

recuperarSesion();