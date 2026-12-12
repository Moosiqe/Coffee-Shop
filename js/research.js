const BULK_LUCK_MULT = 2;

// Invisible spot right of Jelly Beans, so Jelly Beans stays in the middle when Research shows,
// until Gears takes that spot
addNode("rGhost", {
    row: 5,
    displayRow: 4,
    position: 1,
    layerShown() { return player.r.unlocked && !player.g.unlocked ? "ghost" : false },
});

// Invisible spot right of Stars, so Stars stays in the middle until the Warehouse shows up
addNode("starGhost", {
    row: 5,
    displayRow: 2,
    position: 1,
    layerShown() { return tmp.l.layerShown && !tmp.w.layerShown ? "ghost" : false },
});

// Repeatable research time: x1.25 per level, from level 40 on x1.3 per level,
// then from level 50 on, every 10 levels the time gets another +^0.01 (level 50 ^1.01, level 60 ^1.02...)
function repeatTime(base, lvl) {
    let time = base * Math.pow(1.25, Math.min(lvl, 40)) * Math.pow(1.3, Math.max(lvl - 40, 0));
    let steps = lvl >= 50 ? Math.floor((lvl - 50) / 10) + 1 : 0;
    return Math.pow(time, 1 + steps * 0.01) / REPEAT_TIME_DIV;
}

const REPEAT_TIME_DIV = 2;

// Researches: Insight is the cost to start one, then it takes real time to finish.
// Only one runs at a time. Repeatable ones have a level, the others can be done once.
const RESEARCHES = {
    trialSpeed: {
        name: "Faster Trials",
        desc: "+1% trial speed",
        repeatable: true,
        cost(lvl) { return new Decimal(30).times(new Decimal(1.65).pow(lvl)) },
        time(lvl) { return repeatTime(30, lvl) },
    },
    insightGain: {
        name: "Sharp Mind",
        desc: "x1.1 Insight",
        repeatable: true,
        cost(lvl) { return new Decimal(20).times(new Decimal(1.5).pow(lvl)) },
        time(lvl) { return repeatTime(20, lvl) },
    },
    quickStudy: {
        name: "Quick Study",
        desc: "-10% research time",
        repeatable: true,
        cost(lvl) { return new Decimal(25).times(new Decimal(1.55).pow(lvl)) },
        time(lvl) { return repeatTime(25, lvl) },
    },

    // --- one-time researches, in unlock order ---
    honeyFlavor: {
        name: "Sweet Discovery",
        desc: "Unlock a new rare Flavor",
        cost(lvl) { return new Decimal(100) },
        time(lvl) { return 120 },
    },
    
    speedReading: {
        name: "Speed Reading",
        desc: "Trial speed also speeds up Insight in trials",
        unlocked() { return researchDone("keepStar2") },
        cost(lvl) { return new Decimal(25000) },
        time(lvl) { return 5000 },
    },
    longerTrial: {
        name: "Overtime Pay",
        desc: "+15s trial length",
        unlocked() { return researchDone("speedReading") },
        cost(lvl) { return new Decimal(25000) },
        time(lvl) { return 7200 },
    },
    fastForward: {
        name: "Fast Forward",
        desc: "Switch on for /1.5 trial length for x1.5 trial speed",
        unlocked() { return researchDone("longerTrial") },
        toggle: true,
        onText() { let b = getBaseTrialLength(); return "Active (-" + Math.round(Math.min(b, MAX_TRIAL_LENGTH) - Math.min(b / 1.5, MAX_TRIAL_LENGTH)) + "s)" },
        offText: "Inactive",
        noNow: true,
        onColor: ["#e8734a", "#b8562f"],
        offColor: ["#7a6c5e", "#5a4a3c"],
        cost(lvl) { return new Decimal(1e6) },
        time(lvl) { return 1e4 },
    },
    forgeTheory: {
        name: "Forge Theory",
        get desc() { return "x1.001 forge points per research done (x" + format(getForgeTheoryMult(), 3) + ")" },
        unlocked() { return researchDone("fastForward") && hasMilestone('jb', 10) }, // needs the Forge too
        cost(lvl) { return new Decimal(1e7) },
        time(lvl) { return 1e5 },
    },
    caramelVats: {
        name: "Caramel Vats",
        desc: "Caramel's cap x3",
        unlocked() { return researchDone("forgeTheory") },
        cost(lvl) { return new Decimal(2e7) },
        time(lvl) { return 2e5 },
    },
    beanLoop: {
        name: "Bean Loop",
        get desc() { return "Jelly Beans boost themselves (x" + format(getBeanLoopMult(), 3) + ")" },
        unlocked() { return researchDone("caramelVats") },
        cost(lvl) { return new Decimal(3e7) },
        time(lvl) { return 3e5 },
    },
    cherryOrchard: {
        name: "Cherry Orchard",
        get desc() { return "Cherry's cap +" + (getCherryOrchardPer() * 100) + "% per research done (x" + format(1 + getTotalResearches() * getCherryOrchardPer(), 2) + ")" },
        unlocked() { return researchDone("beanLoop") },
        cost(lvl) { return new Decimal(1e10) },
        time(lvl) { return 5e8 },
    },

    // Star Keepers
    keepStar: {
        name: "Star Keeper",
        desc: "Always have at least 1 Star in trials",
        unlocked() { return player.r.unlocked },
        cost(lvl) { return new Decimal(200) },
        time(lvl) { return 130 },
    },
    keepStar2: {
        name: "Star Keeper II",
        desc: "Always have at least 2 Stars in trials",
        unlocked() { return player.r.reachedStar2 && researchDone("keepStar") },
        cost(lvl) { return new Decimal(5000) },
        time(lvl) { return 1000 },
    },
    keepStar3: {
        name: "Star Keeper III",
        desc: "Always have at least 3 Stars in trials",
        unlocked() { return player.r.reachedStar3 && researchDone("keepStar2") }, 
        cost(lvl) { return new Decimal(5e5) },
        time(lvl) { return 8e3 },
    },
    keepStar4: {
        name: "Star Keeper IV",
        desc: "Always have at least 4 Stars in trials",
        unlocked() { return player.r.reachedStar4 && researchDone("keepStar3") },
        cost(lvl) { return new Decimal(1e12) },
        time(lvl) { return 1e9 },
    },
    keepStar6: {
        name: "Star Keeper VI",
        desc: "Always have at least 6 Stars in trials",
        unlocked() { return player.r.reachedStar6 },
        cost(lvl) { return new Decimal(3e32) },
        time(lvl) { return 5e24 },
    },

    // Research Grant (Jelly Bean upgrade) researches
    autoUpgrades: {
        name: "Lucky Charm",
        desc: "Perk chances from served orders and Hype x2",
        unlocked() { return hasUpgrade('jb', 32) },
        cost(lvl) { return new Decimal(2e13) },
        time(lvl) { return 1.7e9 },
    },
    starDiscount: {
        name: "Star Discount",
        desc: "Star requirement ^0.6063 in trials, customers are served for you",
        unlocked() { return hasUpgrade('jb', 32) },
        cost(lvl) { return new Decimal(2.5e13) },
        time(lvl) { return 2.5e9 },
    },
    sourApple: {
        name: "Sour Discovery",
        desc: "Unlock a new Special Flavor, Cherry Picking has no cap (but grows slower past x5)",
        unlocked() { return researchDone("starDiscount") },
        cost(lvl) { return new Decimal(6e13) }, 
        time(lvl) { return 8e9 },
    },

    // HQ researches, unlocked by reaching 12 HQ Projects in a trial
    nightShift: {
        name: "Night Shift",
        desc: "HQ task cycles -1s in trials",
        unlocked() { return player.r.reachedHQ12 },
        cost(lvl) { return new Decimal(1e19) }, 
        time(lvl) { return 1e14 },
    },
    devKickstart: {
        name: "Dev Kickstart",
        desc: "x3 Development Points in trials",
        unlocked() { return player.r.reachedHQ12 && researchDone("nightShift") },
        cost(lvl) { return new Decimal(1e20) },
        time(lvl) { return 1e15 },
    },
    autoModules: {
        name: "Auto Modules",
        desc: "Starts the next Development Module by itself in trials",
        unlocked() { return hasMilestone('g', 7) },
        toggle: true,
        trialToggle: true,
        onText() { return "ON" },
        offText: "OFF",
        onColor: ["#3498DB", "#2471a3"],
        offColor: ["#7a6c5e", "#5a4a3c"],
        cost(lvl) { return new Decimal(1e21) },
        time(lvl) { return 1e15 },
    },
    gearOil: {
        name: "Gear Oil",
        desc: "x5 Gear speed",
        unlocked() { return researchDone("autoModules") },
        cost(lvl) { return new Decimal(5e21) },
        time(lvl) { return 2e15 },
    },
    popRocks: {
        name: "A touch can pop ",
        desc: "A new Special Flavor can drop from trials",
        unlocked() { return hasMilestone('g', 13) },
        cost(lvl) { return new Decimal(5e28) },
        time(lvl) { return 1.35e21 },
    },
    projectPower: {
        name: "Project Power",
        get desc() { return "Electricity x1.1 per HQ Project in your best trial (x" + format(getProjectPowerMult(), 2) + ")" },
        unlocked() { return hasMilestone('g', 14) },
        cost(lvl) { return new Decimal(2e30) },
        time(lvl) { return 6.7e22 },
    },

    // Lab line:
    autoExtract: {
        name: "Auto Extract",
        desc: "The Lab mints Research Points by itself in trials",
        cost(lvl) { return new Decimal(500) },
        time(lvl) { return 350 },
    },
    bulkBeans: {
        name: "Bulk Beans",
        get desc() { return "Switch between x" + getBulkMult() + " Jelly Beans and x" + BULK_LUCK_MULT + " Flavor Luck" },
        toggle: true,
        unlocked() { return researchDone("autoExtract") },
        onText() { return "x" + getBulkMult() + " Jelly Beans" },
        offText: "x" + BULK_LUCK_MULT + " Flavor Luck",
        onColor: ["#ff6ec7", "#c94f9c"],  // pink = Jelly Beans
        offColor: ["#77bf5f", "#5a9a46"], // green = Flavor Luck
        cost(lvl) { return new Decimal(1000) },
        time(lvl) { return 550 },
    },
    biggerBulk: {
        name: "Bigger Bulk",
        desc: "Bulk Beans gives x3 Jelly Beans instead of x2",
        unlocked() { return researchDone("bulkBeans") },
        cost(lvl) { return new Decimal(2500) },
        time(lvl) { return 750 },
    },
    autoLab: {
        name: "Lab Assistant",
        desc: "Auto-buy Espresso Lab upgrades in trials, and the first customer of a trial is served for you",
        unlocked() { return researchDone("keepStar4") },
        cost(lvl) { return new Decimal(5e12) },
        time(lvl) { return 1e9 },
    },
    autoPermits: {
        name: "Permit Office",
        desc: "Auto-collect Warehouse Permits in trials, Warehouse upgrades no longer spend Permits",
        unlocked() { return researchDone("keepStar4") },
        cost(lvl) { return new Decimal(7.6e12) },
        time(lvl) { return 1.35e9 },
    },
};

function getTotalResearches() {
    let total = 0;
    for (let id in player.r.levels) if (RESEARCHES[id]) total += player.r.levels[id]; // removed researches don't count
    return total;
}

function getForgeTheoryMult() {
    return Math.pow(1.001, getTotalResearches());
}

function researchUnlocked(id) {
    return !RESEARCHES[id].unlocked || RESEARCHES[id].unlocked();
}

// under an hour 4:05, from an hour on 2h 5m 30s
function formatResearchTime(seconds) {
    seconds = Math.max(Math.ceil(seconds), 0);
    if (seconds < 3600) return formatTrialTime(seconds);
    let h = Math.floor(seconds / 3600);
    let m = Math.floor(seconds % 3600 / 60);
    let s = seconds % 60;
    return formatWhole(h) + "h " + m + "m " + s + "s";
}

function getResearchTime(id) {
    let time = RESEARCHES[id].time(researchLevel(id)) * Math.pow(0.9, researchLevel("quickStudy")) / shardBoost("research");
    if (hasUpgrade('jb', 26)) time /= 2;
    time /= buyableEffect('jb', 12).toNumber();
    time /= flavorEffect("pistachio").toNumber();
    if (hasUpgrade('jb', 33)) time /= upgradeEffect('jb', 33).toNumber();
    return time;
}

function researchLevel(id) {
    return (player.r && player.r.levels[id]) || 0;
}

function researchDone(id) {
    return researchLevel(id) > 0;
}

function canStartResearch(id) {
    let res = RESEARCHES[id];
    let lvl = researchLevel(id);
    if (player.r.active) return false;
    if (!res.repeatable && lvl > 0) return false;
    return player.r.points.gte(res.cost(lvl));
}

function startResearch(id) {
    if (!canStartResearch(id)) return;
    player.r.points = player.r.points.sub(RESEARCHES[id].cost(researchLevel(id)));
    player.r.active = id;
    player.r.progress = 0;
}

// Stops the running research, gives back 95% of its Insight, progress is lost
function cancelResearch() {
    let id = player.r.active;
    if (!id) return;
    player.r.points = player.r.points.add(RESEARCHES[id].cost(researchLevel(id)).times(0.95));
    player.r.active = "";
    player.r.progress = 0;
}

function researchSection(title, filter) {
    let buttons = [];
    for (let key in layers.r.clickables) {
        if (isNaN(key)) continue;
        let id = layers.r.clickables[key].research;
        if (researchUnlocked(id) && filter(id)) buttons.push(["clickable", key]);
    }
    if (buttons.length == 0) return "";
    let content = [["display-text", "<span style='color: #95A5A6; font-size: 13px;'>" + title + "</span>"]];
    for (let i = 0; i < buttons.length; i += 4) content.push(["row", buttons.slice(i, i + 4)]);
    content.push("blank");
    return ["column", content];
}

function getBulkMult() {
    return researchDone("biggerBulk") ? 3 : 2;
}

// Toggle researches are ON unless switched off
function bulkToggleOn(id) {
    return researchDone(id) && player.r.toggles[id] !== false;
}

function researchButton(id) {
    return {
        research: id,
        display() {
            let res = RESEARCHES[id];
            let lvl = researchLevel(id);
            let text = "<b>" + res.name + "</b><br>" + res.desc + "<br>";
            if (res.repeatable) text += "Level " + lvl + "<br>";
            if (res.toggle && lvl > 0) return text + "<br>" + (res.noNow ? "" : "Now: ") + "<b>" + (bulkToggleOn(id) ? res.onText() : res.offText) + "</b><br>" + (inTrial() && !res.trialToggle ? "Locked during trials" : "Click to switch");
            if (!res.repeatable && lvl > 0) return text + "<br>Done";
            if (player.r.active == id) return text + "<br>Researching... " + formatResearchTime(getResearchTime(id) - player.r.progress) + " left<br>Click to cancel (+" + format(res.cost(lvl).times(0.95)) + " back)";
            return text + "<br>Cost: " + format(res.cost(lvl)) + " Insight<br>Time: " + formatResearchTime(getResearchTime(id));
        },
        canClick() { return player.r.active == id || (RESEARCHES[id].toggle && researchDone(id) && (!inTrial() || RESEARCHES[id].trialToggle)) || canStartResearch(id) },
        onClick() {
            if (player.r.active == id) cancelResearch();
            else if (RESEARCHES[id].toggle && researchDone(id)) { if (!inTrial() || RESEARCHES[id].trialToggle) player.r.toggles[id] = !bulkToggleOn(id); }
            else startResearch(id);
        },
        style() {
            let style = {
                "width": "170px", "min-height": "115px", "margin": "5px", "font-size": "12px",
                "border-radius": "12px", "border": "2px solid #b8916a", "--button-color": "#b8916a",
            };
            let res = RESEARCHES[id];
            if (player.r.active == id) {
                let pct = Math.min(player.r.progress / getResearchTime(id) * 100, 100);
                style["background"] = "linear-gradient(to right, #b8916a " + pct + "%, #3b2f25 " + pct + "%)";
                style["color"] = "#ffffff";
                style["box-shadow"] = "0 0 12px #b8916a";
            }
            else if (res.toggle && researchLevel(id) > 0) {
                let colors = bulkToggleOn(id) ? res.onColor : res.offColor;
                style["--button-color"] = colors[0];
                style["border-color"] = colors[1];
                if (inTrial() && !res.trialToggle) style["background"] = style["--button-color"]; // locked, same color without the glow
            }
            else if (!res.repeatable && researchLevel(id) > 0) {
                // light latte color, so finished ones stand apart from the brown ones you can still do
                style["background"] = "#a89a88";
                style["color"] = "#4a3f35";
                style["border-color"] = "#7a6c5e";
                style["cursor"] = "default";
            }
            else if (!canStartResearch(id)) {
                style["background"] = "#2a221b";
                style["color"] = "#8a7a6a";
                style["border-color"] = "#5a4a3c";
            }
            return style;
        },
    };
}

// Research: QoL and automation for Jelly Bean Trials.
// Not in TRIAL_LAYERS, so it keeps its progress between trials.
// It only runs during a trial (in real time, trial speed doesn't change it) and pauses outside of one.
addLayer("r", {
    name: "Research",
    symbol: "R",
    image() { return nodeImage("r") },
    // row 5 so no other layer's reset touches it,
    // drawn in the Jelly Bean row, left of Jelly Beans
    row: 5,
    displayRow: 4,
    position: -1,
    color: "#b8916a",
    startData() { return {
        unlocked: false,
        points: new Decimal(0),
        levels: {},
        // on/off for toggle researches (Bulk Beans). The key has to exist from the start,
        // or the Flavors tab doesn't notice when it changes
        toggles: { bulkBeans: true, fastForward: false },
        active: "",
        progress: 0,  // real seconds spent on it
        reachedStar2: false,
        reachedStar3: false, // reached Star 3 in a trial once (unlocks Star Keeper III)
        reachedStar4: false, // same for Star 4 (Star Keeper IV)
        reachedStar6: false, // same for Star 6 (Star Keeper VI)
        reachedHQ12: false,  // reached 12 HQ Projects in a trial once (unlocks the HQ researches)
        bestTrialProjects: 0,
    }},
    resource: "Insight",
    type: "none",
    branches: ["jb"],

    getResearchGain() {
        let gain = new Decimal(1).times(Math.pow(1.1, researchLevel("insightGain")))
            .times(flavorEffect("honey"))
            .times(buyableEffect('jb', 11));
        if (hasUpgrade('jb', 32)) gain = gain.times(upgradeEffect('jb', 32));
        gain = gain.times(getGearInsightMult());
        if (hasMilestone('g', 17)) gain = gain.times(getShiftInsightMult());
        if (researchDone("speedReading") && inTrial()) gain = gain.times(getTrialSpeed());
        if (player.r.active) gain = gain.div(4);
        return gain;
    },

    update(diff) {
        // old saves: Sharp Mind used to be called "researchSpeed"
        if (player.r.levels.researchSpeed !== undefined) {
            player.r.levels.insightGain = (player.r.levels.insightGain || 0) + player.r.levels.researchSpeed;
            delete player.r.levels.researchSpeed;
        }
        if (player.r.active == "researchSpeed") player.r.active = "insightGain";

        if (!player.r.unlocked && inTrial() && player.s.points.gte(1)) player.r.unlocked = true;
        if (!player.r.unlocked) return;
        if (inTrial() && player.s.points.gte(2)) player.r.reachedStar2 = true;
        if (inTrial() && player.s.points.gte(3)) player.r.reachedStar3 = true;
        if (inTrial() && player.s.points.gte(4)) player.r.reachedStar4 = true;
        if (inTrial() && player.s.points.gte(6)) player.r.reachedStar6 = true;
        if (inTrial() && hasMilestone('hq', 5)) player.r.reachedHQ12 = true;
        if (inTrial() && player.hq.projects.gt(player.r.bestTrialProjects)) player.r.bestTrialProjects = player.hq.projects.toNumber();

        let realDiff = inTrial() ? diff / getTrialSpeed() : diff;
        player.r.points = player.r.points.add(tmp.r.getResearchGain.times(realDiff));

        let id = player.r.active;
        if (id) {
            player.r.progress += realDiff;
            if (player.r.progress >= getResearchTime(id)) {
                player.r.levels[id] = researchLevel(id) + 1;
                player.r.active = "";
                player.r.progress = 0;
            }
        }
    },

    layerShown() { return player.r.unlocked },

    tabFormat: [
        "main-display",
        ["display-text", function() {
            return "You get " + format(tmp.r.getResearchGain) + " Insight per second." + (player.r.active ? " (/4 while researching)" : "")
        }],
        "blank",
        ["display-text", function() {
            if (!player.r.active) return "Nothing is being researched.";
            return "Researching: <b>" + RESEARCHES[player.r.active].name + "</b>";
        }],
        "blank",
        function() { return researchSection("Repeatable", id => RESEARCHES[id].repeatable) },
        function() { return researchSection("One-time", id => !RESEARCHES[id].repeatable && !researchDone(id)) },
        function() { return researchSection("Toggles", id => RESEARCHES[id].toggle && researchDone(id)) },
        function() { return researchSection("Done", id => !RESEARCHES[id].repeatable && !RESEARCHES[id].toggle && researchDone(id)) },
    ],

    clickables: {
        11: researchButton("trialSpeed"),
        12: researchButton("insightGain"),
        13: researchButton("quickStudy"),
        21: researchButton("honeyFlavor"),
        22: researchButton("keepStar"),
        23: researchButton("autoExtract"),
        25: researchButton("bulkBeans"),
        26: researchButton("biggerBulk"),
        27: researchButton("keepStar2"),
        30: researchButton("keepStar3"),
        28: researchButton("longerTrial"),
        29: researchButton("speedReading"),
        31: researchButton("fastForward"),
        32: researchButton("forgeTheory"),
        33: researchButton("beanLoop"),
        34: researchButton("caramelVats"),
        35: researchButton("cherryOrchard"),
        36: researchButton("keepStar4"),
        37: researchButton("autoLab"),
        38: researchButton("autoPermits"),
        39: researchButton("autoUpgrades"),
        40: researchButton("starDiscount"),
        41: researchButton("sourApple"),
        42: researchButton("nightShift"),
        43: researchButton("devKickstart"),
        44: researchButton("autoModules"),
        45: researchButton("gearOil"),
        46: researchButton("popRocks"),
        47: researchButton("projectPower"),
        48: researchButton("keepStar6"),
    },
})
