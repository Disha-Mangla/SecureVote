// ─────────────────────────────────────────────
// 🪜 Multi-Step Registration Form — SecureVote
// ─────────────────────────────────────────────

document.addEventListener("DOMContentLoaded", function () {

    const form = document.getElementById("registerForm");
    if (!form) return;

    let currentStep = 1;
    const totalSteps = 5;

    // ─── DOM refs ────────────────────────────
    const stepContents = form.querySelectorAll(".step-content");
    const stepItems = document.querySelectorAll(".step-item");
    const stepLines = document.querySelectorAll(".step-line");

    // ─── Show a specific step ─────────────────
    function showStep(step) {
        // Clamp
        if (step < 1 || step > totalSteps) return;

        currentStep = step;

        // Toggle step content
        stepContents.forEach((el) => {
            el.classList.toggle("active", parseInt(el.dataset.step) === step);
        });

        // Update step indicators (circles + labels)
        stepItems.forEach((item) => {
            const num = parseInt(item.dataset.step);
            item.classList.remove("active", "completed");
            if (num === step) {
                item.classList.add("active");
            } else if (num < step) {
                item.classList.add("completed");
            }
        });

        // Update connecting lines
        stepLines.forEach((line) => {
            const num = parseInt(line.dataset.step);
            line.classList.toggle("completed", num < step);
        });

        // Scroll card to top on step change
        const card = document.querySelector(".register-card");
        if (card) card.scrollTop = 0;
    }

    // ─── Field validation per step ────────────
    function validateStep(step) {
        const content = document.querySelector(`.step-content[data-step="${step}"]`);
        if (!content) return true;

        const fields = content.querySelectorAll("input, select");
        let valid = true;

        fields.forEach((field) => {
            const errorEl = content.querySelector(`.field-error[for="${field.id}"]`) ||
                field.closest(".input-group")?.querySelector(".field-error");
            if (!errorEl) return;

            // Skip password toggle icons and checkboxes (handled separately)
            if (field.classList.contains("toggle-password")) return;

            // Reset
            field.classList.remove("error");
            errorEl.classList.remove("show");
            errorEl.textContent = "";

            // Check required fields
            if (field.hasAttribute("required") && !field.value.trim()) {
                field.classList.add("error");
                errorEl.textContent = "This field is required";
                errorEl.classList.add("show");
                valid = false;
                return;
            }

            // Email validation
            if (field.type === "email" && field.value.trim()) {
                const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
                if (!emailRegex.test(field.value.trim())) {
                    field.classList.add("error");
                    errorEl.textContent = "Please enter a valid email";
                    errorEl.classList.add("show");
                    valid = false;
                    return;
                }
            }

            // Mobile validation (10 digits)
            if (field.id === "mobile" && field.value.trim()) {
                const mobileCleaned = field.value.trim().replace(/\D/g, "");
                if (mobileCleaned.length < 10) {
                    field.classList.add("error");
                    errorEl.textContent = "Enter a valid 10-digit mobile number";
                    errorEl.classList.add("show");
                    valid = false;
                    return;
                }
            }

            // Aadhaar validation (12 digits)
            if (field.id === "aadhaar" && field.value.trim()) {
                const aadhaarCleaned = field.value.trim().replace(/\D/g, "");
                if (aadhaarCleaned.length !== 12) {
                    field.classList.add("error");
                    errorEl.textContent = "Aadhaar must be 12 digits";
                    errorEl.classList.add("show");
                    valid = false;
                    return;
                }
            }

            // Pincode validation (6 digits)
            if (field.id === "pincode" && field.value.trim()) {
                const pincodeCleaned = field.value.trim().replace(/\D/g, "");
                if (pincodeCleaned.length !== 6) {
                    field.classList.add("error");
                    errorEl.textContent = "Pincode must be 6 digits";
                    errorEl.classList.add("show");
                    valid = false;
                    return;
                }
            }
        });

        return valid;
    }

    // ─── Validate entire form before submit ───
    function validateAllSteps() {
        let allValid = true;
        for (let s = 1; s <= totalSteps; s++) {
            if (!validateStep(s)) {
                allValid = false;
            }
        }
        return allValid;
    }

    // ─── Next button ──────────────────────────
    form.querySelectorAll(".step-next").forEach((btn) => {
        btn.addEventListener("click", function () {
            const step = parseInt(this.dataset.step);
            if (!validateStep(step)) return;
            showStep(step + 1);
        });
    });

    // ─── Back button ──────────────────────────
    form.querySelectorAll(".step-back").forEach((btn) => {
        btn.addEventListener("click", function () {
            const step = parseInt(this.dataset.step);
            showStep(step - 1);
        });
    });

    // ─── Password toggle ──────────────────────
    document.querySelectorAll(".toggle-password").forEach((icon) => {
        icon.addEventListener("click", function () {
            const targetId = this.dataset.target;
            const input = document.getElementById(targetId);
            if (!input) return;
            const type = input.getAttribute("type");
            if (type === "password") {
                input.setAttribute("type", "text");
                this.classList.replace("fa-eye", "fa-eye-slash");
            } else {
                input.setAttribute("type", "password");
                this.classList.replace("fa-eye-slash", "fa-eye");
            }
        });
    });

    // ─── Real-time field validation on blur ───
    document.querySelectorAll(".input-with-icon input, .input-with-icon select").forEach((field) => {
        field.addEventListener("blur", function () {
            const content = this.closest(".step-content");
            if (!content) return;
            const step = parseInt(content.dataset.step);
            // Re-validate just the parent group
            const group = this.closest(".input-group");
            if (!group) return;
            const errorEl = group.querySelector(".field-error");
            if (!errorEl) return;

            this.classList.remove("error");
            errorEl.classList.remove("show");
            errorEl.textContent = "";

            if (this.hasAttribute("required") && !this.value.trim()) {
                this.classList.add("error");
                errorEl.textContent = "This field is required";
                errorEl.classList.add("show");
                return;
            }

            // Specific validations
            if (this.type === "email" && this.value.trim()) {
                const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
                if (!emailRegex.test(this.value.trim())) {
                    this.classList.add("error");
                    errorEl.textContent = "Please enter a valid email";
                    errorEl.classList.add("show");
                }
            }

            if (this.id === "mobile" && this.value.trim()) {
                const cleaned = this.value.trim().replace(/\D/g, "");
                if (cleaned.length < 10) {
                    this.classList.add("error");
                    errorEl.textContent = "Enter a valid 10-digit mobile number";
                    errorEl.classList.add("show");
                }
            }

            if (this.id === "aadhaar" && this.value.trim()) {
                const cleaned = this.value.trim().replace(/\D/g, "");
                if (cleaned.length !== 12) {
                    this.classList.add("error");
                    errorEl.textContent = "Aadhaar must be 12 digits";
                    errorEl.classList.add("show");
                }
            }

            if (this.id === "pincode" && this.value.trim()) {
                const cleaned = this.value.trim().replace(/\D/g, "");
                if (cleaned.length !== 6) {
                    this.classList.add("error");
                    errorEl.textContent = "Pincode must be 6 digits";
                    errorEl.classList.add("show");
                }
            }
        });
    });

    // ─── Show success toast ───────────────────
    function showSuccessToast(message) {
        const existing = document.querySelector(".success-toast");
        if (existing) existing.remove();

        const toast = document.createElement("div");
        toast.className = "success-toast";
        toast.innerHTML = `<i class="fa-solid fa-circle-check"></i> ${message}`;
        document.body.appendChild(toast);

        requestAnimationFrame(() => {
            toast.classList.add("show");
        });

        setTimeout(() => {
            toast.classList.remove("show");
            setTimeout(() => toast.remove(), 400);
        }, 4000);
    }

    // ─── Form submission ──────────────────────
    form.addEventListener("submit", async function (e) {
        e.preventDefault();

        // Validate all steps
        if (!validateAllSteps()) {
            // Jump to first invalid step
            for (let s = 1; s <= totalSteps; s++) {
                if (!validateStep(s)) {
                    showStep(s);
                    return;
                }
            }
        }

        // Check terms & info checkboxes
        const termsCheck = document.getElementById("termsCheck");
        const infoCheck = document.getElementById("infoCheck");
        const errorEl = document.getElementById("errorMessage");

        if (!termsCheck.checked || !infoCheck.checked) {
            errorEl.textContent = "Please agree to the Terms & Conditions and confirm your information.";
            errorEl.style.display = "block";
            return;
        }

        errorEl.style.display = "none";

        // Collect all form data
        const formData = {
            name: document.getElementById("name").value.trim(),
            email: document.getElementById("email").value.trim(),
            mobile: document.getElementById("mobile").value.trim(),
            dateOfBirth: document.getElementById("dob").value,
            gender: document.getElementById("gender").value,
            aadhaarNumber: document.getElementById("aadhaar").value.trim(),
            voterId: document.getElementById("voterId").value.trim(),
            state: document.getElementById("state").value,
            district: document.getElementById("district").value.trim(),
            constituency: document.getElementById("constituency").value.trim(),
            houseNumber: document.getElementById("houseNumber").value.trim(),
            street: document.getElementById("street").value.trim(),
            city: document.getElementById("city").value.trim(),
            stateAddr: document.getElementById("stateAddr").value,
            pincode: document.getElementById("pincode").value.trim(),
            password: document.getElementById("password").value,
            confirmPassword: document.getElementById("confirmPassword").value,
        };            // Validate password match
        if (formData.password !== formData.confirmPassword) {
            const confirmGroup = document.getElementById("confirmPassword").closest(".input-group");
            const errorEl2 = confirmGroup.querySelector(".field-error");
            if (errorEl2) {
                document.getElementById("confirmPassword").classList.add("error");
                errorEl2.textContent = "Passwords do not match";
                errorEl2.classList.add("show");
            }
            showStep(4);
            return;
        }

        // Collect security questions
        const sq1 = document.getElementById("sq1")?.value;
        const sq1Answer = document.getElementById("sq1Answer")?.value.trim();
        const sq2 = document.getElementById("sq2")?.value;
        const sq2Answer = document.getElementById("sq2Answer")?.value.trim();

        if (!sq1 || !sq2 || !sq1Answer || !sq2Answer) {
            errorEl.textContent = "Please fill in both security questions and answers.";
            errorEl.style.display = "block";
            showStep(5);
            submitBtn.disabled = false;
            submitBtn.innerHTML = `<i class="fa-solid fa-shield-halved"></i> Create SecureVote Account`;
            return;
        }

        const securityQuestions = [
            { question: sq1, answer: sq1Answer.toLowerCase() },
            { question: sq2, answer: sq2Answer.toLowerCase() },
        ];

        // Disable submit button
        const submitBtn = form.querySelector(".btn-submit");
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Creating Account...`;

        try {
            // Build request body — only include non-empty fields
            const requestBody = {
                name: formData.name,
                email: formData.email,
                password: formData.password,
            };
            if (formData.mobile) requestBody.mobile = formData.mobile;
            if (formData.dateOfBirth) requestBody.dateOfBirth = formData.dateOfBirth;
            if (formData.gender) requestBody.gender = formData.gender;
            if (formData.aadhaarNumber) requestBody.aadhaarNumber = formData.aadhaarNumber;
            if (formData.voterId) requestBody.voterId = formData.voterId;
            if (formData.stateAddr) requestBody.state = formData.stateAddr;
            if (formData.district) requestBody.district = formData.district;
            if (formData.constituency) requestBody.constituency = formData.constituency;
            if (formData.houseNumber) requestBody.houseNumber = formData.houseNumber;
            if (formData.street) requestBody.street = formData.street;
            if (formData.city) requestBody.city = formData.city;
            if (formData.pincode) requestBody.pincode = formData.pincode;
            requestBody.securityQuestions = securityQuestions;

            const response = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(requestBody),
            });

            let data;
            try {
                data = await response.json();
            } catch {
                data = { message: "Unexpected server response" };
            }

            if (response.ok) {
                // ✅ Success!
                localStorage.setItem("token", data.token);
                localStorage.setItem("user", JSON.stringify(data.user));
                showSuccessToast("Account created successfully! 🎉");
                setTimeout(() => {
                    window.location.href = "/citizen/dashboard";
                }, 1500);
            } else {
                // ❌ Show server error
                errorEl.textContent = data.message || "Registration failed";
                errorEl.style.display = "block";
                submitBtn.disabled = false;
                submitBtn.innerHTML = `<i class="fa-solid fa-shield-halved"></i> Create SecureVote Account`;
            }
        } catch (error) {
            errorEl.textContent = "Network error — please check your connection";
            errorEl.style.display = "block";
            submitBtn.disabled = false;
            submitBtn.innerHTML = `<i class="fa-solid fa-shield-halved"></i> Create SecureVote Account`;
        }
    });

    // ─── Enter key moves to next step ─────────
    form.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
            const activeStep = document.querySelector(".step-content.active");
            if (!activeStep) return;
            const step = parseInt(activeStep.dataset.step);
            // If on last step, don't intercept (submit handles it)
            if (step === totalSteps) return;
            e.preventDefault();
            const nextBtn = activeStep.querySelector(".step-next");
            if (nextBtn) nextBtn.click();
        }
    });

    // ─── Same-question validation ────────────
    document.getElementById("sq2")?.addEventListener("change", function () {
        const sq1 = document.getElementById("sq1")?.value;
        if (sq1 && this.value === sq1) {
            // Allow same question but warn the user
            // The backend doesn't enforce uniqueness, just need 2
        }
    });

    // ─── Init: show first step ────────────────
    showStep(1);

});
