// ========================================
// SISTEMA DE ALTAS CON FIREBASE
// ========================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.5.0/firebase-app.js";
import { 
    getFirestore, 
    collection, 
    addDoc, 
    Timestamp 
} from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-firestore.js';

// ========================================
// CONFIGURACIÓN DE FIREBASE
// ========================================
const firebaseConfig = {
    apiKey: "AIzaSyBK4m_EV2ldfruVnDHlXPsJ1oDc2kkMBDo",
    authDomain: "formularioaltas-e5fda.firebaseapp.com",
    projectId: "formularioaltas-e5fda",
    storageBucket: "formularioaltas-e5fda.firebasestorage.app",
    messagingSenderId: "1007788070619",
    appId: "1:1007788070619:web:d39e370d287ae32c331efe"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const COLLECTION_NAME = 'jugadores';

// ========================================
// UTILIDADES - CÁLCULOS
// ========================================

/**
 * Calcula la edad en años y meses desde una fecha de nacimiento
 */
function calcularEdad(fechaNacimiento) {
    const hoy = new Date();
    const nacimiento = new Date(fechaNacimiento);
    let años = hoy.getFullYear() - nacimiento.getFullYear();
    let meses = hoy.getMonth() - nacimiento.getMonth();
    
    if (meses < 0) {
        años--;
        meses += 12;
    }
    
    return { años, meses };
}

/**
 * Calcula los días transcurridos desde una fecha de registro
 */
function calcularDiasEnClub(fechaRegistro) {
    const hoy = new Date();
    const registro = new Date(fechaRegistro);
    const diferencia = Math.floor((hoy - registro) / (1000 * 60 * 60 * 24));
    return diferencia >= 0 ? diferencia : 0;
}

// ========================================
// UTILIDADES - UI
// ========================================

/**
 * Muestra una notificación temporal
 */
function mostrarNotificacion(mensaje, tipo = 'success') {
    const notif = document.createElement('div');
    notif.className = `notification ${tipo}`;
    notif.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            ${tipo === 'success' 
                ? '<polyline points="20 6 9 17 4 12"></polyline>' 
                : '<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>'
            }
        </svg>
        <span>${mensaje}</span>
    `;
    document.body.appendChild(notif);
    
    setTimeout(() => {
        notif.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notif.remove(), 300);
    }, 3500);
}

/**
 * Muestra/oculta la pantalla de carga
 */
function toggleLoadingScreen(mostrar) {
    const loadingScreen = document.getElementById('loadingScreen');
    if (loadingScreen) {
        if (mostrar) {
            loadingScreen.style.display = 'flex';
            loadingScreen.offsetHeight; // Force reflow
            loadingScreen.classList.add('active');
        } else {
            loadingScreen.classList.remove('active');
            setTimeout(() => {
                loadingScreen.style.display = 'none';
            }, 300);
        }
    }
}

// ========================================
// VALIDACIONES
// ========================================

/**
 * Valida número de teléfono (10 dígitos)
 */
function validarTelefono(telefono) {
    return /^[0-9]{10}$/.test(telefono);
}

/**
 * Valida todos los campos del formulario
 */
function validarFormulario() {
    const apellidoPaterno = document.getElementById('apellidoPaterno').value.trim();
    const apellidoMaterno = document.getElementById('apellidoMaterno').value.trim();
    const nombres = document.getElementById('nombres').value.trim();
    const lugarNacimiento = document.getElementById('lugarNacimiento').value.trim();
    const telefono = document.getElementById('telefono').value.trim();
    const fechaNacimiento = document.getElementById('fechaNacimiento').value;
    const fechaRegistro = document.getElementById('fechaRegistro').value;
    const categoria = document.getElementById('categoria').value;
    const posicion = document.getElementById('posicion').value.trim();
    const fechaPago = document.getElementById('fechaPago').value;
    const montoMensualidad = document.getElementById('montoMensualidad').value;

    if (!apellidoPaterno || apellidoPaterno.length < 2) {
        mostrarNotificacion('El apellido paterno debe tener al menos 2 caracteres', 'error');
        return false;
    }

    if (!apellidoMaterno || apellidoMaterno.length < 2) {
        mostrarNotificacion('El apellido materno debe tener al menos 2 caracteres', 'error');
        return false;
    }

    if (!nombres || nombres.length < 2) {
        mostrarNotificacion('El nombre debe tener al menos 2 caracteres', 'error');
        return false;
    }

    if (!lugarNacimiento || lugarNacimiento.length < 3) {
        mostrarNotificacion('El lugar de nacimiento debe tener al menos 3 caracteres', 'error');
        return false;
    }

    if (!validarTelefono(telefono)) {
        mostrarNotificacion('El teléfono debe tener exactamente 10 dígitos', 'error');
        return false;
    }

    if (!fechaNacimiento) {
        mostrarNotificacion('Debes ingresar la fecha de nacimiento', 'error');
        return false;
    }

    if (!fechaRegistro) {
        mostrarNotificacion('Debes ingresar la fecha de registro', 'error');
        return false;
    }

    if (!categoria) {
        mostrarNotificacion('Debes seleccionar una categoría', 'error');
        return false;
    }

    if (!posicion || posicion.length < 3) {
        mostrarNotificacion('La posición debe tener al menos 3 caracteres', 'error');
        return false;
    }

    if (!fechaPago) {
        mostrarNotificacion('Debes seleccionar la fecha de pago mensual', 'error');
        return false;
    }

    if (!montoMensualidad || parseFloat(montoMensualidad) <= 0) {
        mostrarNotificacion('El monto de mensualidad debe ser mayor a 0', 'error');
        return false;
    }

    return true;
}

// ========================================
// FIREBASE - OPERACIONES
// ========================================

/**
 * Guarda un registro de jugador en Firestore
 */
async function guardarJugador(registro) {
    try {
        const docRef = await addDoc(collection(db, COLLECTION_NAME), {
            ...registro,
            timestamp: Timestamp.now()
        });
        console.log('✅ Jugador registrado con ID:', docRef.id);
        return docRef.id;
    } catch (error) {
        console.error('❌ Error al guardar jugador:', error);
        throw error;
    }
}

// ========================================
// CÁLCULOS AUTOMÁTICOS
// ========================================

// Calcular edad automáticamente cuando cambia la fecha de nacimiento
document.getElementById('fechaNacimiento').addEventListener('change', function() {
    if (this.value) {
        const edad = calcularEdad(this.value);
        document.getElementById('edad').value = edad.años;
        document.getElementById('meses').value = edad.meses;
    } else {
        document.getElementById('edad').value = '';
        document.getElementById('meses').value = '';
    }
});

// Calcular días en el club cuando cambia la fecha de registro
document.getElementById('fechaRegistro').addEventListener('change', function() {
    if (this.value) {
        const dias = calcularDiasEnClub(this.value);
        document.getElementById('diasClub').value = dias;
    } else {
        document.getElementById('diasClub').value = '';
    }
});

// ========================================
// REGISTRO DE JUGADOR
// ========================================

document.getElementById('altasForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    // Validar formulario
    if (!validarFormulario()) {
        return;
    }

    // Mostrar pantalla de carga
    toggleLoadingScreen(true);
    const tiempoInicio = Date.now();

    try {
        // Obtener valores calculados
        const edad = calcularEdad(document.getElementById('fechaNacimiento').value);
        const diasClub = calcularDiasEnClub(document.getElementById('fechaRegistro').value);

        // Obtener valores del formulario
        const apellidoPaterno = document.getElementById('apellidoPaterno').value.trim();
        const apellidoMaterno = document.getElementById('apellidoMaterno').value.trim();
        const nombres = document.getElementById('nombres').value.trim();
        const lugarNacimiento = document.getElementById('lugarNacimiento').value.trim();
        const fechaNacimiento = document.getElementById('fechaNacimiento').value;
        const telefono = document.getElementById('telefono').value.trim();
        const categoria = document.getElementById('categoria').value;
        const posicion = document.getElementById('posicion').value.trim();
        const fechaRegistro = document.getElementById('fechaRegistro').value;
        const fechaPago = document.getElementById('fechaPago').value;
        const montoMensualidad = parseFloat(document.getElementById('montoMensualidad').value);

        // Crear objeto de registro COMPLETO
        const registro = {
            // INFORMACIÓN PERSONAL
            apellidoPaterno: apellidoPaterno,
            apellidoMaterno: apellidoMaterno,
            nombres: nombres,
            nombreCompleto: `${nombres} ${apellidoPaterno} ${apellidoMaterno}`,
            lugarNacimiento: lugarNacimiento,
            fechaNacimiento: fechaNacimiento,
            edad: edad.años,
            meses: edad.meses,
            edadCompleta: `${edad.años} años, ${edad.meses} meses`,
            telefono: telefono,
            
            // INFORMACIÓN DEPORTIVA
            categoria: categoria,
            posicion: posicion,
            
            // INFORMACIÓN ADMINISTRATIVA
            fechaRegistro: fechaRegistro,
            diasEnClub: diasClub,
            
            // INFORMACIÓN DE MENSUALIDAD (IMPORTANTE PARA FUTUROS USOS)
            mensualidad: {
                monto: montoMensualidad,
                diaPago: parseInt(fechaPago),
                diaPagoTexto: fechaPago === "1" ? "Día 1 de cada mes" : "Día 15 de cada mes",
                activo: true,
                ultimoPagoRegistrado: null
            },
            
            // DATOS DE SISTEMA
            timestamp: Timestamp.now(),
            fechaCreacion: new Date().toISOString(),
            activo: true,
            
            // CAMPOS PARA TRACKING FUTURO
            historialPagos: [],
            notas: ""
        };

        // Guardar en Firestore
        await guardarJugador(registro);

        // Esperar mínimo 2 segundos para mostrar la pantalla de carga
        const tiempoTranscurrido = Date.now() - tiempoInicio;
        const tiempoRestante = Math.max(0, 2000 - tiempoTranscurrido);
        await new Promise(resolve => setTimeout(resolve, tiempoRestante));

        // Ocultar pantalla de carga
        toggleLoadingScreen(false);

        // Pequeño delay para suavizar la transición
        setTimeout(() => {
            // Mostrar notificación de éxito
            mostrarNotificacion('¡Jugador registrado exitosamente!');
            
            // Resetear formulario
            document.getElementById('altasForm').reset();
            
            // Restablecer fecha de registro actual
            const hoy = new Date().toISOString().split('T')[0];
            document.getElementById('fechaRegistro').value = hoy;
            document.getElementById('diasClub').value = '0';
        }, 200);

    } catch (error) {
        console.error('❌ Error al registrar:', error);
        
        // Esperar mínimo 2 segundos incluso en caso de error
        const tiempoTranscurrido = Date.now() - tiempoInicio;
        const tiempoRestante = Math.max(0, 2000 - tiempoTranscurrido);
        await new Promise(resolve => setTimeout(resolve, tiempoRestante));
        
        toggleLoadingScreen(false);
        mostrarNotificacion('Error al registrar jugador. Intenta de nuevo.', 'error');
    }
});

// ========================================
// INICIALIZACIÓN
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Iniciando sistema de altas...');
    
    // Establecer fecha de registro actual por defecto
    const hoy = new Date().toISOString().split('T')[0];
    document.getElementById('fechaRegistro').value = hoy;
    document.getElementById('diasClub').value = '0';
    
    console.log('✅ Sistema de altas inicializado correctamente');
});