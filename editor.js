
// PRIVATE STUDIO — reviewsbydrea.

const $ = id => document.getElementById(id);

let reviews = [];
let editingId = null;

const storageKey = "reviewsbydrea-studio-v2";

const modal = $("editor-modal");
const form = $("review-form");

// CARGAR RESEÑAS

async function loadReviews() {
    try {
        const saved = localStorage.getItem(storageKey);

        if (saved !== null) {
            reviews = JSON.parse(saved);
        } else {
            const response = await fetch("reviews.json");

            if (!response.ok) {
                throw new Error("Could not load reviews");
            }

            reviews = await response.json();
        }

        renderReviews();
    } catch (error) {
        console.error(error);
        $("editor-list").textContent =
            "Could not load your reviews.";
    }
}

// GUARDAR CAMBIOS

function saveReviews() {
    try {
        localStorage.setItem(
            storageKey,
            JSON.stringify(reviews)
        );
        return true;
    } catch (error) {
        alert("Could not save. Browser storage may be full.");
        return false;
    }
}

// ESTADÍSTICAS

function updateStats() {
    $("total-reviews").textContent = reviews.length;

    $("total-films").textContent =
        reviews.filter(r => r.type === "film").length;

    $("total-series").textContent =
        reviews.filter(r => r.type === "series").length;

    const average = reviews.length
        ? reviews.reduce(
            (sum, r) => sum + Number(r.rating), 0
          ) / reviews.length
        : null;

    $("average-rating").textContent =
        average !== null
            ? average.toFixed(1) + " ★"
            : "—";
}

// MOSTRAR RESEÑAS

function renderReviews() {
    updateStats();

    const search = $("search-reviews")
        .value.toLowerCase();

    const filter = $("filter-reviews").value;

    const filtered = reviews
        .filter(r => {
            const matchesSearch =
                r.title.toLowerCase().includes(search);

            const matchesFilter =
                filter === "all" ||
                filter === "" ||
                r.type === filter;

            return matchesSearch && matchesFilter;
        })
        .sort((a, b) =>
            b.date.localeCompare(a.date)
        );

    const list = $("editor-list");
    list.replaceChildren();

    if (!filtered.length) {
        list.textContent = "No reviews found.";
        return;
    }

    filtered.forEach(r => {
        const card = document.createElement("article");
        card.className = "editor-card";

        const image = document.createElement("img");
        image.src = r.image;
        image.alt = r.title;

        const info = document.createElement("div");
        info.className = "editor-card-info";

        const title = document.createElement("h3");
        title.textContent = r.title;

        const details = document.createElement("p");
        details.textContent =
            `${r.year} · ${r.type === "film"
                ? "Film" : "Series"} · ${r.date}`;

        const rating = document.createElement("p");
        rating.className = "rating";
        rating.textContent = `${r.rating} / 5 ★`;

        const song = document.createElement("p");
        song.textContent = r.song?.title
            ? `♫ ${r.song.title} — ${r.song.artist}`
            : "No soundtrack";

        info.append(title, details, rating, song);

        const actions = document.createElement("div");
        actions.className = "editor-actions";

        const edit = document.createElement("button");
        edit.textContent = "Edit";
        edit.onclick = () => openEditor(r.id);

        const remove = document.createElement("button");
        remove.textContent = "Delete";
        remove.className = "delete-button";
        remove.onclick = () => deleteReview(r.id);

        actions.append(edit, remove);
        card.append(image, info, actions);
        list.append(card);
    });
}

// ABRIR EDITOR

function openEditor(id = null) {
    form.reset();
    resetMusicSearch();
    editingId = id;

    $("review-id").value = id || "";
    $("image-preview").removeAttribute("src");
    $("image-preview").style.display = "none";

    $("form-title").textContent =
        id ? "Edit review." : "New review.";

    if (id) {
        const r = reviews.find(item => item.id === id);

        $("title").value = r.title;
        $("type").value = r.type;
        $("year").value = r.year;
        $("genre").value = r.genre;
        $("genre-en").value = r.genreEn || "";
        $("rating").value = r.rating;
        $("date").value = r.date;
        $("image").value = r.image;
        $("review").value = r.review || "";
        $("review-en").value = r.reviewEn || "";

        $("song-title").value = r.song?.title || "";
        $("song-artist").value = r.song?.artist || "";
        $("song-url").value = r.song?.url || "";
        $("song-id").value = r.song?.itunesId || "";
        restoreSavedClip(r.song);
        if (r.image) {
            $("image-preview").src = r.image;
            $("image-preview").style.display = "block";
        }
    } else {
        const now = new Date();

        const localDate = new Date(
            now.getTime() -
            now.getTimezoneOffset() * 60000
        );

        $("date").value =
            localDate.toISOString().slice(0, 10);

        $("rating").value = "5";
    }

    previewLanguage = "es";

modal.showModal();

updateLivePhoto($("image").value);
updateLivePreview();
}

// PREVISUALIZAR IMAGEN

$("image-file").addEventListener("change", event => {
    const file = event.target.files[0];

    if (!file) return;

    $("image").value = "images/" + file.name;

    const reader = new FileReader();

    reader.onload = () => {
    $("image-preview").src = reader.result;
    $("image-preview").style.display = "block";

    updateLivePhoto(reader.result);
};

    reader.readAsDataURL(file);

    alert(
        "Remember to copy this image into your images folder."
    );
});

$("image").addEventListener("input", () => {
    const path = $("image").value.trim();

    updateLivePhoto(path);
});

// CONVERTIR ENLACES DE APPLE MUSIC

function getAppleEmbed(url) {
    if (!url) return "";

    try {
        const link = new URL(url);

        if (
            link.hostname !== "music.apple.com" &&
            link.hostname !== "embed.music.apple.com"
        ) {
            return "";
        }

        link.protocol = "https:";
        link.hostname = "embed.music.apple.com";

        return link.href;
    } catch {
        return "";
    }
}

// CREAR Y EDITAR RESEÑAS

form.addEventListener("submit", event => {
    event.preventDefault();

    const title = $("title").value.trim();
    const songUrl = $("song-url").value.trim();
    const appleMusic = getAppleEmbed(songUrl);

    if (songUrl && !appleMusic) {
        alert("Please enter a valid Apple Music link.");
        return;
    }

    const previous = reviews.find(
        r => r.id === editingId
    );

    const entry = {
        ...previous,
        id: editingId || crypto.randomUUID(),
        title: title,
        type: $("type").value,
        year: Number($("year").value),
        genre: $("genre").value.trim(),
        genreEn: $("genre-en").value.trim(),
        rating: Number($("rating").value),
        date: $("date").value,
        image: $("image").value.trim(),
        review: $("review").value.trim(),
        reviewEn: $("review-en").value.trim(),

        song: {
    ...previous?.song,
    title: $("song-title").value.trim(),
    artist: $("song-artist").value.trim(),
    itunesId: $("song-id").value,
    clipStart: clipReady
    ? Number(clipStart.value)
    : (previous?.song?.clipStart ?? 0),

clipEnd: clipReady
    ? Number(clipEnd.value)
    : (previous?.song?.clipEnd ?? null),
    appleMusic: appleMusic,
    preview: "",
    url: songUrl
}
    };

    const backup = [...reviews];

    if (editingId) {
        reviews = reviews.map(r =>
            r.id === editingId ? entry : r
        );
    } else {
        reviews.push(entry);
    }

    if (!saveReviews()) {
        reviews = backup;
        return;
    }

    modal.close();
    renderReviews();
});

// ELIMINAR RESEÑAS

function deleteReview(id) {
    const review = reviews.find(r => r.id === id);

    if (!confirm(`Delete "${review.title}"?`)) return;

    const backup = [...reviews];

    reviews = reviews.filter(r => r.id !== id);

    if (!saveReviews()) {
        reviews = backup;
        return;
    }

    renderReviews();
}

// EXPORTAR CATÁLOGO

$("export-reviews").addEventListener("click", () => {
    const data = JSON.stringify(reviews, null, 4);

    const blob = new Blob([data], {
        type: "application/json"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "reviews.json";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
});

// BOTONES Y FILTROS

$("new-review").addEventListener("click", () => {
    openEditor();
});

$("close-editor").addEventListener("click", () => {
    modal.close();
});

$("cancel-editor").addEventListener("click", () => {
    modal.close();
});

$("search-reviews").addEventListener(
    "input", renderReviews
);

$("filter-reviews").addEventListener(
    "change", renderReviews
);
// LIVE REVIEW PREVIEW

let previewLanguage = "es";
function updateLivePreview() {
    updateLiveMusic();
    const english = previewLanguage === "en";

    const title = $("title").value.trim();
    const year = $("year").value;

    const genre = english
        ? $("genre-en").value.trim() || $("genre").value.trim()
        : $("genre").value.trim();

    const review = english
        ? $("review-en").value.trim() || $("review").value.trim()
        : $("review").value.trim();

    const rating = Number($("rating").value);

    $("live-title").textContent =
        title || "YOUR TITLE";

    $("live-genre").textContent =
        `${year || "Year"} / ${genre || "Genre"}`;

    $("live-review").textContent =
        review || "Your review goes here.";

    $("live-stars").innerHTML = Array.from(
    { length: 5 },
    (_, i) => {
        const fill = Math.max(
            0, Math.min(1, rating - i)
        ) * 100;

        return `<span class="artwork-star">★<span class="artwork-star-fill" style="width: ${fill}%">★</span></span>`;
    }
).join("");

    $("preview-es").classList.toggle(
        "active", !english
    );

    $("preview-en").classList.toggle(
        "active", english
    );

    $("preview-es").setAttribute(
        "aria-pressed", String(!english)
    );

    $("preview-en").setAttribute(
        "aria-pressed", String(english)
    );

    requestAnimationFrame(fitPreviewText);
}

function fitPreviewText() {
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
    const text = $("live-review");

    text.style.fontSize = "";

    let size = parseFloat(
        getComputedStyle(text).fontSize
    );

    while (
        text.scrollHeight > text.clientHeight &&
        size > 8
    ) {
        size = Math.max(8, size - 0.25);
        text.style.fontSize = `${size}px`;
    }
}

function updateLivePhoto(source) {
    const photo = $("live-photo");

    if (source) {
        photo.src = source;
        photo.style.display = "block";
    } else {
        photo.removeAttribute("src");
        photo.style.display = "none";
    }
}

form.addEventListener("input", updateLivePreview);
form.addEventListener("change", updateLivePreview);

$("preview-es").addEventListener("click", () => {
    previewLanguage = "es";
    updateLivePreview();
});

$("preview-en").addEventListener("click", () => {
    previewLanguage = "en";
    updateLivePreview();
});

window.addEventListener("resize", () => {
    if (modal.open) updateLivePreview();
});

document.fonts.ready.then(() => {
    if (modal.open) updateLivePreview();
});

// =============================
// ITUNES SOUNDTRACK SEARCH
// =============================

let musicRequest = 0;

const studioAudio = $("studio-audio");
const clipStart = $("clip-start");
const clipEnd = $("clip-end");

const clipAudio = new Audio();

let clipSource = "";
let clipLength = 30;
let clipReady = false;

function formatClipTime(seconds) {

    const minutes = Math.floor(seconds / 60);
    const remainder = seconds % 60;

    return minutes + ":" +
        remainder.toFixed(1).padStart(4, "0");
}

function updateClipLabels() {

    $("clip-start-value").textContent =
        formatClipTime(Number(clipStart.value));

    $("clip-end-value").textContent =
        formatClipTime(Number(clipEnd.value));

    $("clip-duration").textContent =
        (Number(clipEnd.value) -
         Number(clipStart.value)) + " seconds";
         updateLiveMusic();
}

function resetClip() {

    clipAudio.pause();

    clipStart.value = 0;
    clipEnd.value = clipLength;

    updateClipLabels();
}

function prepareClip(source, start = 0, end = null) {

    clipAudio.pause();

    clipSource = source;
    clipReady = false;

    $("clip-editor").hidden = false;
    $("play-clip").disabled = true;

    clipAudio.onloadedmetadata = () => {

        if (!Number.isFinite(clipAudio.duration)) return;

        clipLength = clipAudio.duration;

        clipStart.max = Math.max(0, clipLength - 1);
        clipEnd.max = clipLength;

        clipStart.value = Math.max(
            0, Math.min(start, clipLength - 1)
        );

        clipEnd.value = Math.min(
            clipLength,
            Math.max(Number(clipStart.value) + 1,
                end ?? clipLength)
        );

        clipReady = true;

        $("play-clip").disabled = false;

        updateClipLabels();
    };

    clipAudio.src = source;
    clipAudio.load();
}

clipStart.addEventListener("input", () => {

    clipAudio.pause();

    if (Number(clipStart.value) >= Number(clipEnd.value)) {
        clipEnd.value = Number(clipStart.value) + 1;
    }

    updateClipLabels();
});

clipEnd.addEventListener("input", () => {

    clipAudio.pause();

    if (Number(clipEnd.value) <= Number(clipStart.value)) {
        clipStart.value = Number(clipEnd.value) - 1;
    }

    updateClipLabels();
});

$("reset-clip").addEventListener("click", resetClip);

$("play-clip").addEventListener("click", async () => {

    if (!clipReady) return;

    studioAudio.pause();

    if (!clipAudio.paused) {
        clipAudio.pause();
        return;
    }

    clipAudio.currentTime = Number(clipStart.value);

    try {
        await clipAudio.play();
    } catch (error) {
        console.error(error);
    }
});

clipAudio.addEventListener("timeupdate", () => {

    if (clipAudio.currentTime >= Number(clipEnd.value)) {
        clipAudio.pause();
        clipAudio.currentTime = Number(clipStart.value);
    }
});

clipAudio.addEventListener("play", () => {
    $("play-clip").textContent = "❚❚ Pause clip";
});

clipAudio.addEventListener("pause", () => {
    $("play-clip").textContent = "▶ Preview clip";
});

studioAudio.addEventListener("play", () => {
    clipAudio.pause();
});
function resetMusicSearch() {
    musicRequest++;
clipAudio.pause();
clipAudio.onloadedmetadata = null;
clipAudio.removeAttribute("src");
clipAudio.load();

clipSource = "";
clipReady = false;

$("clip-editor").hidden = true;
updateLiveMusic();
    studioAudio.pause();
    studioAudio.removeAttribute("src");
    studioAudio.load();
    studioAudio.hidden = true;

    $("music-results").replaceChildren();
    $("music-status").textContent = "";
    $("music-search").value = "";
}

function searchItunes(query) {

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
            cleanup();
            resolve(data.results || []);
        };

        script.onerror = () => {
            cleanup();
            reject(new Error("Connection error"));
        };

        script.src =
            "https://itunes.apple.com/search?term=" +
            encodeURIComponent(query) +
            "&country=ES&entity=song&limit=30&callback=" +
            callback;

        document.head.appendChild(script);
    });
}

async function searchMusic() {

    const query = $("music-search").value.trim();

    if (!query) return;

    const request = ++musicRequest;

    studioAudio.pause();
    studioAudio.hidden = true;

    $("music-results").replaceChildren();
    $("music-status").textContent = "Searching...";

    try {

        const results = await searchItunes(query);

        if (request !== musicRequest || !modal.open) return;

        const tracks = results.filter(track =>
            track.previewUrl && track.trackId
        );

        $("music-status").textContent = tracks.length
            ? `${tracks.length} tracks found`
            : "No previews found.";

        tracks.forEach(track => {

            const result = document.createElement("div");
            result.className = "music-result";

            const artwork = document.createElement("img");
            artwork.src = track.artworkUrl60 || "";
            artwork.alt = "";

            const info = document.createElement("div");
            info.className = "music-result-info";

            const title = document.createElement("strong");
            title.textContent = track.trackName;

            const artist = document.createElement("span");
            artist.textContent = track.artistName;

            const album = document.createElement("small");
            album.textContent = track.collectionName || "";

            info.append(title, artist, album);

            const actions = document.createElement("div");
            actions.className = "music-result-actions";

            const listen = document.createElement("button");
            listen.type = "button";
            listen.textContent = "▶";
            listen.title = "Listen to preview";

            listen.onclick = async () => {

                studioAudio.pause();

                studioAudio.src = track.previewUrl;
                studioAudio.hidden = false;

                try {
                    await studioAudio.play();
                } catch {
                    $("music-status").textContent =
                        "Could not play this preview.";
                }
            };

            const select = document.createElement("button");
            select.type = "button";
            select.textContent = "Select";

            select.onclick = () => {

                $("song-title").value = track.trackName;
                $("song-artist").value = track.artistName;
                $("song-url").value = track.trackViewUrl;
                $("song-id").value = track.trackId;
musicRequest++;
studioAudio.pause();
prepareClip(track.previewUrl);
updateLiveMusic();
                document.querySelectorAll(".music-result")
                    .forEach(item =>
                        item.classList.remove("selected")
                    );

                result.classList.add("selected");

                $("music-status").textContent =
                    "Selected: " + track.trackName;
            };

            actions.append(listen, select);
            result.append(artwork, info, actions);

            $("music-results").append(result);
        });

    } catch (error) {

        if (request !== musicRequest) return;

        $("music-status").textContent =
            "Could not search iTunes. Try again.";

        console.error(error);
    }
}

$("search-music").addEventListener("click", searchMusic);

$("music-search").addEventListener("keydown", event => {

    if (event.key === "Enter") {
        event.preventDefault();
        searchMusic();
    }
});

modal.addEventListener("close", resetMusicSearch);
async function restoreSavedClip(song) {

    if (!song?.url && !song?.itunesId) return;

    const request = ++musicRequest;

    try {

        const url = song.url
            ? new URL(song.url)
            : null;

        const trackId = song.itunesId ||
            url?.searchParams.get("i") ||
            song.url?.match(/\/(\d+)(?:\?|$)/)?.[1];

        if (!trackId) return;

        const tracks = await searchItunesById(trackId);

        if (request !== musicRequest || !modal.open) return;

        const track = tracks.find(item =>
            String(item.trackId) === String(trackId)
            && item.previewUrl
        );

        if (!track) return;

        prepareClip(
            track.previewUrl,
            song.clipStart ?? 0,
            song.clipEnd ?? null
        );

    } catch (error) {
        console.error(error);
    }
}

function searchItunesById(trackId) {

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
            cleanup();
            resolve(data.results || []);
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

// =============================
// LIVE SOUNDTRACK PREVIEW
// =============================

function updateLiveMusic() {

    const title = $("song-title").value.trim();
    const artist = $("song-artist").value.trim();
    const english = previewLanguage === "en";

    $("live-song-title").textContent =
        title || "Your soundtrack";

    $("live-song-artist").textContent =
        artist || "Select a song";

    $("live-music-play").disabled = !clipReady;
    $("live-music-progress").disabled = !clipReady;

    $("live-music-play").textContent =
        clipAudio.paused ? "▶" : "❚❚";

    $("live-music-play").setAttribute(
        "aria-label",
        clipAudio.paused
            ? (english ? "Play" : "Reproducir")
            : (english ? "Pause" : "Pausar")
    );

    const link = $("live-music-link");

    link.hidden = true;
    link.removeAttribute("href");

    try {

        const url = new URL($("song-url").value);

        if (
            url.protocol === "https:" &&
            ["music.apple.com", "itunes.apple.com"]
                .includes(url.hostname)
        ) {
            link.href = url.href;
            link.hidden = false;
        }

    } catch {
        // No song selected yet.
    }

    updateLiveMusicProgress();
}

function updateLiveMusicProgress() {

    const start = Number(clipStart.value);
    const end = Number(clipEnd.value);
    const duration = end - start;

    const elapsed = clipReady
        ? Math.max(
            0,
            Math.min(duration, clipAudio.currentTime - start)
        )
        : 0;

    $("live-music-progress").value =
        clipReady && duration > 0
            ? elapsed / duration * 100
            : 0;

    const seconds = Math.floor(elapsed);

    $("live-music-time").textContent =
        Math.floor(seconds / 60) + ":" +
        String(seconds % 60).padStart(2, "0");
}

$("live-music-play").addEventListener("click", () => {

    if (!clipReady) return;

    $("play-clip").click();
});

$("live-music-progress").addEventListener("input", () => {

    if (!clipReady) return;

    const start = Number(clipStart.value);
    const end = Number(clipEnd.value);

    clipAudio.currentTime = start +
        Number($("live-music-progress").value) /
        100 * (end - start);
});

clipAudio.addEventListener("play", updateLiveMusic);
clipAudio.addEventListener("pause", updateLiveMusic);

clipAudio.addEventListener(
    "timeupdate",
    updateLiveMusicProgress
);

clipAudio.addEventListener("ended", () => {

    if (!clipReady) return;

    clipAudio.currentTime = Number(clipStart.value);

    updateLiveMusic();
});

clipAudio.addEventListener("error", () => {

    clipReady = false;

    updateLiveMusic();
});

// INICIAR PRIVATE STUDIO

loadReviews();
