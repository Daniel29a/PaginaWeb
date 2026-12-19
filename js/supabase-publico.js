// ==========================================
// DANIEL RITMOS YAMAHA
// CONEXIÓN PÚBLICA CON SUPABASE
// ==========================================

import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// ==========================================
// CONFIGURACIÓN DEL PROYECTO
// ==========================================

const SUPABASE_URL =
    "https://bnvijpzmnwifzwcmyswl.supabase.co";

const SUPABASE_KEY =
    "sb_publishable_JZXKp0OQjgHhFj0wc9aIRg_VHpaAde7";

// ==========================================
// CLIENTE PÚBLICO
// ==========================================

export const supabasePublico = createClient(
    SUPABASE_URL,
    SUPABASE_KEY,
    {
        auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false,
            storageKey: "daniel-yamaha-publico"
        },

        global: {
            fetch: (url, opciones) =>
                fetch(url, {
                    ...opciones,
                    cache: "no-store"
                })
        }
    }
);