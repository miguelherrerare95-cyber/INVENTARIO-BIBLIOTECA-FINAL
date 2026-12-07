// 1. Cliente Supabase
const SUPABASE_URL = 'https://njtrwdiyhbvxqjljylcf.supabase.co';
const SUPABASE_KEY = 'sb_publishable_6jEFzQGtVJdgNYD0AGMRDw_GFA3aolD';
const supabaseClient = window.supabase
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
    : null;

window.supabaseClient = supabaseClient;

// Guardián de sesión con Supabase Auth
async function requerirSesionSupabase() {
    if (!supabaseClient) {
        window.location.href = 'index.html';
        return null;
    }

    try {
        const { data, error } = await supabaseClient.auth.getSession();
        if (error || !data || !data.session) {
            localStorage.removeItem('isLoggedIn');
            localStorage.removeItem('bibliotecaAuthSession');
            window.location.href = 'index.html';
            return null;
        }
        return data.session;
    } catch (err) {
        window.location.href = 'index.html';
        return null;
    }
}

requerirSesionSupabase();

// Base de datos inicial de respaldo (si se requiere seed o fallback)
const initialBooks = [
    { id: 1, title: "Cien años de soledad", author: "Gabriel García Márquez", serial: "978-0307474728", category: "Novela" },
    { id: 2, title: "Don Quijote de la Mancha", author: "Miguel de Cervantes", serial: "978-8424937485", category: "Clásico" },
    { id: 3, title: "El código Da Vinci", author: "Dan Brown", serial: "978-0307474278", category: "Suspense" },
    { id: 4, title: "1984", author: "George Orwell", serial: "978-0451524935", category: "Distopía" },
    { id: 5, title: "El Principito", author: "Antoine de Saint-Exupéry", serial: "978-0156012195", category: "Infantil" },
    { id: 6, title: "Breve historia del tiempo", author: "Stephen Hawking", serial: "978-0230232456", category: "Ciencia" },
    { id: 7, title: "Introducción a los Algoritmos", author: "Thomas H. Cormen", serial: "978-0262033848", category: "Informática" },
    { id: 8, title: "Clean Code", author: "Robert C. Martin", serial: "978-0132350884", category: "Informática" },
    { id: 9, title: "Redes de Computadoras", author: "Andrew S. Tanenbaum", serial: "978-0132126953", category: "Redes" },
    { id: 10, title: "El arte de la guerra", author: "Sun Tzu", serial: "978-0156012196", category: "Estrategia" },
    { id: 11, title: "Sapiens: De animales a dioses", author: "Yuval Noah Harari", serial: "978-0062316097", category: "Historia" },
    { id: 12, title: "Sistemas Operativos Modernos", author: "Andrew S. Tanenbaum", serial: "978-0136006633", category: "Informática" },
    { id: 13, title: "El hobbit", author: "J.R.R. Tolkien", serial: "978-0345339683", category: "Fantasía" },
    { id: 14, title: "Fahrenheit 451", author: "Ray Bradbury", serial: "978-1451673319", category: "Distopía" },
    { id: 15, title: "Crimen y castigo", author: "Fiódor Dostoyevski", serial: "978-0140449136", category: "Clásico" },
    { id: 16, title: "El psicoanalista", author: "John Katzenbach", serial: "978-0345472069", category: "Thriller" },
    { id: 17, title: "Fundamentos de Bases de Datos", author: "Abraham Silberschatz", serial: "978-0073523323", category: "Informática" },
    { id: 18, title: "La comunidad del anillo", author: "J.R.R. Tolkien", serial: "978-0345339706", category: "Fantasía" },
    { id: 19, title: "Ingeniería de Software", author: "Ian Sommerville", serial: "978-0133943030", category: "Informática" },
    { id: 20, title: "Design Patterns", author: "Erich Gamma", serial: "978-0201633610", category: "Informática" }
];

if (!localStorage.getItem('books')) {
    localStorage.setItem('books', JSON.stringify(initialBooks));
}

let books = JSON.parse(localStorage.getItem('books')) || [];

// Regla automática: vaciar papelera cada 3 meses (90 días)
const THREE_MONTHS_MS = 90 * 24 * 60 * 60 * 1000;

function verificarLimpiezaAutomaticaPapelera() {
    const ahora = Date.now();
    const ultimaLimpieza = parseInt(localStorage.getItem("lastTrashCleanTime") || "0", 10);

    if (!ultimaLimpieza) {
        localStorage.setItem("lastTrashCleanTime", String(ahora));
        return;
    }

    if (ahora - ultimaLimpieza >= THREE_MONTHS_MS) {
        localStorage.removeItem("librosPapelera");
        localStorage.setItem("lastTrashCleanTime", String(ahora));
    }
}

verificarLimpiezaAutomaticaPapelera();

// Configuración de paginación (10 libros por página)
const ITEMS_PER_PAGE = 10;
let currentPage = 1;
let currentFilteredData = null;

// Categorías base + categorías adicionales útiles
const defaultCategories = [
    "Novela",
    "Clásico",
    "Suspense",
    "Distopía",
    "Infantil",
    "Ciencia",
    "Informática",
    "Redes",
    "Estrategia",
    "Historia",
    "Fantasía",
    "Thriller",
    "Programación",
    "Bases de Datos",
    "Ingeniería de Software",
    "Matemática",
    "Literatura"
];

// Elementos del DOM
const booksBody = document.getElementById('books-body');
const searchInput = document.getElementById('search-input');
const logoutBtn = document.getElementById('logout-btn');
const paginationWrapper = document.getElementById('pagination-wrapper');

// Elementos del Modal de Libro (Crear / Editar)
const modal = document.getElementById('book-modal');
const btnAddBook = document.getElementById('btn-add-book');
const closeModal = document.querySelector('#book-modal .close-modal');
const bookForm = document.getElementById('book-form');
const modalTitle = document.getElementById('modal-title');

// Elementos del Modal de Eliminación
const deleteModal = document.getElementById('delete-modal');
const closeDeleteModalBtn = document.getElementById('close-delete-modal');
const cancelDeleteBtn = document.getElementById('cancel-delete-btn');
const confirmDeleteBtn = document.getElementById('confirm-delete-btn');
const deleteBookQuestion = document.getElementById('delete-book-question');
const deleteReasonInput = document.getElementById('delete-reason-input');

// Elementos del Modal de Detalles
const infoModal = document.getElementById('info-modal');
const closeInfoModalBtn = document.getElementById('close-info-modal');
const closeInfoBtn = document.getElementById('close-info-btn');
const infoBookDetails = document.getElementById('info-book-details');

let pendingDeleteId = null;
let pendingDeleteTitle = "";

function normalizarAnio(rawYear) {
    if (!rawYear) return null;
    const limpio = String(rawYear).trim();
    if (!limpio) return null;
    const numero = parseInt(limpio, 10);
    return Number.isNaN(numero) ? limpio : numero;
}

// Poblar desplegable de categorías automáticamente
function populateCategorySelect(selectedCategory = "") {
    const categorySelect = document.getElementById('book-category');
    if (!categorySelect || categorySelect.tagName !== 'SELECT') return;

    const existingCategories = books
        .map(b => (b.category || "").trim())
        .filter(Boolean);

    if (selectedCategory && selectedCategory.trim()) {
        existingCategories.push(selectedCategory.trim());
    }

    const categories = Array.from(new Set([...defaultCategories, ...existingCategories]));

    categorySelect.innerHTML = `<option value="">Selecciona una categoría...</option>`;
    categories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        if (selectedCategory && cat.toLowerCase() === selectedCategory.trim().toLowerCase()) {
            option.selected = true;
        }
        categorySelect.appendChild(option);
    });
}

// Cambiar de página
window.goToPage = function(page) {
    currentPage = page;
    renderDashboard(currentFilteredData !== null ? currentFilteredData : books);
};

// Renderizar controles de paginación
function renderPagination(totalItems, startIndex, endIndex) {
    if (!paginationWrapper) return;

    const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));

    if (totalItems === 0) {
        paginationWrapper.innerHTML = `<span>No hay libros para mostrar</span>`;
        return;
    }

    let pageButtons = '';
    for (let i = 1; i <= totalPages; i++) {
        pageButtons += `
            <button type="button" class="btn-page ${i === currentPage ? 'active' : ''}" onclick="goToPage(${i})">${i}</button>
        `;
    }

    paginationWrapper.innerHTML = `
        <span>Mostrando ${startIndex + 1}–${endIndex} de ${totalItems} libros (Página ${currentPage} de ${totalPages})</span>
        <div class="pagination-controls">
            <button type="button" class="btn-page" onclick="goToPage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}>Anterior</button>
            ${pageButtons}
            <button type="button" class="btn-page" onclick="goToPage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}>Siguiente</button>
        </div>
    `;
}

// Actualizar reporte de categorías automáticamente
function actualizarReporteCategorias() {
    const lista = document.getElementById("category-report-list");
    if (!lista) return;

    const conteo = {};
    books.forEach(book => {
        const categoria = (book.category || "").trim();
        if (categoria) {
            conteo[categoria] = (conteo[categoria] || 0) + 1;
        }
    });

    lista.innerHTML = "";
    const categorias = Object.keys(conteo);

    if (categorias.length === 0) {
        lista.innerHTML = "<li>No hay categorías registradas.</li>";
        return;
    }

    categorias.forEach(categoria => {
        const item = document.createElement("li");
        item.innerHTML = `<strong>${categoria}:</strong> ${conteo[categoria]} libros`;
        lista.appendChild(item);
    });
}

// Renderizar Tabla e Indicador
function renderDashboard(dataToRender = books) {
    currentFilteredData = dataToRender === books ? null : dataToRender;
    booksBody.innerHTML = '';
    let total = dataToRender.length;

    const totalPages = Math.max(1, Math.ceil(total / ITEMS_PER_PAGE));
    if (currentPage > totalPages) {
        currentPage = 1;
    }

    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, total);
    const paginatedBooks = dataToRender.slice(startIndex, endIndex);

    paginatedBooks.forEach(book => {
        const tr = document.createElement('tr');
        
        tr.innerHTML = `
            <td><strong>${book.title}</strong></td>
            <td>${book.author}</td>
            <td><code>${book.serial}</code></td>
            <td>${book.category}</td>
            <td>${book.year || 'N/D'}</td>
            <td class="actions-cell">
                <i class="fa-solid fa-pen-to-square" onclick="openEditModal(${book.id})" title="Editar"></i>
                <i class="fa-solid fa-trash-can" onclick="deleteBook(${book.id})" title="Eliminar"></i>
                <i class="fa-solid fa-circle-info" onclick="showInfo(${book.id})" title="Ver detalles"></i>
            </td>
        `;
        booksBody.appendChild(tr);
    });

    renderPagination(total, startIndex, endIndex);

    if (dataToRender === books) {
        document.getElementById('total-books').textContent = total;
        actualizarReporteCategorias();
    }
}

// Guardar caché en LocalStorage y refrescar vista
function saveToLocalStorage() {
    localStorage.setItem('books', JSON.stringify(books));
    renderDashboard();
}

// Cargar libros desde Supabase
async function cargarLibrosDesdeSupabase() {
    if (!supabaseClient) return;

    const { data, error } = await supabaseClient
        .from('books')
        .select('*')
        .order('id', { ascending: false });

    if (error) {
        console.error('Error al cargar libros desde Supabase:', error.message);
        return;
    }

    if (Array.isArray(data)) {
        books = data;
        localStorage.setItem('books', JSON.stringify(books));
        renderDashboard();
    }
}

// Lógica de Búsqueda
searchInput.addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase().trim();
    currentPage = 1;
    const filtered = books.filter(book => 
        book.title.toLowerCase().includes(term) ||
        book.author.toLowerCase().includes(term) ||
        book.serial.toLowerCase().includes(term) ||
        book.category.toLowerCase().includes(term)
    );
    renderDashboard(filtered);
});

// Modales: Abrir para Crear
btnAddBook.addEventListener('click', () => {
    modalTitle.textContent = "Agregar Nuevo Libro";
    bookForm.reset();
    document.getElementById('book-id').value = '';
    populateCategorySelect();
    modal.style.display = 'flex';
});

// Cerrar Modal de Libro
if (closeModal) {
    closeModal.addEventListener('click', () => modal.style.display = 'none');
}
window.addEventListener('click', (e) => {
    if (e.target === modal) modal.style.display = 'none';
});

// CRUD: Guardar (Nuevo o Editado)
bookForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('book-id').value;
    const title = document.getElementById('book-title').value.trim();
    const author = document.getElementById('book-author').value.trim();
    const serial = document.getElementById('book-serial').value.trim();
    const category = document.getElementById('book-category').value.trim();
    const year = normalizarAnio(document.getElementById('book-year').value);

    if (id) {
        const numericId = parseInt(id, 10);
        if (supabaseClient) {
            const { error } = await supabaseClient
                .from('books')
                .update({ title, author, serial, category, year })
                .eq('id', numericId);

            if (error) {
                console.error('Error al actualizar en Supabase:', error.message);
            }
        }
        const index = books.findIndex(b => b.id == id);
        if (index !== -1) {
            books[index] = { ...books[index], id: numericId, title, author, serial, category, year };
        }
    } else {
        if (supabaseClient) {
            const { data, error } = await supabaseClient
                .from('books')
                .insert([{ title, author, serial, category, year }])
                .select()
                .single();

            if (!error && data) {
                books.unshift(data);
                currentPage = 1;
                saveToLocalStorage();
                modal.style.display = 'none';
                return;
            }
            if (error) {
                console.error('Error al insertar en Supabase:', error.message);
            }
        }

        const newId = books.length > 0 ? Math.max(...books.map(b => b.id)) + 1 : 1;
        books.unshift({ id: newId, title, author, serial, category, year });
        currentPage = 1;
    }

    saveToLocalStorage();
    modal.style.display = 'none';
});

// CRUD: Abrir para Editar
window.openEditModal = function(id) {
    const book = books.find(b => b.id === id);
    if (!book) return;

    modalTitle.textContent = "Editar Libro";
    document.getElementById('book-id').value = book.id;
    document.getElementById('book-title').value = book.title;
    document.getElementById('book-year').value = book.year || '';
    document.getElementById('book-author').value = book.author;
    document.getElementById('book-serial').value = book.serial;
    populateCategorySelect(book.category);

    modal.style.display = 'flex';
};

// Funciones de Tarjeta Modal para Motivo de Eliminación
function closeDeleteModal() {
    if (deleteModal) deleteModal.style.display = 'none';
    pendingDeleteId = null;
    pendingDeleteTitle = "";
    if (deleteReasonInput) deleteReasonInput.value = '';
    document.querySelectorAll('.reason-chip').forEach(c => c.classList.remove('active'));
}

function openDeleteModal(id, tituloLibro) {
    pendingDeleteId = id;
    pendingDeleteTitle = tituloLibro || "Libro sin título";

    document.querySelectorAll('.reason-chip').forEach(c => c.classList.remove('active'));
    if (deleteBookQuestion) {
        deleteBookQuestion.innerHTML = `¿Por qué se va a eliminar el libro <strong>"${pendingDeleteTitle}"</strong>?<br><span>(Ej: Deteriorado, Extraviado, Actualización)</span>`;
    }
    if (deleteReasonInput) {
        deleteReasonInput.value = '';
    }
    if (deleteModal) {
        deleteModal.style.display = 'flex';
        if (deleteReasonInput) deleteReasonInput.focus();
    }
}

document.querySelectorAll('.reason-chip').forEach(chip => {
    chip.addEventListener('click', () => {
        document.querySelectorAll('.reason-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        if (deleteReasonInput) {
            deleteReasonInput.value = chip.getAttribute('data-reason') || '';
            deleteReasonInput.focus();
        }
    });
});

if (closeDeleteModalBtn) closeDeleteModalBtn.addEventListener('click', closeDeleteModal);
if (cancelDeleteBtn) cancelDeleteBtn.addEventListener('click', closeDeleteModal);
window.addEventListener('click', (e) => {
    if (e.target === deleteModal) closeDeleteModal();
});

if (confirmDeleteBtn) {
    confirmDeleteBtn.addEventListener('click', async () => {
        if (pendingDeleteId === null) return;

        verificarLimpiezaAutomaticaPapelera();

        const rawReason = deleteReasonInput ? deleteReasonInput.value.trim() : "";
        const motivoFinal = rawReason !== "" ? rawReason : "Sin motivo especificado";
        const fechaHoy = new Date().toLocaleDateString();

        if (supabaseClient) {
            const { error: trashError } = await supabaseClient
                .from('trash_books')
                .insert([{ titulo: pendingDeleteTitle, motivo: motivoFinal, fecha: fechaHoy }]);

            if (trashError) {
                console.error('Error al guardar en papelera Supabase:', trashError.message);
            }

            const { error: delError } = await supabaseClient
                .from('books')
                .delete()
                .eq('id', pendingDeleteId);

            if (delError) {
                console.error('Error al eliminar libro en Supabase:', delError.message);
            }
        }

        let papelera = JSON.parse(localStorage.getItem("librosPapelera")) || [];
        papelera.push({
            titulo: pendingDeleteTitle,
            motivo: motivoFinal,
            fecha: fechaHoy
        });
        localStorage.setItem("librosPapelera", JSON.stringify(papelera));

        books = books.filter(b => b.id !== pendingDeleteId);
        closeDeleteModal();
        saveToLocalStorage();
    });
}

// CRUD: Eliminar
window.deleteBook = function(id) {
    const libroAEliminar = books.find(b => b.id === id);
    const tituloLibro = libroAEliminar ? libroAEliminar.title : "Libro sin título";
    openDeleteModal(id, tituloLibro);
};

// Funciones de Tarjeta Modal para Ver Detalles
function closeInfoModal() {
    if (infoModal) infoModal.style.display = 'none';
}

if (closeInfoModalBtn) closeInfoModalBtn.addEventListener('click', closeInfoModal);
if (closeInfoBtn) closeInfoBtn.addEventListener('click', closeInfoModal);
window.addEventListener('click', (e) => {
    if (e.target === infoModal) closeInfoModal();
});

// CRUD: Información (Tarjeta Modal)
window.showInfo = function(id) {
    const book = books.find(b => b.id === id);
    if (!book) return;

    if (infoBookDetails) {
        infoBookDetails.innerHTML = `
            <div class="info-detail-item">
                <span class="info-label">Título</span>
                <span class="info-value"><strong>${book.title}</strong></span>
            </div>
            <div class="info-detail-item">
                <span class="info-label">Autor</span>
                <span class="info-value">${book.author}</span>
            </div>
            <div class="info-detail-item">
                <span class="info-label">Serial</span>
                <span class="info-value"><code>${book.serial}</code></span>
            </div>
            <div class="info-detail-item">
                <span class="info-label">Categoría</span>
                <span class="info-value">${book.category}</span>
            </div>
            <div class="info-detail-item">
                <span class="info-label">Año de Edición</span>
                <span class="info-value">${book.year || 'N/D'}</span>
            </div>
        `;
    }

    if (infoModal) {
        infoModal.style.display = 'flex';
    }
};

// Cierre de Sesión con Supabase Auth
if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
        if (supabaseClient) {
            await supabaseClient.auth.signOut();
        }
        localStorage.removeItem('bibliotecaAuthSession');
        localStorage.removeItem('isLoggedIn');
        window.location.href = 'index.html';
    });
}

// Carga Inicial del Sistema
renderDashboard();
cargarLibrosDesdeSupabase();

// Función para eliminar un libro con motivo y enviarlo a la papelera
window.eliminarLibroConMotivo = function(idLibro, tituloLibro) {
    const libro = books.find(b => b.id === idLibro);
    const tituloFinal = tituloLibro || (libro ? libro.title : "Libro sin título");
    openDeleteModal(idLibro, tituloFinal);
};