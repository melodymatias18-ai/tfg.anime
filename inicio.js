/**
 * FriKing - Inicio.js
 * Sistema optimizado con carga paralela y filtrado estricto
 */

document.addEventListener("DOMContentLoaded", () => {
    console.log("FriKing: Cargando ecosistema de APIs...");
    ejecutarCargaCompleta();
});

// ── CONFIGURACIÓN ──
const API_KEY = '5f4f25704e2d0b8cead772e6a91f7197';
const BASE_URL = 'https://api.themoviedb.org/3';

// ── ORQUESTADOR DE CARGA (Paralelo) ──
async function ejecutarCargaCompleta() {
    // Filtros unificados para asegurar que siempre sea anime
    const filtroAnime = 'with_genres=16&with_original_language=ja';
    
    // Lanzamos todas las peticiones en paralelo para que cargue instantáneamente
    await Promise.all([
        // Cambiamos airing_today por discover para poder filtrar
        cargarSeccion('noticias', `/discover/tv?${filtroAnime}&sort_by=first_air_date.desc`),
        cargarSeccion('temporadas', `/discover/tv?${filtroAnime}&sort_by=popularity.desc`),
        cargarSeccion('peliculas', `/discover/movie?${filtroAnime}&sort_by=vote_average.desc`),
        cargarTrailers()
    ]);
}

// ── FUNCIÓN GENERAL DE PETICIÓN ──
async function obtenerDeTMDB(endpoint) {
    const url = `${BASE_URL}${endpoint}${endpoint.includes('?') ? '&' : '?'}api_key=${API_KEY}&language=es-ES`;
    const res = await fetch(url);
    return await res.json();
}

// ── CARGA DE SECCIONES ──
async function cargarSeccion(id, endpoint) {
    const contenedor = document.getElementById(`lista-${id}`);
    if (!contenedor) return;

    try {
        const json = await obtenerDeTMDB(endpoint);
        // Filtramos resultados que tengan póster y sean válidos
        const resultadosValidos = json.results.filter(item => item.poster_path).slice(0, 5);
        
        contenedor.innerHTML = ""; 
        
        resultadosValidos.forEach(item => {
            const titulo = item.name || item.title;
            const img = `https://image.tmdb.org/t/p/w500${item.poster_path}`;
            const tipo = (id === 'peliculas') ? 'movie' : 'tv';
            const link = `https://www.themoviedb.org/${tipo}/${item.id}`;
            
            contenedor.innerHTML += `
                <a href="${link}" target="_blank" class="tarjeta-anime">
                    <div class="anime-poster">
                        <img src="${img}" alt="${titulo}" loading="lazy">
                    </div>
                    <h3 class="anime-titulo">${titulo}</h3>
                </a>`;
        });
    } catch (e) {
        console.error(`Error cargando ${id}:`, e);
    }
}

// ── CARGA DE TRAILERS ──
async function cargarTrailers() {
    const contenedor = document.getElementById("lista-trailers");
    if (!contenedor) return;

    try {
        const json = await obtenerDeTMDB('/discover/tv?with_genres=16&with_original_language=ja&sort_by=popularity.desc');
        contenedor.innerHTML = "";
        
        let encontrados = 0;
        for (let item of json.results) {
            if (encontrados >= 5) break;

            const vJson = await obtenerDeTMDB(`/tv/${item.id}/videos?`);
            const trailer = vJson.results.find(v => v.type === "Trailer" || v.type === "Teaser");
            
            if (trailer && item.poster_path) {
                const videoUrl = `https://www.youtube.com/watch?v=${trailer.key}`;
                const img = `https://image.tmdb.org/t/p/w500${item.poster_path}`;

                contenedor.innerHTML += `
                    <a href="${videoUrl}" target="_blank" class="tarjeta-anime">
                        <div class="anime-poster trailer-cover">
                            <img src="${img}" alt="${item.name}" loading="lazy">
                            <div class="play-btn-overlay">▶ Play</div>
                        </div>
                        <h3 class="anime-titulo">${item.name}</h3>
                    </a>`;
                encontrados++;
            }
        }
    } catch (e) { console.error(e); }
}