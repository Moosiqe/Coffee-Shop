// Shrinks a row of upgrades/buttons a little when the screen is too narrow for it,
// so it stays on one line instead of wrapping. Rows that already fit stay full size.
const FIT_MIN_ZOOM = 0.6; // never smaller than 60%
const FIT_MIN_ZOOM_BUYABLES = 0.4;

// The zoom each row got is remembered, so switching tabs doesn't measure (and re-layout) everything again.
// Rows are recognised by what's in them and the space they have; a resize starts over.
let fitZooms = new Map();

function fitRowKey(row) {
    let space = row.parentElement ? row.parentElement.clientWidth : 0;
    let parts = [];
    for (let child of row.children) parts.push(child.id || child.className);
    return space + "|" + parts.join(",");
}

function fitRows() {
    let rows = document.querySelectorAll(".upgRow");
    for (let row of rows) {
        if (row.querySelector(".upgRow")) continue; // only the innermost rows
        if (row.closest("#treeTab")) continue;      // leave the layer tree alone
        let key = fitRowKey(row);
        if (row.dataset.fitKey === key) continue;  // already sized for this content and space
        let zoom = fitZooms.get(key);
        if (zoom === undefined) {
            row.style.zoom = "";
            let needed = 0;
            for (let child of row.children) {
                let style = getComputedStyle(child);
                needed += child.offsetWidth + parseFloat(style.marginLeft) + parseFloat(style.marginRight);
            }
            let space = row.parentElement ? row.parentElement.clientWidth : 0;
            let min = row.querySelector(".buyable") ? FIT_MIN_ZOOM_BUYABLES : FIT_MIN_ZOOM;
            zoom = space > 0 && needed > space ? Math.max(space / needed, min) : "";
            fitZooms.set(key, zoom);
        }
        row.style.zoom = zoom;
        row.dataset.fitKey = key;
    }
}

setInterval(fitRows, 250);
window.addEventListener("resize", () => { fitZooms.clear(); document.querySelectorAll("[data-fit-key]").forEach(r => delete r.dataset.fitKey); fitRows(); });
