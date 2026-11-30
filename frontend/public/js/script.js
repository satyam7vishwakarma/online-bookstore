/* ======================================
   📚 ONLINE BOOKSTORE PREMIUM SCRIPT
   Fully Stable + Production Safe Version
====================================== */

document.addEventListener("DOMContentLoaded", () => {

    console.log("🚀 Premium Bookstore JS Loaded");

    /* ==========================
       🍔 MOBILE NAV TOGGLE (SAFE)
    ========================== */
    const hamburger = document.querySelector(".hamburger");
    const mobileMenu = document.querySelector(".mobile-menu");

    if (hamburger && mobileMenu) {
        hamburger.addEventListener("click", () => {
            mobileMenu.classList.toggle("active");
        });
    }

    /* ==========================
       🔔 AUTO HIDE ALERTS
    ========================== */
    document.querySelectorAll(".alert").forEach(alert => {
        setTimeout(() => {
            alert.style.opacity = "0";
            alert.style.transform = "translateY(-10px)";
            setTimeout(() => alert.remove(), 400);
        }, 3000);
    });

    /* ==========================
       🗑 CONFIRM DELETE
    ========================== */
    document.querySelectorAll(".delete-btn").forEach(btn => {
        btn.addEventListener("click", e => {
            if (!confirm("Are you sure you want to delete this item?")) {
                e.preventDefault();
            }
        });
    });

    /* ==========================
       🛒 ADD TO CART ANIMATION
    ========================== */
    document.querySelectorAll(".add-btn").forEach(btn => {
        btn.addEventListener("click", function () {

            if (this.disabled) return;

            this.innerHTML = "✔ Added";
            this.classList.add("added");

            setTimeout(() => {
                this.innerHTML = "Add to Cart";
                this.classList.remove("added");
            }, 1200);

            animateCartBadge();
        });
    });

    function animateCartBadge() {
        const badge = document.querySelector(".cart-badge");
        if (!badge) return;

        badge.classList.remove("bounce");
        void badge.offsetWidth;
        badge.classList.add("bounce");
    }

    /* ==========================
       🌙 DARK MODE TOGGLE
    ========================== */
    const toggle = document.getElementById("themeToggle");

    if (toggle) {

        toggle.addEventListener("click", () => {
            document.body.classList.toggle("dark-mode");

            if (document.body.classList.contains("dark-mode")) {
                localStorage.setItem("theme", "dark");
                toggle.textContent = "☀";
            } else {
                localStorage.setItem("theme", "light");
                toggle.textContent = "🌙";
            }
        });

        // Load saved theme
        if (localStorage.getItem("theme") === "dark") {
            document.body.classList.add("dark-mode");
            toggle.textContent = "☀";
        }
    }

    /* ==========================
       💧 BUTTON RIPPLE EFFECT (SAFE)
    ========================== */
    document.querySelectorAll(".ripple-btn").forEach(button => {

        button.addEventListener("click", function (e) {

            const ripple = document.createElement("span");
            ripple.classList.add("ripple");

            const rect = this.getBoundingClientRect();
            ripple.style.left = e.clientX - rect.left + "px";
            ripple.style.top = e.clientY - rect.top + "px";

            this.appendChild(ripple);
            setTimeout(() => ripple.remove(), 600);
        });

    });

    /* ==========================
       🔍 LIVE SEARCH (SAFE)
    ========================== */
    const liveSearch = document.getElementById("liveSearch");

    if (liveSearch) {
        liveSearch.addEventListener("keyup", () => {

            const value = liveSearch.value.toLowerCase();

            document.querySelectorAll(".book-card").forEach(card => {
                const text = card.innerText.toLowerCase();
                card.style.display = text.includes(value) ? "" : "none";
            });

        });
    }

    /* ==========================
       ❤️ WISHLIST (LOCAL STORAGE SAFE)
    ========================== */
    document.querySelectorAll(".wishlist-btn").forEach(btn => {

        btn.addEventListener("click", function () {

            const bookId = this.dataset.id;
            if (!bookId) return;

            let wishlist = JSON.parse(localStorage.getItem("wishlist")) || [];

            if (wishlist.includes(bookId)) {
                wishlist = wishlist.filter(id => id !== bookId);
                this.classList.remove("active");
            } else {
                wishlist.push(bookId);
                this.classList.add("active");
            }

            localStorage.setItem("wishlist", JSON.stringify(wishlist));
        });

    });

    /* ==========================
       📜 SMOOTH SCROLL
    ========================== */
    document.querySelectorAll("a[href^='#']").forEach(anchor => {

        anchor.addEventListener("click", function (e) {

            const target = document.querySelector(this.getAttribute("href"));
            if (!target) return;

            e.preventDefault();
            target.scrollIntoView({ behavior: "smooth" });

        });

    });

    /* ==========================
       📌 NAVBAR SCROLL EFFECT
    ========================== */
    const navbar = document.querySelector(".navbar");

    if (navbar) {
        window.addEventListener("scroll", () => {
            navbar.classList.toggle("scrolled", window.scrollY > 50);
        });
    }

    /* ==========================
       📝 SIMPLE FORM VALIDATION
    ========================== */
    document.querySelectorAll("form").forEach(form => {

        form.addEventListener("submit", function (e) {

            let valid = true;

            form.querySelectorAll("input[required]").forEach(input => {
                if (!input.value.trim()) {
                    input.classList.add("input-error");
                    valid = false;
                } else {
                    input.classList.remove("input-error");
                }
            });

            if (!valid) {
                e.preventDefault();
                alert("Please fill all required fields!");
            }

        });

    });

    /* ==========================
       📊 ADMIN CHART (SAFE)
    ========================== */
    const chartCanvas = document.getElementById("salesChart");

    if (chartCanvas && typeof Chart !== "undefined") {

        try {

            const salesData = window.salesData || {};

            new Chart(chartCanvas, {
                type: "bar",
                data: {
                    labels: Object.keys(salesData),
                    datasets: [{
                        label: "Book Sales",
                        data: Object.values(salesData)
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false
                }
            });

        } catch (err) {
            console.log("Chart Error:", err);
        }
    }

});