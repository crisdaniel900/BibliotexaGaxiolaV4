// python-runner.js
// Integración de Pyodide - gestión de carga y ejecución de código Python
// Este archivo implementa:
//  - initPyodideAsync(): carga Pyodide desde CDN y define un helper en Python
//  - runPython(): ejecuta el código del textarea#pythonCode y vuelca la salida en #pythonOutput

let pyodide = null;

async function initPyodideAsync() {
    try {
        const statusEl = document.getElementById('pyStatus');
        if (statusEl) statusEl.textContent = 'Cargando Pyodide...';
        // loadPyodide viene del script externo pyodide.js
        pyodide = await loadPyodide({ indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.23.4/full/' });
        if (statusEl) statusEl.textContent = 'Pyodide listo ';
        // Definir una función auxiliar en Python para ejecutar código y capturar stdout/stderr
        await pyodide.runPythonAsync(`
import sys, io, traceback

def __run_capture(code):
    buf = io.StringIO()
    err = io.StringIO()
    old_out, old_err = sys.stdout, sys.stderr
    sys.stdout, sys.stderr = buf, err
    try:
        exec(code, globals())
    except Exception:
        traceback.print_exc()
    finally:
        sys.stdout, sys.stderr = old_out, old_err
    return buf.getvalue() + err.getvalue()
`);
    } catch (e) {
        const statusEl = document.getElementById('pyStatus');
        if (statusEl) statusEl.textContent = 'Error cargando Pyodide';
        console.error('Error al inicializar Pyodide:', e);
    }
}

async function runPython() {
    const outEl = document.getElementById('pythonOutput');
    const codeEl = document.getElementById('pythonCode');
    if (!outEl || !codeEl) return;

    const code = codeEl.value || '';
    if (!pyodide) {
        // Intentar inicializar Pyodide si aún no se hizo
        await initPyodideAsync();
        if (!pyodide) {
            outEl.textContent = 'Pyodide no está disponible.';
            return;
        }
    }

    outEl.textContent = 'Ejecutando...';
    try {
        // Usar la función auxiliar definida en Python para ejecutar y capturar la salida
        const safeCode = JSON.stringify(code);
        const result = await pyodide.runPythonAsync(`__run_capture(${safeCode})`);
        outEl.textContent = result || '\n( sin salida )';
    } catch (err) {
        outEl.textContent = String(err);
    }
}

// Inicializar: cargar el script pyodide.js (CDN) y luego la runtime.
// Ejecutamos en load para no interferir con el render inicial.
window.addEventListener('load', function() {
    // Si loadPyodide no está definido, añadimos el script que lo provee
    if (typeof loadPyodide === 'undefined') {
        const s = document.createElement('script');
        s.src = 'https://cdn.jsdelivr.net/pyodide/v0.23.4/full/pyodide.js';
        s.onload = () => initPyodideAsync();
        s.onerror = () => console.warn('No se pudo cargar pyodide.js desde CDN');
        document.head.appendChild(s);
    } else {
        // Ya está disponible (por ejemplo si el usuario lo inyectó antes)
        initPyodideAsync();
    }
});

// Exponer funciones en global por si se llaman desde atributos onclick
window.runPython = runPython;
window.initPyodideAsync = initPyodideAsync;
