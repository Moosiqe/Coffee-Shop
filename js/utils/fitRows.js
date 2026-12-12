// Shrinks a row of upgrades/buttons a little when the screen is too narrow for it,
// so it stays on one line instead of wrapping. Rows that already fit stay full size.
const FIT_MIN_ZOOM = 0.6; // never smaller than 60%

function fitRows() {
    let rows = document.querySelectorAll(".upgRow");
    for (let row of rows) {
        if (row.querySelector(".upgRow")) continue; // only the innermost rows
        if (row.closest("#treeTab")) continue;      // leave the layer tree alone
        row.style.zoom = "";
        let needed = 0;
        for (let child of row.children) {
            let style = getComputedStyle(child);
            needed += child.offsetWidth + parseFloat(style.marginLeft) + parseFloat(style.marginRight);
        }
        let space = row.parentElement ? row.parentElement.clientWidth : 0;
        if (space > 0 && needed > space) row.style.zoom = Math.max(space / needed, FIT_MIN_ZOOM);
    }
}

setInterval(fitRows, 250);
window.addEventListener("resize", fitRows);
