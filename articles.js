const featuredContainer = document.getElementById("featured-article");
const articlesGrid = document.getElementById("articles-grid");
const categoryButtons = document.querySelectorAll(".editorial-filter");

let articles = [];
let currentCategory = "all";

const isEnglish = document.documentElement.lang === "en";
const basePath = isEnglish ? "../" : "";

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
                   href="article.html?id=${encodeURIComponent(article.id)}">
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

    articlesGrid.innerHTML = filtered.length
        ? filtered.map(article => createArticleCard(article)).join("")
        : `<p class="editorial-empty">
            ${t.empty}
           </p>`;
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

        renderArticles();
    });
});

loadArticles();