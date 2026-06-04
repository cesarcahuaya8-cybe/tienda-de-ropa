// =========================================================
// CONFIGURACIÓN DE LA NUBE (SUPABASE)
// Solo debes crear un proyecto gratuito en supabase.com y pegar tus llaves aquí
// =========================================================
const SUPABASE_URL = "TU_SUPABASE_URL_AQUI"; 
const SUPABASE_ANON_KEY = "TU_SUPABASE_KEY_ANON_AQUI";
let supabaseClient = null;

// Intentar inicializar cliente de la nube si las llaves existen
if (SUPABASE_URL !== "TU_SUPABASE_URL_AQUI" && SUPABASE_ANON_KEY !== "TU_SUPABASE_KEY_ANON_AQUI") {
    supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

// CONTROL DE FRASES DEL MAYORDOMO
const bocadilloMaitre = document.getElementById('bocadillo-maitre');
function lanzarMensajeMayordomo(texto) { bocadilloMaitre.innerText = texto; }

// VARIABLES DE ESTADO LOCAL
let totalAcumulado = 0;
let itemContador = 0;
let esAdministrador = false;
let imagenTemporalBase64 = null; 
const CONTRASEÑA_MAESTRA = "sastre2026";

// Colección inicial por defecto si el almacenamiento está vacío
const catalogoPorDefecto = {
    1: { id: 1, nombre: "Chaqueta Sastre Illimani Elegance", precio: 1400, stock: 3, desc: "Corte entallado de diseño imperial francés.", img: "ropa1.jpeg" },
    2: { id: 2, nombre: "Camisa Seda Imperial Sopocachi", precio: 450, stock: 5, desc: "Seda natural de alta densidad.", img: "ropa2.jpeg" },
    3: { id: 3, nombre: "Pantalón Corte Sastre Prado", precio: 600, stock: 2, desc: "Caída perfecta con pinzas clásicas francesas.", img: "ropa3.jpeg" },
    4: { id: 4, nombre: "Abrigo Alpaca Suprema Calacoto", precio: 2100, stock: 2, desc: "100% fibra selecta de alpaca pre-encogida.", img: "ropa4.jpeg" },
    5: { id: 5, nombre: "Tejido Fino de Alpaca e Hilos de París", precio: 850, stock: 4, desc: "Fusión textil andino-francesa de élite.", img: "ropa5.jpeg" },
    6: { id: 6, nombre: "Paño de Lana Premium de Gala", precio: 950, stock: 3, desc: "Lana peinada de alta torsión rígida.", img: "ropa6.jpeg" }
};

let baseDeDatosPrendas = {};

// Cargar catálogo inicialmente
async function inicializarCatalogo() {
    if (supabaseClient) {
        // MODO NUBE GLOBAL: Obtener datos directos de Supabase
        let { data: prendas, error } = await supabaseClient.from('prendas').select('*').order('id', { ascending: true });
        if (!error && prendas && prendas.length > 0) {
            prendas.forEach(p => { baseDeDatosPrendas[p.id] = p; });
            lanzarMensajeMayordomo("Catálogo sincronizado vía satélite en tiempo real. 🪐");
        } else {
            baseDeDatosPrendas = catalogoPorDefecto;
        }
    } else {
        // MODO LOCAL PERSISTENTE (Ideal para pruebas rápidas en GitHub Pages)
        const datosLocales = localStorage.getItem('maison_catalogo');
        if (datosLocales) {
            baseDeDatosPrendas = JSON.parse(datosLocales);
            lanzarMensajeMayordomo("Colección restaurada desde la memoria del dispositivo. 📱");
        } else {
            baseDeDatosPrendas = catalogoPorDefecto;
            guardarDatosLocalmente();
        }
    }
    renderizarCatalogoEnPantalla();
}

function guardarDatosLocalmente() {
    localStorage.setItem('maison_catalogo', JSON.stringify(baseDeDatosPrendas));
}

// RENDERIZADO DINÁMICO DE TARJETAS
function renderizarCatalogoEnPantalla() {
    const contenedor = document.getElementById('contenedor-catalogo-dinamico');
    contenedor.innerHTML = ""; // Limpiar cargador

    Object.keys(baseDeDatosPrendas).forEach(id => {
        const prenda = baseDeDatosPrendas[id];
        const displayStock = prenda.stock === 0 ? "Agotado" : `Quedan ${prenda.stock} piezas`;
        const claseStock = prenda.stock === 0 ? "stock-badge neon-text-soldout" : "stock-badge neon-text-orange";
        
        const card = document.createElement('div');
        card.className = "prenda-card-premium";
        card.id = `card-prenda-${prenda.id}`;
        card.setAttribute('onclick', `toggleExpandir(this, event)`);

        card.innerHTML = `
            <div class="contenedor-img-premium">
                <img src="${prenda.img}" alt="${prenda.nombre}" id="img-src-${prenda.id}">
                <span class="${claseStock}" id="stock-${prenda.id}">${displayStock}</span>
            </div>
            <div class="prenda-info-paris">
                <div class="prenda-meta">
                    <span class="prenda-name-paris" id="txt-nombre-${prenda.id}">${prenda.nombre}</span>
                    <span class="prenda-precio-paris"><span id="txt-precio-${prenda.id}">${prenda.precio}</span> Bs.</span>
                </div>
                <div class="acciones-contenedor">
                    <button class="btn-select-paris" id="btn-add-${prenda.id}" onclick="agregarAlCarritoPorId(${prenda.id}, event)" style="${esAdministrador ? 'display:none;' : ''}">
                        <i class="ri-scissors-line"></i>
                    </button>
                    <button class="btn-edit-admin" onclick="abrirEditorPrenda(${prenda.id}, event)" style="${esAdministrador ? 'display:inline-block;' : 'display:none;'}">
                        <i class="ri-edit-box-line"></i> Editar
                    </button>
                </div>
            </div>
            <div class="prenda-descripcion-oculta">
                <h3>Especificaciones del Atelier:</h3>
                <p id="txt-desc-${prenda.id}">${prenda.desc}</p>
            </div>
        `;
        contenedor.appendChild(card);
    });
}

// EXPANDIR TARJETA
function toggleExpandir(elementoTarjeta, evento) {
    if (evento.target.closest('button') || evento.target.closest('.modal-content-paris') || evento.target.closest('.contenedor-subida-galeria')) return;
    if (elementoTarjeta.classList.contains('expandida')) {
        elementoTarjeta.classList.remove('expandida');
    } else {
        document.querySelectorAll('.prenda-card-premium').forEach(card => card.classList.remove('expandida'));
        elementoTarjeta.classList.add('expandida');
    }
}

// LÓGICA DE CARRITO
function agregarAlCarritoPorId(idPrenda, evento) {
    if (evento) evento.stopPropagation();
    const prenda = baseDeDatosPrendas[idPrenda];

    if (prenda.stock <= 0) {
        lanzarMensajeMayordomo("Esa pieza exclusiva se encuentra agotada, Monsieur. 😔");
        return;
    }

    prenda.stock--;
    actualizarEtiquetaStockInterface(idPrenda);
    if (!supabaseClient) guardarDatosLocalmente();

    itemContador++;
    const lista = document.getElementById('lista');
    const idUnico = 'item-' + itemContador;

    const li = document.createElement('li');
    li.className = "carrito-item";
    li.id = idUnico;
    li.dataset.precio = prenda.precio;
    li.dataset.idPrenda = idPrenda;
    
    li.innerHTML = `
        <span><span style="color:#dfb86c; font-weight:bold; margin-right:5px;">1x</span>${prenda.nombre}</span>
        <button class="btn-eliminar-item" onclick="removerPrenda('${idUnico}', event)"><i class="ri-delete-bin-line"></i></button>
    `;
    lista.appendChild(li);
    totalAcumulado += prenda.precio;
    actualizarPantallaTotal();
}

function removerPrenda(idElemento, evento) {
    if (evento) evento.stopPropagation();
    const item = document.getElementById(idElemento);
    if (item) {
        const precioARestar = parseFloat(item.dataset.precio);
        const idPrendaAsociada = item.dataset.idPrenda;
        baseDeDatosPrendas[idPrendaAsociada].stock++;
        actualizarEtiquetaStockInterface(idPrendaAsociada);
        if (!supabaseClient) guardarDatosLocalmente();
        totalAcumulado -= precioARestar;
        item.remove();
        actualizarPantallaTotal();
    }
}

function actualizarEtiquetaStockInterface(idPrenda) {
    const badge = document.getElementById(`stock-${idPrenda}`);
    if(!badge) return;
    const cantidad = baseDeDatosPrendas[idPrenda].stock;
    if (cantidad === 0) {
        badge.innerText = "Agotado"; badge.className = "stock-badge neon-text-soldout";
    } else {
        badge.innerText = `Quedan ${cantidad} piezas`; badge.className = "stock-badge neon-text-orange";
    }
}

function actualizarPantallaTotal() { document.getElementById('monto-total').innerText = totalAcumulado + " Bs."; }

// PROCESAMIENTO MULTIMEDIA DE GALERÍA
function procesarVistaPreviaImagen(inputElemento) {
    const archivo = inputElemento.files[0];
    if (archivo) {
        const lector = new FileReader();
        lector.onload = function(eventoReader) {
            imagenTemporalBase64 = eventoReader.target.result;
            const preview = document.getElementById('preview-modal-img');
            preview.src = imagenTemporalBase64;
            preview.style.display = 'block';
        };
        lector.readAsDataURL(archivo);
    }
}

// PANEL DE CONTROL ACCESO ADM
function solicitarAccesoAdmin() {
    const intentoPassword = prompt("Por favor, ingrese la Clave Maestra del Atelier:");
    if (intentoPassword === CONTRASEÑA_MAESTRA) {
        esAdministrador = true;
        document.getElementById('barra-admin-status').style.display = 'flex';
        renderizarCatalogoEnPantalla();
    }
}

function salirModoAdmin() {
    esAdministrador = false;
    document.getElementById('barra-admin-status').style.display = 'none';
    renderizarCatalogoEnPantaclea();
}

function abrirEditorPrenda(idPrenda, evento) {
    if (evento) evento.stopPropagation();
    const prenda = baseDeDatosPrendas[idPrenda];
    
    document.getElementById('edit-prenda-id').value = idPrenda;
    document.getElementById('edit-prenda-nombre').value = prenda.nombre;
    document.getElementById('edit-prenda-precio').value = prenda.precio;
    document.getElementById('edit-prenda-stock').value = prenda.stock;
    document.getElementById('edit-prenda-desc').value = prenda.desc;
    
    document.getElementById('edit-prenda-file').value = "";
    imagenTemporalBase64 = null; 

    const preview = document.getElementById('preview-modal-img');
    preview.src = prenda.img;
    preview.style.display = 'block';

    document.getElementById('modal-editor-admin').style.display = 'flex';
}

function cerrarEditorPrenda() { document.getElementById('modal-editor-admin').style.display = 'none'; }

// ACCIÓN GUARDAR CAMBIOS (OJO: SOBREESCRITURA COMPLETA ANTI-COLAPSO)
async function guardarCambiosPrenda() {
    const id = document.getElementById('edit-prenda-id').value;
    const nuevoNombre = document.getElementById('edit-prenda-nombre').value;
    const nuevoPrecio = parseFloat(document.getElementById('edit-prenda-precio').value);
    const nuevoStock = parseInt(document.getElementById('edit-prenda-stock').value);
    const nuevaDesc = document.getElementById('edit-prenda-desc').value;

    const btn = document.getElementById('btn-guardar-cloud');
    btn.innerText = "Guardando...";

    // 1. Reemplazo de datos en el objeto local
    baseDeDatosPrendas[id].nombre = nuevoNombre;
    baseDeDatosPrendas[id].precio = nuevoPrecio;
    baseDeDatosPrendas[id].stock = nuevoStock;
    baseDeDatosPrendas[id].desc = nuevaDesc;

    if (imagenTemporalBase64) {
        // Borra la anterior inyectando la nueva (optimización de RAM)
        baseDeDatosPrendas[id].img = imagenTemporalBase64; 
    }

    // 2. Persistencia según el modo activo
    if (supabaseClient) {
        // Sincronización en la Nube
        const { error } = await supabaseClient
            .from('prendas')
            .update({ 
                nombre: nuevoNombre, 
                precio: nuevoPrecio, 
                stock: nuevoStock, 
                desc: nuevaDesc,
                img: baseDeDatosPrendas[id].img
            })
            .eq('id', id);
        
        if(error) alert("Error al subir a la nube: " + error.message);
    } else {
        // Almacenamiento local del navegador
        guardarDatosLocalmente();
    }

    btn.innerText = "Aplicar Cambios";
    renderizarCatalogoEnPantalla();
    cerrarEditorPrenda();
    lanzarMensajeMayordomo("¡Prenda redefinida y sincronizada con éxito, Maestro! 🧵");
}

function enviarPedido() {
    const nombre = document.getElementById('nombre-cliente').value;
    const direccion = document.getElementById('direccion-envio').value;
    if(!nombre || !direccion || totalAcumulado === 0) return alert("Verifique los campos de su orden.");
    
    // Generar link WhatsApp automatizado
    const textoMensaje = `Maison La Paz - Nueva Orden%0ACliente: ${nombre}%0ADirección: ${direccion}%0AMonto Total: ${totalAcumulado} Bs.`;
    window.open(`https://api.whatsapp.com/send?phone=591XXXXXXXX&text=${textoMensaje}`, '_blank');
}

// Iniciar aplicación al cargar pantalla
window.onload = inicializarCatalogo;