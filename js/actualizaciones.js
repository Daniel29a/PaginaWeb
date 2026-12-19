/* =================================
   SISTEMA DE ACTUALIZACIÓN AUTOMÁTICA
================================= */

(() => {

    const VERSION_ACTUAL = "1.0.0";

    let verificando = false;

    async function verificarActualizacion() {

        if (verificando) return;

        verificando = true;

        try {

            const respuesta = await fetch(
                "data/version.json?t=" + Date.now(),
                {
                    cache: "no-store"
                }
            );

            if (!respuesta.ok) return;

            const datos = await respuesta.json();

            if (
                typeof datos.version !== "string" ||
                !datos.version
            ) return;

            if (datos.version !== VERSION_ACTUAL) {

                const url = new URL(window.location.href);

                if (url.searchParams.get("version") === datos.version) {
                    return;
                }

                url.searchParams.set("version", datos.version);

                window.location.replace(url.toString());

            }

        } catch (error) {

            console.warn(
                "No se pudo verificar la actualización:",
                error
            );

        } finally {

            verificando = false;

        }

    }

    // Verificar al entrar a la página.
    verificarActualizacion();

    // Verificar cada 60 segundos.
    setInterval(verificarActualizacion, 60000);

    // Verificar al regresar a la página.
    document.addEventListener("visibilitychange", () => {

        if (!document.hidden) {

            verificarActualizacion();

        }

    });

})();