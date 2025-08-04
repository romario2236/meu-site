// Acessa os elementos do HTML
const mangaInput = document.getElementById('manga-input');
const addButton = document.getElementById('add-button');
const mangaList = document.getElementById('manga-list');

// Acessa os novos elementos de organização
const sortBySelect = document.getElementById('sort-by');
const filterTagsContainer = document.getElementById('filter-tags-container');

// Acessa os elementos do Modal
const modalOverlay = document.getElementById('manga-modal');
const modalImage = document.getElementById('modal-image');
const modalTitleView = document.getElementById('modal-title-view');
const modalGenresView = document.querySelector('#modal-genres-view span');
const modalChaptersView = document.querySelector('#modal-chapters-view span');
const modalAltNamesView = document.querySelector('#modal-alt-names-view span');
const modalDescriptionView = document.getElementById('modal-description-view');
const editBtn = document.getElementById('edit-btn');
const saveEditBtn = document.getElementById('save-edit-btn');
const closeModalBtn = document.querySelector('.close-btn');

// Elementos do modo de edição
const viewMode = document.getElementById('view-mode');
const editMode = document.getElementById('edit-mode');
const modalTitleEdit = document.getElementById('modal-title-edit');
const modalGenresEdit = document.getElementById('modal-genres-edit');
const modalChaptersEdit = document.getElementById('modal-chapters-edit');
const modalAltNamesEdit = document.getElementById('modal-alt-names-edit');
const modalDescriptionEdit = document.getElementById('modal-description-edit');

let editIndex = null;
let mangasLidos = [];
let todosOsGeneros = new Set();
let generoSelecionado = 'todos'; // Variável para armazenar o gênero selecionado

function salvarMangas() {
    localStorage.setItem('mangasLidos', JSON.stringify(mangasLidos));
    salvarGeneros();
}

function carregarMangas() {
    const mangasSalvos = JSON.parse(localStorage.getItem('mangasLidos'));
    if (mangasSalvos) {
        mangasLidos = mangasSalvos;
    }
    carregarGeneros();
    mostrarMangas();
}

function salvarGeneros() {
    localStorage.setItem('todosOsGeneros', JSON.stringify(Array.from(todosOsGeneros)));
}

function carregarGeneros() {
    const generosSalvos = JSON.parse(localStorage.getItem('todosOsGeneros'));
    if (generosSalvos) {
        todosOsGeneros = new Set(generosSalvos);
    }
    popularFiltrosDeTags();
}

// Nova função para criar e adicionar as tags de filtro
function popularFiltrosDeTags() {
    filterTagsContainer.innerHTML = ''; // Limpa os filtros antigos
    
    // Cria a tag "Todos"
    const tagTodos = document.createElement('span');
    tagTodos.textContent = 'Todos';
    tagTodos.classList.add('filter-tag');
    if (generoSelecionado === 'todos') {
        tagTodos.classList.add('selected');
    }
    tagTodos.addEventListener('click', () => {
        generoSelecionado = 'todos';
        mostrarMangas();
        popularFiltrosDeTags(); // Atualiza a seleção visualmente
    });
    filterTagsContainer.appendChild(tagTodos);

    // Cria as tags para cada gênero
    const generosOrdenados = Array.from(todosOsGeneros).sort();
    generosOrdenados.forEach(genero => {
        const tag = document.createElement('span');
        tag.textContent = genero;
        tag.classList.add('filter-tag');
        if (generoSelecionado === genero) {
            tag.classList.add('selected');
        }
        tag.addEventListener('click', () => {
            generoSelecionado = genero;
            mostrarMangas();
            popularFiltrosDeTags(); // Atualiza a seleção visualmente
        });
        filterTagsContainer.appendChild(tag);
    });
}

async function adicionarMangaAutomatico() {
    const nomeManga = mangaInput.value.trim();
    if (nomeManga === "") {
        return;
    }

    addButton.textContent = "Buscando...";
    addButton.disabled = true;

    try {
        const url = `https://api.jikan.moe/v4/manga?q=${encodeURIComponent(nomeManga)}`;
        const response = await fetch(url);
        const data = await response.json();

        const resultado = data.data[0];

        if (resultado) {
            const generos = resultado.genres.map(g => g.name);
            const generosStr = generos.join(', ') || 'N/A';
            const altNames = resultado.titles.filter(t => t.type !== 'Default').map(t => t.title).join(', ') || 'N/A';
            const capitulos = resultado.chapters || 'N/A';

            const novoManga = {
                titulo: resultado.title,
                capaUrl: resultado.images.jpg.image_url,
                descricao: resultado.synopsis || "Descrição não disponível.",
                generos: generosStr,
                capitulos: capitulos,
                nomesAlternativos: altNames
            };
            mangasLidos.push(novoManga);
            
            generos.forEach(genero => todosOsGeneros.add(genero));

            salvarMangas();
            popularFiltrosDeTags();
            mostrarMangas();
            mangaInput.value = "";
        } else {
            alert("Mangá não encontrado. Tente um nome diferente!");
        }

    } catch (error) {
        console.error("Erro ao buscar o mangá:", error);
        alert("Ocorreu um erro ao buscar o mangá. Verifique a sua conexão.");
    } finally {
        addButton.textContent = "Adicionar";
        addButton.disabled = false;
    }
}

function mostrarMangas() {
    mangaList.innerHTML = "";

    const mangasFiltrados = mangasLidos.filter(manga => {
        return generoSelecionado === 'todos' || manga.generos.includes(generoSelecionado);
    });

    const ordenacao = sortBySelect.value;
    mangasFiltrados.sort((a, b) => {
        if (ordenacao === 'titulo-asc') {
            return a.titulo.localeCompare(b.titulo);
        }
        if (ordenacao === 'titulo-desc') {
            return b.titulo.localeCompare(a.titulo);
        }
        if (ordenacao === 'capitulos-asc') {
            return (a.capitulos === 'N/A' ? Infinity : a.capitulos) - (b.capitulos === 'N/A' ? Infinity : b.capitulos);
        }
        if (ordenacao === 'capitulos-desc') {
            return (b.capitulos === 'N/A' ? -Infinity : b.capitulos) - (a.capitulos === 'N/A' ? -Infinity : a.capitulos);
        }
    });

    mangasFiltrados.forEach((manga, index) => {
        const listItem = document.createElement("li");
        listItem.classList.add("manga-item");

        listItem.addEventListener('click', () => {
            const originalIndex = mangasLidos.findIndex(m => m.titulo === manga.titulo && m.capaUrl === manga.capaUrl);
            abrirModal(manga, originalIndex);
        });

        const mangaImage = document.createElement("img");
        mangaImage.src = manga.capaUrl;
        mangaImage.alt = "Capa do mangá " + manga.titulo;

        const mangaNome = document.createElement("span");
        mangaNome.textContent = manga.titulo;
        mangaNome.classList.add("manga-nome");

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "×";
        deleteButton.classList.add("remover-btn");
        deleteButton.addEventListener('click', (event) => {
            event.stopPropagation();
            const originalIndex = mangasLidos.findIndex(m => m.titulo === manga.titulo && m.capaUrl === manga.capaUrl);
            removerManga(originalIndex);
        });

        listItem.appendChild(mangaImage);
        listItem.appendChild(mangaNome);
        listItem.appendChild(deleteButton);

        mangaList.appendChild(listItem);
    });
}

function removerManga(index) {
    mangasLidos.splice(index, 1);
    salvarMangas();
    mostrarMangas();
}

function abrirModal(manga, index) {
    editIndex = index;
    modalImage.src = manga.capaUrl;
    modalTitleView.textContent = manga.titulo;

    const genresText = manga.generos.split(', ').map(genero => {
        return `<span class="info-tag">${genero}</span>`;
    }).join('');
    
    modalGenresView.innerHTML = genresText;
    modalChaptersView.textContent = manga.capitulos;
    modalAltNamesView.textContent = manga.nomesAlternativos;
    modalDescriptionView.textContent = manga.descricao;
    
    viewMode.classList.remove('hidden');
    editMode.classList.add('hidden');
    modalOverlay.classList.add('show-modal');
}

function alternarModoEdicao() {
    const manga = mangasLidos[editIndex];
    modalTitleEdit.value = manga.titulo;
    modalGenresEdit.value = manga.generos;
    modalChaptersEdit.value = manga.capitulos;
    modalAltNamesEdit.value = manga.nomesAlternativos;
    modalDescriptionEdit.value = manga.descricao;
    
    viewMode.classList.add('hidden');
    editMode.classList.remove('hidden');
}

function salvarEdicao() {
    if (editIndex !== null) {
        mangasLidos[editIndex].titulo = modalTitleEdit.value;
        mangasLidos[editIndex].generos = modalGenresEdit.value;
        mangasLidos[editIndex].capitulos = modalChaptersEdit.value;
        mangasLidos[editIndex].nomesAlternativos = modalAltNamesEdit.value;
        mangasLidos[editIndex].descricao = modalDescriptionEdit.value;
        
        mangasLidos[editIndex].generos.split(', ').forEach(genero => {
            if (genero.trim() !== 'N/A') {
                todosOsGeneros.add(genero.trim());
            }
        });

        salvarMangas();
        popularFiltrosDeTags();
        mostrarMangas();
        
        abrirModal(mangasLidos[editIndex], editIndex);
    }
}

function fecharModal() {
    modalOverlay.classList.remove('show-modal');
    editIndex = null;
}

addButton.addEventListener('click', adicionarMangaAutomatico);
mangaInput.addEventListener('keypress', function(event) {
    if (event.key === 'Enter') {
        adicionarMangaAutomatico();
    }
});
editBtn.addEventListener('click', alternarModoEdicao);
saveEditBtn.addEventListener('click', salvarEdicao);
closeModalBtn.addEventListener('click', fecharModal);
modalOverlay.addEventListener('click', (event) => {
    if (event.target === modalOverlay) {
        fecharModal();
    }
});
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && modalOverlay.classList.contains('show-modal')) {
        fecharModal();
    }
});

sortBySelect.addEventListener('change', mostrarMangas);

document.addEventListener('DOMContentLoaded', carregarMangas);