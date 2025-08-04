// Script para actualizar todas las vistas HTML con la referencia a utils.js
// Este script debe ejecutarse una vez para estandarizar todas las vistas

const fs = require('fs');
const path = require('path');

// Lista de vistas que necesitan verificación de sesión
const vistasConSesion = [
    'EditarPerfil.html',
    'EditarProducto.html',
    'DetalleProducto.html',
    'Calificacion.html',
    'ProponerTrueque.html',
    'PropuestaTrueque.html',
    'SolicitudesEnviadas.html',
    'TopUsuarios.html'
];

// Función para actualizar un archivo HTML
function actualizarVistaHTML(nombreArchivo) {
    const rutaArchivo = path.join(__dirname, 'vistas', nombreArchivo);
    
    if (!fs.existsSync(rutaArchivo)) {
        console.log(`Archivo no encontrado: ${nombreArchivo}`);
        return;
    }
    
    let contenido = fs.readFileSync(rutaArchivo, 'utf8');
    
    // Verificar si ya tiene la referencia a utils.js
    if (contenido.includes('utils.js')) {
        console.log(`✓ ${nombreArchivo} ya tiene utils.js`);
        return;
    }
    
    // Buscar el patrón de script antes del cierre del body
    const patronScript = /<script src="\.\.\/js\/[^"]+\.js"><\/script>\s*<\/body>/;
    
    if (patronScript.test(contenido)) {
        // Reemplazar con utils.js + script original
        contenido = contenido.replace(
            patronScript,
            '  <script src="../js/utils.js"></script>\n  <script src="../js/$1.js"></script>\n</body>'
        );
        
        fs.writeFileSync(rutaArchivo, contenido, 'utf8');
        console.log(`✓ ${nombreArchivo} actualizado con utils.js`);
    } else {
        console.log(`⚠ ${nombreArchivo} no tiene el patrón esperado`);
    }
}

// Actualizar todas las vistas
console.log('Actualizando vistas con utils.js...\n');

vistasConSesion.forEach(actualizarVistaHTML);

console.log('\n¡Actualización completada!');
console.log('\nVistas que ya tienen utils.js:');
console.log('- SolicitudesRecibidas.html');
console.log('- PublicarProducto.html');
console.log('- MisProductos.html');
console.log('- Perfil.html');
console.log('- ExplorarTrueque.html'); 