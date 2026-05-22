let miListaWatchlist = JSON.parse(localStorage.getItem('friking_watchlist')) || [];
let filtroActual = 'todos';
let timeoutBusqueda;

document.addEventListener("DOMContentLoaded", () => {
  console.log("FriKing: JS de catálogo claro iniciado.");
  inicializarBuscadorLive();
  inicializarFiltros();
  renderizarWatchlist();
});

function obtenerTituloIdoneo(anime) {
  if (anime.title_english) return anime.title_english;
  return anime.title;
}

// ── NUEVA FUNCIÓN: CONECTAR CON LA BASE DE DATOS DE NODE ──
async function sincronizarProgresoConBackend(item) {
  // Obtenemos el Token guardado en el login para recuperar el ID del usuario de forma simulada
  // NOTA: Para un entorno ideal decodificaríamos el JWT, pero dado que en tu login guardas las credenciales,
  // asumiremos un ID fijo de pruebas (por ejemplo, ID: 1) o puedes implementar la lectura real.
  const token = localStorage.getItem('token');
  
  if (!token) {
    console.warn("Usuario no autenticado en el sistema. El progreso solo será local.");
    return;
  }

  // Obtenemos de forma simulada el id del usuario del almacenamiento o por defecto el ID 1 de tu base de datos para la prueba de tu TFG
  const usuarioId = 1; 

  try {
    await fetch('http://localhost:3000/api/animes/progreso', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        usuario_id: usuarioId,
        anime_id: item.id,
        titulo: item.titulo,
        tipo: item.tipo === 'movie' ? 'Pelicula' : 'Serie',
        episodios_vistos: item.episodioActual,
        estado: item.estadoWatch
      })
    });
  } catch (error) {
    console.error("Error sincronizando el progreso con MySQL:", error);
  }
}

function inicializarBuscadorLive() {
  const cajaBuscar = document.getElementById('caja-buscar');
  const panelFlotante = document.getElementById('resultados-busqueda');
  if (!cajaBuscar || !panelFlotante) return;

  cajaBuscar.addEventListener('input', function() {
    clearTimeout(timeoutBusqueda);
    const query = this.value.trim();
    if (query.length < 3) {
      panelFlotante.style.display = 'none';
      return;
    }

    timeoutBusqueda = setTimeout(async () => {
      try {
        const res = await fetch(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(query)}&limit=6`);
        const json = await res.json();
        if (json.data && json.data.length > 0) {
          mostrarSugerenciasFlotantes(json.data, panelFlotante);
        } else {
          panelFlotante.innerHTML = '<div class="item-sugerencia"><p style="color:var(--gris-texto)">Sin resultados</p></div>';
          panelFlotante.style.display = 'block';
        }
      } catch (err) {
        console.error("Error buscando en la API:", err);
      }
    }, 350);
  });

  document.addEventListener('click', (e) => {
    if (e.target !== cajaBuscar && e.target !== panelFlotante) {
      panelFlotante.style.display = 'none';
    }
  });
}

function mostrarSugerenciasFlotantes(animes, contenedor) {
  contenedor.innerHTML = "";
  animes.forEach(anime => {
    const titulo = obtenerTituloIdoneo(anime);
    const img = anime.images.jpg.small_image_url || anime.images.jpg.image_url;
    const tipo = anime.type === 'Movie' ? ' Película' : ' Serie';

    const div = document.createElement('div');
    div.className = 'item-sugerencia';
    div.innerHTML = `
      <img src="${img}" alt="">
      <div>
        <p>${titulo}</p>
        <span style="font-size:0.75rem; color: var(--azul); font-weight:700;">${tipo}</span>
      </div>
    `;

    div.addEventListener('click', () => {
      agregarAnimeALista(anime);
      document.getElementById('caja-buscar').value = "";
      contenedor.style.display = 'none';
    });
    contenedor.appendChild(div);
  });
  contenedor.style.display = 'block';
}

function agregarAnimeALista(anime) {
  if (miListaWatchlist.some(item => item.id === anime.mal_id)) {
    alert("¡Este anime ya está en tu lista!");
    return;
  }

  const nuevoItem = {
    id: anime.mal_id,
    titulo: obtenerTituloIdoneo(anime),
    imagen: anime.images.jpg.image_url,
    tipo: anime.type ? anime.type.toLowerCase() : 'tv', 
    estadoWatch: 'viendo',
    episodioActual: 0,
    totalEpisodios: anime.episodes || '?'
  };

  miListaWatchlist.push(nuevoItem);
  actualizarLocalStorage();
  renderizarWatchlist();
  
  // Sincronización inicial con la base de datos
  sincronizarProgresoConBackend(nuevoItem);
}

function actualizarLocalStorage() {
  localStorage.setItem('friking_watchlist', JSON.stringify(miListaWatchlist));
}

function inicializarFiltros() {
  document.querySelectorAll('.filtro').forEach(btn => {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.filtro').forEach(b => b.classList.remove('activo'));
      this.classList.add('activo');
      filtroActual = this.getAttribute('data-filtro');
      renderizarWatchlist();
    });
  });
}

function renderizarWatchlist() {
  const contenedor = document.getElementById('contenedor-lista-guardados');
  if (!contenedor) return;
  contenedor.innerHTML = "";

  const listaFiltrada = miListaWatchlist.filter(item => {
    if (filtroActual === 'todos') return true;
    if (filtroActual === 'tv') return item.tipo === 'tv' || item.tipo === 'ova' || item.tipo === 'special';
    if (filtroActual === 'movie') return item.tipo === 'movie';
    return item.estadoWatch === filtroActual;
  });

  if (listaFiltrada.length === 0) {
    contenedor.innerHTML = '<p style="padding: 20px; color: var(--gris-texto); font-size: 0.85rem; text-align: center;">Tu lista está vacía en esta categoría.</p>';
    return;
  }

  listaFiltrada.forEach(item => {
    const fila = document.createElement('div');
    fila.className = 'fila-anime';
    fila.innerHTML = `
      <div class="miniatura">
        <img src="${item.imagen}" alt="">
      </div>
      <div class="info-anime">
        <h3>${item.titulo}</h3>
        <span class="badge-tipo">${item.tipo === 'movie' ? 'Película' : ' Serie'}</span>
      </div>
      <div class="controles-watchlist">
        <div class="control-episodios" style="${item.tipo === 'movie' ? 'display:none;' : ''}">
          <span>Cap:</span>
          <input type="number" min="0" value="${item.episodioActual}" class="input-ep">
          <span>/ ${item.totalEpisodios}</span>
        </div>
        <select class="select-estado">
          <option value="viendo" ${item.estadoWatch === 'viendo' ? 'selected' : ''}>Viendo</option>
          <option value="pendiente" ${item.estadoWatch === 'pendiente' ? 'selected' : ''}>Pendiente</option>
          <option value="terminado" ${item.estadoWatch === 'terminado' ? 'selected' : ''}>Terminado</option>
        </select>
        <button class="btn-eliminar-fila" title="Eliminar de mi lista">🗑️</button>
      </div>
    `;

    // 1. Modificar capítulos vistos e informar a MySQL
    const inputEp = fila.querySelector('.input-ep');
    if (inputEp) {
      inputEp.addEventListener('change', (e) => {
        let val = parseInt(e.target.value) || 0;
        if (typeof item.totalEpisodios === 'number' && val > item.totalEpisodios) {
          val = item.totalEpisodios;
          e.target.value = val;
        }
        const idx = miListaWatchlist.findIndex(i => i.id === item.id);
        if (idx !== -1) {
          miListaWatchlist[idx].episodioActual = val;
          if (val === item.totalEpisodios) {
            miListaWatchlist[idx].estadoWatch = 'terminado';
            fila.querySelector('.select-estado').value = 'terminado';
          }
          actualizarLocalStorage();
          sincronizarProgresoConBackend(miListaWatchlist[idx]); // Envío de cambios
        }
      });
    }

    // 2. Modificar Estado e informar a MySQL
    const selectEst = fila.querySelector('.select-estado');
    selectEst.addEventListener('change', (e) => {
      const idx = miListaWatchlist.findIndex(i => i.id === item.id);
      if (idx !== -1) {
        miListaWatchlist[idx].estadoWatch = e.target.value;
        if (e.target.value === 'terminado' && typeof item.totalEpisodios === 'number' && inputEp) {
          miListaWatchlist[idx].episodioActual = item.totalEpisodios;
          inputEp.value = item.totalEpisodios;
        }
        actualizarLocalStorage();
        sincronizarProgresoConBackend(miListaWatchlist[idx]); // Envío de cambios
        setTimeout(renderizarWatchlist, 150);
      }
    });

    // 3. Eliminar de mi lista local
    fila.querySelector('.btn-eliminar-fila').addEventListener('click', () => {
      miListaWatchlist = miListaWatchlist.filter(i => i.id !== item.id);
      actualizarLocalStorage();
      renderizarWatchlist();
    });

    contenedor.appendChild(fila);
  });
}