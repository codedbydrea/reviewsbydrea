
const grid = document.getElementById("collections-grid");
const isEnglish = document.documentElement.lang === "en";
const controls = document.getElementById("collections-controls");
const pagination = document.querySelector(".collections-pagination");
const prevButton = document.getElementById("collections-prev");
const nextButton = document.getElementById("collections-next");
const pageLabel = document.getElementById("collections-page");
const viewAllButton = document.getElementById("collections-view-all");

const collectionsPerPage = 6;

let currentPage = 1;
let showAll = false;
let allCollections = [];
const translations = {
    es: {
        pinned: "Fijada",
        title: "título",
        titles: "títulos",
        empty: "Todavía no hay colecciones.",
        error: "No se han podido cargar las colecciones."
    },
    en: {
        pinned: "Pinned",
        title: "title",
        titles: "titles",
        empty: "There are no collections yet.",
        error: "The collections could not be loaded."
    }
};

const t = translations[isEnglish ? "en" : "es"];

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));
}

function imagePath(path) {
    return "/" + String(path || "").replace(/^\/+/, "");
}

function renderCollections(collections) {

    const sorted = [...collections].sort((a, b) => {
        return Number(Boolean(b.pinned)) -
               Number(Boolean(a.pinned)) ||
               b.date.localeCompare(a.date);
    });

    if (!sorted.length) {
        grid.textContent = t.empty;
        return;
    }

    const totalPages = Math.max(1, Math.ceil(sorted.length / collectionsPerPage));

currentPage = Math.min(currentPage, totalPages);

const visibleCollections = showAll
    ? sorted
    : sorted.slice(
        (currentPage - 1) * collectionsPerPage,
        currentPage * collectionsPerPage
    );

controls.hidden = sorted.length <= collectionsPerPage;
pagination.hidden = showAll;

pageLabel.textContent = `${currentPage} / ${totalPages}`;

prevButton.disabled = currentPage === 1;
nextButton.disabled = currentPage === totalPages;

viewAllButton.textContent = showAll
    ? (isEnglish ? "Show fewer collections" : "Ver menos colecciones")
    : (isEnglish ? "View all collections" : "Ver todas las colecciones");

grid.innerHTML = visibleCollections.map(collection => {

        const title = isEnglish
            ? collection.titleEn || collection.title
            : collection.title;

        const count = collection.items.length;

        const prefix = isEnglish ? "/en" : "";

        const url = `${prefix}/collections/${encodeURIComponent(collection.slug)}/`;

        return `
            <article class="collection-card">

                <a class="collection-link" href="${url}">

                    <div class="collection-cover">

                        <img
                            src="${escapeHTML(imagePath(collection.image))}"
                            alt="${escapeHTML(title)}"
                            loading="lazy"
                        >

                        ${collection.pinned ? `
                            <span class="collection-pin">
                                <svg viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    stroke-width="1.5"
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    aria-hidden="true">
                                    <path d="M16 9V4l1-1H7l1 1v5l-3 3v2h14v-2z"/>
                                    <path d="M12 14v7"/>
                                </svg>
                                ${t.pinned}
                            </span>
                        ` : ""}

                    </div>

                    <div class="collection-info">

                        <h3 class="collection-title">
                            ${escapeHTML(title)}
                        </h3>

                        <p class="collection-meta">
                            ${count} ${count === 1 ? t.title : t.titles}
                        </p>

                    </div>

                </a>

            </article>
        `;

    }).join("");
}

async function loadCollections() {
    try {

        const response = await fetch("/collections.json");

        if (!response.ok) {
            throw new Error(t.error);
        }

        const collections = await response.json();

        allCollections = collections;
        renderCollections(allCollections);

    } catch (error) {

        console.error(error);
        grid.textContent = t.error;

    }
}

prevButton.addEventListener("click", () => {
    if (currentPage > 1) {
        currentPage--;
        renderCollections(allCollections);
    }
});

nextButton.addEventListener("click", () => {
    if (currentPage < Math.ceil(allCollections.length / collectionsPerPage)) {
        currentPage++;
        renderCollections(allCollections);
    }
});

viewAllButton.addEventListener("click", () => {
    showAll = !showAll;
    currentPage = 1;
    renderCollections(allCollections);
});

loadCollections();
