const reader = document.getElementById("article-reader");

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
        locale: "es-ES",
        author: "Por",
        readingTime: "min de lectura",
        preparation: "Este artículo todavía está en preparación.",
        notFound: "No hemos encontrado este artículo.",
        error: "No se ha podido cargar el artículo."
    },
    en: {
        categories: {
            analysis: "Analysis",
            characters: "Characters",
            reflections: "Reflections",
            music: "Music"
        },
        locale: "en-GB",
        author: "By",
        readingTime: "min read",
        preparation: "This article is still in preparation.",
        notFound: "We couldn't find this article.",
        error: "The article could not be loaded."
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

function formatDate(date) {
    return new Date(date + "T12:00:00").toLocaleDateString(
        t.locale,
        {
            day: "numeric",
            month: "long",
            year: "numeric"
        }
    );
}

function readingTime(content) {
    const words = content
        .map(block => block.text || "")
        .join(" ")
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .length;

    return Math.max(1, Math.ceil(words / 200));
}

function imagePath(path) {
    if (!path) return "";

    if (/^https?:\/\//i.test(path)) {
        return path;
    }

    return `${basePath}${path}`;
}

function updateLanguageLinks(id) {
    const languageLinks = document.querySelectorAll(
        ".language-switch a"
    );

    languageLinks.forEach(link => {
        const language = link.textContent.trim().toLowerCase();

        const query = id
            ? `?id=${encodeURIComponent(id)}`
            : "";

        if (language === "es") {
            link.href = isEnglish
                ? `../article.html${query}`
                : `article.html${query}`;
        }

        if (language === "en") {
            link.href = isEnglish
                ? `article.html${query}`
                : `en/article.html${query}`;
        }
    });
}

function renderBlock(block) {
    switch (block.type) {

        case "paragraph":
            return `<p>${escapeHTML(block.text)}</p>`;

        case "heading":
            return `<h2>${escapeHTML(block.text)}</h2>`;

        case "quote":
            return `
                <blockquote>
                    ${escapeHTML(block.text)}
                </blockquote>
            `;

        case "image":
            return `
                <figure>
                    <img
                        src="${escapeHTML(imagePath(block.src))}"
                        alt="${escapeHTML(block.alt || "")}"
                        loading="lazy"
                    >
                    ${block.caption ? `
                        <figcaption>
                            ${escapeHTML(block.caption)}
                        </figcaption>
                    ` : ""}
                </figure>
            `;

        case "divider":
            return `<hr class="reading-divider">`;

        default:
            return "";
    }
}

async function loadArticle() {
    try {
        const params = new URLSearchParams(window.location.search);
        const id = params.get("id");

        updateLanguageLinks(id);

        const response = await fetch(`${basePath}articles.json`);

        if (!response.ok) {
            throw new Error(t.error);
        }

        const articles = await response.json();
        const article = articles.find(item => item.id === id);

        if (!article) {
            reader.textContent = t.notFound;
            return;
        }

        const title = isEnglish
            ? article.titleEn || article.title
            : article.title;

        const subject = isEnglish
            ? article.subjectEn || article.subject
            : article.subject;

        const content = isEnglish
            ? article.contentEn || []
            : article.content || [];

        document.title = `${title} — reviewsbydrea.`;

        reader.innerHTML = `
            <header class="reading-header">

                <p class="reading-category">
                    ${escapeHTML(t.categories[article.category])}
                    · ${escapeHTML(subject)}
                </p>

                <h1>${escapeHTML(title)}</h1>

                <div class="reading-meta">
                    ${t.author} ${escapeHTML(article.author)} 🍒
                    · ${formatDate(article.date)}
                    ${content.length
                        ? `· ${readingTime(content)} ${t.readingTime}`
                        : ""}
                </div>

            </header>

            <figure class="reading-cover">
                <img
                    src="${escapeHTML(imagePath(article.image))}"
                    alt="${escapeHTML(subject)}"
                >
            </figure>

            <div class="reading-body">

                ${content.length
                    ? content.map(renderBlock).join("")
                    : `<p>${t.preparation}</p>`
                }

                <p class="reading-signature">
                    — ${escapeHTML(article.author)} 🍒
                </p>

            </div>
        `;

    } catch (error) {
        console.error(error);
        reader.textContent = t.error;
    }
}

loadArticle();