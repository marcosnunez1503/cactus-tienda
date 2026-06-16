// ─── Referencias del DOM de clientes ────
const clienteId = document.getElementById('clienteId');
const clienteNombre = document.getElementById('clienteNombre');
const clienteCorreo = document.getElementById('clienteCorreo');
const clienteTelefono = document.getElementById('clienteTelefono');
const btnSubmitCliente = document.getElementById('btnSubmitCliente');
const btnCancelarCliente = document.getElementById('btnCancelarCliente');
const tituloFormCliente = document.getElementById('tituloFormCliente');
const listaClientes = document.getElementById('listaClientes');
const listaClientesSelector = document.getElementById('listaClientesSelector');

// ─── Obtener clientes ────
async function cargarClientes() {
    try {
        const res = await axios.get(`${API_URL}/clientes`);
        clientesCache = res.data;
        const resOrdenes = await axios.get(`${API_URL}/ordenes`);
        ordenesCache = resOrdenes.data;
        const conteoOrdenes = {};
        ordenesCache.forEach(o => {
            conteoOrdenes[o.clienteId] = (conteoOrdenes[o.clienteId] || 0) + 1;
        });
        renderizarClientes(clientesCache, conteoOrdenes);
        badges.clientes.textContent = clientesCache.length;
    } catch (error) {
        console.error('Error al cargar clientes:', error);
        listaClientes.innerHTML = '<div class="empty-state">❌ Error al cargar clientes.</div>';
    }
}

// ─── Mostrar clientes ────
function renderizarClientes(clientes, conteoOrdenes) {
    if (clientes.length === 0) {
        listaClientes.innerHTML = '<div class="empty-state">📭 No hay clientes registrados.</div>';
        return;
    }
    listaClientes.innerHTML = clientes.map(c => `
        <div class="list-item">
            <div class="list-item__info">
                <strong>${escapeHTML(c.nombre)}</strong>
                <small>📧 ${escapeHTML(c.correo)} | 📞 ${escapeHTML(c.telefono)} | 🛒 ${conteoOrdenes[c.id] || 0} órdenes</small>
            </div>
            <div class="list-item__meta">
                <span style="font-size:0.8rem;color:var(--text-light);">#${c.id}</span>
                <button class="btn btn--outline btn--xs" onclick="window._editarCliente('${c.id}')">✏️</button>
                <button class="btn btn--danger btn--xs" onclick="window._eliminarCliente('${c.id}')">🗑️</button>
            </div>
        </div>
    `).join('');
}

// ─── Editar cliente ────
window._editarCliente = function(id) {
    const cliente = clientesCache.find(c => c.id == id);
    if (!cliente) return;
    clienteId.value = cliente.id;
    clienteNombre.value = cliente.nombre;
    clienteCorreo.value = cliente.correo;
    clienteTelefono.value = cliente.telefono;
    modoEdicionCliente = true;
    tituloFormCliente.innerHTML = '✏️ Editar Cliente';
    btnSubmitCliente.textContent = '📝 Actualizar Cliente';
    btnCancelarCliente.style.display = 'inline-flex';
    secciones.clientes.scrollIntoView({ behavior: 'smooth' });
};

// ─── Eliminar cliente (cascada) ────
window._eliminarCliente = async function(id) {
    if (!confirm('¿Eliminar cliente y todas sus órdenes?')) return;
    try {
        const resOrdenes = await axios.get(`${API_URL}/ordenes?clienteId=${id}`);
        for (const orden of resOrdenes.data) {
            await axios.delete(`${API_URL}/ordenes/${orden.id}`);
        }
        await axios.delete(`${API_URL}/clientes/${id}`);
        mostrarToast('✅ Cliente eliminado junto con sus órdenes', 'success');
        cargarClientes();
        if (clienteSeleccionadoId == id) {
            clienteSeleccionadoId = null;
            if (document.getElementById('listaOrdenes'))
                document.getElementById('listaOrdenes').innerHTML = '<div class="empty-state">Seleccione un cliente para ver sus órdenes.</div>';
            if (document.getElementById('formOrdenInner'))
                document.getElementById('formOrdenInner').innerHTML = '<p class="empty-state">Seleccione un cliente para crear una orden.</p>';
            cargarClientesSelector();
        }
    } catch (error) {
        console.error('Error al eliminar cliente:', error);
        mostrarToast('❌ Error al eliminar cliente', 'error');
    }
};

// ─── Guardar cliente ────
window._guardarCliente = async function() {
    const datos = {
        nombre: clienteNombre.value.trim(),
        correo: clienteCorreo.value.trim(),
        telefono: clienteTelefono.value.trim(),
    };
    try {
        if (modoEdicionCliente && clienteId.value) {
            await axios.patch(`${API_URL}/clientes/${clienteId.value}`, datos);
            mostrarToast('✅ Cliente actualizado', 'success');
        } else {
            await axios.post(`${API_URL}/clientes`, datos);
            mostrarToast('✅ Cliente creado', 'success');
        }
        resetearFormCliente();
        cargarClientes();
        cargarClientesSelector();
    } catch (error) {
        console.error('Error al guardar cliente:', error);
        mostrarToast('❌ Error al guardar cliente', 'error');
    }
};

window._cancelarCliente = function() {
    resetearFormCliente();
};

function resetearFormCliente() {
    clienteId.value = '';
    clienteNombre.value = '';
    clienteCorreo.value = '';
    clienteTelefono.value = '';
    modoEdicionCliente = false;
    tituloFormCliente.innerHTML = '➕ Nuevo Cliente';
    btnSubmitCliente.textContent = '💾 Guardar Cliente';
    btnCancelarCliente.style.display = 'none';
}

// ─── Selector de clientes (para la pestaña órdenes) ────
async function cargarClientesSelector() {
    try {
        const res = await axios.get(`${API_URL}/clientes`);
        clientesCache = res.data;
        if (clientesCache.length === 0) {
            listaClientesSelector.innerHTML = '<div class="empty-state">No hay clientes registrados.</div>';
            return;
        }
        listaClientesSelector.innerHTML = clientesCache.map(c => `
            <div class="cliente-option ${clienteSeleccionadoId == c.id ? 'cliente-option--selected' : ''}"
                 onclick="window._seleccionarCliente('${c.id}')">
                👤 ${escapeHTML(c.nombre)}
                <small style="display:block;color:var(--text-light);">${escapeHTML(c.correo)}</small>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error al cargar selector de clientes:', error);
    }
}