const reader = document.getElementById("article-reader");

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

function updateLanguageLinks(id, slug) {
    const languageLinks = document.querySelectorAll(
        ".language-switch a"
    );

    languageLinks.forEach(link => {
        const language = link.textContent.trim().toLowerCase();
        const prefix = language === "en" ? "/en" : "";

        link.href = slug
            ? `${prefix}/articles/${encodeURIComponent(slug)}/`
            : `${prefix}/article.html?id=${encodeURIComponent(id || "")}`;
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
        const id = document.body.dataset.articleId || params.get("id");

        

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
        if (!document.body.dataset.articleId && article.slug) {
    const prefix = isEnglish ? "/en" : "";

    window.location.replace(
        `${prefix}/articles/${encodeURIComponent(article.slug)}/`
    );

    return;
}
updateLanguageLinks(article.id, article.slug);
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
<section class="reading-share">
    <p class="share-heading">
        ${isEnglish
            ? "Share this article"
            : "Comparte este artículo"}
    </p>

    <div class="share-actions">

        <button type="button" id="share-article"
            class="share-button">
            <svg viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="1.5"
                stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 16V3"/>
                <path d="m7 8 5-5 5 5"/>
                <path d="M5 13v7h14v-7"/>
            </svg>
            <span>${isEnglish ? "Share" : "Compartir"}</span>
        </button>

        <button type="button" id="copy-article"
            class="share-button">
            <svg viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="1.5"
                stroke-linecap="round" stroke-linejoin="round">
                <path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2"/>
                <path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2"/>
            </svg>
            <span>${isEnglish ? "Copy link" : "Copiar enlace"}</span>
        </button>

    </div>

    <p id="share-status" class="share-status"
        role="status"></p>
</section>
            </div>
        `;

        setupSharing(title);

    } catch (error) {
        console.error(error);
        reader.textContent = t.error;
    }
}
async function copyArticleLink() {
    const status = document.getElementById("share-status");

    try {
        await navigator.clipboard.writeText(window.location.href);

        status.textContent = isEnglish
            ? "Link copied!"
            : "¡Enlace copiado!";
    } catch {
        status.textContent = isEnglish
            ? "Please copy the URL from your browser."
            : "Copia el enlace desde tu navegador.";
    }
}

function setupSharing(title) {
    const shareButton = document.getElementById("share-article");
    const copyButton = document.getElementById("copy-article");
    const status = document.getElementById("share-status");

    copyButton.addEventListener("click", copyArticleLink);

    shareButton.addEventListener("click", async () => {
        if (navigator.share) {
            try {
                await navigator.share({
                    title: title,
                    url: window.location.href
                });
            } catch (error) {
                if (error.name !== "AbortError") {
                    status.textContent = isEnglish
                        ? "Try copying the link instead."
                        : "Prueba a copiar el enlace.";
                }
            }
        } else {
            await copyArticleLink();
        }
    });
}
loadArticle();