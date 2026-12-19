// ==========================================
// DANIEL RITMOS YAMAHA
// RECUPERACIÓN DE CONTRASEÑA
// ==========================================

import { supabase } from "../js/supabase.js";

const $ = (id) => document.getElementById(id);

const formulario = $("recoveryForm");
const estado = $("recoveryStatus");
const boton = $("updateButton");

let recuperacionAutorizada = false;

// ==========================================
// MENSAJES
// ==========================================

function mostrarMensaje(texto, tipo = "") {

    const elemento = $("recoveryMessage");

    elemento.textContent = texto;
    elemento.className = `form-message ${tipo}`;

}

// ==========================================
// VERIFICAR ENLACE DE RECUPERACIÓN
// ==========================================

const parametros = new URLSearchParams(
    window.location.hash.substring(1)
);

const consulta = new URLSearchParams(
    window.location.search
);

const errorEnlace =
    parametros.get("error") ||
    consulta.get("error");

if (errorEnlace) {

    estado.textContent =
        "El enlace no es válido o ha expirado.";

    mostrarMensaje(
        "Solicita un nuevo correo de recuperación desde Supabase.",
        "error"
    );

}

// ==========================================
// DETECTAR SESIÓN DE RECUPERACIÓN
// ==========================================

supabase.auth.onAuthStateChange((evento, sesion) => {

    if (
        evento === "PASSWORD_RECOVERY" &&
        sesion &&
        !errorEnlace
    ) {

        recuperacionAutorizada = true;

        estado.textContent =
            "Introduce tu nueva contraseña.";

        formulario.hidden = false;

        mostrarMensaje("");

        window.history.replaceState(
            {},
            document.title,
            window.location.pathname
        );

    }

    if (evento === "SIGNED_OUT") {

        recuperacionAutorizada = false;
        formulario.hidden = true;

    }

});

// ==========================================
// COMPROBAR INICIALIZACIÓN
// ==========================================

async function verificarRecuperacion() {

    try {

        const { error } =
            await supabase.auth.getSession();

        if (error) throw error;

        if (!recuperacionAutorizada && !errorEnlace) {

            estado.textContent =
                "No se detectó un enlace de recuperación válido.";

            mostrarMensaje(
                "Abre el enlace más reciente enviado a tu correo.",
                "error"
            );

        }

    } catch (error) {

        estado.textContent =
            "No se pudo verificar el enlace.";

        mostrarMensaje(
            "Solicita un nuevo correo de recuperación.",
            "error"
        );

    }

}

verificarRecuperacion();

// ==========================================
// MOSTRAR U OCULTAR CONTRASEÑA
// ==========================================

$("showPassword").addEventListener("change", () => {

    const tipo = $("showPassword").checked
        ? "text"
        : "password";

    $("newPassword").type = tipo;
    $("confirmPassword").type = tipo;

});

// ==========================================
// ACTUALIZAR CONTRASEÑA
// ==========================================

formulario.addEventListener("submit", async (e) => {

    e.preventDefault();

    if (!recuperacionAutorizada) {

        mostrarMensaje(
            "La sesión de recuperación no es válida.",
            "error"
        );

        return;

    }

    const password = $("newPassword").value;
    const confirmacion = $("confirmPassword").value;

    if (password.length < 12) {

        mostrarMensaje(
            "La contraseña debe tener al menos 12 caracteres.",
            "error"
        );

        return;

    }

    if (password !== confirmacion) {

        mostrarMensaje(
            "Las contraseñas no coinciden.",
            "error"
        );

        return;

    }

    boton.disabled = true;
    boton.textContent = "Actualizando...";

    mostrarMensaje("");

    try {

        const { error } = await supabase.auth.updateUser({
            password: password
        });

        if (error) throw error;

        formulario.reset();
        formulario.hidden = true;

        recuperacionAutorizada = false;

        estado.textContent =
            "Contraseña actualizada correctamente.";

        const cierre = await supabase.auth.signOut({
            scope: "global"
        });

        if (cierre.error) {

            mostrarMensaje(
                "Contraseña actualizada. No se pudieron cerrar todas las sesiones.",
                "error"
            );

            return;

        }

        mostrarMensaje(
            "¡Listo! Serás enviado al panel administrativo.",
            "success"
        );

        setTimeout(() => {

            window.location.replace("index.html");

        }, 2500);

    } catch (error) {

        mostrarMensaje(
            error.message ||
            "No se pudo actualizar la contraseña.",
            "error"
        );

    } finally {

        boton.disabled = false;
        boton.textContent = "Actualizar contraseña";

    }

});