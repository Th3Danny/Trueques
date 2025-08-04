// Esperar a que cargue el DOM
document.addEventListener("DOMContentLoaded", function() {
  // Obtener elementos del DOM
  const estrellas = document.querySelectorAll(".estrellas span");
  const comentarioInput = document.querySelector(".comentario");
  const btnEnviar = document.querySelector(".btn-calificar");
  const alerta = document.querySelector(".alerta");

  if (!btnEnviar) {
    return;
  }

  if (!comentarioInput) {
    return;
  }

  // Obtener parámetros de la URL
  const urlParams = new URLSearchParams(window.location.search);
  const truequeId = urlParams.get('trueque_id');
  const usuarioCalificadoId = urlParams.get('usuario_calificado_id');
  const calificadorId = urlParams.get('calificador_id');

  // Validar que tenemos todos los parámetros necesarios
  if (!truequeId || !usuarioCalificadoId || !calificadorId) {
    mostrarAlerta("Error: Faltan parámetros necesarios para la calificación", "error");
    return;
  }

  // Variables globales
  let calificacionSeleccionada = 0;

  // Event listeners para las estrellas
  estrellas.forEach((estrella, index) => {
    estrella.addEventListener("click", () => {
      calificacionSeleccionada = index + 1;
      
      // Actualizar visualización de estrellas
      estrellas.forEach((e, i) => {
        if (i < calificacionSeleccionada) {
          e.textContent = "★";
          e.style.color = "#f5c518";
        } else {
          e.textContent = "☆";
          e.style.color = "#555";
        }
      });
    });
  });

  // Event listener para el botón de enviar
  btnEnviar.addEventListener("click", enviarCalificacion);

  // Función para enviar calificación
  async function enviarCalificacion() {
    if (calificacionSeleccionada === 0) {
      mostrarAlerta("Por favor selecciona una calificación", "warning");
      return;
    }

    const comentario = comentarioInput.value.trim();
    if (!comentario) {
      mostrarAlerta("Por favor escribe un comentario", "warning");
      return;
    }

    btnEnviar.disabled = true;
    btnEnviar.textContent = "Enviando...";

    const calificacionData = {
      trueque_id: parseInt(truequeId),
      calificado_id: parseInt(usuarioCalificadoId),
      calificador_id: parseInt(calificadorId),
      puntuacion: calificacionSeleccionada,
      comentario: comentario
    };

    try {
      const token = localStorage.getItem('token');
      const headers = {
        'Content-Type': 'application/json'
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const isUpdate = btnEnviar && btnEnviar.textContent.includes("Actualizar");
      const url = isUpdate ? `http://54.87.124.61/api/ratings/update` : 'http://54.87.124.61/api/ratings';
      const method = isUpdate ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method: method,
        headers: headers,
        body: JSON.stringify(calificacionData)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = errorData.message || 'Error al enviar la calificación';
        
        // Manejar específicamente el error de calificación duplicada
        if (response.status === 400 && errorMessage.includes('Ya has calificado')) {
          // Intentar obtener la calificación existente desde la API
          await obtenerCalificacionExistente();
          throw new Error('Ya has calificado este trueque. Se han cargado tus datos anteriores.');
        }
        
        throw new Error(errorMessage);
      }

      const result = await response.json();
      
      if (result.success) {
        // Guardar en localStorage para futuras consultas
        const calificacionKey = `calificacion_${truequeId}_${calificadorId}`;
        localStorage.setItem(calificacionKey, JSON.stringify(calificacionData));
        
        mostrarAlerta("Calificación enviada exitosamente", "success");
        
        // Redirigir después de un breve delay
        setTimeout(() => {
          window.location.href = "/vistas/SolicitudesRecibidas.html";
        }, 2000);
      } else {
        throw new Error(result.message || 'Error al enviar la calificación');
      }
    } catch (error) {
      mostrarAlerta(`Error: ${error.message}`, "error");
    } finally {
      btnEnviar.disabled = false;
      btnEnviar.textContent = isUpdate ? "Actualizar Calificación" : "Enviar Calificación";
    }
  }

  // Función para obtener calificación existente desde la API
  async function obtenerCalificacionExistente() {
    try {
      const token = localStorage.getItem('token');
      const headers = {
        'Content-Type': 'application/json'
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      // Intentar obtener la calificación existente
      const response = await fetch(`http://54.87.124.61/api/ratings/${truequeId}`, {
        method: 'GET',
        headers: headers
      });

      if (response.ok) {
        const data = await response.json();
        
        if (data.data || data.rating) {
          const calificacion = data.data || data.rating;
          
          // Guardar en localStorage para futuras consultas
          const calificacionKey = `calificacion_${truequeId}_${calificadorId}`;
          localStorage.setItem(calificacionKey, JSON.stringify(calificacion));
          
          // Cargar la calificación en la interfaz
          cargarCalificacionExistente(calificacion);
        }
      } else {
        // Si no se puede obtener, mostrar mensaje genérico
        mostrarAlerta("Ya has calificado este trueque anteriormente.", "info");
      }
    } catch (error) {
      mostrarAlerta("Ya has calificado este trueque anteriormente.", "info");
    }
  }

  // Función para limpiar calificaciones antiguas del localStorage
  function limpiarCalificacionesAntiguas() {
    try {
      const keys = Object.keys(localStorage);
      const calificacionKeys = keys.filter(key => key.startsWith('calificacion_'));
      
      // Opcional: Limpiar calificaciones más antiguas de 30 días
      const treintaDiasAtras = new Date();
      treintaDiasAtras.setDate(treintaDiasAtras.getDate() - 30);
      
      calificacionKeys.forEach(key => {
        try {
          const calificacionData = localStorage.getItem(key);
          if (calificacionData) {
            const calificacion = JSON.parse(calificacionData);
            if (calificacion.fecha) {
              const fechaCalificacion = new Date(calificacion.fecha);
              if (fechaCalificacion < treintaDiasAtras) {
                localStorage.removeItem(key);
              }
            }
          }
        } catch (error) {
          // Silenciar errores de parsing
        }
      });
    } catch (error) {
      // Silenciar errores generales
    }
  }

  // Función para obtener producto por ID
  async function obtenerProductoPorId(productoId) {
    try {
      const token = localStorage.getItem('token');
      const headers = {
        'Content-Type': 'application/json'
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`http://54.87.124.61/api/products/${productoId}`, {
        method: 'GET',
        headers: headers
      });

      if (response.ok) {
        const data = await response.json();
        
        if (data.data || data.product) {
          const producto = data.data || data.product;
          return producto;
        }
      }
      
      return null;
    } catch (error) {
      return null;
    }
  }

  // Función para cargar información del trueque
  async function cargarInformacionTrueque() {
    try {
      // Crear objeto trueque con datos básicos
      const trueque = {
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

      // Intentar cargar datos desde localStorage
      const truequeData = localStorage.getItem(`trueque_${truequeId}`);
      if (truequeData) {
        try {
          const parsedData = JSON.parse(truequeData);
          Object.assign(trueque, parsedData);
        } catch (error) {
          // Si hay error al parsear, usar datos por defecto
        }
      }

      // Actualizar la información en la página
      const truequeInfo = document.getElementById('trueque-info');
      if (truequeInfo) {
        const infoHTML = `
          <h3>Trueque #${trueque.id}</h3>
          <p><strong>Oferente:</strong> ${trueque.oferenteNombre} ${trueque.oferenteApellido}</p>
          <p><strong>Estado:</strong> ${trueque.estadoNombre}</p>
          <p><strong>Producto deseado:</strong> ${trueque.productoDeseadoNombre}</p>
          <p><strong>Producto ofrecido:</strong> ${trueque.productoOfrecidoNombre}</p>
        `;
        truequeInfo.innerHTML = infoHTML;
      }

      // Cargar imágenes de productos
      cargarImagenesProductos(trueque);

    } catch (error) {
      mostrarAlerta("Error al cargar información del trueque", "error");
    }
  }

  // Función para cargar imágenes de productos
  function cargarImagenesProductos(trueque) {
    try {
      const productoDeseado = {
        nombre: trueque.productoDeseadoNombre || 'Producto Deseado',
        imagen: trueque.productoDeseadoImagen || '/img/logo-trukea.png'
      };
      
      const productoOfrecido = {
        nombre: trueque.productoOfrecidoNombre || 'Producto Ofrecido',
        imagen: trueque.productoOfrecidoImagen || '/img/logo-trukea.png'
      };

      // Actualizar imágenes
      const imagenes = document.querySelectorAll('.preview-imagen');
      if (imagenes.length >= 2) {
        // Primera imagen (producto deseado)
        imagenes[0].src = productoDeseado.imagen;
        imagenes[0].alt = productoDeseado.nombre;
        
        // Segunda imagen (producto ofrecido)
        imagenes[1].src = productoOfrecido.imagen;
        imagenes[1].alt = productoOfrecido.nombre;
      }

      // Actualizar nombres de productos
      const nombreDeseado = document.getElementById('producto-deseado-nombre');
      const nombreOfrecido = document.getElementById('producto-ofrecido-nombre');
      
      if (nombreDeseado) nombreDeseado.textContent = productoDeseado.nombre;
      if (nombreOfrecido) nombreOfrecido.textContent = productoOfrecido.nombre;

    } catch (error) {
      mostrarAlerta("Error al cargar imágenes de productos", "error");
    }
  }

  // Función para verificar si ya existe una calificación
  async function verificarCalificacionExistente() {
    try {
      const calificacionKey = `calificacion_${truequeId}_${calificadorId}`;
      const calificacionData = localStorage.getItem(calificacionKey);
      
      if (calificacionData) {
        try {
          const calificacion = JSON.parse(calificacionData);
          cargarCalificacionExistente(calificacion);
        } catch (error) {
          // Si hay error al parsear, continuar sin cargar
        }
      }
    } catch (error) {
      // Continuar sin verificación si hay error
    }
  }

  // Función para cargar calificación existente
  function cargarCalificacionExistente(calificacion) {
    try {
      // Cargar estrellas
      const estrellas = document.querySelectorAll(".estrellas span");
      const puntuacion = calificacion.puntuacion || calificacion.rating || calificacion.score || calificacion.puntuacion || 0;
      
      estrellas.forEach((estrella, index) => {
        if (index < puntuacion) {
          estrella.textContent = "★";
          estrella.style.color = "#f5c518";
        } else {
          estrella.textContent = "☆";
          estrella.style.color = "#555";
        }
      });
      
      calificacionSeleccionada = puntuacion;
      
      // Cargar comentario
      const comentarioInput = document.querySelector(".comentario");
      if (comentarioInput) {
        const comentario = calificacion.comentario || calificacion.comment || calificacion.text || calificacion.comentario || '';
        comentarioInput.value = comentario;
      }
      
      // Cambiar texto del botón
      const btnEnviar = document.querySelector(".btn-calificar");
      if (btnEnviar) {
        btnEnviar.textContent = "Actualizar Calificación";
        btnEnviar.disabled = false;
      }
      
      // Mostrar mensaje con información de la calificación
      const mensaje = `Ya has calificado este trueque con ${puntuacion} estrellas. Puedes actualizar tu calificación si lo deseas.`;
      mostrarAlerta(mensaje, "info");
      
    } catch (error) {
      // Silenciar errores
    }
  }

  // Función para mostrar alerta
  function mostrarAlerta(mensaje, tipo) {
    if (!alerta) return; // Asegúrate de que el elemento de alerta existe
    alerta.textContent = mensaje;

    if (tipo === "exito") {
      alerta.style.backgroundColor = "#d6f5ec";
      alerta.style.color = "#1a734c";
    } else if (tipo === "error") {
      alerta.style.backgroundColor = "#f8d7da";
      alerta.style.color = "#842029";
    } else if (tipo === "warning") {
      alerta.style.backgroundColor = "#fff3cd";
      alerta.style.color = "#856404";
    } else if (tipo === "success") {
      alerta.style.backgroundColor = "#d4edda";
      alerta.style.color = "#155724";
    } else if (tipo === "info") {
      alerta.style.backgroundColor = "#e2e3e5";
      alerta.style.color = "#383d41";
    }

    alerta.style.display = "block";

    // Ocultar después de 4 segundos
    setTimeout(() => {
      alerta.style.display = "none";
    }, 4000);
  }

  // Inicializar la página
  cargarInformacionTrueque();
  verificarCalificacionExistente();
  limpiarCalificacionesAntiguas();
});
