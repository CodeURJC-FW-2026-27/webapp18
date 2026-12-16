const grid = document.getElementById("consoles-grid");
const loading = document.getElementById("loading");

const limit = 6;
let offset = Number(grid.dataset.page) * limit;
let loadingData = false;
let hasMore = offset < Number(grid.dataset.total);

async function loadConsoles() {
    if (loadingData || !hasMore) {
        return;
    }

    loadingData = true;
    loading.style.display = "block";

    try {
        const search = encodeURIComponent(grid.dataset.search);
        const category = encodeURIComponent(grid.dataset.category);

        const response = await fetch(
            `/more?from=${offset}&search=${search}&category=${category}`
        );

        if (!response.ok) {
            throw new Error("Error al cargar las consolas");
        }

        const html = await response.text();

         if (html.trim() !== "") {
         grid.innerHTML += html;
         offset += limit;
 }

        hasMore = response.headers.get("X-Has-More") === "true";

    } catch (error) {
        console.log(error);
    }

    loadingData = false;
    loading.style.display = "none";
}

window.addEventListener("scroll", () => {
    if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 200
    ) {
        loadConsoles();
    }
});