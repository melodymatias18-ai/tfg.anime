document.addEventListener("DOMContentLoaded", () => {
    const categoriaId = window.location.pathname.split('/').pop().replace('.html', '') || "general";
    cargarComentariosDesdeBD(categoriaId);
});

/*Para enviar un comentario*/ 
function enviarComentario() {
    /*Si no ha iniciado sesion*/ 
    if (!localStorage.getItem('usuario_id')) {
        window.location.href = '../login.html'; 
        return;
    }

    const contenido = document.getElementById('comentario-texto').value.trim();
    if (!contenido) return alert("El comentario no puede estar vacío");

    const datos = {
        usuario_id: localStorage.getItem('usuario_id'),
        titulo: window.location.pathname.split('/').pop().replace('.html', ''),
        contenido: contenido,
        comentario_padre_id: null,
        fecha: new Date().toISOString().slice(0, 10)
    };

    fetch('http://localhost:3000/api/hilos/guardar', { 
        method: 'POST', 
        headers: {'Content-Type': 'application/json'}, 
        body: JSON.stringify(datos) 
    })
    .then(res => res.json())
    .then(data => { if(data.success) location.reload(); })
    .catch(err => console.error("Error al publicar:", err));
}

// ── MOSTRAR/ENVIAR RESPUESTAS ──
function mostrarCajaRespuesta(idPadre) {
    const contenedor = document.getElementById(`caja-${idPadre}`);
    contenedor.innerHTML = contenedor.innerHTML ? "" : `
        <div class="caja-respuesta">
            <textarea id="texto-${idPadre}" placeholder="Escribe tu respuesta..."></textarea>
            <div class="botones-accion">
                <button class="btn-cancelar" onclick="mostrarCajaRespuesta(${idPadre})">Cancelar</button>
                <button class="btn-publicar" onclick="enviarRespuesta(${idPadre})">Publicar</button>
            </div>
        </div>
    `;
}

// ── ENVIAR RESPUESTA ──
async function enviarRespuesta(idPadre) {
    // 🎯 REDIRECCIÓN DIRECTA SI NO HAY SESIÓN
    if (!localStorage.getItem('usuario_id')) {
        window.location.href = '../login.html'; // Ajusta la ruta si es necesario
        return;
    }
    
    const datos = {
        usuario_id: localStorage.getItem('usuario_id'),
        titulo: window.location.pathname.split('/').pop().replace('.html', ''),
        contenido: document.getElementById(`texto-${idPadre}`).value,
        comentario_padre_id: idPadre,
        fecha: new Date().toISOString().slice(0, 10)
    };
    
    const res = await fetch('http://localhost:3000/api/hilos/guardar', { 
        method: 'POST', 
        headers: {'Content-Type': 'application/json'}, 
        body: JSON.stringify(datos) 
    });
    if (res.ok) location.reload();
}

// ── RENDERIZAR COMENTARIOS ──
function renderizarNuevoComentario(comentario) {
    const lista = document.getElementById('lista-comentarios');
    const bloque = document.createElement('div');
    const miUsuarioId = localStorage.getItem('usuario_id');
    const miRol = localStorage.getItem('rol');
    
    bloque.className = 'bloque-comentario' + (comentario.comentario_padre_id ? ' es-respuesta' : '');
    bloque.id = `bloque-${comentario.id}`;
    bloque.dataset.padre = comentario.comentario_padre_id || '';

    bloque.innerHTML = `
        <div class="meta-comentario"><strong>${comentario.username || "Usuario"}</strong></div>
        <p>${comentario.contenido}</p>
        <button class="btn-responder" onclick="mostrarCajaRespuesta(${comentario.id})">Responder</button>
        <div id="caja-${comentario.id}"></div>
    `;

    // 🎯 LÓGICA DE BORRADO: Admin o Dueño
    if (miRol === 'admin' || comentario.usuario_id == miUsuarioId) {
        const btnBorrar = document.createElement('button');
        btnBorrar.innerText = "Borrar";
        btnBorrar.className = "btn-borrar";
        btnBorrar.onclick = () => borrarComentario(comentario.id);
        bloque.querySelector('.meta-comentario').appendChild(btnBorrar);
    }

    // Lógica de posicionamiento
    if (comentario.comentario_padre_id) {
        const padre = document.getElementById(`bloque-${comentario.comentario_padre_id}`);
        if (padre) {
            let ultimoHermano = padre;
            let siguiente = padre.nextElementSibling;
            while (siguiente && siguiente.dataset.padre == comentario.comentario_padre_id) {
                ultimoHermano = siguiente;
                siguiente = siguiente.nextElementSibling;
            }
            ultimoHermano.after(bloque);
        } else {
            lista.appendChild(bloque);
        }
    } else {
        lista.appendChild(bloque);
    }
}

// ── FUNCIÓN DE BORRADO ──
async function borrarComentario(idComentario) {
    if (!confirm('¿Seguro que quieres borrar este comentario?')) return;

    const res = await fetch('http://localhost:3000/api/admin/borrar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ comentario_id: idComentario, admin_id: localStorage.getItem('usuario_id') })
    });

    const data = await res.json();
    if (data.success) {
        document.getElementById(`bloque-${idComentario}`).remove();
    } else {
        alert("Error: " + (data.message || "No tienes permisos."));
    }
}

// ── CARGA INICIAL ──
// ── CARGA INICIAL (ORDENADA POR ID DESCENDENTE) ──
function cargarComentariosDesdeBD(categoriaId) {
    fetch(`http://localhost:3000/api/hilos?categoria=${categoriaId}`)
    .then(res => res.json())
    .then(comentarios => {
        const lista = document.getElementById('lista-comentarios');
        lista.innerHTML = ''; // Limpiamos la lista actual
        
        // 🎯 ORDENAMOS: b.id - a.id pone los IDs más altos (más recientes) primero.
        // Esto garantiza que el comentario con el ID mayor (el último creado) esté el primero.
        comentarios.sort((a, b) => b.id - a.id);
        
        // 1. Pintamos primero todos los comentarios padres (los que no tienen padre_id)
        // Como ya están ordenados por ID descendente, el más reciente quedará arriba.
        comentarios.filter(c => !c.comentario_padre_id).forEach(c => renderizarNuevoComentario(c));
        
        // 2. Pintamos los hijos (se mantendrán bajo su padre gracias a tu lógica actual)
        comentarios.filter(c => c.comentario_padre_id).forEach(c => renderizarNuevoComentario(c));
    })
    .catch(err => console.error("Error al cargar:", err));
}