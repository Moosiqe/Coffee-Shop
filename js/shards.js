// Shards: the last stretch of Chapter 1. Unlocked by Star 6 in a trial.
// Each shard has a few fragments, a fragment is a goal on one currency. All 5 shards open the portal.
// Goal numbers are placeholders.
const SHARDS = [
    { id: "jb", name: "Jelly Bean Shard", color: "#ff6ec7", what: "total Jelly Beans",
      value: () => player.jb.total, goals: ["1e21", "1e22", "1e23", "1e24", "1e25"] },
    { id: "dust", name: "Star Shard", color: "#c9b8ff", what: "Star Dust earned",
      value: () => new Decimal(player.jb.starDustTotal || 0), goals: [2000, 5000, 8000, 15000] },
    { id: "crystal", name: "Crystal Shard", color: "#9fe3ff", what: "Sugar Crystals earned",
      value: () => player.jb.crystalsEarned, goals: [850, 1000, 1150] },
    { id: "research", name: "Research Shard", color: "#8fd694", what: "researches done",
      value: () => new Decimal(getTotalResearches()), goals: [530, 560, 600, 650, 680] },
    { id: "elec", name: "Electric Shard", color: "#ffd84a", what: "best Electricity",
      value: () => player.sh.bestElec, goals: ["1e60", "1e65", "1e70"] },
];
const SHARD_GRADIENT = "conic-gradient(" + SHARDS.map(s => s.color).join(", ") + ", " + SHARDS[0].color + ")";

// Synergy ring: every fragment boosts the next shard's currency
const SHARD_FRAGMENT_BOOST = 2;
const SHARD_BOOST_TEXT = { jb: "Jelly Beans", dust: "Star Dust", crystal: "forge points", research: "research speed", elec: "Electricity" };

function nextShard(shard) { return SHARDS[(SHARDS.indexOf(shard) + 1) % SHARDS.length] }

function shardBoost(targetId) {
    if (!player.sh || !player.sh.unlocked) return 1;
    let i = SHARDS.findIndex(s => s.id == targetId);
    let source = SHARDS[(i - 1 + SHARDS.length) % SHARDS.length];
    let done = source.goals.filter((g, n) => fragmentDone(source, n)).length;
    // Resonance (legendary perk) works outside trials too, the synergy boosts are used everywhere
    let resonance = perkValue("resonance", Math.min(player.jb.perks.resonance || 0, perkMax("resonance")));
    let extra = (source.id == "research" && hasMilestone('g', 18) ? 1 : 0) // 27 Gearshifts
        + (hasMilestone('g', 19) ? 1 : 0) // 28 Gearshifts
        + (hasMilestone('jb', 'g10') ? 1 : 0); // 19 Golden Flavors
    return Math.pow(SHARD_FRAGMENT_BOOST + resonance + extra, done);
}

function fragmentDone(shard, i) { return player.sh.fragments.includes(shard.id + i) }
function shardDone(shard) { return shard.goals.every((g, i) => fragmentDone(shard, i)) }
function shardsDone() { return SHARDS.filter(shardDone).length }
function portalOpen() { return shardsDone() == SHARDS.length }
const PORTAL_PREVIEW = false; // true shows the open portal without finishing the shards, for testing
function portalShown() { return PORTAL_PREVIEW || portalOpen() }

function shardIconName() {
    if (!portalShown()) return "shard";
    return (nodeShape() == "round" ? "portal-round" : "portal") + "-node"; // fills the node, lines always spin
}

// the shown shard, picked by clicking it in the wheel (not saved)
let selectedShard = null;
function currentShard() {
    return SHARDS.find(s => s.id == selectedShard) || SHARDS.find(s => !shardDone(s)) || SHARDS[0];
}

// The 5 shards in a circle like the node icon, each fills in from the inside out, one band per fragment.
// onpointerdown, not onclick: the text redraws every tick, which can swallow a click
function shardWheel() {
    let kite = "M50 37 L38 21 L50 2 L62 21 Z";
    let picked = currentShard();
    let parts = SHARDS.map((shard, s) => {
        let n = shard.goals.length, h = 35 / n, bands = "";
        for (let i = 0; i < n; i++) {
            bands += "<rect x='36' y='" + (37 - h * (i + 1)) + "' width='28' height='" + (h + 0.4) + "' fill='" + (fragmentDone(shard, i) ? shard.color : "#3a3a3a") + "'/>";
        }
        let on = shard == picked && selectedShard != "all";
        return "<g transform='rotate(" + (72 * s) + " 50 50)' style='cursor: pointer;' onpointerdown='selectedShard = \"" + shard.id + "\"'>" +
            "<clipPath id='shardClip_" + shard.id + "'><path d='" + kite + "'/></clipPath>" +
            "<g clip-path='url(#shardClip_" + shard.id + ")'>" + bands + "</g>" +
            "<path d='" + kite + "' fill='none' stroke='" + (on ? "#ffffff" : "#1a1a1a") + "' stroke-width='" + (on ? 2.5 : 2) + "' stroke-linejoin='round'/></g>";
    });
    return "<svg viewBox='0 0 100 100' width='240' height='240'>" +
        "<circle cx='50' cy='50' r='10' fill='#3b2a5c' stroke='" + (selectedShard == "all" ? "#ffffff" : "#1a1a1a") + "' stroke-width='2' style='cursor: pointer;' onpointerdown='selectedShard = \"all\"'/>" +
        parts.join("") + "</svg>";
}

// all 5 shards done: they're used up, a big portal takes the wheel's place
function portalView() {
    let img = "resources/nodes/" + (nodeShape() == "round" ? "portal-round-big" : "portal-big") + ".svg";
    return "<img src='" + img + "' width='220' height='220' style='display: block; margin: 0 auto 12px;'>" +
        "<button class='upg can' style='min-height: 0; width: auto; padding: 6px 18px; font-size: 14px; color: #000; background-color: #c9b8ff !important; box-shadow: 0 0 15px #c9b8ff !important;' onpointerdown='enterPortal()'>Enter the portal</button>";
}

// The screen goes black, Chapter 2 starts behind it, then fades back on the Chapter 2 tab.
// While Chapter 2 isn't released it only says it's coming.
// false hides all of Chapter 2: the portal says it's coming. Set true for v0.4.
const CHAPTER2_RELEASED = false;
let portalEntering = false;
function enterPortal() {
    if (portalEntering || !portalOpen()) return;
    portalEntering = true;
    player.sh.enteredPortal = true;
    let screen = document.createElement("div");
    screen.style.cssText = "position: fixed; inset: 0; z-index: 100000; background: #000; opacity: 0; transition: opacity 1s; " +
        "display: flex; align-items: center; justify-content: center; color: #c9b8ff; font-size: 32px; text-shadow: 0 0 12px #c9b8ff;";
    let title = document.createElement("div");
    title.style.cssText = "position: absolute; left: 0; right: 0; top: calc(50% - 75px); font-size: 24px;";
    let text = document.createElement("div");
    text.style.cssText = "opacity: 0; transition: opacity 1s; font-size: 48px; color: #ffffff;";
    if (!CHAPTER2_RELEASED) {
        title.textContent = "Coming Soon...";
        text.textContent = "Chapter 2 arrives in v0.4";
    } else {
        title.textContent = "Chapter 2";
        text.textContent = "Perspective";
        title.style.opacity = 0;
        title.style.transition = "opacity 1s";
    }
    screen.appendChild(title);
    screen.appendChild(text);
    document.body.appendChild(screen);
    screen.getBoundingClientRect(); // so the fades start from 0
    if (CHAPTER2_RELEASED) {
        // a vague line alone first (it makes sense in v0.5), then the chapter title
        let hint = document.createElement("div");
        hint.style.cssText = "position: absolute; left: 0; right: 0; text-align: center; opacity: 0; transition: opacity 1.5s; font-size: 22px; color: #aaaaaa; text-shadow: none;";
        hint.textContent = "Some things only make sense from further away";
        screen.appendChild(hint);
        screen.getBoundingClientRect();
        setTimeout(() => screen.style.opacity = 1, 20);
        setTimeout(() => hint.style.opacity = 1, 1200);
        setTimeout(() => hint.style.opacity = 0, 5000);
        setTimeout(() => { title.style.opacity = 1; text.style.opacity = 1; }, 7000);
        // swap to Chapter 2 behind the black screen
        setTimeout(() => { showTab("none"); showNavTab("space-tab"); }, 8000);
        setTimeout(() => { screen.style.transition = "opacity 2.5s"; screen.style.opacity = 0; }, 10500);
        setTimeout(() => { screen.remove(); portalEntering = false; }, 13100);
        return;
    }
    // black and "Coming Soon..." in, a second later the v0.4 line in, 2 seconds of both, then everything out
    setTimeout(() => screen.style.opacity = 1, 20);
    setTimeout(() => text.style.opacity = 1, 2000);
    setTimeout(() => { screen.style.transition = "opacity 2.5s"; screen.style.opacity = 0; }, 5000);
    setTimeout(() => { screen.remove(); portalEntering = false; }, 7600);
}

// the core of the wheel: every synergy boost at once
function synergyText() {
    return "<b style='color: #c9b8ff;'>Synergy</b><br><span style='font-size: 13px;'>" + SHARDS.map(shard => {
        let next = nextShard(shard);
        return "<span style='color: " + shard.color + ";'>" + shard.name + "</span>: x" + format(shardBoost(next.id), 2) +
            " <span style='color: " + next.color + ";'>" + SHARD_BOOST_TEXT[next.id] + "</span>";
    }).join("<br>") + "</span>";
}

function goalText(x) {
    return x.gte(1e9) && x.mantissa == 1 ? "1e" + x.exponent : formatWhole(x);
}

function shardText(shard) {
    let value = shard.value();
    let next = nextShard(shard);
    let target = SHARD_BOOST_TEXT[next.id];
    let lines = shard.goals.map((g, i) => {
        let done = fragmentDone(shard, i);
        let goal = new Decimal(g);
        return "<span style='color: " + (done ? shard.color : "#BDC3C7") + ";'>" +
            "Fragment " + (i + 1) + ": " + goalText(goal) + " " + shard.what +
            (done ? "" : " - " + formatWhole(value.min(goal)) + " / " + goalText(goal)) + "</span>";
    });
    return "<b style='color: " + shard.color + ";'>" + shard.name + "</b>" +
        " <span style='font-size: 13px;'>x" + format(shardBoost(next.id), 2) + " <span style='color: " + next.color + ";'>" + target + "</span></span>" +
        "<br><span style='font-size: 13px;'>" + lines.join("<br>") + "</span>";
}

addLayer("sh", {
    name: "Shards",
    symbol: "SH",
    image() { return nodeImage(shardIconName()) },
    row: 6,
    displayRow: 5,
    position: 0,
    color: "#c9b8ff",
    startData() { return {
        unlocked: false,
        points: new Decimal(0),
        fragments: [],
        bestElec: new Decimal(0),
    }},
    resource: "Shards",
    type: "none",
    branches: ["jb"],
    layerShown() { return player.sh.unlocked },
    tooltip() { return portalOpen() ? "The portal is open" : shardsDone() + " / " + SHARDS.length + " Shards" },

    nodeStyle() {
        let img = tmp.sh.image;
        let url = x => x ? 'url("' + new URL(x, document.baseURI).href + '")' : "none";
        return {
            // under the colored portal the gradient would peek out along the edge, so go dark there
            "--node-color": img && img.includes("portal") && options.nodeIcons !== "clear" ? "#1a1a1a" : SHARD_GRADIENT,
            "background-image": url(img) + ", " + SHARD_GRADIENT,
            // round node: start the gradient under the border too, else it tiles and the edge shows other colors
            "background-origin": "border-box",
            "background-repeat": "no-repeat",
            "--icon-size": img && img.includes("portal") ? "100%" : "92%",
        };
    },

    update(diff) {
        if (!player.sh.unlocked && inTrial() && player.s.points.gte(6)) player.sh.unlocked = true;
        if (!player.sh.unlocked) return;
        if (player.g.electricity.gt(player.sh.bestElec)) player.sh.bestElec = player.g.electricity;
        for (let shard of SHARDS) {
            let value = shard.value();
            shard.goals.forEach((g, i) => {
                if (fragmentDone(shard, i) || value.lt(g)) return;
                player.sh.fragments.push(shard.id + i);
                if (!options.hideMilestonePopups) doPopup("milestone", shard.name + ", Fragment " + (i + 1), "Fragment Found!", 3, shard.color);
            });
        }
        player.sh.points = new Decimal(shardsDone());
    },

    tabFormat: [
        "blank",
        ["display-text", function() {
            if (portalShown()) return "<h2 style='color: #c9b8ff; text-shadow: 0 0 10px #c9b8ff;'>The portal is open</h2>";
            return "You have <h2 style='color: #c9b8ff; text-shadow: 0 0 10px #c9b8ff;'>" + shardsDone() + " / " + SHARDS.length + "</h2> Shards<br>" +
                "<span class='info-text'>" + player.sh.fragments.length + " / " + SHARDS.reduce((n, s) => n + s.goals.length, 0) + " Fragments collected</span><br>" +
                "<span class='info-text'>Click a shard to see its Fragments, or the middle for every boost.</span>";
        }],
        "blank",
        ["display-text", function() { return portalShown() ? portalView() : shardWheel() }],
        ["display-text", function() { return portalShown() || selectedShard == "all" ? synergyText() : shardText(currentShard()) }],
        ["blank", "60px"],
    ],
});
