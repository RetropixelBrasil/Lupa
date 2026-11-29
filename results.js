
/* ==========================================
   Lupa™ - Lupa Index
   Retropixel™
========================================== */

var RESULTS_PER_PAGE = 10;
var currentQuery = "";
var currentPage = 1;

/* ===========================
   Inicialização
=========================== */

window.onload = function () {

    currentQuery = getQueryParameter("q");
    currentPage = parseInt(getQueryParameter("page"), 10) || 1;

    if (currentPage < 1) {
        currentPage = 1;
    }

    var input = document.getElementById("query");
    var form = document.getElementById("resultsSearchForm");
    var provider = document.getElementById("searchProvider");

    if (input) {
        input.value = currentQuery;
    }

    if (form) {

        form.onsubmit = function () {

            var text = input.value.replace(/^\s+|\s+$/g, "");

            if (text === "") {
                alert("Digite algo para pesquisar.");
                input.focus();
                return false;
            }

            if (provider.value === "google") {

                window.location.href =
                    "https://www.google.com/search?q=" +
                    encodeURIComponent(text);

            } else {

                window.location.href =
                    "results.html?q=" +
                    encodeURIComponent(text);

            }

            return false;

        };

    }

    if (currentQuery === "") {
        showMessage("Digite um termo para pesquisar.");
        return;
    }

    searchIndex(currentQuery);

};

/* ===========================
   Parâmetros da URL
=========================== */

function getQueryParameter(name) {

    var params = window.location.search.substring(1).split("&");

    for (var i = 0; i < params.length; i++) {

        var parts = params[i].split("=");

        if (decodeURIComponent(parts[0].replace(/\+/g, " ")) === name) {

            return decodeURIComponent(
                parts.slice(1).join("=").replace(/\+/g, " ")
            );

        }

    }

    return "";

}

/* ===========================
   Normalização
=========================== */

function normalizeText(text) {

    text = String(text).toLowerCase();

    var accents = {
        "á": "a", "à": "a", "ã": "a", "â": "a",
        "é": "e", "ê": "e",
        "í": "i",
        "ó": "o", "ô": "o", "õ": "o",
        "ú": "u",
        "ç": "c"
    };

    return text.replace(/[áàãâéêíóôõúç]/g, function (letter) {
        return accents[letter];
    });

}

/* ===========================
   Carregar índice
=========================== */

function searchIndex(query) {

    var request = new XMLHttpRequest();

    request.open("GET", "index.json", true);

    request.onreadystatechange = function () {

        if (request.readyState !== 4) {
            return;
        }

        if (request.status !== 200) {
            showMessage("Não foi possível carregar o Índice Lupa.");
            return;
        }

        var index;

        try {
            index = JSON.parse(request.responseText);
        } catch (e) {
            showMessage("O arquivo index.json contém dados inválidos.");
            return;
        }

        if (!(index instanceof Array)) {
            showMessage("O Índice Lupa possui um formato inválido.");
            return;
        }

        findResults(query, index);

    };

    request.onerror = function () {
        showMessage("Erro ao conectar com o Índice Lupa.");
    };

    request.send(null);

}

/* ===========================
   Pesquisa e relevância
=========================== */

function findResults(query, index) {

    var terms = normalizeText(query).split(/\s+/);
    var matches = [];

    for (var i = 0; i < index.length; i++) {

        var item = index[i];

        var title = normalizeText(item.title || "");
        var description = normalizeText(item.description || "");

        var keywords = "";

        if (item.keywords instanceof Array) {
            keywords = normalizeText(item.keywords.join(" "));
        }

        var score = 0;

        for (var j = 0; j < terms.length; j++) {

            var term = terms[j];

            if (term.length === 0) {
                continue;
            }

            if (title.indexOf(term) !== -1) {
                score += 10;
            }

            if (description.indexOf(term) !== -1) {
                score += 4;
            }

            if (keywords.indexOf(term) !== -1) {
                score += 6;
            }

        }

        if (score > 0 && isValidURL(item.url)) {

            matches.push({
                item: item,
                score: score
            });

        }

    }

    matches.sort(function (a, b) {
        return b.score - a.score;
    });

    displayResults(matches);

}

/* ===========================
   Validar URL
=========================== */

function isValidURL(url) {

    return /^https?:\/\//i.test(String(url || ""));

}

/* ===========================
   Exibir resultados
=========================== */

function displayResults(matches) {

    var container = document.getElementById("results");
    var counter = document.getElementById("resultCount");

    var totalResults = matches.length;
    var totalPages = Math.ceil(totalResults / RESULTS_PER_PAGE);

    if (counter) {

        counter.innerHTML =
            "Índice Lupa: " +
            totalResults +
            " resultados encontrados";

    }

    if (!container) {
        return;
    }

    if (totalResults === 0) {

        showMessage("Nenhum resultado encontrado. Tente outros termos.");
        return;

    }

    if (currentPage > totalPages) {
        currentPage = totalPages;
    }

    var start = (currentPage - 1) * RESULTS_PER_PAGE;
    var end = Math.min(start + RESULTS_PER_PAGE, totalResults);

    var html = "";

    for (var i = start; i < end; i++) {

        var item = matches[i].item;

        var title = escapeHTML(item.title || "Sem título");
        var description = escapeHTML(item.description || "");
        var url = escapeHTML(item.url);

        html += '<div class="search-result">';

        /* Título: único elemento com hover */

        html += '<a class="result-title-link" href="' + url + '">';
        html += '<span class="result-title">' + title + '</span>';
        html += '</a>';

        html += '<br>';

        /* Descrição: clicável, sem hover */

        html += '<a class="result-description-link" href="' + url + '">';
        html += '<span class="result-description">' + description + '</span>';
        html += '</a>';

        html += '<br>';

        /* URL: clicável, sem hover */

        html += '<a class="result-url-link" href="' + url + '">';
        html += '<span class="result-url">' + url + '</span>';
        html += '</a>';

        html += '</div>';

    }

    container.innerHTML = html;

    displayPagination(totalPages);

}

/* ===========================
   Paginação
=========================== */

function displayPagination(totalPages) {

    var pagination = document.getElementById("pagination");

    if (!pagination) {
        return;
    }

    if (totalPages <= 1) {
        pagination.innerHTML = "";
        return;
    }

    var html = '<div class="pagination-content">';

    html += '<b>Página ' + currentPage + '</b>';

    html += ' &nbsp; - &nbsp; ';

    if (currentPage > 1) {

        html += '<a href="' +
            getPageURL(currentPage - 1) +
            '">[página anterior]</a>';

    }

    if (currentPage > 1 && currentPage < totalPages) {
        html += ' &nbsp; ';
    }

    if (currentPage < totalPages) {

        html += '<a href="' +
            getPageURL(currentPage + 1) +
            '">[próxima página]</a>';

    }

    html += '</div>';

    pagination.innerHTML = html;

}

/* ===========================
   URL da paginação
=========================== */

function getPageURL(page) {

    return "results.html?q=" +
        encodeURIComponent(currentQuery) +
        "&page=" +
        page;

}

/* ===========================
   Mensagens
=========================== */

function showMessage(message) {

    var container = document.getElementById("results");
    var counter = document.getElementById("resultCount");
    var pagination = document.getElementById("pagination");

    if (counter) {
        counter.innerHTML = "Índice Lupa";
    }

    if (container) {

        container.innerHTML =
            '<p class="no-results">' +
            escapeHTML(message) +
            '</p>';

    }

    if (pagination) {
        pagination.innerHTML = "";
    }

}

/* ===========================
   Segurança HTML
=========================== */

function escapeHTML(text) {

    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

}
