

// Función estandarizada para verificar sesión
function verificarSesion() {
    try {
        // Intentar obtener datos de sessionStorage primero (como en login.js)
        let sesionData = sessionStorage.getItem('sesion');
        
        // Si no está en sessionStorage, intentar localStorage (como en publicarProducto.js)
        if (!sesionData) {
            sesionData = localStorage.getItem('sesion');
        }
        
        if (!sesionData) {
            mostrarMensaje('Debes iniciar sesión para acceder a esta página.', 'warning');
            setTimeout(() => {
                window.location.href = '/vistas/login.html';
            }, 2000);
            return null;
        }
        
        const usuario = JSON.parse(sesionData);
        
        if (!usuario || !usuario.id) {
            mostrarMensaje('Datos de sesión inválidos. Inicia sesión nuevamente.', 'error');
            setTimeout(() => {
                window.location.href = '/vistas/login.html';
            }, 2000);
            return null;
        }
        
        return usuario;
        
    } catch (error) {
        console.error('Error al verificar sesión:', error);
        mostrarMensaje('Error al verificar la sesión. Inicia sesión nuevamente.', 'error');
        setTimeout(() => {
            window.location.href = '/vistas/login.html';
        }, 2000);
        return null;
    }
}

// Función estandarizada para obtener ID de usuario
function obtenerIdUsuario() {
    const usuario = verificarSesion();
    return usuario ? usuario.id : null;
}

// Función estandarizada para mostrar mensajes
function mostrarMensaje(texto, tipo = 'info', duracion = 4000) {
    // Buscar elemento de mensaje existente
    let mensajeElement = document.getElementById('message');
    
    // Si no existe, crearlo
    if (!mensajeElement) {
        mensajeElement = document.createElement('div');
        mensajeElement.id = 'message';
        mensajeElement.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            border-radius: 8px;
            font-weight: bold;
            z-index: 1000;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            transition: all 0.3s ease;
            max-width: 300px;
            word-wrap: break-word;
        `;
        document.body.insertBefore(mensajeElement, document.body.firstChild);
    }

    // Configurar colores según el tipo
    switch(tipo) {
        case 'success':
            mensajeElement.style.backgroundColor = '#d4edda';
            mensajeElement.style.color = '#155724';
            mensajeElement.style.border = '1px solid #c3e6cb';
            break;
        case 'error':
            mensajeElement.style.backgroundColor = '#f8d7da';
            mensajeElement.style.color = '#721c24';
            mensajeElement.style.border = '1px solid #f5c6cb';
            break;
        case 'warning':
            mensajeElement.style.backgroundColor = '#fff3cd';
            mensajeElement.style.color = '#856404';
            mensajeElement.style.border = '1px solid #ffeaa7';
            break;
        case 'info':
        default:
            mensajeElement.style.backgroundColor = '#d1ecf1';
            mensajeElement.style.color = '#0c5460';
            mensajeElement.style.border = '1px solid #bee5eb';
            break;
    }

    mensajeElement.textContent = texto;
    mensajeElement.style.display = 'block';
    mensajeElement.style.opacity = '1';

    // Ocultar después del tiempo especificado
    setTimeout(() => {
        mensajeElement.style.opacity = '0';
        setTimeout(() => {
            mensajeElement.style.display = 'none';
            mensajeElement.style.opacity = '1';
        }, 300);
    }, duracion);
}

// Función para limpiar datos de sesión
function limpiarSesion() {
    sessionStorage.removeItem('sesion');
    localStorage.removeItem('sesion');
}

// Función para cerrar sesión
function cerrarSesion() {
    limpiarSesion();
    mostrarMensaje('Sesión cerrada correctamente.', 'info');
    setTimeout(() => {
        window.location.href = '/vistas/login.html';
    }, 1500);
}

// Función para formatear fechas
function formatearFecha(fechaString) {
    if (!fechaString) return 'No disponible';
    
    try {
        const fecha = new Date(fechaString);
        return fecha.toLocaleDateString('es-ES', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch (error) {
        return 'Fecha inválida';
    }
}

// Función para validar email
function validarEmail(email) {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
}

// Función para validar contraseña
function validarContrasena(password) {
    return password && password.length >= 6;
}

// Exportar funciones para uso global
window.verificarSesion = verificarSesion;
window.obtenerIdUsuario = obtenerIdUsuario;
window.mostrarMensaje = mostrarMensaje;
window.limpiarSesion = limpiarSesion;
window.cerrarSesion = cerrarSesion;
window.formatearFecha = formatearFecha;
window.validarEmail = validarEmail;
window.validarContrasena = validarContrasena; 