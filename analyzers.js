// analyzers.js
// Contiene los analizadores léxico, sintáctico, semántico y funciones de renderizado

let tokensGlobales = [];
let estructuraGlobal = null;

function showScreen(screenNum) {
    // Ocultar todas las pantallas
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    
    // Mostrar pantalla seleccionada
    const screen = document.getElementById('screen' + screenNum);
    if (screen) screen.classList.add('active');
    const tab = document.querySelectorAll('.nav-tab')[screenNum - 1];
    if (tab) tab.classList.add('active');
}

// ANALIZADOR LÉXICO
class AnalisadorLexico {
    constructor(texto) {
        this.texto = (texto || '').toLowerCase();
        this.tokens = [];
        this.errores = [];
    }
    
    analizar() {
        const palabrasReservadas = ['solicitar', 'prestamo', 'de', 'por', 'dias', 'dia', 'libro', 'libros', 'quiero', 'necesito'];
        const palabras = this.texto.split(/[\s\-,.:;!?]+/).filter(p => p.length > 0);
        
        palabras.forEach((palabra, index) => {
            if (palabra.match(/^[a-záéíóúñ]+$/i)) {
                if (palabrasReservadas.includes(palabra)) {
                    this.tokens.push({
                        id: index + 1,
                        tipo: 'PALABRA_RESERVADA',
                        lexema: palabra,
                        patron: 'Palabra clave del sistema'
                    });
                } else {
                    this.tokens.push({
                        id: index + 1,
                        tipo: 'IDENTIFICADOR',
                        lexema: palabra,
                        patron: '[a-záéíóúñ]+'
                    });
                }
            } else if (palabra.match(/^\d+$/)) {
                this.tokens.push({
                    id: index + 1,
                    tipo: 'NÚMERO',
                    lexema: palabra,
                    patron: '[0-9]+'
                });
            } else {
                this.errores.push({
                    tipo: 'CARÁCTER INVÁLIDO',
                    valor: palabra
                });
            }
        });
        
        return this.tokens;
    }
}

// ANALIZADOR SINTÁCTICO
class AnalisadorSintactico {
    constructor(tokens) {
        this.tokens = tokens || [];
        this.errores = [];
    }
    
    analizar() {
        const estructura = {
            tipo: 'SOLICITUD',
            componentes: [],
            valido: true
        };
        
        let hayAccion = false;
        let hayObjeto = false;
        
        for (let token of this.tokens) {
            if (['solicitar', 'quiero', 'necesito'].includes(token.lexema)) {
                hayAccion = true;
                estructura.componentes.push({
                    etiqueta: 'ACCIÓN',
                    valor: token.lexema,
                    clase: 'node-accion'
                });
            } else if (['prestamo', 'libro', 'libros'].includes(token.lexema)) {
                hayObjeto = true;
                estructura.componentes.push({
                    etiqueta: 'OBJETO',
                    valor: token.lexema,
                    clase: 'node-objeto'
                });
            } else if (token.tipo === 'NÚMERO') {
                estructura.componentes.push({
                    etiqueta: 'CANTIDAD',
                    valor: token.lexema,
                    clase: 'node-cantidad'
                });
            } else if (token.tipo === 'IDENTIFICADOR') {
                estructura.componentes.push({
                    etiqueta: 'PARÁMETRO',
                    valor: token.lexema,
                    clase: 'node-parametro'
                });
            }
        }
        
        if (!hayAccion) {
            this.errores.push('ERROR: Falta una acción (solicitar, quiero, necesito)');
            estructura.valido = false;
        }
        if (!hayObjeto) {
            this.errores.push('ERROR: Falta especificar qué se solicita (libro, préstamo)');
            estructura.valido = false;
        }
        
        estructura.errores = this.errores;
        return estructura;
    }
}

// ANALIZADOR SEMÁNTICO
class AnalizadorSemantico {
    constructor(nombre, carnet, titulo, autor, dias) {
        this.nombre = nombre;
        this.carnet = carnet;
        this.titulo = titulo;
        this.autor = autor;
        this.dias = dias;
    }
    
    analizar() {
        const validacion = {
            valido: true,
            errores: []
        };
        
        if (!this.nombre || !this.nombre.match(/^[a-záéíóúñ\s]+$/i)) {
            validacion.errores.push('Nombre de estudiante inválido (solo letras y espacios)');
            validacion.valido = false;
        }
        
        if (!this.carnet || !this.carnet.match(/^\d{7}$/)) {
            validacion.errores.push('Carné debe tener exactamente 7 dígitos');
            validacion.valido = false;
        }
        
        if (!this.titulo || this.titulo.length < 3) {
            validacion.errores.push('Título del libro debe tener al menos 3 caracteres');
            validacion.valido = false;
        }
        
        if (!this.autor || this.autor.length < 3) {
            validacion.errores.push('Nombre del autor debe tener al menos 3 caracteres');
            validacion.valido = false;
        }
        
        if (!this.dias || ![7, 14, 21].includes(parseInt(this.dias))) {
            validacion.errores.push('Días de préstamo debe ser 7, 14 o 21');
            validacion.valido = false;
        }
        
        return validacion;
    }
}

function procesarSolicitud() {
    const nombre = document.getElementById('nombre').value;
    const carnet = document.getElementById('carnet').value;
    const titulo = document.getElementById('titulo').value;
    const autor = document.getElementById('autor').value;
    const dias = document.getElementById('dias').value;
    const comando = document.getElementById('comando').value;
    
    // ANÁLISIS LÉXICO
    const analisadorLexico = new AnalisadorLexico(comando || `solicitar prestamo de ${titulo} por ${dias} dias`);
    tokensGlobales = analisadorLexico.analizar();
    
    renderizarLexico();
    
    // ANÁLISIS SINTÁCTICO
    const analizadorSintactico = new AnalisadorSintactico(tokensGlobales);
    estructuraGlobal = analizadorSintactico.analizar();
    
    renderizarArbol();
    
    // ANÁLISIS SEMÁNTICO
    const analizadorSemantico = new AnalizadorSemantico(nombre, carnet, titulo, autor, dias);
    const validacion = analizadorSemantico.analizar();
    
    // Mostrar resultado
    if (validacion.valido && estructuraGlobal.valido) {
        // Guardar registro del préstamo
        try {
            const record = {
                nombre: nombre,
                carnet: carnet,
                titulo: titulo,
                autor: autor,
                dias: dias,
                comando: comando,
                timestamp: new Date().toISOString(),
                tokens: tokensGlobales,
                estructura: estructuraGlobal
            };
            // savePrestamo está expuesto al final del archivo
            savePrestamo(record);
        } catch (e) {
            console.warn('No se pudo guardar el registro:', e);
        }

        alert('✅ Análisis completado exitosamente!\n\nRegistro guardado. Navegue por las pestañas para ver los resultados.');
        showScreen(2);
    } else {
        let errores = [...validacion.errores, ...estructuraGlobal.errores];
        alert('❌ Se encontraron errores:\n\n' + errores.join('\n'));
    }
}

function renderizarLexico() {
    let html = '<h3 style="color: #667eea; margin-bottom: 20px;">📊 Tabla de Tokens</h3>';
    html += '<table class="token-table">';
    html += '<thead><tr><th>#</th><th>Token</th><th>Lexema</th><th>Categoría</th><th>Patrón</th></tr></thead>';
    html += '<tbody>';
    
    tokensGlobales.forEach(token => {
        let badgeClass = '';
        switch(token.tipo) {
            case 'PALABRA_RESERVADA': badgeClass = 'badge-reservada'; break;
            case 'IDENTIFICADOR': badgeClass = 'badge-identificador'; break;
            case 'NÚMERO': badgeClass = 'badge-numero'; break;
            default: badgeClass = 'badge-operador';
        }
        
        html += `<tr>
            <td><strong>${token.id}</strong></td>
            <td><span class="token-badge ${badgeClass}">${token.tipo}</span></td>
            <td><code>${token.lexema}</code></td>
            <td>${token.tipo}</td>
            <td><small>${token.patron}</small></td>
        </tr>`;
    });
    
    html += '</tbody></table>';
    
    const target = document.getElementById('lexicoContent');
    if (target) target.innerHTML = html;
}

function renderizarArbol() {
    const target = document.getElementById('arbolContent');
    if (!target) return;

    if (!estructuraGlobal || estructuraGlobal.componentes.length === 0) {
        target.innerHTML = '<p style="text-align: center; color: #999;">No hay estructura para mostrar</p>';
        return;
    }
    
    let html = '<div class="tree-container"><div class="tree">';
    html += '<div class="tree-node">';
    html += '<div class="node node-root">SOLICITUD</div>';
    html += '<div class="tree-line"></div>';
    html += '<div class="tree-children">';
    
    estructuraGlobal.componentes.forEach(comp => {
        html += `<div class="tree-node">
            <div class="node ${comp.clase}">${comp.etiqueta}<br><small>${comp.valor}</small></div>
        </div>`;
    });
    
    html += '</div></div></div></div>';
    
    // Agregar análisis textual
    html += '<div style="margin-top: 30px; padding: 20px; background: white; border-radius: 10px;">';
    html += '<h3 style="color: #667eea; margin-bottom: 15px;">📝 Estructura Analizada:</h3>';
    
    estructuraGlobal.componentes.forEach((comp, index) => {
        html += `<div style="padding: 10px; margin: 8px 0; background: #f8f9fa; border-left: 4px solid #667eea; border-radius: 5px;">
            <strong>${index + 1}. ${comp.etiqueta}:</strong> "${comp.valor}"
        </div>`;
    });
    
    if (estructuraGlobal.errores && estructuraGlobal.errores.length > 0) {
        html += '<div class="result-error" style="margin-top: 20px;">';
        html += '<h4>⚠️ Errores Sintácticos Detectados:</h4>';
        estructuraGlobal.errores.forEach(error => {
            html += `<p>❌ ${error}</p>`;
        });
        html += '</div>';
    } else {
        html += '<div class="result-success" style="margin-top: 20px;">';
        html += '<p>✅ <strong>Estructura sintácticamente correcta</strong></p>';
        html += '</div>';
    }
    
    html += '</div>';
    
    target.innerHTML = html;
}

// Ejemplo predefinido (inicializa valores del formulario)
async function loadSection(containerId, path) {
    try {
        const res = await fetch(path);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const html = await res.text();
        const container = document.getElementById(containerId);
        if (container) container.innerHTML = html;
    } catch (err) {
        console.warn('No se pudo cargar sección', path, err);
    }
}

window.addEventListener('load', async function() {
    // Cargar secciones HTML (si están disponibles) - no bloqueante
    await Promise.all([
        loadSection('screen1', 'sections/visual.html'),
        loadSection('screen2', 'sections/lexico.html'),
        loadSection('screen3', 'sections/sintactico.html'),
        loadSection('screen4', 'sections/reglas.html'),
        loadSection('screen5', 'sections/registros.html')
    ]).catch(() => {});

    // Inicializar valores del formulario (pueden haberse cargado desde visual.html)
    const nombreEl = document.getElementById('nombre');
    const carnetEl = document.getElementById('carnet');
    const tituloEl = document.getElementById('titulo');
    const autorEl = document.getElementById('autor');
    const diasEl = document.getElementById('dias');
    const comandoEl = document.getElementById('comando');

    if (nombreEl) nombreEl.value = 'Juan Pérez';
    if (carnetEl) carnetEl.value = '2024001';
    if (tituloEl) tituloEl.value = 'Algoritmos en C';
    if (autorEl) autorEl.value = 'Donald Knuth';
    if (diasEl) diasEl.value = '14';
    if (comandoEl) comandoEl.value = 'solicitar prestamo de algoritmos por 14 dias';
});

// ----------------- Gestión de registros de préstamos -----------------
function _getStoredPrestamos() {
    try {
        const raw = localStorage.getItem('prestamos');
        return raw ? JSON.parse(raw) : [];
    } catch (e) {
        console.warn('Error leyendo prestamos desde localStorage', e);
        return [];
    }
}

function _saveStoredPrestamos(list) {
    try {
        localStorage.setItem('prestamos', JSON.stringify(list));
    } catch (e) {
        console.error('Error guardando prestamos en localStorage', e);
    }
}

function savePrestamo(record) {
    const list = _getStoredPrestamos();
    list.push(record);
    _saveStoredPrestamos(list);
}

function getAllPrestamos() {
    return _getStoredPrestamos();
}

function renderPrestamos() {
    const restos = getAllPrestamos();
    const target = document.getElementById('registrosContent');
    if (!target) return;

    if (restos.length === 0) {
        target.innerHTML = '<p style="color:#999; text-align:center;">No hay registros de préstamos todavía.</p>';
        return;
    }

    let html = '<div style="display:flex; flex-direction:column; gap:12px;">';
    restos.forEach((r, i) => {
        html += `<div style="background:white; padding:12px; border-radius:8px; box-shadow:0 2px 6px rgba(0,0,0,0.06);">
            <strong>${i+1}. ${r.titulo} — ${r.nombre}</strong>
            <div style="font-size:0.9em; color:#444; margin-top:6px;">
                Carné: ${r.carnet} • Autor: ${r.autor} • Días: ${r.dias} • Fecha: ${r.timestamp}
            </div>
            <pre style="background:#f6f8fa; padding:8px; border-radius:6px; margin-top:8px; overflow:auto;">Comando: ${r.comando}</pre>
        </div>`;
    });
    html += '</div>';
    target.innerHTML = html;
}

function exportPrestamosTxt() {
    const list = getAllPrestamos();
    if (!list || list.length === 0) {
        alert('No hay registros para exportar.');
        return;
    }

    let text = '';
    list.forEach((r, i) => {
        text += `Registro ${i+1}\n`;
        text += `Nombre: ${r.nombre}\n`;
        text += `Carnet: ${r.carnet}\n`;
        text += `Título: ${r.titulo}\n`;
        text += `Autor: ${r.autor}\n`;
        text += `Días: ${r.dias}\n`;
        text += `Comando: ${r.comando}\n`;
        text += `Fecha: ${r.timestamp}\n`;
        if (r.tokens) text += `Tokens: ${JSON.stringify(r.tokens)}\n`;
        if (r.estructura) text += `Estructura: ${JSON.stringify(r.estructura)}\n`;
        text += '\n-----------------------------\n\n';
    });

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const now = new Date();
    const stamp = now.toISOString().replace(/[:.]/g, '-');
    a.href = url;
    a.download = `prestamos_${stamp}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

// Exponer funciones relacionadas con registros
window.savePrestamo = savePrestamo;
window.getAllPrestamos = getAllPrestamos;
window.renderPrestamos = renderPrestamos;
window.exportPrestamosTxt = exportPrestamosTxt;

// Exponer funciones globalmente para que onclick en HTML las pueda usar
window.showScreen = showScreen;
window.procesarSolicitud = procesarSolicitud;
window.renderizarLexico = renderizarLexico;
window.renderizarArbol = renderizarArbol;