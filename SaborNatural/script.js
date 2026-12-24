let productos = [];
let carrito = [];

document.addEventListener('DOMContentLoaded', () => {
    cargarProductos();
    mostrarSeccion('facturar');
});

function mostrarSeccion(id) {
    document.querySelectorAll('.seccion').forEach(s => s.classList.remove('activa'));
    document.getElementById('sec-' + id).classList.add('activa');
    document.querySelectorAll('nav button').forEach(b => b.classList.remove('activo'));
    event?.target?.classList.add('activo');

    if (id === 'productos') cargarListaProductos();
    if (id === 'facturas') cargarFacturas();
}

async function cargarProductos() {
    const res = await fetch('api.php?accion=obtener_productos');
    const data = await res.json();
    productos = data.productos || [];
    renderProductos();
}

function renderProductos() {
    const grid = document.getElementById('grid-productos');
    grid.innerHTML = productos.map(p => `
        <div class="card-prod">
            <h4>${esc(p.nombre)}</h4>
            <div class="precio">RD$${Number(p.precio).toFixed(2)}</div>
            <button onclick="agregarAlCarrito(${p.id})">Agregar</button>
        </div>
    `).join('') || '<p>No hay productos. Agrega algunos en la sección Productos.</p>';
}

function agregarAlCarrito(id) {
    const prod = productos.find(p => p.id == id);
    if (!prod) return;
    const item = carrito.find(i => i.id == id);
    if (item) item.cantidad++;
    else carrito.push({ id: prod.id, nombre: prod.nombre, precio: prod.precio, cantidad: 1 });
    actualizarCarrito();
}

function actualizarCarrito() {
    const lista = document.getElementById('lista-carrito');
    lista.innerHTML = carrito.map((item, i) => `
        <li>
            <span>${esc(item.nombre)} x${item.cantidad}</span>
            <span>RD$${(item.precio * item.cantidad).toFixed(2)}</span>
            <button onclick="quitarDelCarrito(${i})" style="background:#c0392b;color:white;border:none;border-radius:4px;padding:2px 6px;cursor:pointer;">×</button>
        </li>
    `).join('');
    actualizarTotales();
}

function quitarDelCarrito(index) {
    carrito.splice(index, 1);
    actualizarCarrito();
}

function actualizarTotales() {
    const total = carrito.reduce((s, i) => s + i.precio * i.cantidad, 0);
    const pagado = parseFloat(document.getElementById('pagado').value) || 0;
    const adeuda = Math.max(0, total - pagado);
    document.getElementById('total').textContent = total.toFixed(2);
    document.getElementById('adeuda').textContent = adeuda.toFixed(2);
}

async function procesarFactura() {
    if (carrito.length === 0) { alert('Agrega productos al carrito'); return; }
    const cliente = document.getElementById('cliente').value.trim();
    if (!cliente) { alert('Escribe el nombre del cliente'); return; }

    const total = parseFloat(document.getElementById('total').textContent);
    const pagado = parseFloat(document.getElementById('pagado').value) || 0;
    const adeuda = Math.max(0, total - pagado);

    const res = await fetch('api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            accion: 'facturar',
            cliente,
            items: carrito,
            total,
            pagado,
            adeuda
        })
    });
    const data = await res.json();
    if (data.status === 'ok') {
        imprimirFactura(data.factura);
        carrito = [];
        document.getElementById('cliente').value = '';
        document.getElementById('pagado').value = '0';
        actualizarCarrito();
    } else {
        alert(data.mensaje || 'Error al facturar');
    }
}

function imprimirFactura(f) {
    const ventana = window.open('', '_blank', 'width=400,height=600');
    const itemsHTML = (f.items || []).map(i => `
        <tr>
            <td>${esc(i.nombre)}</td>
            <td style="text-align:center">${i.cantidad}</td>
            <td style="text-align:right">RD$${Number(i.precio).toFixed(2)}</td>
            <td style="text-align:right">RD$${(i.precio * i.cantidad).toFixed(2)}</td>
        </tr>
    `).join('');

    ventana.document.write(`
        <html>
        <head>
            <title>Factura ${f.id_factura}</title>
            <style>
                body { font-family: 'Courier New', monospace; width: 300px; margin: 0 auto; padding: 15px; }
                .logo { text-align: center; margin-bottom: 10px; }
                .logo img { height: 80px; }
                .center { text-align: center; }
                h2 { margin: 5px 0; color: #2d5016; }
                table { width: 100%; border-collapse: collapse; margin: 10px 0; }
                th, td { padding: 4px 2px; border-bottom: 1px dashed #ccc; font-size: 0.9em; }
                .total { font-weight: bold; font-size: 1.1em; }
                hr { border: none; border-top: 1px dashed #000; margin: 8px 0; }
            </style>
        </head>
        <body>
            <div class="logo">
                <img src="logo.jpg" alt="Sabor Natural">
                <h2>SABOR NATURAL</h2>
                <div>El sabor que necesitas</div>
            </div>
            <div class="center" style="font-size:0.85em;">
                Calle Jerusalén #58<br>
                Sector José Blanche<br>
                San Pedro de Macorís<br>
                Tel: 809-217-4900
            </div>
            <hr>
            <div class="center"><strong>FACTURA #${f.id_factura}</strong></div>
            <div>Fecha: ${f.fecha}</div>
            <div>Cliente: <strong>${esc(f.cliente)}</strong></div>
            <hr>
            <table>
                <tr><th>Producto</th><th>Cant</th><th>Precio</th><th>Total</th></tr>
                ${itemsHTML}
            </table>
            <hr>
            <div class="total">TOTAL: RD$${Number(f.total).toFixed(2)}</div>
            <div>PAGADO: RD$${Number(f.pagado).toFixed(2)}</div>
            <div class="total" style="color:#c0392b;">ADEUDA: RD$${Number(f.adeuda).toFixed(2)}</div>
            <hr>
            <div class="center" style="font-size:0.85em; margin-top:15px;">
                ¡Gracias por su preferencia!<br>
                Helados • Comida • Sazonadores • Jugos
            </div>
            <script>window.onload = () => window.print();</script>
        </body>
        </html>
    `);
    ventana.document.close();
}

async function guardarProducto(e) {
    e.preventDefault();
    const nombre = document.getElementById('prod-nombre').value.trim();
    const precio = parseFloat(document.getElementById('prod-precio').value);
    const res = await fetch('api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accion: 'agregar_producto', nombre, precio })
    });
    const data = await res.json();
    alert(data.mensaje);
    if (data.status === 'ok') {
        document.getElementById('form-producto').reset();
        cargarProductos();
        cargarListaProductos();
    }
}

async function cargarListaProductos() {
    const res = await fetch('api.php?accion=obtener_productos');
    const data = await res.json();
    const cont = document.getElementById('lista-productos-admin');
    cont.innerHTML = (data.productos || []).map(p => `
        <div class="factura-item">
            <strong>${esc(p.nombre)}</strong> — RD$${Number(p.precio).toFixed(2)}
            <button onclick="eliminarProducto(${p.id})" style="float:right;background:#c0392b;color:white;border:none;padding:4px 8px;border-radius:4px;cursor:pointer;">Eliminar</button>
        </div>
    `).join('') || '<p>No hay productos.</p>';
}

async function eliminarProducto(id) {
    if (!confirm('¿Eliminar este producto?')) return;
    await fetch('api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accion: 'eliminar_producto', id })
    });
    cargarProductos();
    cargarListaProductos();
}

async function cargarFacturas() {
    const res = await fetch('api.php?accion=obtener_facturas');
    const data = await res.json();
    const cont = document.getElementById('lista-facturas');
    const facturas = data.facturas || [];
    let totalAdeuda = 0;
    cont.innerHTML = facturas.map(f => {
        totalAdeuda += parseFloat(f.adeuda) || 0;
        return `
            <div class="factura-item">
                <strong>#${f.id_factura}</strong> — ${f.fecha}<br>
                Cliente: ${esc(f.cliente)}<br>
                Total: RD$${Number(f.total).toFixed(2)} |
                Pagado: <span class="pagado">RD$${Number(f.pagado).toFixed(2)}</span> |
                <span class="adeuda">Adeuda: RD$${Number(f.adeuda).toFixed(2)}</span>
                <button onclick='imprimirFactura(${JSON.stringify(f)})' style="margin-left:10px;padding:4px 10px;border-radius:4px;cursor:pointer;">Imprimir</button>
            </div>
        `;
    }).join('') || '<p>No hay facturas.</p>';
    if (facturas.length) {
        cont.innerHTML += `<p style="margin-top:1rem;font-size:1.1rem;"><strong>Total pendiente de todos los clientes: RD$${totalAdeuda.toFixed(2)}</strong></p>`;
    }
}

function esc(texto) {
    return String(texto ?? '').replace(/[&<>"']/g, c => ({
        '&': '&', '<': '<', '>': '>', '"': '"', "'": '&#39;'
    }[c]));
}
