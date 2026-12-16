const FIT_MIN_ZOOM = 0.6;
const FIT_MIN_ZOOM_BUYABLES = 0.4;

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
        if (row.querySelector(".upgRow")) continue;
        if (row.closest("#treeTab")) continue;
        let key = fitRowKey(row);
        if (row.dataset.fitKey === key) continue;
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
