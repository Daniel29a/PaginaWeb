// ==========================================
// DANIEL RITMOS YAMAHA
// CONFIGURACIÓN DE SUPABASE
// ==========================================

import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// Dirección del proyecto
const SUPABASE_URL = "https://bnvijpzmnwifzwcmyswl.supabase.co";

// Clave pública del proyecto
const SUPABASE_KEY = "sb_publishable_JZXKp0OQjgHhFj0wc9aIRg_VHpaAde7";

// Crear cliente de Supabase
export const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_KEY,
    {
        auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
        }
    }
);