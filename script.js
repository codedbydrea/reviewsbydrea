
// =============================
// REVIEWSBYDREA.
// Films, feelings & soundtracks
// =============================

const grid = document.getElementById("reviews-grid");
const count = document.getElementById("review-count");
const filters = document.querySelectorAll(".filter");

let reviews = [];
let currentFilter = "all";
let activePlayer = null;
let currentPage = 0;
let searchQuery = "";
let showAllReviews = false;
// =============================
// IDIOMAS ES / EN
// =============================

const siteRoot = new URL("./", document.baseURI);

let currentLanguage = document.documentElement.lang === "en"
    ? "en"
    : "es";

const translations = {
    es: {
        navReviews: "Reseñas",
        navAbout: "Sobre mí",
        eyebrow: "UN DIARIO DE CINE PERSONAL",
        heroTitle: "Entre fotogramas<br><em>y dramas.</em>",
        heroSubtitle: "Opiniones poco objetivas y canciones muy bien elegidas.",
        heroCaption: "PELÍCULAS · SERIES · MÚSICA",
        reviewsTitle: "Mis reseñas.",
        all: "Todo",
        films: "Películas",
        series: "Series",
        search: "Buscar reseñas...",
        viewAll: "Ver todas las reseñas",
viewLess: "Ver menos",
        aboutEyebrow: "DETRÁS DE CÁMARAS",
        aboutTitle: "Películas. Opiniones. Temazos.",
        aboutText: "Un pequeño rincón de internet donde guardar las historias que me obsesionan y las canciones que me hacen volver a ellas.",
        footer: "Hecho con amor por las buenas historias."
    },

    en: {
        navReviews: "Reviews",
        navAbout: "About me",
        eyebrow: "A PERSONAL FILM DIARY",
        heroTitle: "Between frames<br><em>and drama.</em>",
        heroSubtitle: "Questionably objective opinions and impeccably chosen songs.",
        heroCaption: "FILMS · TV SERIES · MUSIC",
        reviewsTitle: "My reviews.",
        all: "All",
        films: "Films",
        series: "TV series",
        search: "Search reviews...",
        viewAll: "View all reviews",
viewLess: "View less",
        aboutEyebrow: "BEHIND THE SCENES",
        aboutTitle: "Films. Opinions. Bangers.",
        aboutText: "A little corner of the internet to keep the stories I'm obsessed with and the songs that take me back to them.",
        footer: "Made with love for good stories."
    }
};

function applyLanguage() {

    const t = translations[currentLanguage];

    document.documentElement.lang = currentLanguage;

    document.querySelector('[data-i18n="navReviews"]').textContent = t.navReviews;
    document.querySelector('[data-i18n="navAbout"]').textContent = t.navAbout;

    document.querySelector(".hero .eyebrow").textContent = t.eyebrow;
    document.querySelector(".hero h1").innerHTML = t.heroTitle;
    document.querySelector(".hero p").textContent = t.heroSubtitle;
    document.querySelector(".hero-caption").textContent = t.heroCaption;

    document.querySelector(".section-heading h2").textContent = t.reviewsTitle;

    document.querySelector('[data-filter="all"]').textContent = t.all;
    document.querySelector('[data-filter="film"]').textContent = t.films;
    document.querySelector('[data-filter="series"]').textContent = t.series;

    document.getElementById("review-search").placeholder = t.search;
    document.getElementById("review-search").setAttribute("aria-label", t.search);

    document.querySelector(".about .eyebrow").textContent = t.aboutEyebrow;
    document.querySelector(".about h2").textContent = t.aboutTitle;
    document.querySelector(".about p").textContent = t.aboutText;

    document.querySelector(".footer span:last-child").textContent = t.footer;

    document.querySelectorAll(".lang-button").forEach(button => {

        const isActive = button.dataset.lang === currentLanguage;

        button.classList.toggle("active", isActive);
        button.setAttribute("aria-pressed", String(isActive));

    });
}

document.querySelectorAll(".lang-button").forEach(button => {

    button.addEventListener("click", () => {

        const language = button.dataset.lang;

        if (language === currentLanguage) return;

        const destination = new URL(
            language === "en" ? "en/" : "./",
            siteRoot
        );


        window.location.assign(destination.href);

    });
});

const searchInput = document.getElementById("review-search");
const sortSelect = document.getElementById("review-sort");

let currentSort = localStorage.getItem("reviewSort") === "newest"
    ? "newest"
    : "oldest";

sortSelect.value = currentSort;

sortSelect.options[0].textContent =
    currentLanguage === "en" ? "Oldest first" : "Más antiguas";

sortSelect.options[1].textContent =
    currentLanguage === "en" ? "Newest first" : "Más recientes";

sortSelect.setAttribute(
    "aria-label",
    currentLanguage === "en" ? "Sort reviews" : "Ordenar reseñas"
);

sortSelect.addEventListener("change", () => {
    currentSort = sortSelect.value;
    localStorage.setItem("reviewSort", currentSort);
    currentPage = 0;
    renderReviews();
});
const journalNavigation = document.getElementById("journal-navigation");
const prevPage = document.getElementById("prev-page");
const nextPage = document.getElementById("next-page");
prevPage.setAttribute(
    "aria-label",
    currentLanguage === "en"
        ? "Previous page"
        : "Página anterior"
);

nextPage.setAttribute(
    "aria-label",
    currentLanguage === "en"
        ? "Next page"
        : "Página siguiente"
);
const pageIndicator = document.getElementById("page-indicator");
const viewAllButton = document.getElementById("view-all");
const mobileView = window.matchMedia("(max-width: 600px)");

function getPageSize() {
    return mobileView.matches ? 1 : 6;
}

// Cargar las reseñas

async function loadReviews() {
    try {
        const response = await fetch("reviews.json");

        if (!response.ok) {
            throw new Error("Could not load reviews.");
        }

        reviews = await response.json();

        reviews.sort((a, b) =>
            a.date.localeCompare(b.date)
        );

        renderReviews();

    } catch (error) {
        console.error(error);
        grid.textContent = "No se han podido cargar las reseñas.";
    }
}

// Proteger el contenido

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// Formato de fecha

function formatDate(date) {
    return new Date(date + "T12:00:00")
        .toLocaleDateString(currentLanguage === "en" ? "en-GB" : "es-ES", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
}

// Mostrar las reseñas

function renderReviews() {

    closeGalleryPlayer();

    const visibleReviews = reviews.filter(review => {

    const matchesFilter =
        currentFilter === "all" ||
        review.type === currentFilter;

    const matchesSearch = review.title
        .toLowerCase()
        .includes(searchQuery);

    return matchesFilter && matchesSearch;
});
visibleReviews.sort((a, b) =>
    currentSort === "newest"
        ? b.date.localeCompare(a.date)
        : a.date.localeCompare(b.date)
);
const pageSize = getPageSize();

const totalPages = Math.max(
    1,
    Math.ceil(visibleReviews.length / pageSize)
);

currentPage = Math.max(
    0,
    Math.min(currentPage, totalPages - 1)
);

const start = currentPage * pageSize;

const pageReviews = showAllReviews
    ? visibleReviews
    : visibleReviews.slice(start, start + pageSize);

journalNavigation.hidden =
    showAllReviews || totalPages <= 1;

viewAllButton.hidden =
    !showAllReviews && totalPages <= 1;

viewAllButton.textContent = showAllReviews
    ? translations[currentLanguage].viewLess
    : translations[currentLanguage].viewAll;

viewAllButton.setAttribute(
    "aria-expanded",
    String(showAllReviews)
);

prevPage.disabled = currentPage === 0;

nextPage.disabled = currentPage >= totalPages - 1;

pageIndicator.textContent =
    `${currentPage + 1} / ${totalPages}`;

    count.textContent =
    `${visibleReviews.length} ${
        currentLanguage === "en"
            ? (visibleReviews.length === 1 ? "review" : "reviews")
            : (visibleReviews.length === 1 ? "reseña" : "reseñas")
    }`;

    grid.innerHTML = "";

    if (visibleReviews.length === 0) {
        grid.textContent = currentLanguage === "en"
    ? "No reviews around here yet."
    : "No hay reseñas por aquí todavía.";
        return;
    }

    pageReviews.forEach(review => {

        const card = document.createElement("article");

        card.className = "review-card";

        card.innerHTML = `
            <div class="review-open">

                <div class="review-artwork">

    <div class="film-frame">
        <img
            class="film-photo"
            src="${escapeHTML(review.image)}"
            alt="${escapeHTML(review.title)}"
            loading="lazy"
        >
    </div>

    <h3 class="artwork-title">
        ${escapeHTML(review.title)}
    </h3>

    <p class="artwork-genre">
        ${review.year} / ${escapeHTML(currentLanguage === "en" ? (review.genreEn || review.genre) : review.genre)}
    </p>

    <p class="artwork-text">
        ${escapeHTML(currentLanguage === "en" ? (review.reviewEn || review.review) : review.review)}
    </p>

    <div class="artwork-stars"
     aria-label="${review.rating} ${currentLanguage === "en"
    ? "out of 5 stars"
    : "de 5 estrellas"}">

    ${Array.from({ length: 5 }, (_, i) => {
        const fill = Math.max(
            0, Math.min(1, Number(review.rating) - i)
        ) * 100;

        return `<span class="artwork-star">★<span class="artwork-star-fill" style="width: ${fill}%">★</span></span>`;
    }).join("")}

</div>

</div>

                <div class="review-info">
    <p class="review-meta">
        ${escapeHTML(review.title)} ·
        ${review.type === "film"
    ? (currentLanguage === "en" ? "Film" : "Película")
    : (currentLanguage === "en" ? "TV series" : "Serie")}
        ${formatDate(review.date)}
    </p>
</div>

</div>

            <div class="gallery-player"></div>
        `;


        const player = card.querySelector(".gallery-player");

loadMusic(review.song, player);

                grid.appendChild(card);
    });

    requestAnimationFrame(fitReviewText);
}
// Ajustar automáticamente el texto de las reseñas

function fitReviewText() {
document.querySelectorAll(".artwork-title").forEach(title => {

    title.style.fontSize = "";

    let fontSize = parseFloat(
        getComputedStyle(title).fontSize
    );

    while (
        title.scrollWidth > title.clientWidth &&
        fontSize > 8
    ) {
        fontSize -= 0.25;
        title.style.fontSize = fontSize + "px";
    }
});
    document.querySelectorAll(".artwork-text").forEach(text => {

        text.style.fontSize = "";

        let fontSize = parseFloat(
            getComputedStyle(text).fontSize
        );

        while (
            text.scrollHeight > text.clientHeight &&
            fontSize > 8
        ) {
            fontSize -= 0.25;
            text.style.fontSize = fontSize + "px";
        }

    });

}

window.addEventListener("resize", fitReviewText);

document.fonts.ready.then(fitReviewText);
// Cerrar reproductor de la galería

function closeGalleryPlayer() {

    if (!activePlayer) return;

    const previous = activePlayer;

    activePlayer = null;

    previous.audio.pause();
    previous.play.disabled = false;
    previous.play.innerHTML = PLAY_ICON;
}

// Filtros

filters.forEach(filter => {

    filter.addEventListener("click", () => {

        filters.forEach(button => {
            button.classList.remove("active");
        });

        filter.classList.add("active");

        currentFilter = filter.dataset.filter;

currentPage = 0;

renderReviews();
    });
});


// Comprobar enlaces de Apple Music

function validMusicURL(value, hostname) {
    try {
        const url = new URL(value);

        return url.protocol === "https:" &&
            url.hostname === hostname
            ? url
            : null;

    } catch {
        return null;
    }
}


// =============================
// ITUNES MINI PLAYER
// =============================

function lookupTrack(trackId) {

    return new Promise((resolve, reject) => {

        const callback = "itunes_" +
            Math.random().toString(36).slice(2);

        const script = document.createElement("script");

        const timeout = setTimeout(() => {
            cleanup();
            reject(new Error("Timeout"));
        }, 12000);

        function cleanup() {
            clearTimeout(timeout);
            script.remove();
            delete window[callback];
        }

        window[callback] = data => {

            const track = data.results?.find(item =>
                String(item.trackId) === String(trackId) &&
                item.previewUrl
            );

            cleanup();

            if (track) resolve(track);
            else reject(new Error("Preview unavailable"));
        };

        script.onerror = () => {
            cleanup();
            reject(new Error("Connection error"));
        };

        script.src =
            "https://itunes.apple.com/lookup?id=" +
            encodeURIComponent(trackId) +
            "&country=ES&callback=" + callback;

        document.head.appendChild(script);
    });
}
const PLAY_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5L19 12L8 19Z" fill="currentColor"/></svg>`;

const PAUSE_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5H10V19H7ZM14 5H17V19H14Z" fill="currentColor"/></svg>`;

const LINK_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18L18 6M6 6H18V18" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
function loadMusic(song, player) {

    const en = currentLanguage === "en";

    player.innerHTML = `
        <div class="itunes-mini">

            <div class="itunes-track">

                <button class="itunes-play"
                        type="button"
                        aria-label="${en ? "Play" : "Reproducir"}">
                    ${PLAY_ICON}
                </button>

                <div class="itunes-info">
                    <div class="itunes-title">
                        ${escapeHTML(song.title)}
                    </div>
                    <div class="itunes-artist">
                        ${escapeHTML(song.artist)}
                    </div>
                </div>

                <span class="itunes-time">0:00</span>

            </div>

            <input class="itunes-progress"
                   type="range"
                   min="0"
                   max="100"
                   step="0.1"
                   value="0"
                   disabled
                   aria-label="${en ? "Playback position" : "Posición de reproducción"}">

            <div class="itunes-credits">
                <span>Provided courtesy of iTunes</span>
                <a class="itunes-link"
                   target="_blank"
                   rel="noopener noreferrer">
                    iTunes ${LINK_ICON}
                </a>
            </div>

            <p class="itunes-message" hidden></p>

            <audio preload="none"></audio>

        </div>
    `;

    const audio = player.querySelector("audio");
    const play = player.querySelector(".itunes-play");
    const progress = player.querySelector(".itunes-progress");
    const time = player.querySelector(".itunes-time");
    const link = player.querySelector(".itunes-link");
    const message = player.querySelector(".itunes-message");

    const state = { audio, play, player };

    let loaded = false;
    let loading = false;
let startTime = 0;
let endTime = 0;

function updateClipBounds() {

    const duration = audio.duration;

    if (!Number.isFinite(duration) || duration <= 0) {
        return;
    }

    startTime = Math.max(
        0,
        Math.min(
            Number(song.clipStart) || 0,
            Math.max(0, duration - 0.5)
        )
    );

    endTime = Math.min(
        duration,
        Math.max(
            startTime + 0.5,
            song.clipEnd == null
                ? duration
                : Number(song.clipEnd) || duration
        )
    );
}
    const originalURL = validMusicURL(
        song.url,
        "music.apple.com"
    );

    if (originalURL) {
        link.href = originalURL.href;
    } else {
        link.hidden = true;
    }

    function formatTime(seconds) {

        seconds = Math.max(0, Math.floor(seconds || 0));

        return Math.floor(seconds / 60) + ":" +
            String(seconds % 60).padStart(2, "0");
    }

    play.addEventListener("click", async () => {

        if (loading) return;

        if (!audio.paused) {
            audio.pause();
            return;
        }

        if (activePlayer !== state) {
            closeGalleryPlayer();
            activePlayer = state;
        }

        message.hidden = true;

        try {

            if (!loaded) {

                loading = true;
                play.disabled = true;
                play.textContent = "…";

                const trackId = song.itunesId ||
                    originalURL?.searchParams.get("i") ||
                    song.url?.match(/\/(\d+)(?:\?|$)/)?.[1];

                if (!trackId) {
                    throw new Error("Missing track ID");
                }

                const track = await lookupTrack(trackId);

                if (
                    activePlayer !== state ||
                    !player.isConnected
                ) return;

                const previewURL = new URL(track.previewUrl);

                if (
                    previewURL.protocol !== "https:" ||
                    !previewURL.hostname.endsWith(".apple.com")
                ) {
                    throw new Error("Invalid preview URL");
                }

                const storeURL = new URL(track.trackViewUrl);

                if (
                    storeURL.protocol === "https:" &&
                    ["music.apple.com", "itunes.apple.com"]
                        .includes(storeURL.hostname)
                ) {
                    link.href = storeURL.href;
                    link.hidden = false;
                }

                audio.src = previewURL.href;

                loaded = true;
            }

            if (
                activePlayer !== state ||
                !player.isConnected
            ) return;

            if (
    audio.currentTime < startTime ||
    (endTime > 0 && audio.currentTime >= endTime)
) {
    audio.currentTime = startTime;
}

await audio.play();

            if (
                activePlayer !== state ||
                !player.isConnected
            ) {
                audio.pause();
            }

        } catch (error) {

            if (
                activePlayer !== state ||
                !player.isConnected
            ) return;

            message.textContent = loaded
                ? (en ? "Press play again." : "Pulsa reproducir de nuevo.")
                : (en ? "Preview unavailable." : "Muestra no disponible.");

            message.hidden = false;
            play.innerHTML = PLAY_ICON;

            console.error(error);

        } finally {

            loading = false;
            play.disabled = false;

            if (audio.paused) {
                play.innerHTML = PLAY_ICON;
            }
        }
    });

    audio.addEventListener("play", () => {

        play.innerHTML = PAUSE_ICON;

        play.setAttribute(
            "aria-label",
            en ? "Pause" : "Pausar"
        );
    });

    audio.addEventListener("pause", () => {

        play.innerHTML = PLAY_ICON;

        play.setAttribute(
            "aria-label",
            en ? "Play" : "Reproducir"
        );
    });

    audio.addEventListener("loadedmetadata", () => {

    updateClipBounds();

    audio.currentTime = startTime;

    progress.disabled = false;
    progress.value = 0;
    time.textContent = "0:00";
});

function finishClip() {

    audio.pause();
    audio.currentTime = startTime;

    progress.value = 0;
    time.textContent = "0:00";
    play.innerHTML = PLAY_ICON;
}

audio.addEventListener("timeupdate", () => {

    if (!Number.isFinite(audio.duration)) return;

    if (endTime <= startTime) return;

    if (audio.currentTime >= endTime) {
        finishClip();
        return;
    }

    const elapsed = Math.max(
        0, audio.currentTime - startTime
    );

    const clipDuration = endTime - startTime;

    progress.value = elapsed / clipDuration * 100;

    time.textContent = formatTime(elapsed);
});

progress.addEventListener("input", () => {

    if (!Number.isFinite(audio.duration)) return;

    const clipDuration = endTime - startTime;

    if (clipDuration <= 0) return;

    audio.currentTime = startTime +
        progress.value / 100 * clipDuration;
});

audio.addEventListener("ended", finishClip);

    audio.addEventListener("error", () => {

        loaded = false;
        progress.disabled = true;
        play.innerHTML = PLAY_ICON;

        message.textContent = en
            ? "Audio unavailable. Try again."
            : "Audio no disponible. Inténtalo de nuevo.";

        message.hidden = false;
    });
}



// =============================
// JOURNAL NAVIGATION
// =============================

// Buscador

searchInput.addEventListener("input", () => {

    searchQuery = searchInput.value
        .trim()
        .toLowerCase();

    currentPage = 0;

    renderReviews();
});
// Ver todas las reseñas / Ver menos

viewAllButton.addEventListener("click", () => {

    showAllReviews = !showAllReviews;

    currentPage = 0;

    renderReviews();

    if (!showAllReviews) {
        document.getElementById("journal").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
});
// Página anterior

prevPage.addEventListener("click", () => {

    if (currentPage > 0) {

        currentPage--;

        renderReviews();
    }
});

// Página siguiente

nextPage.addEventListener("click", () => {

    if (!nextPage.disabled) {

        currentPage++;

        renderReviews();
    }
});

// Adaptar la galería al tamaño de pantalla

mobileView.addEventListener("change", () => {

    currentPage = 0;

    renderReviews();
});

// Deslizamiento lateral en móvil

let touchStartX = 0;
let touchStartY = 0;

grid.addEventListener("touchstart", event => {

    touchStartX = event.changedTouches[0].screenX;
    touchStartY = event.changedTouches[0].screenY;

}, { passive: true });

grid.addEventListener("touchend", event => {

    if (!mobileView.matches || showAllReviews) return;
if (event.target.closest(".gallery-player")) return;
    const touchEndX =
        event.changedTouches[0].screenX;

    const touchEndY =
        event.changedTouches[0].screenY;

    const distanceX = touchStartX - touchEndX;
    const distanceY = touchStartY - touchEndY;

    if (
        Math.abs(distanceX) < 50 ||
        Math.abs(distanceX) <= Math.abs(distanceY)
    ) return;

    if (distanceX > 0 && !nextPage.disabled) {

        currentPage++;

        renderReviews();

    } else if (distanceX < 0 && currentPage > 0) {

        currentPage--;

        renderReviews();
    }

}, { passive: true });

// Iniciar la web

applyLanguage();
loadReviews();
// =============================
// EMAIL CONTACT
// =============================

const emailToggle = document.querySelector(".email-toggle");
const emailPopup = document.getElementById("email-popup");
const copyEmail = document.getElementById("copy-email");
const emailFeedback = document.getElementById("email-feedback");

const contactEmail = "codedbydrea@gmail.com";
const emailEnglish = currentLanguage === "en";

let emailFeedbackTimer;

document.getElementById("email-label").textContent =
    emailEnglish ? "CONTACT" : "CONTACTO";

copyEmail.textContent =
    emailEnglish ? "Copy" : "Copiar";

function closeEmailPopup() {
    emailPopup.hidden = true;
    emailToggle.setAttribute("aria-expanded", "false");
}

emailToggle.addEventListener("click", () => {
    emailPopup.hidden = !emailPopup.hidden;

    emailToggle.setAttribute(
        "aria-expanded",
        String(!emailPopup.hidden)
    );
});

document.addEventListener("click", event => {
    if (
        !emailPopup.contains(event.target) &&
        !emailToggle.contains(event.target)
    ) {
        closeEmailPopup();
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !emailPopup.hidden) {
        closeEmailPopup();
        emailToggle.focus();
    }
});

copyEmail.addEventListener("click", async () => {
    clearTimeout(emailFeedbackTimer);

    try {
        await navigator.clipboard.writeText(contactEmail);

        emailFeedback.textContent =
            emailEnglish ? "Copied!" : "¡Copiado!";

    } catch {
        emailFeedback.textContent =
            emailEnglish
                ? "Please copy the address manually."
                : "Copia la dirección manualmente.";
    }

    emailFeedbackTimer = setTimeout(() => {
        emailFeedback.textContent = "";
    }, 2500);
});