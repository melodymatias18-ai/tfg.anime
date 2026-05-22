// Cambiar entre login y registro
function cambiarPestana(cual) {
  var panelLogin    = document.getElementById('panel-login');
  var panelRegistro = document.getElementById('panel-registro');
  var pestanaLogin    = document.getElementById('pestana-login');
  var pestanaRegistro = document.getElementById('pestana-registro');

  if (cual === 'login') {
    panelLogin.style.display    = '';
    panelRegistro.style.display = 'none';
    pestanaLogin.classList.add('activa');
    pestanaRegistro.classList.remove('activa');
  } else {
    panelLogin.style.display    = 'none';
    panelRegistro.style.display = '';
    pestanaLogin.classList.remove('activa');
    pestanaRegistro.classList.add('activa');
  }
}

// Abrir en registro si viene con #registro en la URL
if (window.location.hash === '#registro') {
  cambiarPestana('registro');
}

// Login Corregido Inteligente
async function hacerLogin() {
  var email = document.getElementById('login-email').value.trim();
  var pass  = document.getElementById('login-pass').value;
  var error = document.getElementById('error-login');
  var ok    = document.getElementById('ok-login');

  error.style.display = 'none';
  ok.style.display    = 'none';

  if (!email || !pass) {
    error.textContent   = 'Rellena todos los campos.';
    error.style.display = 'block';
    return;
  }

  try {
    var respuesta = await fetch('http://localhost:3000/api/usuarios/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, password: pass })
    });

    var datos = await respuesta.json();

    if (datos.status === 'success') {
      // Guardamos todos los datos que envía la respuesta de la API
      localStorage.setItem('token', datos.token);
      localStorage.setItem('rol', datos.rol);
      localStorage.setItem('usuario_id', datos.usuario_id); 
      localStorage.setItem('username', datos.username);     

      ok.textContent   = '¡Bienvenido! Redirigiendo...';
      ok.style.display = 'block';
      
      setTimeout(function () {
        // 🎯 LA MAGIA AQUÍ: Comprobamos si venimos rebotados del foro
        var urlRetorno = sessionStorage.getItem('url_retorno');
        
        if (urlRetorno) {
          // Si hay una ruta guardada, la borramos para no dejar basura y volvemos a ella
          sessionStorage.removeItem('url_retorno');
          window.location.href = urlRetorno;
        } else {
          // Si no veníamos de ningún sitio a medias, vamos al index normal
          window.location.href = 'index.html';
        }
      }, 1200);
      
    } else {
      error.textContent   = datos.msg || 'Error al iniciar sesión.';
      error.style.display = 'block';
    }

  } catch (e) {
    error.textContent   = 'No se puede conectar con el servidor.';
    error.style.display = 'block';
  }
}

// Registro
async function hacerRegistro() {
  var usuario = document.getElementById('reg-usuario').value.trim();
  var email   = document.getElementById('reg-email').value.trim();
  var pass    = document.getElementById('reg-pass').value;
  var error   = document.getElementById('error-registro');
  var ok      = document.getElementById('ok-registro');

  error.style.display = 'none';
  ok.style.display    = 'none';

  if (!usuario || !email || !pass) {
    error.textContent   = 'Rellena todos los campos.';
    error.style.display = 'block';
    return;
  }

  if (pass.length < 6) {
    error.textContent   = 'La contraseña debe tener al menos 6 caracteres.';
    error.style.display = 'block';
    return;
  }

  try {
    var respuesta = await fetch('http://localhost:3000/api/usuarios/registro', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: usuario, email: email, password: pass })
    });

    var datos = await respuesta.json();

    if (datos.status === 'success') {
      ok.textContent   = '¡Cuenta creada! Ahora puedes iniciar sesión.';
      ok.style.display = 'block';
      setTimeout(function () {
        cambiarPestana('login');
      }, 1500);
    } else {
      error.textContent   = datos.msg || 'Error en el registro.';
      error.style.display = 'block';
    }

  } catch (e) {
    error.textContent   = 'No se puede conectar con el servidor.';
    error.style.display = 'block';
  }
}