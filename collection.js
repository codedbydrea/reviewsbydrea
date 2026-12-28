
const reader = document.getElementById("collection-reader");
const isEnglish = document.documentElement.lang === "en";
const prefix = isEnglish ? "/en" : "";

const translations = {
    es: {
        eyebrow: "UNA COLECCIÓN DE REVIEWSBYDREA.",
        title: "título",
        titles: "títulos",
        updated: "Actualizada el",
        locale: "es-ES",
        types: {
            film: "Película",
            series: "Serie",
            miniseries: "Miniserie"
        },
        notFound: "No hemos encontrado esta colección.",
        error: "No se ha podido cargar la colección."
    },
    en: {
        eyebrow: "A REVIEWSBYDREA. COLLECTION",
        title: "title",
        titles: "titles",
        updated: "Updated on",
        locale: "en-GB",
        types: {
            film: "Film",
            series: "Series",
            miniseries: "Miniseries"
        },
        notFound: "We couldn't find this collection.",
        error: "The collection could not be loaded."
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

function renderItem(item, index) {

    const title = isEnglish
        ? item.titleEn || item.title
        : item.title;

    return `
        <li class="playlist-item">

            <span class="playlist-number">
                ${index + 1}
            </span>

            <img
                class="playlist-item-image"
                src="${escapeHTML(imagePath(item.image))}"
                alt="${escapeHTML(title)}"
                loading="lazy"
            >

            <div class="playlist-item-info">

                <h2 class="playlist-item-title">
                    ${escapeHTML(title)}
                </h2>

                <p class="playlist-item-meta">
                    ${escapeHTML(item.year)} ·
                    ${escapeHTML(t.types[item.type] || item.type)}
                </p>

            </div>

        </li>
    `;
}
function updateLanguageLinks(collection) {

    const slug = encodeURIComponent(collection.slug);

    document.querySelectorAll(".language-switch a")
        .forEach(link => {

            const language = link.textContent.trim();

            link.href = language === "EN"
                ? `/en/collections/${slug}/`
                : `/collections/${slug}/`;

        });
}
function renderCollection(collection) {

    const title = isEnglish
        ? collection.titleEn || collection.title
        : collection.title;

    const description = isEnglish
        ? collection.descriptionEn || collection.description
        : collection.description;

    const count = collection.items.length;

    document.title = `${title} — reviewsbydrea.`;
    updateLanguageLinks(collection);

    reader.innerHTML = `

        <section class="playlist-header">
<p class="playlist-eyebrow playlist-eyebrow-mobile">
    ${t.eyebrow}
</p>
            <img
                class="playlist-cover"
                src="${escapeHTML(imagePath(collection.image))}"
                alt="${escapeHTML(title)}"
            >

            <div class="playlist-details">

                <p class="playlist-eyebrow playlist-eyebrow-desktop">
                    ${t.eyebrow}
                </p>

                <h1 class="playlist-title">
    ${escapeHTML(title)}
</h1>

<p class="playlist-meta">
    ${isEnglish ? "By" : "Por"}
    ${escapeHTML(collection.author || "drea")} 🍒
    · ${count} ${count === 1 ? t.title : t.titles}
    · ${t.updated}
    ${formatDate(collection.updated || collection.date)}
</p>

${description ? `
    <p class="playlist-description">
        ${escapeHTML(description)}
    </p>
` : ""}

      

            </div>

        </section>

        <ol class="playlist-items">
            ${collection.items.map(renderItem).join("")}
        </ol>

<section class="collection-share">

    <p class="share-heading">
        ${isEnglish
            ? "Share this collection"
            : "Comparte esta colección"}
    </p>

    <div class="share-actions">

        <button type="button" id="share-collection"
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

        <button type="button" id="copy-collection"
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

    `;

    setupSharing(title);
    setupStory(collection, title);
}

async function loadCollection() {

    try {

        const params = new URLSearchParams(window.location.search);

        const id = document.body.dataset.collectionId
            || params.get("id");

        const response = await fetch("/collections.json");

        if (!response.ok) {
            throw new Error(t.error);
        }

        const collections = await response.json();

        const collection = collections.find(item =>
            item.id === id || item.slug === id
        );

        if (!collection) {
            reader.textContent = t.notFound;
            return;
        }
if (!document.body.dataset.collectionId && collection.slug) {

    window.location.replace(
        `${prefix}/collections/${encodeURIComponent(collection.slug)}/`
    );

    return;
}
        renderCollection(collection);

    } catch (error) {

        console.error(error);
        reader.textContent = t.error;

    }
}

/* =============================
   COLLECTION SHARING
   ============================= */

function showShareStatus(message, duration = 0) {

    const status = document.getElementById("share-status");

    clearTimeout(status.messageTimer);

    status.textContent = message;

    if (duration) {
        status.messageTimer = setTimeout(() => {
            status.textContent = "";
        }, duration);
    }
}

async function copyCollectionLink() {

    try {

        await navigator.clipboard.writeText(
            window.location.href
        );

        showShareStatus(
            isEnglish
                ? "Link copied!"
                : "¡Enlace copiado!",
            3000
        );

    } catch {

        showShareStatus(
            isEnglish
                ? "Please copy the URL from your browser."
                : "Copia el enlace desde tu navegador.",
            4000
        );

    }
}

function setupSharing(title) {

    const shareButton =
        document.getElementById("share-collection");

    const copyButton =
        document.getElementById("copy-collection");

    copyButton.addEventListener(
        "click",
        copyCollectionLink
    );

    shareButton.addEventListener("click", async () => {

        if (navigator.share) {

            try {

                await navigator.share({
                    title: title,
                    url: window.location.href
                });

            } catch (error) {

                if (error.name !== "AbortError") {

                    showShareStatus(
                        isEnglish
                            ? "Try copying the link instead."
                            : "Prueba a copiar el enlace.",
                        4000
                    );

                }
            }

        } else {

            await copyCollectionLink();

        }
    });
}

/* =============================
   COLLECTION STORY GENERATOR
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

async function generateStory(collection, title) {

    await Promise.all([
        document.fonts.load('400 76px "Playfair Display"'),
        document.fonts.load('italic 400 76px "Playfair Display"'),
        document.fonts.load('500 26px "DM Sans"'),
        document.fonts.load('400 27px "DM Sans"')
    ]);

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

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Brand

    ctx.fillStyle = cream;
    ctx.font = '400 52px "Playfair Display", Georgia, serif';
    ctx.fillText("reviewsbydrea.", 540, 195);

    // Cherries

    ctx.font = '76px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
    ctx.fillText("🍒", 540, 310);

    // Eyebrow

    ctx.fillStyle = gold;
    ctx.font = '500 26px "DM Sans", sans-serif';

    ctx.fillText(
        isEnglish
            ? "A PERSONAL FILM COLLECTION"
            : "UNA COLECCIÓN DE CINE",
        540,
        420,
        900
    );

    // Square collection cover

    const img = new Image();

    img.crossOrigin = "anonymous";
    img.src = imagePath(collection.image);

    await img.decode();

    const imageSize = 700;
    const imageX = 190;
    const imageY = 485;

    const sourceSize = Math.min(
        img.naturalWidth,
        img.naturalHeight
    );

    const sourceX =
        (img.naturalWidth - sourceSize) / 2;

    const sourceY =
        (img.naturalHeight - sourceSize) / 2;

    ctx.drawImage(
        img,
        sourceX,
        sourceY,
        sourceSize,
        sourceSize,
        imageX,
        imageY,
        imageSize,
        imageSize
    );

    // Collection title

    let fontSize = 80;
    let lines;

    do {

        ctx.font =
            `400 ${fontSize}px "Playfair Display", Georgia, serif`;

        lines = wrapStoryText(ctx, title, 860);

        if (
            lines.length * fontSize * 1.18 <= 230 &&
            lines.every(line =>
                ctx.measureText(line).width <= 860
            )
        ) {
            break;
        }

        fontSize -= 2;

    } while (fontSize > 24);

    const lineHeight = fontSize * 1.18;
    const titleCenter = 1325;

    const startY =
        titleCenter -
        ((lines.length - 1) * lineHeight) / 2;

    lines.forEach((line, index) => {

        const lastLine =
            lines.length > 1 &&
            index === lines.length - 1;

        ctx.fillStyle = lastLine ? gold : cream;

        ctx.font = lastLine
            ? `italic 400 ${fontSize}px "Playfair Display", Georgia, serif`
            : `400 ${fontSize}px "Playfair Display", Georgia, serif`;

        ctx.fillText(
            line,
            540,
            startY + index * lineHeight,
            860
        );
    });

    // Collection metadata

    const count = collection.items.length;

    const meta =
        `${isEnglish ? "By" : "Por"} ` +
        `${collection.author || "drea"} 🍒 · ` +
        `${count} ${count === 1 ? t.title : t.titles}`;

    ctx.fillStyle = "#A49E94";
    ctx.font = '400 27px "DM Sans", sans-serif';

    const metaY = startY + (lines.length - 1) * lineHeight
    + fontSize / 2 + 55;

ctx.fillText(meta, 540, metaY, 900);

    // Decorative divider

    ctx.strokeStyle = gold;
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(495, metaY + 65);
    ctx.lineTo(585, metaY + 65);
    ctx.stroke();

    // Website

    ctx.fillStyle = gold;
    ctx.font = '500 24px "DM Sans", sans-serif';

    ctx.fillText(
        "REVIEWSBYDREA.COM",
        540,
        1705
    );

    // Empty space for Instagram link sticker

    // Export PNG

    return new Promise((resolve, reject) => {

        canvas.toBlob(blob => {

            if (blob) {

                resolve(blob);

            } else {

                reject(
                    new Error("Could not generate story")
                );

            }

        }, "image/png");
    });
}

function setupStory(collection, title) {

    const button =
        document.getElementById("create-story");

    if (!button) return;

    let storyFile = null;
    let generating = false;

    button.addEventListener("click", async () => {

        if (generating) return;

        if (!storyFile) {

            generating = true;
            button.disabled = true;

            showShareStatus(
                isEnglish
                    ? "Creating your story..."
                    : "Creando tu historia..."
            );

            try {

                const blob = await generateStory(
                    collection,
                    title
                );

                storyFile = new File(
                    [blob],
                    `reviewsbydrea-${collection.slug || collection.id}.png`,
                    { type: "image/png" }
                );

                showShareStatus(
                    isEnglish
                        ? "Story ready! Tap again to share or save."
                        : "¡Historia lista! Pulsa otra vez para compartir o guardar.",
                    6000
                );

            } catch (error) {

                console.error(error);

                showShareStatus(
                    isEnglish
                        ? "Could not create the story."
                        : "No se ha podido crear la historia.",
                    4000
                );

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

                showShareStatus("");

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

        setTimeout(
            () => URL.revokeObjectURL(url),
            30000
        );

        showShareStatus(
            isEnglish
                ? "Add the collection link to your Instagram story."
                : "Añade el enlace de la colección a tu historia de Instagram.",
            6000
        );
    });
}

loadCollection();
