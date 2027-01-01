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
            return `<p>${formatInlineText(block.text)}</p>`;

        case "heading":
            return `<h2>${formatInlineText(block.text)}</h2>`;

        case "quote":
            return `
                <blockquote>
                    ${formatInlineText(block.text)}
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

        <button type="button" id="create-story"
            class="share-button">
            <svg viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="1.5"
                stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="5"/>
                <circle cx="12" cy="12" r="4"/>
                <circle cx="17.5" cy="6.5" r="0.8"
                    fill="currentColor" stroke="none"/>
            </svg>
            <span>${isEnglish ? "Create story" : "Crear historia"}</span>
        </button>

    </div>

    <p id="share-status" class="share-status"
        role="status"></p>
</section>
            </div>
        `;

        setupSharing(title);
        setupStory(article, title, subject);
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

clearTimeout(status.copyTimer);

status.copyTimer = setTimeout(() => {
    if (
        status.textContent === "Link copied!" ||
        status.textContent === "¡Enlace copiado!"
    ) {
        status.textContent = "";
    }
}, 3000);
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
                        const shareMessage = status.textContent;

setTimeout(() => {
    if (status.textContent === shareMessage) {
        status.textContent = "";
    }
}, 4000);
                }
            }
        } else {
            await copyArticleLink();
        }
    });
}

/* =============================
   INSTAGRAM STORY GENERATOR
   ============================= */

function wrapStoryText(ctx, text, maxWidth) {
    const words = text.trim().split(/\s+/);
    const lines = [];
    let line = "";

    for (const word of words) {
        const test = line ? `${line} ${word}` : word;

        if (ctx.measureText(test).width > maxWidth && line) {
            lines.push(line);
            line = word;
        } else {
            line = test;
        }
    }

    if (line) lines.push(line);

    return lines;
}

async function generateStory(article, title, subject) {
    await document.fonts.load('400 76px "Playfair Display"');
    await document.fonts.load('500 26px "DM Sans"');
    await document.fonts.load('400 27px "DM Sans"');
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1920;

    const ctx = canvas.getContext("2d");

    const cream = "#efe7d9";
    const gold = "#c9ac83";
    const background = "#111111";

    // Background
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 1080, 1920);

    ctx.translate(0, -45);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Brand
    ctx.fillStyle = cream;
    ctx.font = '400 52px "Playfair Display", Georgia, serif';
    ctx.fillText("reviewsbydrea.", 540, 240);

    // Cherries
    ctx.font = '76px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
    ctx.fillText("🍒", 540, 355);

    // Category
    const category =
        `${t.categories[article.category]} · ${subject}`
        .toUpperCase();

    ctx.fillStyle = gold;
    ctx.font = '500 26px "DM Sans", sans-serif';

    ctx.fillText(category, 540, 465, 900);

  
// Article title
let fontSize = 84;
let lines;

do {
    ctx.font =
        `400 ${fontSize}px "Playfair Display", Georgia, serif`;

    lines = wrapStoryText(ctx, title, 880);

    if (
        lines.length * fontSize * 1.18 <= 320 &&
        lines.every(line => ctx.measureText(line).width <= 880)
    ) {
        break;
    }

    fontSize -= 2;

} while (fontSize > 24);

ctx.fillStyle = cream;

const lineHeight = fontSize * 1.18;
const titleCenter = 650;

const startY =
    titleCenter - ((lines.length - 1) * lineHeight) / 2;

lines.forEach((line, index) => {
    ctx.fillText(
        line,
        540,
        startY + index * lineHeight,
        880
    );
});

// Article metadata
const content = isEnglish
    ? article.contentEn || []
    : article.content || [];

const meta =
    `${t.author} ${article.author} 🍒 · ` +
    `${formatDate(article.date)} · ` +
    `${readingTime(content)} ${t.readingTime}`;

ctx.fillStyle = "#A49E94";
ctx.font = '400 27px "DM Sans", sans-serif';
ctx.fillText(meta, 540, 860, 900);

// Article cover
const img = new Image();

img.crossOrigin = "anonymous";
img.src = imagePath(article.image);

await img.decode();

const imageX = 90;
const imageY = 940;
const imageW = 900;
const imageH = 506.25;

const scale = Math.max(
    imageW / img.naturalWidth,
    imageH / img.naturalHeight
);

const sourceW = imageW / scale;
const sourceH = imageH / scale;

const sourceX = (img.naturalWidth - sourceW) / 2;
const sourceY = (img.naturalHeight - sourceH) / 2;

ctx.drawImage(
    img,
    sourceX, sourceY,
    sourceW, sourceH,
    imageX, imageY,
    imageW, imageH
);

// Decorative divider
ctx.strokeStyle = gold;
ctx.lineWidth = 2;

ctx.beginPath();
ctx.moveTo(495, 1490);
ctx.lineTo(585, 1490);
ctx.stroke();

// Empty space for Instagram link sticker

// Website
ctx.fillStyle = gold;
ctx.font = '500 24px "DM Sans", sans-serif';
ctx.fillText("REVIEWSBYDREA.COM", 540, 1750);



    // Export PNG
    return new Promise((resolve, reject) => {
        canvas.toBlob(blob => {
            if (blob) {
                resolve(blob);
            } else {
                reject(new Error("Could not generate story"));
            }
        }, "image/png");
    });
}

function setupStory(article, title, subject) {
    const button = document.getElementById("create-story");
    const status = document.getElementById("share-status");

    if (!button) return;

    let storyFile = null;
    let generating = false;

    button.addEventListener("click", async () => {
        if (generating) return;

        if (!storyFile) {
            generating = true;
            button.disabled = true;

            status.textContent = isEnglish
                ? "Creating your story..."
                : "Creando tu historia...";

            try {
                const blob = await generateStory(
                    article, title, subject
                );

                storyFile = new File(
                    [blob],
                    `reviewsbydrea-${article.slug || article.id}.png`,
                    { type: "image/png" }
                );

                status.textContent = isEnglish
                    ? "Story ready! Tap again to share or save."
                    : "¡Historia lista! Pulsa otra vez para compartir o guardar.";
const readyMessage = status.textContent;

setTimeout(() => {
    if (status.textContent === readyMessage) {
        status.textContent = "";
    }
}, 6000);
            } catch (error) {
                console.error(error);

                status.textContent = isEnglish
                    ? "Could not create the story."
                    : "No se ha podido crear la historia.";

            } finally {
                generating = false;
                button.disabled = false;
            }

            return;
        }

        if (
            navigator.share &&
            navigator.canShare?.({ files: [storyFile] })
        ) {
            try {
                await navigator.share({
                    files: [storyFile]
                });

                status.textContent = "";

                return;

            } catch (error) {
                if (error.name === "AbortError") return;
            }
        }

        // Download fallback
        const url = URL.createObjectURL(storyFile);
        const link = document.createElement("a");

        link.href = url;
        link.download = storyFile.name;

        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => URL.revokeObjectURL(url), 30000);

        status.textContent = isEnglish
            ? "Add the article link to your Instagram story."
            : "Añade el enlace del artículo a tu historia de Instagram.";
    });
}

loadArticle();
function formatInlineText(text) {
    return escapeHTML(text || "")
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
}