(() => {
    const search = document.querySelector(".mobile-search");
    if (!search) return;

    const input = search.querySelector("input");
    const results = search.querySelector(".mobile-search-results");
    const status = search.querySelector(".mobile-search-status");
    let timer;
    let activeRequest;

    function clearSuggestions() {
        clearTimeout(timer);
        activeRequest?.abort();
        results.replaceChildren();
        results.hidden = true;
        status.textContent = "";
    }

    async function showSuggestions(query) {
        const request = new AbortController();
        activeRequest = request;
        try {
            const response = await fetch("/api/search/suggestions?" + new URLSearchParams({ q: query }), {
                signal: request.signal
            });
            if (!response.ok) throw new Error("Busca indisponível");
            const products = await response.json();
            if (request.signal.aborted || !search.open) return;

            for (const product of products) {
                const row = document.createElement("li");
                const link = document.createElement("a");
                link.href = "/produto/" + encodeURIComponent(product.id);
                if (/^https?:\/\//i.test(product.imageUrl) || /^\/(?![\\/])/.test(product.imageUrl)) {
                    const image = document.createElement("img");
                    image.src = product.imageUrl;
                    image.alt = "";
                    image.addEventListener("error", () => image.remove(), { once: true });
                    link.append(image);
                }
                const title = document.createElement("span");
                title.textContent = product.title;
                link.append(title);
                row.append(link);
                results.append(row);
            }
            results.hidden = products.length === 0;
            status.textContent = products.length
                ? "Sugestões de produtos"
                : "Nenhum produto encontrado.";
        } catch {
            if (!request.signal.aborted && search.open) {
                status.textContent = "Sugestões indisponíveis. Envie a busca para tentar novamente.";
            }
        }
    }

    function scheduleSearch() {
        clearSuggestions();
        const query = input.value.trim();
        if (search.open && query.length >= 2) {
            timer = setTimeout(() => showSuggestions(query), 300);
        }
    }

    input.addEventListener("input", scheduleSearch);
    search.addEventListener("toggle", scheduleSearch);
    search.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && search.open) {
            event.preventDefault();
            search.open = false;
            search.querySelector("summary").focus();
        }
    });
})();
