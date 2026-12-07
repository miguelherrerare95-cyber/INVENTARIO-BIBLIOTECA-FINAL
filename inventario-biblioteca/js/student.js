const STUDENT_ITEMS_PER_PAGE = 10;
let studentCurrentPage = 1;
let studentFilteredData = null;

function getStudentBooks() {
    try {
        const raw = localStorage.getItem('books');
        return raw ? JSON.parse(raw) : [];
    } catch (error) {
        return [];
    }
}

const studentBooksBody = document.getElementById('student-books-body');
const studentSearchInput = document.getElementById('student-search-input');
const studentPaginationWrapper = document.getElementById('student-pagination-wrapper');
const studentTotalBooksEl = document.getElementById('student-total-books');

const infoModal = document.getElementById('info-modal');
const closeInfoModalBtn = document.getElementById('close-info-modal');
const closeInfoBtn = document.getElementById('close-info-btn');
const infoBookDetails = document.getElementById('info-book-details');

window.goToStudentPage = function(page) {
    const allBooks = getStudentBooks();
    const data = studentFilteredData !== null ? studentFilteredData : allBooks;
    const totalPages = Math.max(1, Math.ceil(data.length / STUDENT_ITEMS_PER_PAGE));

    if (page < 1 || page > totalPages) return;
    studentCurrentPage = page;
    renderStudentCatalog(data);
};

function renderStudentPagination(totalItems, startIndex, endIndex) {
    if (!studentPaginationWrapper) return;

    const totalPages = Math.max(1, Math.ceil(totalItems / STUDENT_ITEMS_PER_PAGE));

    if (totalItems === 0) {
        studentPaginationWrapper.innerHTML = `<span>No hay libros para mostrar</span>`;
        return;
    }

    let pageButtons = '';
    for (let i = 1; i <= totalPages; i++) {
        pageButtons += `
            <button type="button" class="btn-page ${i === studentCurrentPage ? 'active' : ''}" onclick="goToStudentPage(${i})">${i}</button>
        `;
    }

    studentPaginationWrapper.innerHTML = `
        <span>Mostrando ${startIndex + 1}–${endIndex} de ${totalItems} libros (Página ${studentCurrentPage} de ${totalPages})</span>
        <div class="pagination-controls">
            <button type="button" class="btn-page" onclick="goToStudentPage(${studentCurrentPage - 1})" ${studentCurrentPage === 1 ? 'disabled' : ''}>Anterior</button>
            ${pageButtons}
            <button type="button" class="btn-page" onclick="goToStudentPage(${studentCurrentPage + 1})" ${studentCurrentPage === totalPages ? 'disabled' : ''}>Siguiente</button>
        </div>
    `;
}

function renderStudentCatalog(dataToRender = null) {
    const allBooks = getStudentBooks();
    const activeData = dataToRender !== null ? dataToRender : allBooks;
    studentFilteredData = dataToRender === null ? null : dataToRender;

    if (studentTotalBooksEl) {
        studentTotalBooksEl.textContent = allBooks.length;
    }

    if (!studentBooksBody) return;
    studentBooksBody.innerHTML = '';

    const total = activeData.length;
    const totalPages = Math.max(1, Math.ceil(total / STUDENT_ITEMS_PER_PAGE));
    if (studentCurrentPage > totalPages) {
        studentCurrentPage = 1;
    }

    const startIndex = (studentCurrentPage - 1) * STUDENT_ITEMS_PER_PAGE;
    const endIndex = Math.min(startIndex + STUDENT_ITEMS_PER_PAGE, total);
    const paginatedBooks = activeData.slice(startIndex, endIndex);

    paginatedBooks.forEach(book => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${book.title}</strong></td>
            <td>${book.author}</td>
            <td><code>${book.serial}</code></td>
            <td>${book.category}</td>
            <td>${book.year || 'N/D'}</td>
            <td class="actions-cell">
                <i class="fa-solid fa-circle-info" onclick="showStudentInfo(${book.id})" title="Ver detalles"></i>
            </td>
        `;
        studentBooksBody.appendChild(tr);
    });

    renderStudentPagination(total, startIndex, endIndex);
}

window.showStudentInfo = function(id) {
    const allBooks = getStudentBooks();
    const book = allBooks.find(b => b.id === id);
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

function closeStudentInfoModal() {
    if (infoModal) infoModal.style.display = 'none';
}

if (closeInfoModalBtn) closeInfoModalBtn.addEventListener('click', closeStudentInfoModal);
if (closeInfoBtn) closeInfoBtn.addEventListener('click', closeStudentInfoModal);
window.addEventListener('click', (e) => {
    if (e.target === infoModal) closeStudentInfoModal();
});

if (studentSearchInput) {
    studentSearchInput.addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase().trim();
        studentCurrentPage = 1;
        const allBooks = getStudentBooks();

        if (!term) {
            renderStudentCatalog(null);
            return;
        }

        const filtered = allBooks.filter(book =>
            (book.title || '').toLowerCase().includes(term) ||
            (book.author || '').toLowerCase().includes(term) ||
            (book.serial || '').toLowerCase().includes(term) ||
            (book.category || '').toLowerCase().includes(term)
        );
        renderStudentCatalog(filtered);
    });
}

renderStudentCatalog();