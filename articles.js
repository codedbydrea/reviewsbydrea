const featuredContainer = document.getElementById("featured-article");
const articlesGrid = document.getElementById("articles-grid");
const categoryButtons = document.querySelectorAll(".editorial-filter");

let articles = [];
let currentCategory = "all";
let currentPage = 0;
let showAllArticles = false;

const journalNavigation = document.getElementById("journal-navigation");
const prevPage = document.getElementById("prev-page");
const nextPage = document.getElementById("next-page");
const pageIndicator = document.getElementById("page-indicator");
const viewAllButton = document.getElementById("view-all");

const mobileView = window.matchMedia("(max-width: 600px)");

function getPageSize() {
    return mobileView.matches ? 1 : 6;
}
const isEnglish = document.documentElement.lang === "en";
const basePath = "/";

const translations = {
    es: {
        categories: {
            analysis: "Análisis",
            characters: "Personajes",
            reflections: "Reflexiones",
            music: "Música"
        },
        author: "Por",
        read: "Leer artículo",
        empty: "Todavía no hay artículos en esta categoría.",
        error: "No se han podido cargar los artículos."
    },
    en: {
        categories: {
            analysis: "Analysis",
            characters: "Characters",
            reflections: "Reflections",
            music: "Music"
        },
        author: "By",
        read: "Read article",
        empty: "There are no articles in this category yet.",
        error: "The articles could not be loaded."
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

async function loadArticles() {
    try {
        const response = await fetch(`${basePath}articles.json`);

        if (!response.ok) {
            throw new Error(t.error);
        }

        articles = await response.json();

        articles.sort((a, b) => b.date.localeCompare(a.date));

        renderFeatured();
        renderArticles();

    } catch (error) {
        console.error(error);
        articlesGrid.textContent = t.error;
    }
}

function createArticleCard(article, featured = false) {

    const title = isEnglish
        ? article.titleEn || article.title
        : article.title;

    const subject = isEnglish
        ? article.subjectEn || article.subject
        : article.subject;

    return `
        <article class="${featured ? "featured-card" : "editorial-card"}">

            <div class="editorial-image">
                <img
                    src="${basePath}${escapeHTML(article.image)}"
                    alt="${escapeHTML(subject)}"
                    loading="${featured ? "eager" : "lazy"}"
                >
            </div>

            <div class="editorial-content">

                <span class="editorial-category">
                    ${escapeHTML(t.categories[article.category])}
                    · ${escapeHTML(subject)}
                </span>

                <h3>${escapeHTML(title)}</h3>

                <span class="editorial-author">
                    ${t.author} ${escapeHTML(article.author)} 🍒
                </span>

                <a class="editorial-read"
    href="${article.slug
        ? `${isEnglish ? "/en" : ""}/articles/${encodeURIComponent(article.slug)}/`
        : `${isEnglish ? "/en/" : "/"}article.html?id=${encodeURIComponent(article.id)}`}">
    ${t.read} →
</a>

            </div>

        </article>
    `;
}

function renderFeatured() {
    const featured = articles.find(article => article.featured);

    featuredContainer.innerHTML = featured
        ? createArticleCard(featured, true)
        : "";
}

function renderArticles() {

    const filtered = articles.filter(article =>
        currentCategory === "all" ||
        article.category === currentCategory
    );

    const pageSize = getPageSize();

    const totalPages = Math.max(
        1,
        Math.ceil(filtered.length / pageSize)
    );

    currentPage = Math.max(
        0,
        Math.min(currentPage, totalPages - 1)
    );

    const start = currentPage * pageSize;

    const pageArticles = showAllArticles
        ? filtered
        : filtered.slice(start, start + pageSize);

    journalNavigation.hidden =
        showAllArticles || totalPages <= 1;

    viewAllButton.hidden =
        !showAllArticles && totalPages <= 1;

    viewAllButton.textContent = showAllArticles
        ? (isEnglish ? "View less" : "Ver menos")
        : (isEnglish ? "View all articles" : "Ver todos los artículos");

    viewAllButton.setAttribute(
        "aria-expanded",
        String(showAllArticles)
    );

    prevPage.disabled = currentPage === 0;
    nextPage.disabled = currentPage >= totalPages - 1;

    pageIndicator.textContent =
        `${currentPage + 1} / ${totalPages}`;

    articlesGrid.innerHTML = pageArticles.length
        ? pageArticles.map(article => createArticleCard(article)).join("")
        : `<p class="editorial-empty">${t.empty}</p>`;
}

categoryButtons.forEach(button => {
    button.addEventListener("click", () => {

        categoryButtons.forEach(item => {
            item.classList.remove("active");
            item.setAttribute("aria-pressed", "false");
        });

        button.classList.add("active");
        button.setAttribute("aria-pressed", "true");

        currentCategory = button.dataset.category;
currentPage = 0;
showAllArticles = false;

renderArticles();
    });
});
// =============================
// ARTICLE NAVIGATION
// =============================

viewAllButton.addEventListener("click", () => {

    showAllArticles = !showAllArticles;
    currentPage = 0;

    renderArticles();

    if (!showAllArticles) {
        articlesGrid.closest("section").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
});

prevPage.addEventListener("click", () => {

    if (currentPage > 0) {
        currentPage--;
        renderArticles();
    }
});

nextPage.addEventListener("click", () => {

    if (!nextPage.disabled) {
        currentPage++;
        renderArticles();
    }
});

mobileView.addEventListener("change", () => {

    currentPage = 0;
    renderArticles();
});

// Deslizamiento lateral en móvil

let touchStartX = 0;
let touchStartY = 0;

articlesGrid.addEventListener("touchstart", event => {

    touchStartX = event.changedTouches[0].screenX;
    touchStartY = event.changedTouches[0].screenY;

}, { passive: true });

articlesGrid.addEventListener("touchend", event => {

    if (!mobileView.matches || showAllArticles) return;

    const distanceX =
        touchStartX - event.changedTouches[0].screenX;

    const distanceY =
        touchStartY - event.changedTouches[0].screenY;

    if (
        Math.abs(distanceX) < 50 ||
        Math.abs(distanceX) <= Math.abs(distanceY)
    ) return;

    if (distanceX > 0 && !nextPage.disabled) {

        currentPage++;
        renderArticles();

    } else if (distanceX < 0 && currentPage > 0) {

        currentPage--;
        renderArticles();
    }

}, { passive: true });
loadArticles();