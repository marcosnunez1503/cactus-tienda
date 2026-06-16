// ─── Configuración y variables globales ────
const API_URL = 'http://localhost:3000';

let clienteSeleccionadoId = null;
let productosCache = [];
let clientesCache = [];
let ordenesCache = [];
let modoEdicionProducto = false;
let modoEdicionCliente = false;
let modoEdicionOrden = false;

// ─── Referencias al DOM (comunes a todos) ────
const navTabs = document.getElementById('navTabs');
const secciones = {
    productos: document.getElementById('seccionProductos'),
    clientes: document.getElementById('seccionClientes'),
    ordenes: document.getElementById('seccionOrdenes'),
};
const badges = {
    productos: document.getElementById('badgeProductos'),
    clientes: document.getElementById('badgeClientes'),
    ordenes: document.getElementById('badgeOrdenes'),
};
const toastContainer = document.getElementById('toastContainer');

// ─── Utilidades ────
function mostrarToast(mensaje, tipo = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast--${tipo}`;
    toast.textContent = mensaje;
    toastContainer.appendChild(toast);
    setTimeout(() => { if (toast.parentNode) toast.remove(); }, 3000);
}

function escapeHTML(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// ─── Navegación por pestañas ────
navTabs.addEventListener('click', (e) => {
    const tab = e.target.closest('.nav-tab');
    if (!tab) return;
    const sectionName = tab.dataset.section;
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('nav-tab--active'));
    tab.classList.add('nav-tab--active');
    Object.keys(secciones).forEach(key => secciones[key].classList.remove('section--active'));
    secciones[sectionName].classList.add('section--active');

    if (sectionName === 'productos') cargarProductos();
    if (sectionName === 'clientes') cargarClientes();
    if (sectionName === 'ordenes') {
        cargarClientesSelector();
        if (clienteSeleccionadoId) cargarOrdenesPorCliente(clienteSeleccionadoId);
    }
});

// ─── Inicialización ────
async function inicializar() {
    await cargarProductos();
    await cargarClientes();
    await cargarClientesSelector();
    try {
        const res = await axios.get(`${API_URL}/ordenes`);
        badges.ordenes.textContent = res.data.length;
        ordenesCache = res.data;
    } catch (e) {
        badges.ordenes.textContent = '0';
    }
}

inicializar();