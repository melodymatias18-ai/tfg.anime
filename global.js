document.addEventListener("DOMContentLoaded", () => {
    actualizarCabeceraSesion();
});

function actualizarCabeceraSesion() {
    const contenedorAcciones = document.getElementById('acciones-cabecera');
    if (!contenedorAcciones) return;

    const token = localStorage.getItem('token');
    const username = localStorage.getItem('username');

    // Si el usuario está logueado, pintamos su nombre arriba a la derecha
    if (token && username) {
        contenedorAcciones.innerHTML = `
            <div class="usuario-logeado" style="display: flex; align-items: center; gap: 12px;">
                <span class="user-name" style="color: #fff; background: var(--azul); padding: 6px 12px; border-radius: 20px; font-weight: 800; font-size: 0.88rem; display: flex; align-items: center; gap: 6px;">
                     ${username}
                </span>
                <button onclick="cerrarSesion()" class="btn-cerrar" style="background: transparent; color: var(--gris-texto); border: 1px solid var(--gris-borde); padding: 6px 10px; border-radius: 6px; font-weight: 700; cursor: pointer; font-size: 0.82rem; transition: all 0.2s;">
                    Salir
                </button>
            </div>
        `;
        
        // Efecto hover simple para el botón de salir
        const btnSalir = contenedorAcciones.querySelector('.btn-cerrar');
        btnSalir.addEventListener('mouseover', () => btnSalir.style.background = '#ff4d4d', btnSalir.style.color = '#fff');
        btnSalir.addEventListener('mouseout', () => btnSalir.style.background = 'transparent', btnSalir.style.color = 'var(--gris-texto)');
    }
}

function cerrarSesion() {
    localStorage.removeItem('token');
    localStorage.removeItem('rol');
    localStorage.removeItem('username');
    localStorage.removeItem('usuario_id');
    localStorage.removeItem('friking_watchlist');
    
    window.location.reload();
}