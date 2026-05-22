let listaLocalResenas = []; 
let timeoutBusqueda; 

document.addEventListener("DOMContentLoaded", () => {
    activarBuscadorLive();
    cargarListaDesdeServidor();
});

function obtenerTituloIdoneo(anime) {
    return anime.title_english ? anime.title_english : anime.title;
}

// ==========================================
// 1. BUSCADOR PREDICTIVO (Jikan API)
// ==========================================
function activarBuscadorLive() {
    const inputBuscar = document.getElementById('input-buscar');
    const panelFlotante = document.getElementById('desplegable-sugerencias');
    if (!inputBuscar || !panelFlotante) return;

    inputBuscar.addEventListener('input', function() {
        clearTimeout(timeoutBusqueda);
        const query = this.value.trim();
        if (query.length < 3) { panelFlotante.style.display = 'none'; return; }

        timeoutBusqueda = setTimeout(async () => {
            try {
                const res = await fetch(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(query)}&limit=6`);
                const json = await res.json();
                if (json.data && json.data.length > 0) {
                    mostrarSugerenciasValorar(json.data, panelFlotante);
                } else {
                    panelFlotante.innerHTML = '<div class="opcion-busqueda"><p style="padding:10px;">Sin resultados</p></div>';
                    panelFlotante.style.display = 'block';
                }
            } catch (err) { console.error("Error API Jikan:", err); }
        }, 350);
    });
}

function mostrarSugerenciasValorar(animes, contenedor) {
    contenedor.innerHTML = "";
    contenedor.style.display = 'block';
    
    animes.forEach(anime => {
        const div = document.createElement('div');
        div.className = 'opcion-busqueda';
        div.style.padding = "10px";
        div.style.cursor = "pointer";
        div.innerHTML = `<img src="${anime.images.jpg.small_image_url}" width="30" style="margin-right:10px;"> ${obtenerTituloIdoneo(anime)}`;
        
        div.addEventListener('click', () => {
            document.getElementById('voto-id').value = anime.mal_id;
            document.getElementById('voto-titulo').textContent = obtenerTituloIdoneo(anime);
            document.getElementById('formulario-rapido').style.display = 'block';
            contenedor.style.display = 'none';
            document.getElementById('input-buscar').value = "";
        });
        contenedor.appendChild(div);
    });
}

// ==========================================
// 2. GUARDAR VALORACIÓN
// ==========================================
async function guardarValoracion() {
    // 1. VERIFICACIÓN DE SESIÓN
    const usuario_id = localStorage.getItem('usuario_id');
    
    // Si no hay usuario, redirigimos directamente
    if (!usuario_id) {
        window.location.href = 'login.html'; 
        return;
    }

    // 2. Lógica normal de guardado
    const anime_id = document.getElementById('voto-id').value;
    const puntuacion = document.getElementById('voto-nota').value;
    const comentario = document.getElementById('voto-resena').value;

    if (!anime_id) return alert("Selecciona un anime primero.");

    try {
        const res = await fetch('http://localhost:3000/api/valoraciones', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ anime_id, puntuacion, comentario, usuario_id })
        });

        const data = await res.json();
        if (data.status === 'success') {
            document.getElementById('formulario-rapido').style.display = 'none';
            document.getElementById('voto-resena').value = "";
            cargarListaDesdeServidor();
        } else {
            alert("Error: " + (data.message || "No se pudo guardar."));
        }
    } catch (e) {
        console.error("Error al guardar:", e);
    }
}

// ==========================================
// 3. PINTAR FILAS (Ahora con nombre de usuario)
// ==========================================
function pintarFilasEnPantalla(lista) {
    const tabla = document.getElementById('tabla-lineas-personales');
    tabla.innerHTML = '';
    
    lista.forEach(async (item) => {
        const fila = document.createElement('div');
        fila.style.cssText = "display:flex; flex-direction:column; padding:15px; border-bottom:1px solid #ccc;";

        let estrellas = '';
        for (let i = 1; i <= 5; i++) estrellas += i <= item.puntuacion ? '★' : '☆';

        // 🎯 AQUI AÑADIMOS EL NOMBRE DEL USUARIO (item.username)
        fila.innerHTML = `
            <div style="display:flex; justify-content:space-between; font-weight:bold;">
                <span id="titulo-${item.anime_id}">Cargando...</span>
                <div>
                    <span style="font-size:0.75rem; color: #555; margin-right:15px;">${item.username || 'Anónimo'}</span>
                    <span style="color:#f6ad55; margin-right:10px;">${estrellas}</span>
                    <button class="btn-borrar" data-id="${item.id}" style="background:none; border:none; cursor:pointer; color:red; font-size: 1.2rem;">❌</button>
                </div>
            </div>
            <p style="margin:5px 0 0 0; font-style:italic; font-size:0.9rem;">${item.comentario || 'Sin comentario'}</p>
        `;
        
        fila.querySelector('.btn-borrar').addEventListener('click', (e) => {
            borrarValoracion(e.target.getAttribute('data-id'));
        });

        tabla.appendChild(fila);

        try {
            const res = await fetch(`https://api.jikan.moe/v4/anime/${item.anime_id}`);
            const data = (await res.json()).data;
            document.getElementById(`titulo-${item.anime_id}`).textContent = obtenerTituloIdoneo(data);
        } catch (e) { document.getElementById(`titulo-${item.anime_id}`).textContent = "ID: " + item.anime_id; }
    });
}

async function borrarValoracion(id) {
    if(!confirm("¿Seguro que quieres borrar esta valoración?")) return;
    
    const usuarioId = localStorage.getItem('usuario_id');
    
    try {
    const res = await fetch('http://localhost:3000/api/valoraciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ anime_id, puntuacion, comentario, usuario_id })
    });


    
    if (data.status === 'success') {
        document.getElementById('formulario-rapido').style.display = 'none';
        document.getElementById('voto-resena').value = "";
        cargarListaDesdeServidor();
    } else {
        alert("Error: " + (data.message || "No se pudo guardar."));
    }
} catch (e) {
    console.error("Error al guardar:", e);
    alert("No se pudo conectar con el servidor. Inténtalo más tarde.");
}}




async function cargarListaDesdeServidor() {
    try {
        const respuesta = await fetch('http://localhost:3000/api/valoraciones');
        const json = await respuesta.json();
        if (json.status === 'success') {
            listaLocalResenas = json.data;
            pintarFilasEnPantalla(listaLocalResenas);
        }
    } catch (err) { console.error(err); }
}

function actualizarFiltroTabla() {
    const filtro = document.getElementById('filtro-nota').value;
    const filtradas = filtro === 'todas' ? listaLocalResenas : listaLocalResenas.filter(i => i.puntuacion == filtro);
    pintarFilasEnPantalla(filtradas);
}