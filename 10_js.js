

let userArticleCount = 0;

/* helper: check visibility reliably */
function isVisible(elem) {
    return window.getComputedStyle(elem).display !== "none";
}

/* filter articles button shows/hides the filter menu */
function showFilter() {
    const filterForm = document.getElementById("filterContent");
    const newForm = document.getElementById("newContent");

    if (isVisible(filterForm)) {
        filterForm.style.display = "none";
    } else {
        filterForm.style.display = "block";
        newForm.style.display = "none"; // only one menu open at a time
    }
}

/*add new article button shows/hides the form */
function showAddNew() {
    const filterForm = document.getElementById("filterContent");
    const newForm = document.getElementById("newContent");

    if (isVisible(newForm)) {
        newForm.style.display = "none";
    } else {
        newForm.style.display = "flex";  
        filterForm.style.display = "none";
    }
}

/* check/uncheck hides/shows articles by type */
function filterArticles() {
    const showOpinion = document.getElementById("opinionCheckbox").checked;
    const showRecipe  = document.getElementById("recipeCheckbox").checked;
    const showUpdate  = document.getElementById("updateCheckbox").checked;

    const opinionArticles = document.getElementsByClassName("opinion");
    const recipeArticles  = document.getElementsByClassName("recipe");
    const updateArticles  = document.getElementsByClassName("update");

    function setDisplay(collection, shouldShow) {
        for (let elem of collection) {
            elem.style.display = shouldShow ? "" : "none";
        }
    }

    setDisplay(opinionArticles, showOpinion);
    setDisplay(recipeArticles,  showRecipe);
    setDisplay(updateArticles,  showUpdate);
}

/* add new article appears in list with correct styles */
function addNewArticle() {
    const title = document.getElementById("inputHeader").value.trim();
    const text  = document.getElementById("inputArticle").value.trim();

    const opinionRadio = document.getElementById("opinionRadio").checked;
    const recipeRadio  = document.getElementById("recipeRadio").checked;
    const lifeRadio    = document.getElementById("lifeRadio").checked;

    if (title.length === 0 || text.length === 0) {
        alert("Please enter a title and text.");
        return;
    }

    let articleClass = "";
    let markerText = "";

    if (opinionRadio) {
        articleClass = "opinion";
        markerText = "Opinion";
    } else if (recipeRadio) {
        articleClass = "recipe";
        markerText = "Recipe";
    } else if (lifeRadio) {
        articleClass = "update";
        markerText = "Update";
    } else {
        alert("Please select an article type.");
        return;
    }

    // create the <article> (safe DOM building, no innerHTML)
    const article = document.createElement("article");
    article.classList.add(articleClass);

    // unique id for the user's new articles
    userArticleCount++;
    article.id = "user" + userArticleCount;

    const marker = document.createElement("span");
    marker.classList.add("marker");
    marker.innerText = markerText;

    const h2 = document.createElement("h2");
    h2.innerText = title;

    const p = document.createElement("p");
    p.innerText = text;

    const pLink = document.createElement("p");
    const a = document.createElement("a");
    a.href = "moreDetails.html";
    a.innerText = "Read more...";
    pLink.appendChild(a);

    article.appendChild(marker);
    article.appendChild(h2);
    article.appendChild(p);
    article.appendChild(pLink);

    // add to the existing list
    const list = document.getElementById("articleList");
    list.appendChild(article);

    // clear inputs
    document.getElementById("inputHeader").value = "";
    document.getElementById("inputArticle").value = "";
    document.getElementById("opinionRadio").checked = false;
    document.getElementById("recipeRadio").checked = false;
    document.getElementById("lifeRadio").checked = false;

    //apply current filters so the new article shows/hides correctly
    filterArticles();
}

/* keep both menus hidden (CSS already does) and ensure filters applied */
document.addEventListener("DOMContentLoaded", function() {
    filterArticles();
});
