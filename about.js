
// ABOUT — REVIEWSBYDREA.

const emailEnglish = document.documentElement.lang === "en";

// Selector de idioma

document.querySelectorAll(".lang-button").forEach(button => {
    button.addEventListener("click", () => {
        window.location.href = button.dataset.lang === "en"
            ? "/en/about/"
            : "/about/";
    });
});

// Contacto

const emailToggle = document.querySelector(".email-toggle");
const emailPopup = document.getElementById("email-popup");
const copyEmail = document.getElementById("copy-email");
const emailFeedback = document.getElementById("email-feedback");

const contactEmail = "codedbydrea@gmail.com";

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
