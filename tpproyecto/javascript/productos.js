// ─── Referencias del DOM de productos ────
const prodId = document.getElementById('prodId');
const prodNombre = document.getElementById('prodNombre');
const prodDescripcion = document.getElementById('prodDescripcion');
const prodPrecio = document.getElementById('prodPrecio');
const prodStock = document.getElementById('prodStock');
const prodCategoria = document.getElementById('prodCategoria');
const btnSubmitProducto = document.getElementById('btnSubmitProducto');
const btnCancelarProd = document.getElementById('btnCancelarProd');
const tituloFormProducto = document.getElementById('tituloFormProducto');
const listaProductos = document.getElementById('listaProductos');

// ─── Obtener productos del servidor ────
async function cargarProductos() {
    try {
        const res = await axios.get(`${API_URL}/productos`);
        productosCache = res.data;
        renderizarProductos(productosCache);
        badges.productos.textContent = productosCache.length;
    } catch (error) {
        console.error('Error al cargar productos:', error);
        listaProductos.innerHTML = '<div class="empty-state">❌ Error al cargar productos.</div>';
    }
}

// ─── Mostrar productos en pantalla ────
function renderizarProductos(productos) {
    if (productos.length === 0) {
        listaProductos.innerHTML = '<div class="empty-state">📭 No hay productos registrados.</div>';
        return;
    }
    listaProductos.innerHTML = productos.map(p => `
        <div class="list-item">
            <div class="list-item__info">
                <strong>${escapeHTML(p.nombre)}</strong>
                <small>${escapeHTML(p.categoria || 'Sin categoría')} — Stock: ${p.stock} | $${Number(p.precio).toLocaleString('es-AR', {minimumFractionDigits: 2})}</small>
            </div>
            <div class="list-item__meta">
                <span style="font-size:0.8rem;color:var(--text-light);">#${p.id}</span>
                <button class="btn btn--outline btn--xs" onclick="window._editarProducto('${p.id}')">✏️</button>
                <button class="btn btn--danger btn--xs" onclick="window._eliminarProducto('${p.id}')">🗑️</button>
            </div>
        </div>
    `).join('');
}

// ─── Editar producto (carga el formulario) ────
window._editarProducto = function(id) {
    const producto = productosCache.find(p => p.id == id);
    if (!producto) return;
    prodId.value = producto.id;
    prodNombre.value = producto.nombre;
    prodDescripcion.value = producto.descripcion || '';
    prodPrecio.value = producto.precio;
    prodStock.value = producto.stock;
    prodCategoria.value = producto.categoria || '';
    modoEdicionProducto = true;
    tituloFormProducto.innerHTML = '✏️ Editar Producto';
    btnSubmitProducto.textContent = '📝 Actualizar Producto';
    btnCancelarProd.style.display = 'inline-flex';
    secciones.productos.scrollIntoView({ behavior: 'smooth' });
};

// ─── Eliminar producto (con verificación de órdenes activas) ────
window._eliminarProducto = async function(id) {
    try {
        const res = await axios.get(`${API_URL}/ordenes?productoId=${id}`);
        const ordenesActivas = res.data.filter(o => o.estado !== 'Entregado' && o.estado !== 'Cancelado');
        if (ordenesActivas.length > 0) {
            mostrarToast(`⚠️ No se puede eliminar: tiene ${ordenesActivas.length} órden(es) activa(s).`, 'error');
            return;
        }
    } catch (e) {
        console.warn('No se pudo verificar órdenes activas:', e);
    }
    if (!confirm('¿Estás seguro de eliminar este producto?')) return;
    try {
        await axios.delete(`${API_URL}/productos/${id}`);
        mostrarToast('✅ Producto eliminado', 'success');
        cargarProductos();
    } catch (error) {
        console.error('Error al eliminar producto:', error);
        mostrarToast('❌ Error al eliminar producto', 'error');
    }
};

// ─── Guardar producto (crear o actualizar) ────
window._guardarProducto = async function() {
    const datos = {
        nombre: prodNombre.value.trim(),
        descripcion: prodDescripcion.value.trim(),
        precio: parseFloat(prodPrecio.value),
        stock: parseInt(prodStock.value),
        categoria: prodCategoria.value,
    };
    try {
        if (modoEdicionProducto && prodId.value) {
            await axios.patch(`${API_URL}/productos/${prodId.value}`, datos);
            mostrarToast('✅ Producto actualizado', 'success');
        } else {
            await axios.post(`${API_URL}/productos`, datos);
            mostrarToast('✅ Producto creado', 'success');
        }
        resetearFormProducto();
        cargarProductos();
    } catch (error) {
        console.error('Error al guardar producto:', error);
        mostrarToast('❌ Error al guardar producto', 'error');
    }
};

window._cancelarProducto = function() {
    resetearFormProducto();
};

function resetearFormProducto() {
    prodId.value = '';
    prodNombre.value = '';
    prodDescripcion.value = '';
    prodPrecio.value = '';
    prodStock.value = '';
    prodCategoria.value = '';
    modoEdicionProducto = false;
    tituloFormProducto.innerHTML = '➕ Nuevo Producto';
    btnSubmitProducto.textContent = '💾 Guardar Producto';
    btnCancelarProd.style.display = 'none';
}