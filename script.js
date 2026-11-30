
// =============================
// REVIEWSBYDREA.
// Films, feelings & soundtracks
// =============================

const grid = document.getElementById("reviews-grid");
const count = document.getElementById("review-count");
const filters = document.querySelectorAll(".filter");
const modal = document.getElementById("review-modal");
const modalContent = document.getElementById("modal-content");
const closeModal = document.getElementById("close-modal");

let reviews = [];
let currentFilter = "all";
let activePlayer = null;
let currentPage = 0;
let searchQuery = "";

const searchInput = document.getElementById("review-search");
const journalNavigation = document.getElementById("journal-navigation");
const prevPage = document.getElementById("prev-page");
const nextPage = document.getElementById("next-page");
const pageIndicator = document.getElementById("page-indicator");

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
        grid.textContent = "Unable to load reviews.";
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
        .toLocaleDateString("en-GB", {
            day: "numeric",
            month: "long",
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

const pageReviews = visibleReviews.slice(
    start,
    start + pageSize
);

journalNavigation.hidden = totalPages <= 1;

prevPage.disabled = currentPage === 0;

nextPage.disabled = currentPage >= totalPages - 1;

pageIndicator.textContent =
    `${currentPage + 1} / ${totalPages}`;

    count.textContent =
        `${visibleReviews.length} ${
            visibleReviews.length === 1
                ? "review"
                : "reviews"
        }`;

    grid.innerHTML = "";

    if (visibleReviews.length === 0) {
        grid.textContent = "Nothing here yet.";
        return;
    }

    pageReviews.forEach(review => {

        const card = document.createElement("article");

        card.className = "review-card";

        card.innerHTML = `
            <button class="review-open" type="button">

                <img
                    class="review-image"
                    src="${escapeHTML(review.image)}"
                    alt="Reseña de ${escapeHTML(review.title)}"
                    loading="lazy"
                >

                <div class="review-info">

                    <h3>${escapeHTML(review.title)}</h3>

                    <p class="review-meta">
                        ${escapeHTML(review.year)} ·
                        ${review.type === "film" ? "Film" : "Series"}
                        · ${formatDate(review.date)}
                    </p>

                </div>

            </button>

            <button
                class="soundtrack-toggle"
                type="button"
                aria-expanded="false"
            >
                <span class="track-name">
                    ♫ ${escapeHTML(review.song.title)}
                    — ${escapeHTML(review.song.artist)}
                </span>

                <span class="track-arrow">⌄</span>
            </button>

            <div class="gallery-player" hidden></div>
        `;

        const openButton =
            card.querySelector(".review-open");

        const toggle =
            card.querySelector(".soundtrack-toggle");

        const player =
            card.querySelector(".gallery-player");

        openButton.addEventListener("click", () => {
            openReview(review);
        });

        toggle.addEventListener("click", () => {

            if (activePlayer?.player === player) {
                closeGalleryPlayer();
                return;
            }

            closeGalleryPlayer();

            player.hidden = false;
            toggle.setAttribute("aria-expanded", "true");

            activePlayer = { player, toggle };

            loadMusic(review.song, player, false);
        });

        grid.appendChild(card);
    });
}

// Cerrar reproductor de la galería

function closeGalleryPlayer() {

    if (!activePlayer) return;

    activePlayer.player.innerHTML = "";
    activePlayer.player.hidden = true;

    activePlayer.toggle.setAttribute(
        "aria-expanded",
        "false"
    );

    activePlayer = null;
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

// Abrir una reseña

function openReview(review) {

    closeGalleryPlayer();

    modalContent.innerHTML = `
        <div class="modal-layout">

            <img
                class="modal-image"
                src="${escapeHTML(review.image)}"
                alt="Reseña de ${escapeHTML(review.title)}"
            >

            <div class="modal-details">

                <span class="eyebrow">
                    ${review.type === "film" ? "FILM" : "SERIES"}
                    · ${escapeHTML(review.year)}
                </span>

                <h2>${escapeHTML(review.title)}</h2>

                <p>${escapeHTML(review.genre)}</p>

                <p style="color: var(--gold)">
                    ${escapeHTML(review.rating)} / 5 ★
                </p>

                <p>${formatDate(review.date)}</p>

                <div class="soundtrack">

                    <span class="eyebrow">
                        THE SOUNDTRACK
                    </span>

                    <div id="music-player"></div>

                </div>

            </div>

        </div>
    `;

    modal.setAttribute("aria-label", review.title);
    modal.showModal();
    modal.scrollTop = 0;

    loadMusic(
        review.song,
        document.getElementById("music-player")
    );
}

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

// Reproductor Apple Music

function loadMusic(song, player, showLink = true) {

    player.innerHTML = "";

    const embedURL = validMusicURL(
        song.appleMusic,
        "embed.music.apple.com"
    );

    if (embedURL) {

        const wrapper = document.createElement("div");
        wrapper.className = "player-wrapper";

        const loading = document.createElement("span");
        loading.className = "player-loading";
        loading.textContent = "Loading soundtrack…";

        const iframe = document.createElement("iframe");

        embedURL.searchParams.set("theme", "dark");

        iframe.title = `${song.title} — ${song.artist}`;
        iframe.allow = "autoplay; encrypted-media";
        iframe.loading = "eager";
        iframe.className = "apple-player";

        iframe.addEventListener("load", () => {
            wrapper.classList.add("loaded");
        });

        iframe.src = embedURL.href;

        wrapper.appendChild(loading);
        wrapper.appendChild(iframe);

        player.appendChild(wrapper);

    } else {

        const message = document.createElement("p");

        message.textContent =
            `${song.title} — ${song.artist}`;

        player.appendChild(message);
    }

    const songURL = validMusicURL(
        song.url,
        "music.apple.com"
    );

    if (songURL && (showLink || !embedURL)) {

        const link = document.createElement("a");

        link.href = songURL.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Listen on Apple Music ↗";
        link.className = "music-link";

        player.appendChild(link);
    }
}

// Cerrar la reseña

closeModal.addEventListener("click", () => {
    modal.close();
});

modal.addEventListener("close", () => {
    modalContent.innerHTML = "";
});

// Cerrar pulsando fuera

modal.addEventListener("click", event => {

    if (event.target === modal) {

        const rect = modal.getBoundingClientRect();

        if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
        ) {
            modal.close();
        }
    }
});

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

    if (!mobileView.matches) return;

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

loadReviews();
