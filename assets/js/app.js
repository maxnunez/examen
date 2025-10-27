// === INDEXEDDB ===
let db;
const request = indexedDB.open('ElectronixDB', 2);

request.onerror = () => console.error('Error al abrir IndexedDB');
request.onsuccess = () => {
    db = request.result;
    cargarCategorias();
    mostrarProductos();
    mostrarTarjetasHorizontales();
    mostrarTarjetasVerticales();
};

request.onupgradeneeded = (e) => {
    db = e.target.result;
    if (!db.objectStoreNames.contains('categorias')) {
        db.createObjectStore('categorias', { keyPath: 'id', autoIncrement: true });
    }
    if (!db.objectStoreNames.contains('productos')) {
        const store = db.createObjectStore('productos', { keyPath: 'id', autoIncrement: true });
        store.createIndex('categoriaId', 'categoriaId', { unique: false });
    }
};

// === ELEMENTOS DOM ===
const formCategoria = document.getElementById('form-categoria');
const formProducto = document.getElementById('form-producto');
const selectCategoria = document.getElementById('categoriaProducto');
const tablaProductos = document.getElementById('tabla-productos');

// === CATEGORÍAS ===
formCategoria.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('idCategoria').value;
    const nombre = document.getElementById('nombreCategoria').value.trim();
    const descripcion = document.getElementById('descriptionCAtegoria').value.trim();

    if (!nombre) return alert('Nombre es obligatorio');

    const categoria = { nombre, descripcion };

    if (id) {
        categoria.id = parseInt(id);
        actualizarCategoria(categoria);
    } else {
        agregarCategoria(categoria);
    }
});

function agregarCategoria(categoria) {
    const tx = db.transaction('categorias', 'readwrite');
    tx.objectStore('categorias').add(categoria);
    tx.oncomplete = () => {
        formCategoria.reset();
        cargarCategorias();
    };
}

function actualizarCategoria(categoria) {
    const tx = db.transaction('categorias', 'readwrite');
    tx.objectStore('categorias').put(categoria);
    tx.oncomplete = () => {
        formCategoria.reset();
        document.getElementById('idCategoria').value = '';
        cargarCategorias();
    };
}

function borrarCategoria() {
    const id = document.getElementById('idCategoria').value;
    if (!id || !confirm('¿Borrar esta categoría?')) return;

    const tx = db.transaction(['categorias', 'productos'], 'readwrite');
    tx.objectStore('categorias').delete(parseInt(id));
    tx.objectStore('productos').index('categoriaId').openCursor(IDBKeyRange.only(parseInt(id))).onsuccess = (e) => {
        const cursor = e.target.result;
        if (cursor) {
            cursor.delete();
            cursor.continue();
        }
    };
    tx.oncomplete = () => {
        formCategoria.reset();
        cargarCategorias();
        mostrarProductos();
        mostrarTarjetasHorizontales();
        mostrarTarjetasVerticales();
    };
}

function cargarCategorias() {
    const tx = db.transaction('categorias', 'readonly');
    const store = tx.objectStore('categorias');
    const request = store.getAll();

    request.onsuccess = () => {
        selectCategoria.innerHTML = '<option value="" disabled selected>Selecciona una categoría</option>';
        request.result.forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat.id;
            opt.textContent = cat.nombre;
            selectCategoria.appendChild(opt);
        });
    };
}

document.getElementById('btn-actualizar-categoria').onclick = () => {
    const id = document.getElementById('idCategoria').value;
    if (!id) return alert('Selecciona una categoría para actualizar');
    // Lógica para cargar datos en formulario (opcional)
};

document.getElementById('btn-borrar-categoria').onclick = borrarCategoria;

// === PRODUCTOS ===
formProducto.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('idProducto').value;
    const nombre = document.getElementById('nombreProducto').value.trim();
    const imagen = document.getElementById('imgProducto').value.trim();
    const precio = parseFloat(document.getElementById('presioProducto').value);
    const categoriaId = parseInt(document.getElementById('categoriaProducto').value);

    if (!nombre || isNaN(precio) || !categoriaId) return alert('Completa todos los campos');

    const producto = { nombre, imagen, precio, categoriaId };

    if (id) {
        producto.id = parseInt(id);
        actualizarProducto(producto);
    } else {
        agregarProducto(producto);
    }
});

function agregarProducto(producto) {
    const tx = db.transaction('productos', 'readwrite');
    tx.objectStore('productos').add(producto);
    tx.oncomplete = () => {
        formProducto.reset();
        mostrarProductos();
        mostrarTarjetasHorizontales();
        mostrarTarjetasVerticales();
    };
}

function actualizarProducto(producto) {
    const tx = db.transaction('productos', 'readwrite');
    tx.objectStore('productos').put(producto);
    tx.oncomplete = () => {
        formProducto.reset();
        document.getElementById('idProducto').value = '';
        mostrarProductos();
        mostrarTarjetasHorizontales();
        mostrarTarjetasVerticales();
    };
}

function borrarProducto(id) {
    if (!confirm('¿Borrar este producto?')) return;
    const tx = db.transaction('productos', 'readwrite');
    tx.objectStore('productos').delete(id);
    tx.oncomplete = () => {
        formProducto.reset();
        document.getElementById('idProducto').value = '';
        mostrarProductos();
        mostrarTarjetasHorizontales();
        mostrarTarjetasVerticales();
    };
}

function editarProducto(id) {
    const tx = db.transaction('productos', 'readonly');
    tx.objectStore('productos').get(id).onsuccess = (e) => {
        const p = e.target.result;
        document.getElementById('idProducto').value = p.id;
        document.getElementById('nombreProducto').value = p.nombre;
        document.getElementById('imgProducto').value = p.imagen;
        document.getElementById('presioProducto').value = p.precio;
        document.getElementById('categoriaProducto').value = p.categoriaId;
    };
}

document.getElementById('btn-actualizar-producto').onclick = () => {
    const id = document.getElementById('idProducto').value;
    if (!id) return alert('Selecciona un producto para actualizar');
};

document.getElementById('btn-borrar-producto').onclick = () => {
    const id = document.getElementById('idProducto').value;
    if (!id) return alert('Selecciona un producto para borrar');
    borrarProducto(parseInt(id));
};

// === MOSTRAR PRODUCTOS ===

async function mostrarProductos() {
    const tx = db.transaction(['productos', 'categorias'], 'readonly');
    const storeProductos = tx.objectStore('productos');
    const storeCategorias = tx.objectStore('categorias');

    // Usamos promesas para esperar correctamente
    const productosPromise = new Promise((resolve, reject) => {
        const req = storeProductos.getAll();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });

    const categoriasPromise = new Promise((resolve, reject) => {
        const req = storeCategorias.getAll();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });

    try {
        const [productosData, categoriasData] = await Promise.all([productosPromise, categoriasPromise]);

        const categoriasMap = Object.fromEntries(categoriasData.map(c => [c.id, c.nombre]));

        tablaProductos.innerHTML = '';
        if (productosData.length === 0) {
            const tr = document.createElement('tr');
            tr.innerHTML = `<td colspan="4" style="text-align:center; color:#6c757d; padding:1.5rem;">No hay productos</td>`;
            tablaProductos.appendChild(tr);
            return;
        }

        productosData.forEach(p => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
        <td>${p.nombre}</td>
        <td>$${p.precio.toFixed(2)}</td>
        <td>${categoriasMap[p.categoriaId] || 'Sin categoría'}</td>
        <td>
          <button class="btn btn-edit" onclick="editarProducto(${p.id})">Editar</button>
          <button class="btn btn-delete" onclick="borrarProducto(${p.id})">Borrar</button>
        </td>
      `;
            tablaProductos.appendChild(tr);
        });
    } catch (error) {
        console.error('Error al cargar productos:', error);
    }
}

// === MOSTRAR TARJETAS HORIZONTALES ===
async function mostrarTarjetasHorizontales() {
    const grid = document.getElementById('horizontal-grid');
    const tx = db.transaction(['productos', 'categorias'], 'readonly');
    const storeProductos = tx.objectStore('productos');
    const storeCategorias = tx.objectStore('categorias');

    const productos = await new Promise(r => storeProductos.getAll().onsuccess = e => r(e.target.result));
    const categorias = await new Promise(r => storeCategorias.getAll().onsuccess = e => r(e.target.result));
    const catMap = Object.fromEntries(categorias.map(c => [c.id, c.nombre]));

    grid.innerHTML = '';

    if (productos.length === 0) {
        grid.innerHTML = `<p style="text-align:center; color:#6c757d; padding:1.5rem;">No hay productos destacados</p>`;
        return;
    }

    // Mostrar solo los primeros 3 como ejemplo (puedes filtrar como quieras)
    productos.slice(0, 3).forEach(p => {
        const card = document.createElement('div');
        card.className = 'product-card-horizontal';
        const imgSrc = p.imagen?.trim() || 'https://via.placeholder.com/80';
        card.innerHTML = `
      <div class="product-image-horizontal">
        <img src="${imgSrc}" alt="${p.nombre}" onerror="this.src='https://via.placeholder.com/80?text=Img'">
      </div>
      <div class="product-info-horizontal">
        <h3 class="product-title-horizontal">${p.nombre}</h3>
        <p class="product-body-horizontal">Lorem ipsum dolor sit amet, consectetur adipisicing elit. Adipisci aspernatur autem, blanditiis delectus, dignissimos esse est facere illo libero mollitia nam numquam omnis pariatur placeat quas sit unde velit voluptas.</p>
        <button class="btn-horizontal" onclick="editarProducto(${p.id})">Ver Detalle</button>
      </div>
    `;
        grid.appendChild(card);
    });
}

// === MOSTRAR TARJETAS VERTICALES ===
async function mostrarTarjetasVerticales() {
    const grid = document.getElementById('vertical-grid');
    const tx = db.transaction(['productos', 'categorias'], 'readonly');
    const storeProductos = tx.objectStore('productos');
    const storeCategorias = tx.objectStore('categorias');

    const productos = await new Promise(r => storeProductos.getAll().onsuccess = e => r(e.target.result));
    const categorias = await new Promise(r => storeCategorias.getAll().onsuccess = e => r(e.target.result));
    const catMap = Object.fromEntries(categorias.map(c => [c.id, c.nombre]));

    grid.innerHTML = '';

    if (productos.length === 0) {
        grid.innerHTML = `<p style="grid-column:1/-1; text-align:center; color:#6c757d; padding:2rem;">No hay productos</p>`;
        return;
    }

    productos.forEach(p => {
        const card = document.createElement('div');
        card.className = 'product-card';
        const imgSrc = p.imagen?.trim() || '';
        card.innerHTML = `
      <div class="product-image">
        ${imgSrc ? `<img src="${imgSrc}" alt="${p.nombre}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex'">` : ''}
        ${imgSrc ? '' : `<div class="product-image-placeholder"><svg viewBox="0 0 24 24" width="32" height="32" fill="#adb5bd"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17l-4-4 1.41-1.41L9 14.17l7.59-7.59L18 8l-9 9z"/></svg></div>`}
      </div>
      <div class="product-info">
        <h3 class="product-title">${p.nombre}</h3>
        <p class="product-description">Lorem ipsum dolor sit amet, consectetur adipisicing elit. Adipisci aspernatur autem, blanditiis delectus, dignissimos esse est facere illo libero mollitia nam numquam omnis pariatur placeat quas sit unde velit voluptas.</p>
        <div class="product-price">$${p.precio.toFixed(2)}</div>
        <div class="product-actions">
          <button class="btn btn-delete" onclick="borrarProducto(${p.id})">Borrar</button>
        </div>
      </div>
    `;
        grid.appendChild(card);
    });
}

// Inicializar
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        cargarCategorias();
        mostrarProductos();
        mostrarTarjetasHorizontales();
        mostrarTarjetasVerticales();
    }, 300);
});