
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

    const visibleReviews = reviews.filter(review =>
        currentFilter === "all" ||
        review.type === currentFilter
    );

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

    visibleReviews.forEach(review => {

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

// Iniciar la web

loadReviews();
