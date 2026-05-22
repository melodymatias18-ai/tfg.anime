document.addEventListener("DOMContentLoaded", () => {
    // 1. Obtener el ID de la sección actual desde la URL (ej: foro.html?id=3)
    const urlParams = new URLSearchParams(window.location.search);
    const seccionId = urlParams.get('id') || "general"; // Si no hay ID, usa un hilo general

    // 2. Cargamos los comentarios guardados en MySQL filtrados por esta sección
    cargarComentariosDesdeBD(seccionId);

    // 3. Escuchar el teclado para el contador de letras
    const textarea = document.getElementById('texto-nuevo');
    if (textarea) {
        textarea.addEventListener('input', actualizarContador);
    }
});

// Actualizar contador de letras
function actualizarContador() {
    var textarea = document.getElementById('texto-nuevo');
    var contador = document.getElementById('contador');
    if (!textarea || !contador) return;

    var n = textarea.value.length;
    contador.textContent = n + ' / 1000';

    if (n > 900) {
        contador.classList.add('aviso-largo');
    } else {
        contador.classList.remove('aviso-largo');
    }
}

// Publicar comentario conectado a MySQL por Secciones
function publicar() {
    const token = localStorage.getItem('token');
    const username = localStorage.getItem('username');
    const usuarioId = localStorage.getItem('usuario_id');

    if (!token || !username) {
        sessionStorage.setItem('url_retorno', window.location.href);
        window.location.href = "login.html"; 
        return; 
    }

    var textarea = document.getElementById('texto-nuevo');
    var texto = textarea ? textarea.value.trim() : '';

    if (!texto) {
        alert('Escribe algo primero 😊');
        return;
    }

    // Obtener la sección actual de la URL para saber dónde guardarlo
    const urlParams = new URLSearchParams(window.location.search);
    const seccionId = urlParams.get('id') || "general";

    const hoy = new Date();
    const fechaMySQL = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;

    const datosEnvio = {
        usuario_id: usuarioId,
        seccion_id: seccionId, // 🎯 ENVIAMOS EL ID DE LA SECCIÓN
        contenido: texto,
        fecha: fechaMySQL
    };

    fetch('http://localhost:3000/api/hilos/guardar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datosEnvio)
    })
    .then(respuesta => {
        if (!respuesta.ok) throw new Error("Error en el servidor");
        return respuesta.json();
    })
    .then(data => {
        if (data.success) {
            renderizarNuevoComentarioEnMuro(username, texto, 'ahora mismo');
            textarea.value = '';
            actualizarContador();
            actualizarTotalComentarios();
        } else {
            alert("Error al guardar: " + data.message);
        }
    })
    .catch(error => {
        console.error("Error de conexión:", error);
    });
}

// CARGAR COMENTARIOS FILTRADOS POR SECCIÓN
function cargarComentariosDesdeBD(seccionId) {
    // 🎯 Le pedimos al backend solo los comentarios de esta sección específica
    fetch(`http://localhost:3000/api/foro?seccion_id=${seccionId}`) 
    .then(res => res.json())
    .then(comentarios => {
        const lista = document.getElementById('lista-comentarios');
        if (!lista) return;
        lista.innerHTML = ''; 

        comentarios.forEach(comentario => {
            const usuario = comentario.username || comentario.nombre_usuario || "Anónimo";
            const fecha = comentario.fecha ? comentario.fecha.substring(0, 10) : "Reciente";
            const textoComentario = comentario.contenido || comentario.texto || "";

            if (!textoComentario) return;
            renderizarNuevoComentarioEnMuro(usuario, textoComentario, fecha);
        });

        actualizarTotalComentarios();
    })
    .catch(err => console.error("Error al recuperar el foro:", err));
}

function renderizarNuevoComentarioEnMuro(usuario, texto, tiempo) {
    var lista = document.getElementById('lista-comentarios');
    if (!lista) return;

    const inicial = usuario.charAt(0).toUpperCase();

    var nuevoComentario = document.createElement('div');
    nuevoComentario.className = 'comentario';
    nuevoComentario.innerHTML =
        `<div class="usuario-icono" style="background:var(--azul); color: white; display: flex; align-items: center; justify-content: center; font-weight: bold;">${inicial}</div>` +
        '<div class="comentario-contenido">' +
        `  <p class="comentario-info"><strong>${usuario}</strong> · ${tiempo}</p>` +
        `  <p class="comentario-texto">${texto.replace(/</g, '&lt;')}</p>` +
        '  <div class="comentario-acciones">' +
        '    <button class="accion-btn">❤️ 0 me gusta</button>' +
        '    <button class="accion-btn">💬 Responder</button>' +
        '    <button class="accion-btn">🔗 Compartir</button>' +
        '  </div>' +
        '</div>';

    lista.insertBefore(nuevoComentario, lista.firstChild);
}

function actualizarTotalComentarios() {
    var total = document.getElementById('total');
    var lista = document.getElementById('lista-comentarios');
    if (total && lista) {
        var cantidad = lista.querySelectorAll('.comentario').length;
        total.textContent = cantidad + ' comentarios';
    }
}