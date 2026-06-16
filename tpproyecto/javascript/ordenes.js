// ─── Referencias del DOM de órdenes ────
const ordenId = document.getElementById('ordenId');
const formOrdenInner = document.getElementById('formOrdenInner');
const listaOrdenes = document.getElementById('listaOrdenes');
const tituloFormOrden = document.getElementById('tituloFormOrden');

// ─── Seleccionar cliente (desde el selector) ────
window._seleccionarCliente = async function(id) {
    clienteSeleccionadoId = id;
    cargarClientesSelector();
    cargarOrdenesPorCliente(id);
    renderizarFormOrden(id);
};

// ─── Mostrar formulario para nueva orden ────
function renderizarFormOrden(clienteIdVal) {
    const cliente = clientesCache.find(c => c.id == clienteIdVal);
    if (!cliente) {
        formOrdenInner.innerHTML = '<p class="empty-state">Seleccione un cliente para crear una orden.</p>';
        return;
    }
    const productosConStock = productosCache.filter(p => p.stock > 0);
    if (productosConStock.length === 0) {
        formOrdenInner.innerHTML = '<p class="empty-state" style="color:var(--danger);">No hay productos con stock disponible.</p>';
        return;
    }
    formOrdenInner.innerHTML = `
        <input type="hidden" id="ordenClienteId" value="${cliente.id}">
        <div class="form-row">
            <div class="form-group" style="flex:2;">
                <label for="ordenProductoId">Producto</label>
                <select id="ordenProductoId" required>
                    <option value="">Seleccionar producto...</option>
                    ${productosConStock.map(p => `<option value="${p.id}">${escapeHTML(p.nombre)} — $${Number(p.precio).toLocaleString('es-AR')} (Stock: ${p.stock})</option>`).join('')}
                </select>
            </div>
            <div class="form-group" style="flex:1;">
                <label for="ordenCantidad">Cantidad</label>
                <input type="number" id="ordenCantidad" required min="1" value="1" placeholder="Cantidad">
            </div>
        </div>
        <button type="button" class="btn btn--primary" id="btnSubmitOrden" onclick="window._guardarOrden()">🛒 Crear Orden</button>
        <button type="button" class="btn btn--outline btn--sm" id="btnCancelarOrden" style="display:none;">Cancelar edición</button>
    `;
    tituloFormOrden.innerHTML = '🛒 Nueva Orden para ' + escapeHTML(cliente.nombre);
    modoEdicionOrden = false;
    ordenId.value = '';
}

// ─── Guardar orden (crear o actualizar) ────
window._guardarOrden = async function() {
    // Verificar que haya un cliente seleccionado
    if (!clienteSeleccionadoId) {
        mostrarToast('⚠️ Primero seleccioná un cliente', 'error');
        return;
    }

    const productoId = document.getElementById('ordenProductoId').value;
    const cantidad = parseInt(document.getElementById('ordenCantidad').value);
    if (!productoId || !cantidad || cantidad < 1) {
        mostrarToast('⚠️ Completá todos los campos', 'error');
        return;
    }

    const producto = productosCache.find(p => p.id == productoId);
    if (!producto || cantidad > producto.stock) {
        mostrarToast(`⚠️ Stock insuficiente. Disponible: ${producto ? producto.stock : 0}`, 'error');
        return;
    }

    const datos = {
        clienteId: clienteSeleccionadoId,
        productoId: productoId,
        cantidad: cantidad,
        fecha: new Date().toLocaleDateString('es-AR'),
        estado: 'Pendiente',
    };

    try {
        if (modoEdicionOrden && ordenId.value) {
            await axios.patch(`${API_URL}/ordenes/${ordenId.value}`, datos);
            mostrarToast('✅ Orden actualizada', 'success');
        } else {
            const res = await axios.post(`${API_URL}/ordenes`, datos);
            mostrarToast('✅ Orden creada — ID: ' + res.data.id, 'success');
            // Descontar stock del producto
            const nuevoStock = producto.stock - cantidad;
            await axios.patch(`${API_URL}/productos/${productoId}`, { stock: nuevoStock });
            cargarProductos();
        }

        // Resetear estado
        modoEdicionOrden = false;
        ordenId.value = '';

        // Actualizar título del formulario
        const cliente = clientesCache.find(c => c.id == clienteSeleccionadoId);
        const nombreCliente = cliente ? cliente.nombre : 'Cliente';
        tituloFormOrden.innerHTML = '🛒 Nueva Orden para ' + escapeHTML(nombreCliente);

        // Restaurar texto del botón
        const btnSubmit = document.getElementById('btnSubmitOrden');
        if (btnSubmit) btnSubmit.textContent = '🛒 Crear Orden';

        const btnCancel = document.getElementById('btnCancelarOrden');
        if (btnCancel) btnCancel.style.display = 'none';

        // Recargar listas
        cargarOrdenesPorCliente(clienteSeleccionadoId);
        cargarClientes();

        // Limpiar campos del formulario de orden
        document.getElementById('ordenProductoId').value = '';
        document.getElementById('ordenCantidad').value = '1';

        // Volver a renderizar el formulario (por si el stock cambió)
        renderizarFormOrden(clienteSeleccionadoId);

    } catch (error) {
        console.error('Error al guardar orden:', error);
        mostrarToast('❌ Error al guardar orden', 'error');
    }
};

// ─── Cargar órdenes de un cliente ────
async function cargarOrdenesPorCliente(clienteIdVal) {
    try {
        const res = await axios.get(`${API_URL}/ordenes?clienteId=${clienteIdVal}`);
        const ordenes = res.data;
        const ordenesEnriquecidas = ordenes.map(o => {
            const producto = productosCache.find(p => p.id == o.productoId);
            const cliente = clientesCache.find(c => c.id == o.clienteId);
            return {
                ...o,
                productoNombre: producto ? producto.nombre : 'Producto #' + o.productoId,
                clienteNombre: cliente ? cliente.nombre : 'Cliente #' + o.clienteId,
            };
        });
        renderizarOrdenes(ordenesEnriquecidas);
        badges.ordenes.textContent = ordenes.length;
    } catch (error) {
        console.error('Error al cargar órdenes:', error);
        listaOrdenes.innerHTML = '<div class="empty-state">❌ Error al cargar órdenes.</div>';
    }
}

// ─── Mostrar órdenes ────
function renderizarOrdenes(ordenes) {
    if (ordenes.length === 0) {
        listaOrdenes.innerHTML = '<div class="empty-state">📭 No hay órdenes para este cliente.</div>';
        return;
    }
    listaOrdenes.innerHTML = ordenes.map(o => {
        const claseEstado = obtenerClaseEstado(o.estado);
        return `
        <div class="list-item">
            <div class="list-item__info">
                <strong>${escapeHTML(o.productoNombre)}</strong>
                <small>Cantidad: ${o.cantidad} | Fecha: ${o.fecha || '—'} | Cliente: ${escapeHTML(o.clienteNombre)}</small>
            </div>
            <div class="list-item__meta">
                <span class="badge-estado ${claseEstado}">${o.estado}</span>
                <select onchange="window._cambiarEstadoOrden('${o.id}', this.value)" 
                        style="font-size:0.75rem;padding:0.2rem 0.4rem;border-radius:4px;border:1px solid var(--border);">
                    <option value="">Cambiar estado</option>
                    <option value="Pendiente" ${o.estado === 'Pendiente' ? 'selected' : ''}>Pendiente</option>
                    <option value="En preparación" ${o.estado === 'En preparación' ? 'selected' : ''}>En preparación</option>
                    <option value="Enviado" ${o.estado === 'Enviado' ? 'selected' : ''}>Enviado</option>
                    <option value="Entregado" ${o.estado === 'Entregado' ? 'selected' : ''}>Entregado</option>
                </select>
                <button class="btn btn--danger btn--xs" onclick="window._eliminarOrden('${o.id}')">🗑️</button>
            </div>
        </div>
    `;
    }).join('');
}

function obtenerClaseEstado(estado) {
    const mapa = {
        'Pendiente': 'badge--pendiente',
        'En preparación': 'badge--en-preparacion',
        'Enviado': 'badge--enviado',
        'Entregado': 'badge--entregado',
        'Cancelado': 'badge--cancelado',
    };
    return mapa[estado] || 'badge--pendiente';
}

// ─── Cambiar estado de orden ────
window._cambiarEstadoOrden = async function(id, nuevoEstado) {
    if (!nuevoEstado) return;
    try {
        await axios.patch(`${API_URL}/ordenes/${id}`, { estado: nuevoEstado });
        mostrarToast(`✅ Estado actualizado a "${nuevoEstado}"`, 'success');
        if (clienteSeleccionadoId) cargarOrdenesPorCliente(clienteSeleccionadoId);
    } catch (error) {
        console.error('Error al actualizar estado:', error);
        mostrarToast('❌ Error al actualizar estado', 'error');
    }
};

// ─── Eliminar orden ────
window._eliminarOrden = async function(id) {
    if (!confirm('¿Cancelar y eliminar esta orden?')) return;
    try {
        await axios.delete(`${API_URL}/ordenes/${id}`);
        mostrarToast('✅ Orden eliminada', 'success');
        if (clienteSeleccionadoId) cargarOrdenesPorCliente(clienteSeleccionadoId);
        cargarClientes();
        cargarProductos();
    } catch (error) {
        console.error('Error al eliminar orden:', error);
        mostrarToast('❌ Error al eliminar orden', 'error');
    }
};