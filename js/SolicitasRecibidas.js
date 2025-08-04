const API_BASE_URL = 'http://54.87.124.61/api/trades';

// Función para obtener el ID del usuario (usando función estandarizada)
function getUserId() {
    return obtenerIdUsuario();
}
// Elementos del DOM
const loadingElement = document.getElementById('loading');
const errorElement = document.getElementById('error');
const solicitudesContainer = document.getElementById('solicitudes');

// Función para mostrar/ocultar elementos
function toggleElements(loading = false, error = false, content = false) {
    loadingElement.style.display = loading ? 'block' : 'none';
    errorElement.style.display = error ? 'block' : 'none';
    solicitudesContainer.style.display = content ? 'block' : 'none';
}

// Función para mostrar errores
function mostrarError(mensaje) {
    mostrarMensaje(mensaje, 'error');
    toggleElements(false, true, false);
}

// Función para crear una solicitud individual
async function crearSolicitudHTML(solicitud) {
    const solicitudDiv = document.createElement('div');
    solicitudDiv.className = 'solicitud';
    solicitudDiv.dataset.solicitudId = solicitud.id;

    // Construir nombre completo del oferente
    const nombreOferente = `${solicitud.oferenteNombre || ''} ${solicitud.oferenteApellido || ''}`.trim();
    
    // Determinar si mostrar botones según el estado
    const estado = solicitud.estadoNombre || solicitud.status || 'Pendiente';
    const mostrarBotones = estado === 'Pendiente';
    const mostrarCalificar = estado === 'Aceptado' || estado === 'ACEPTADO';
    const estadoClase = estado === 'Aceptado' || estado === 'ACEPTADO' ? 'aceptado' : 
                       estado === 'Rechazado' || estado === 'RECHAZADO' ? 'rechazado' : '';

    // Obtener datos del usuario logueado para calcular IDs
    const usuarioLogueado = verificarSesion();
    
    // Determinar quién es el usuario calificado (el otro usuario en el trueque)
    // Basado en la estructura de datos proporcionada
    let usuarioCalificadoId = null;
    if (usuarioLogueado) {
        // Usar la estructura exacta de los datos
        if (solicitud.usuarioOferenteId && solicitud.usuarioReceptorId) {
            // Si el usuario logueado es el receptor, calificar al oferente
            if (usuarioLogueado.id === solicitud.usuarioReceptorId) {
                usuarioCalificadoId = solicitud.usuarioOferenteId;
            } else if (usuarioLogueado.id === solicitud.usuarioOferenteId) {
                // Si el usuario logueado es el oferente, calificar al receptor
                usuarioCalificadoId = solicitud.usuarioReceptorId;
            }
        } else {
            // Fallback a la lógica anterior si no tenemos los IDs específicos
            usuarioCalificadoId = solicitud.oferente_id || 
                                 solicitud.oferenteId || 
                                 solicitud.usuario_oferente_id ||
                                 solicitud.usuarioOferenteId ||
                                 solicitud.oferente?.id;
        }
    }
    
    const calificadorId = usuarioLogueado ? usuarioLogueado.id : null;

    // Verificar si ya existe una calificación para esta solicitud
    let yaCalificado = false;
    if (mostrarCalificar && usuarioCalificadoId && calificadorId) {
        yaCalificado = await verificarCalificacionExistente(solicitud.id, usuarioCalificadoId, calificadorId);
    }

    solicitudDiv.innerHTML = `
        <div class="imagenes">
            <img src="${solicitud.productoDeseadoImagen || 'img/placeholder.jpg'}" 
                 alt="${solicitud.productoDeseadoNombre || 'Tu producto'}"
                 onerror="this.src='img/placeholder.jpg'">
            <span class="flecha">→</span>
            <img src="${solicitud.productoOfrecidoImagen || 'img/placeholder.jpg'}" 
                 alt="${solicitud.productoOfrecidoNombre || 'Producto ofrecido'}"
                 onerror="this.src='img/placeholder.jpg'">
        </div>
        <div class="info-solicitud">
            <input type="text" 
                   placeholder="Nombre de usuario" 
                   value="${nombreOferente}" 
                   readonly>
            <p class="comentario">${solicitud.comentario || 'Sin comentarios'}</p>
            <span class="estado ${estadoClase}">${solicitud.estadoNombre}</span>
            ${yaCalificado ? '<span class="estado calificado">Ya calificado</span>' : ''}
        </div>
        <div class="acciones">
            ${mostrarBotones ? `
                <button class="rechazar" onclick="rechazarSolicitud('${solicitud.id}')">
                    Rechazar
                </button>
                <button class="aceptar" onclick="aceptarSolicitud('${solicitud.id}')">
                    Aceptar
                </button>
            ` : ''}
            ${mostrarCalificar && !yaCalificado ? `
                <button class="calificar" onclick="irACalificacion('${solicitud.id}', '${usuarioCalificadoId}', '${calificadorId}')">
                    <img src="/img/calificacion.png" alt="Calificar" style="width: 16px; height: 16px; margin-right: 5px;">
                    Calificar
                </button>
            ` : ''}
        </div>
    `;

    return solicitudDiv;
}

// Función para cargar y renderizar solicitudes
async function cargarSolicitudes(tipo = 'recibidas') {
    try {
        toggleElements(true, false, false);

        const userId = getUserId();
        if (!userId) {
            mostrarError('No se encontró el ID de usuario.');
            return;
        }

        // Construye la URL con el userId
        const endpoint = tipo === 'recibidas'
            ? `/received/${userId}`
            : `/sent/${userId}`;

        const url = `${API_BASE_URL}${endpoint}`;

        const token = localStorage.getItem('token');

        const headers = {
            'Content-Type': 'application/json'
        };
        
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
        
        const response = await fetch(url, {
            method: 'GET',
            headers: headers
        });

        if (!response.ok) {
            throw new Error(`Error ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        
        // Limpiar container anterior
        solicitudesContainer.innerHTML = '';

        // Verificar la estructura correcta de la respuesta
        if (!data.success) {
            throw new Error(data.message || 'Error en la respuesta del servidor');
        }

        const solicitudes = data.data?.requests || [];
        
        if (solicitudes.length === 0) {
            solicitudesContainer.innerHTML = `
                <div class="no-solicitudes">
                    <p>No tienes solicitudes ${tipo} en este momento.</p>
                </div>
            `;
            toggleElements(false, false, true);
            return;
        }

        // Crear elementos para cada solicitud
        for (let index = 0; index < solicitudes.length; index++) {
            const solicitud = solicitudes[index];
            const solicitudElement = await crearSolicitudHTML(solicitud);
            
            // Marcar como nueva si es la primera vez que se carga
            const solicitudesExistentes = document.querySelectorAll('.solicitud');
            if (solicitudesExistentes.length === 0 || index >= solicitudesExistentes.length) {
                solicitudElement.classList.add('nueva');
            }
            
            solicitudesContainer.appendChild(solicitudElement);
        }

        toggleElements(false, false, true);
        
        return solicitudes;

    } catch (error) {
        mostrarError(`Error al cargar las solicitudes: ${error.message}`);
        return [];
    }
}

// Función para obtener una solicitud específica
async function obtenerSolicitud(solicitudId) {
    try {
        const token = localStorage.getItem('token');

        const headers = {
            'Content-Type': 'application/json'
        };
        
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
        
        const response = await fetch(`${API_BASE_URL}/${solicitudId}`, {
            method: 'GET',
            headers: headers
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `Error ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        return data.data || data;
    } catch (error) {
        return null;
    }
}

// Función para aceptar solicitud
async function aceptarSolicitud(solicitudId) {
    try {
        // Obtener token de autenticación
        const token = localStorage.getItem('token');

        const headers = {
            'Content-Type': 'application/json'
        };
        
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
        
        const response = await fetch(`${API_BASE_URL}/accept/${solicitudId}`, {
            method: 'PUT',
            headers: headers
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `Error ${response.status}: ${response.statusText}`);
        }

        const result = await response.json();

        // Mostrar mensaje de éxito
        mostrarMensaje('Solicitud de trueque aceptada. ¡Ahora puedes calificar al usuario!', 'success');
        
        // Recargar solicitudes para actualizar el estado inmediatamente
        await cargarSolicitudes();
        
    } catch (error) {
        mostrarMensaje(`Error al aceptar la solicitud: ${error.message}`, 'error');
    }
}

// Función para rechazar solicitud
async function rechazarSolicitud(solicitudId) {
    if (!confirm('¿Estás seguro de que quieres rechazar esta solicitud?')) {
        return;
    }

    try {
        const token = localStorage.getItem('token');

        const headers = {
            'Content-Type': 'application/json'
        };
        
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
        
        const response = await fetch(`${API_BASE_URL}/reject/${solicitudId}`, {
            method: 'PUT',
            headers: headers
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `Error ${response.status}: ${response.statusText}`);
        }

        // Mostrar mensaje de éxito
        mostrarMensaje('Solicitud rechazada.', 'info');
        
        // Recargar solicitudes
        await cargarSolicitudes();

    } catch (error) {
        mostrarMensaje(`Error al rechazar la solicitud: ${error.message}`, 'error');
    }
}

// Función para mostrar alertas (usando función estandarizada)
function mostrarAlerta(mensaje, tipo = 'info') {
    mostrarMensaje(mensaje, tipo);
}

// Función para manejar tabs
function cambiarTab(tipoSolicitud) {
    // Actualizar clases activas
    document.querySelectorAll('.tab-btn, .tabs button').forEach(btn => {
        btn.classList.remove('active');
    });
    
    event.target.classList.add('active');
    
    // Cargar solicitudes del tipo correspondiente
    cargarSolicitudes(tipoSolicitud);
}

// Función para mostrar botón de calificar
function mostrarBotonCalificar(truequeId, usuarioCalificadoId, calificadorId) {
    // Buscar el elemento de la solicitud
    const solicitudElement = document.querySelector(`[data-solicitud-id="${truequeId}"]`);
    
    if (solicitudElement) {
        // Buscar el contenedor de acciones
        const accionesContainer = solicitudElement.querySelector('.acciones');
        
        if (accionesContainer) {
            // Crear botón de calificar
            const botonCalificar = document.createElement('button');
            botonCalificar.className = 'calificar';
            botonCalificar.textContent = 'Calificar';
            botonCalificar.onclick = () => irACalificacion(truequeId, usuarioCalificadoId, calificadorId);
            
            // Agregar el botón al contenedor de acciones
            accionesContainer.appendChild(botonCalificar);
            
            // Mostrar mensaje
            mostrarMensaje('¡Trueque aceptado! Ahora puedes calificar al usuario.', 'success');
        }
    }
}

// Función para ir a la página de calificación
function irACalificacion(truequeId, usuarioCalificadoId, calificadorId) {
    // Validar que tenemos todos los parámetros necesarios
    if (!truequeId || !usuarioCalificadoId || !calificadorId) {
        mostrarMensaje('Error: Faltan datos necesarios para la calificación', 'error');
        return;
    }
    
    // Buscar los datos del trueque en la página actual
    const solicitudElement = document.querySelector(`[data-solicitud-id="${truequeId}"]`);
    if (solicitudElement) {
        // Extraer datos del trueque del DOM
        const truequeData = extraerDatosTrueque(solicitudElement, truequeId, usuarioCalificadoId, calificadorId);
        
        // Guardar en localStorage
        localStorage.setItem(`trueque_${truequeId}`, JSON.stringify(truequeData));
    }
    
    const url = `/vistas/Calificacion.html?trueque_id=${truequeId}&usuario_calificado_id=${usuarioCalificadoId}&calificador_id=${calificadorId}`;
    
    // Mostrar mensaje de confirmación
    mostrarMensaje('Redirigiendo a la página de calificación...', 'info');
    
    // Redirigir después de un breve delay
    setTimeout(() => {
        window.location.href = url;
    }, 1000);
}

// Función para extraer datos del trueque del DOM
function extraerDatosTrueque(solicitudElement, truequeId, usuarioCalificadoId, calificadorId) {
    try {
        // Buscar elementos en el DOM para extraer información
        const nombreInput = solicitudElement.querySelector('input[readonly]');
        const comentarioElement = solicitudElement.querySelector('.comentario');
        const imagenes = solicitudElement.querySelectorAll('.imagenes img');
        
        // Extraer nombres de productos de las imágenes (alt text)
        const productoDeseadoNombre = imagenes[0]?.alt || 'Producto Deseado';
        const productoOfrecidoNombre = imagenes[1]?.alt || 'Producto Ofrecido';
        
        // Extraer URLs de imágenes
        const productoDeseadoImagen = imagenes[0]?.src || '/img/logo-trukea.png';
        const productoOfrecidoImagen = imagenes[1]?.src || '/img/logo-trukea.png';
        
        // Extraer nombre del oferente
        const nombreOferente = nombreInput?.value || 'Usuario';
        const [oferenteNombre, oferenteApellido] = nombreOferente.split(' ');
        
        const truequeData = {
            id: truequeId,
            estadoNombre: 'Aceptado',
            oferenteNombre: oferenteNombre || 'Usuario',
            oferenteApellido: oferenteApellido || '',
            productoDeseadoNombre: productoDeseadoNombre,
            productoDeseadoImagen: productoDeseadoImagen,
            productoOfrecidoNombre: productoOfrecidoNombre,
            productoOfrecidoImagen: productoOfrecidoImagen,
            usuarioOferenteId: usuarioCalificadoId,
            usuarioReceptorId: calificadorId,
            comentario: comentarioElement?.textContent || ''
        };
        
        return truequeData;
        
    } catch (error) {
        return {
            id: truequeId,
            estadoNombre: 'Aceptado',
            oferenteNombre: 'Usuario',
            oferenteApellido: '',
            productoDeseadoNombre: 'Producto Deseado',
            productoDeseadoImagen: '/img/logo-trukea.png',
            productoOfrecidoNombre: 'Producto Ofrecido',
            productoOfrecidoImagen: '/img/logo-trukea.png',
            usuarioOferenteId: usuarioCalificadoId,
            usuarioReceptorId: calificadorId
        };
    }
}

// Event listeners para tabs
document.addEventListener('DOMContentLoaded', function() {
    // Verificar sesión antes de cargar datos
    if (!verificarSesionLocal()) {
        return;
    }

    // Cargar solicitudes recibidas por defecto
    cargarSolicitudes('recibidas');

    // Event listeners para tabs si están en la misma página
    const tabRecibidas = document.querySelector('.tabs button');
    const tabEnviadas = document.querySelector('.tabs .tab-btn');

    if (tabRecibidas) {
        tabRecibidas.addEventListener('click', () => cambiarTab('recibidas'));
    }

    if (tabEnviadas) {
        tabEnviadas.addEventListener('click', (e) => {
            e.preventDefault();
            cambiarTab('enviadas');
        });
    }

    // Agregar botón de refresh si no existe
    const header = document.querySelector('h1, h2');
    if (header && !document.querySelector('.btn-refresh')) {
        const refreshBtn = document.createElement('button');
        refreshBtn.className = 'btn-refresh';
        refreshBtn.innerHTML = '🔄';
        refreshBtn.title = 'Actualizar solicitudes';
        refreshBtn.style.cssText = `
            background: none;
            border: none;
            font-size: 20px;
            cursor: pointer;
            margin-left: 10px;
            padding: 5px;
            border-radius: 50%;
            transition: transform 0.3s ease;
        `;
        refreshBtn.addEventListener('click', () => {
            refreshBtn.style.transform = 'rotate(360deg)';
            recargarSolicitudes();
            setTimeout(() => {
                refreshBtn.style.transform = 'rotate(0deg)';
            }, 1000);
        });
        header.appendChild(refreshBtn);
    }
});

// Función para recargar solicitudes (útil para botones de refresh)
function recargarSolicitudes() {
    const tipoActual = document.querySelector('.tabs .active, .tabs button.active')?.textContent.includes('recibidas') 
        ? 'recibidas' 
        : 'enviadas';
    cargarSolicitudes(tipoActual);
}

// Función para verificar si una solicitud ya fue calificada
async function verificarCalificacionExistente(truequeId, usuarioCalificadoId, calificadorId) {
    try {
        const token = localStorage.getItem('token');
        if (!token) return false;

        const response = await fetch(`http://54.87.124.61/api/calificaciones/verificar`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                trueque_id: parseInt(truequeId),
                usuario_calificado_id: parseInt(usuarioCalificadoId),
                calificador_id: parseInt(calificadorId)
            })
        });

        if (response.ok) {
            const data = await response.json();
            return data.existe || false;
        }
        
        return false;
    } catch (error) {
        return false;
    }
}

// Función para verificar el estado de la sesión (usando función estandarizada)
function verificarSesionLocal() {
    const usuario = window.verificarSesion();
    return usuario !== null;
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

