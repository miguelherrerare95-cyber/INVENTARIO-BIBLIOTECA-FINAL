const AUTH_CONFIG = {
    // Hash SHA-256 de la contraseña por defecto: "admin"
    passwordHash: "8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918",
    customPasswordHashKey: "bibliotecaCustomPasswordHash",
    sessionKey: "bibliotecaAuthSession",
    attemptsKey: "bibliotecaLoginAttempts",
    maxAttempts: 3,
    lockoutDurationMs: 30 * 1000,
    sessionDurationMs: 2 * 60 * 60 * 1000
};

async function generarHashSHA256(texto) {
    const encoder = new TextEncoder();
    const data = encoder.encode(texto);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

function obtenerHashContrasenaVigente() {
    const hashPersonalizado = localStorage.getItem(AUTH_CONFIG.customPasswordHashKey);
    if (hashPersonalizado && /^[a-f0-9]{64}$/i.test(hashPersonalizado.trim())) {
        return hashPersonalizado.trim().toLowerCase();
    }
    return AUTH_CONFIG.passwordHash;
}

window.cambiarContrasenaSistema = async function(claveActual, claveNueva) {
    if (!claveActual || !claveNueva) {
        return { ok: false, message: "Completa la contraseña actual y la nueva contraseña." };
    }

    if (claveNueva.length < 8) {
        return { ok: false, message: "La nueva contraseña debe tener al menos 8 caracteres." };
    }

    const hashActualIngresado = await generarHashSHA256(claveActual);
    const hashVigente = obtenerHashContrasenaVigente();

    if (hashActualIngresado !== hashVigente) {
        return { ok: false, message: "La contraseña actual es incorrecta." };
    }

    const hashNuevaClave = await generarHashSHA256(claveNueva);
    if (hashNuevaClave === hashVigente) {
        return { ok: false, message: "La nueva contraseña debe ser diferente a la actual." };
    }

    localStorage.setItem(AUTH_CONFIG.customPasswordHashKey, hashNuevaClave);
    return { ok: true, message: "Contraseña actualizada correctamente." };
};

function obtenerSesionActiva() {
    try {
        const raw = localStorage.getItem(AUTH_CONFIG.sessionKey);
        if (!raw) return null;

        const session = JSON.parse(raw);
        if (!session || !session.user || !session.expiresAt || !session.token) {
            return null;
        }

        if (Date.now() > session.expiresAt) {
            localStorage.removeItem(AUTH_CONFIG.sessionKey);
            localStorage.removeItem("isLoggedIn");
            return null;
        }

        return session;
    } catch (error) {
        localStorage.removeItem(AUTH_CONFIG.sessionKey);
        localStorage.removeItem("isLoggedIn");
        return null;
    }
}

function crearSesion(username) {
    const now = Date.now();
    const randomPart = crypto.getRandomValues(new Uint32Array(4)).join("-");
    const session = {
        user: username,
        createdAt: now,
        expiresAt: now + AUTH_CONFIG.sessionDurationMs,
        token: btoa(`${username}:${now}:${randomPart}`)
    };
    localStorage.setItem(AUTH_CONFIG.sessionKey, JSON.stringify(session));
    localStorage.setItem("isLoggedIn", "true");
}

function obtenerEstadoIntentos() {
    try {
        const raw = sessionStorage.getItem(AUTH_CONFIG.attemptsKey);
        if (!raw) return { count: 0, lockedUntil: 0 };
        const parsed = JSON.parse(raw);
        return {
            count: Number(parsed.count) || 0,
            lockedUntil: Number(parsed.lockedUntil) || 0
        };
    } catch (error) {
        return { count: 0, lockedUntil: 0 };
    }
}

function guardarEstadoIntentos(estado) {
    sessionStorage.setItem(AUTH_CONFIG.attemptsKey, JSON.stringify(estado));
}

document.addEventListener("DOMContentLoaded", () => {
    const loginForm = document.getElementById("login-form");
    const errorMsg = document.getElementById("error-msg");

    const sesionActiva = obtenerSesionActiva();
    if (sesionActiva && (window.location.pathname.endsWith("index.html") || window.location.pathname.endsWith("/"))) {
        window.location.href = "dashboard.html";
        return;
    }

    if (!loginForm) return;

    loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const ahora = Date.now();
        const estadoIntentos = obtenerEstadoIntentos();

        if (estadoIntentos.lockedUntil > ahora) {
            const segundosRestantes = Math.ceil((estadoIntentos.lockedUntil - ahora) / 1000);
            errorMsg.textContent = `Demasiados intentos fallidos. Espera ${segundosRestantes}s para volver a intentar.`;
            return;
        }

        const userInput = document.getElementById("username").value.trim().toLowerCase();
        const passInput = document.getElementById("password").value;

        const passHash = await generarHashSHA256(passInput);
        const hashVigente = obtenerHashContrasenaVigente();
        const usuarioValido = userInput === "admin";
        const contrasenaValida = passHash === hashVigente;

        if (usuarioValido && contrasenaValida) {
            sessionStorage.removeItem(AUTH_CONFIG.attemptsKey);
            errorMsg.textContent = "";
            crearSesion("Administrador");
            window.location.href = "dashboard.html";
        } else {
            const nuevoConteo = estadoIntentos.count + 1;
            if (nuevoConteo >= AUTH_CONFIG.maxAttempts) {
                const lockedUntil = ahora + AUTH_CONFIG.lockoutDurationMs;
                guardarEstadoIntentos({ count: 0, lockedUntil });
                errorMsg.textContent = "Has superado el límite de intentos. Acceso bloqueado por 30 segundos.";
            } else {
                guardarEstadoIntentos({ count: nuevoConteo, lockedUntil: 0 });
                const restantes = AUTH_CONFIG.maxAttempts - nuevoConteo;
                errorMsg.textContent = `Usuario o contraseña incorrectos. Intentos restantes: ${restantes}.`;
            }
        }
    });
});