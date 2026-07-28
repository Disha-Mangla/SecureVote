// ─────────────────────────────────────────────
// 👁️ Password Visibility Toggle
// ─────────────────────────────────────────────
const passwordInput = document.querySelector("#password");
const togglePassword = document.querySelector("#togglePassword");

// Only run if both elements exist on the page
if (passwordInput && togglePassword) {
    togglePassword.addEventListener("click", function () {
        const type = passwordInput.getAttribute("type");
        if (type === "password") {
            passwordInput.setAttribute("type", "text");
            togglePassword.classList.replace("fa-eye", "fa-eye-slash");
        } else {
            passwordInput.setAttribute("type", "password");
            togglePassword.classList.replace("fa-eye-slash", "fa-eye");
        }
    });
}