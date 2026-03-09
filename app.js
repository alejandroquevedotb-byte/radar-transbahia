/**
 * app.js - Lógica principal del Dashboard Radar H2
 * Conecta el Frontend con la API de Google Apps Script.
 */

// ==========================================
// CONFIGURACIÓN: ¡AQUÍ MÁS ADELANTE PEGAREMOS LA URL DE TU API!
// ==========================================
// Una vez que despliegues tu Google Apps Script como Aplicación Web,
// reemplaza el string vacío con la URL real (termina en /exec)
const APP_SCRIPT_API_URL = "https://script.google.com/macros/s/AKfycbz6B0Px72LnChNjqSaN1pUj5iceOqRHigefvArGbPhGraOtBAJwC4PsxJ9qZ3rfIopqkQ/exec"; 

// ==========================================
// INICIALIZACIÓN
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    // Si ya tenemos una URL configurada, procedemos a cargar el radar
    if (APP_SCRIPT_API_URL !== "") {
        cargarRadarGeneral();
    } else {
        mostrarErrorConfiguracion();
    }
});

// Permite buscar presionando la tecla "Enter" en el input
function handleEnter(event) {
    if (event.key === 'Enter') {
        buscarHistorial();
    }
}

// ==========================================
// FUNCIONES PRINCIPALES (RADAR GENERAL)
// ==========================================

async function cargarRadarGeneral() {
    if (!APP_SCRIPT_API_URL) {
        alert("Falta configurar la URL de la API de Google Apps Script.");
        return;
    }

    const radarContainer = document.getElementById('radar-container');
    const loadingElem = document.getElementById('radar-loading');
    const btnRefrescar = document.querySelector('.radar-section .btn-secondary');

    // UI de Carga
    radarContainer.classList.add('hidden');
    loadingElem.classList.remove('hidden');
    btnRefrescar.disabled = true;

    try {
        const respuesta = await fetch(APP_SCRIPT_API_URL);
        const data = await respuesta.json();
        
        if (data.status === "success") {
            renderizarRadar(data.datos);
            document.getElementById('ultima-sincronizacion').textContent = "Sincronizado: " + data.ultimaSincronizacion;
            document.getElementById('ultima-sincronizacion').style.color = "#4ade80"; // Verde OK
        } else {
            throw new Error(data.mensaje || "Error desconocido desde Apps Script");
        }

    } catch (error) {
        console.error("Error al cargar radar:", error);
        alert("Ocurrió un error al cargar el radar general. Verifica la consola.");
        document.getElementById('ultima-sincronizacion').textContent = "Error de conexión";
        document.getElementById('ultima-sincronizacion').style.color = "#ef4444"; // Rojo Error
    } finally {
        // UI Restaurar
        loadingElem.classList.add('hidden');
        radarContainer.classList.remove('hidden');
        btnRefrescar.disabled = false;
    }
}

function renderizarRadar(datosRadar) {
    const listaCampana = document.getElementById('lista-campana');
    const listaRuta = document.getElementById('lista-ruta');
    const countCampana = document.getElementById('count-campana');
    const countRuta = document.getElementById('count-ruta');

    listaCampana.innerHTML = "";
    listaRuta.innerHTML = "";
    
    let totalCampana = 0;
    let totalRuta = 0;

    datosRadar.forEach(semi => {
        // Ignorar filas sin movimiento reportado
        if (semi.ubicacion === "Sin movimientos") return;

        const card = document.createElement('div');
        card.className = "semi-card " + (semi.esCampana ? "campana-item" : "ruta-item");

        card.innerHTML = `
            <div class="semi-info">
                <span class="semi-id">#${semi.id}</span>
                <span class="semi-dest"><i class="ri-map-pin-line"></i> ${semi.ubicacion}</span>
            </div>
            <span class="semi-date">${semi.fecha}</span>
        `;

        // Click rápido para buscar historial de este semi
        card.style.cursor = "pointer";
        card.title = "Clic para ver historial";
        card.onclick = () => {
            document.getElementById('input-buscar-semi').value = semi.id;
            buscarHistorial();
        };

        if (semi.esCampana) {
            listaCampana.appendChild(card);
            totalCampana++;
        } else {
            listaRuta.appendChild(card);
            totalRuta++;
        }
    });

    // Actualizar contadores visuales
    countCampana.textContent = totalCampana;
    countRuta.textContent = totalRuta;

    // Mensajes si está vacío
    if(totalCampana === 0) listaCampana.innerHTML = "<p class='empty-state'>No hay semis cargando</p>";
    if(totalRuta === 0) listaRuta.innerHTML = "<p class='empty-state'>No hay semis en ruta/clientes</p>";
}


// ==========================================
// FUNCIONES DE BÚSQUEDA (HISTORIAL DE UN SEMI)
// ==========================================

async function buscarHistorial() {
    const inputId = document.getElementById('input-buscar-semi').value.trim();
    
    if (!inputId) {
        alert("Por favor ingrese el ID numérico de un semirremolque.");
        document.getElementById('input-buscar-semi').focus();
        return;
    }

    if (!APP_SCRIPT_API_URL) return; // Si no hay URL, ni intentar.

    const tableContainer = document.getElementById('historial-container');
    const loadingElem = document.getElementById('historial-loading');
    const tbody = document.getElementById('tbody-historial');

    // UI de carga
    tableContainer.classList.add('hidden');
    loadingElem.classList.remove('hidden');
    tbody.innerHTML = ""; 

    try {
        // Llamada a la API pasando el parámetro 'semi' en la URL (?semi=XYZ)
        const urlFetch = APP_SCRIPT_API_URL + "?semi=" + encodeURIComponent(inputId);
        const respuesta = await fetch(urlFetch);
        const data = await respuesta.json();
        
        if (data.status === "success") {
            renderizarHistorial(data.datos, inputId);
        } else {
            throw new Error(data.mensaje || "Error al buscar historial.");
        }

    } catch (error) {
        console.error("Error al buscar historial:", error);
        alert("Hubo un error al buscar el historial del semi " + inputId);
    } finally {
        loadingElem.classList.add('hidden');
        tableContainer.classList.remove('hidden');
    }
}

function renderizarHistorial(historialItems, idBuscado) {
    const tbody = document.getElementById('tbody-historial');
    tbody.innerHTML = "";

    if (!historialItems || historialItems.length === 0) {
        // Estado vacío
        tbody.innerHTML = `<tr><td colspan="4" class="empty-state">No se encontraron movimientos registrados para el semi #${idBuscado}.</td></tr>`;
        return;
    }

    // Llenar tabla
    historialItems.forEach(item => {
        const fila = document.createElement('tr');
        fila.innerHTML = `
            <td><strong>${item.fecha}</strong></td>
            <td><span style="color:var(--primary-color)">${item.movimiento}</span></td>
            <td><i class="ri-user-line"></i> ${item.chofer}</td>
            <td><i class="ri-truck-line"></i> ${item.tractor}</td>
        `;
        tbody.appendChild(fila);
    });
}

// ==========================================
// FUNCIÓN DE AYUDA INICIAL (MOCKUP/ERROR)
// ==========================================
function mostrarErrorConfiguracion() {
    console.warn("API de Apps Script no configurada.");
    document.getElementById('ultima-sincronizacion').textContent = "Esperando API Link...";
    document.getElementById('ultima-sincronizacion').style.color = "#f57f17"; // Naranja
    
    // Mostremos datos de ejemplo (Mock Data) para que el usuario aprecie el diseño
    const mockData = [
        { id: "1234", ubicacion: "Planta Campana", fecha: "Hoy 14:30", esCampana: true },
        { id: "5678", ubicacion: "Cliente Techarg", fecha: "Hoy 10:00", esCampana: false },
        { id: "9012", ubicacion: "Ruta 9 KM 100", fecha: "Ayer 18:00", esCampana: false },
        { id: "3456", ubicacion: "Planta Ensenada", fecha: "Hace 2H", esCampana: true } // Trataremos todo lo que sea planta como "en carga" o separaremos luego la logica.
    ];
    
    renderizarRadar(mockData);
}
