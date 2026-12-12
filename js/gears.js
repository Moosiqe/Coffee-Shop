// Gears: unlocks the first time you reach Star 5 in a trial, sits right of Jelly Beans.
// Not in TRIAL_LAYERS, so trials don't touch it. Runs all the time, on real time.
const GEAR_SPEED = 1;
const START_GEARS = 3;
const MAX_GEARS = 10;
const GEAR_MAX_SPIN = 525;     // on-screen spin cap, degrees per second (only how it looks), faster than this glitches
let gearAngles = {};
const GEARSHIFT_SPEED = 1.1;
function getShiftSpeed() { return Math.pow(crystalOwned(61) ? 1.15 : GEARSHIFT_SPEED, player.g.shifts) }

function getGearPeriod(n) {
    let period = factorial(n);
    if (n >= 7 && hasUpgrade('g', 25)) period /= upgradeEffect('g', 25);
    return period;
}

function factorial(n) {
    let result = 1;
    for (let i = 2; i <= n; i++) result *= i;
    return result;
}

const GEAR_COLORS = ["#c8915a", "#a8743f", "#8b5a3c", "#9aa7b4", "#8d99a6", "#848d98", "#8f8691", "#977f88", "#9c787f", "#a27076"];
function gearColor(n) {
    return GEAR_COLORS[Math.min(n, GEAR_COLORS.length) - 1];
}

function gearSVG(size, color, angle) {
    // gears bigger than Gear 7 (110px) hang over the space around them instead of making it taller
    let overhang = Math.max(size - 110, 0) / 2;
    return "<svg viewBox='0 0 100 100' width='" + size + "' height='" + size + "' style='margin: -" + overhang + "px -" + Math.round(size * 0.19) + "px; transform: rotate(" + angle.toFixed(1) + "deg);'>" +
        "<g transform='translate(50 50) scale(0.8) translate(-50 -50)'><g stroke='#1a1a1a' stroke-width='4' stroke-linejoin='round'>" +
        "<path d='M44 10 L56 10 L58 22 Q63 24 67 27 L78 21 L86 30 L79 40 Q81 45 82 50 L94 52 L94 62 L82 64 Q80 69 77 73 L83 84 L74 92 L64 85 Q59 87 54 88 L52 100 L42 100 L40 88 Q35 86 31 83 L20 89 L12 80 L19 70 Q17 65 16 60 L4 58 L4 48 L16 46 Q18 41 21 37 L15 26 L24 18 L34 25 Q39 23 44 22 Z'" +
        " transform='translate(50 50) scale(0.82) translate(-49 -55)' fill='" + color + "'/>" +
        "<circle cx='50' cy='50' r='13' fill='#3a3a3a'/></g></g></svg>";
}

function getGearSpeed() {
    let speed = GEAR_SPEED;
    if (hasUpgrade('g', 11)) speed *= 2;
    if (hasUpgrade('g', 15)) speed *= 1.5;
    if (hasUpgrade('g', 22)) speed *= upgradeEffect('g', 22);
    speed *= buyableEffect('jb', 51).toNumber();
    speed *= flavorEffect("cola").toNumber();
    if (hasUpgrade('g', 34)) speed *= upgradeEffect('g', 34);
    if (researchDone("gearOil")) speed *= 5;
    if (hasUpgrade('jb', 45)) speed *= upgradeEffect('jb', 45);
    return speed * getShiftSpeed();
}

// Each gear boosts only the gear right before it: +1% per full turn (+2% with Tighter Teeth),
// and that boost is itself boosted by the next gear (Gear 5 boosts Gear 4's boost, Gear 4 boosts Gear 3's...)
function getTurnBoost() {
    return 0.01 + (hasUpgrade('g', 13) ? 0.01 : 0) + (hasUpgrade('g', 21) ? 0.01 : 0) + (hasUpgrade('g', 32) ? 0.01 : 0);
}
function gearBoostGiven(n) {
    if (n > player.g.gears) return 0;
    return (player.g.gearPower[n] || 0) * (1 + gearBoostGiven(n + 1));
}
// what a gear's own boost is worth: x(1 + what the next gear gives it)
function getGearBoost(n) {
    return 1 + gearBoostGiven(n + 1);
}

function getElectricityPerTurn() {
    let gain = getGearBoost(1);
    if (hasUpgrade('g', 12)) gain *= 2;
    if (hasUpgrade('g', 16)) gain *= upgradeEffect('g', 16);
    gain *= buyableEffect('jb', 52).toNumber();
    gain *= buyableEffect('jb', 71).toNumber();
    gain *= flavorEffect("popRocks").toNumber();
    if (hasUpgrade('g', 31)) gain *= upgradeEffect('g', 31);
    if (hasMilestone('jb', 16)) gain *= getJbMilestoneElecMult();
    if (researchDone("projectPower")) gain *= getProjectPowerMult();
    gain *= shardBoost("elec");
    return gain;
}

function getProjectPowerMult() {
    return Math.pow(1.1, player.r.bestTrialProjects || 0);
}

function getJbMilestoneElecMult() {
    return Math.pow(1.05, player.jb.milestones.length);
}

function batterySVG() {
    let fill = player.g.gears >= MAX_GEARS ? 1 : Math.min(player.g.electricity.div(nextGearCost()).toNumber(), 1);
    let h = Math.round(56 * fill);
    return "<svg viewBox='0 0 70 80' width='70' height='80' style='margin-right: -6px;'>" +
        "<g stroke='#1a1a1a' stroke-width='4' stroke-linejoin='round' stroke-linecap='round'>" +
        "<path d='M48 40 L70 40' fill='none' stroke='#5b6773' stroke-width='6'/>" +
        "<rect x='20' y='4' width='12' height='8' rx='2' fill='#5b6773'/>" +
        "<rect x='6' y='12' width='40' height='64' rx='6' fill='#2b2b2b'/>" +
        "<rect x='12' y='" + (70 - h) + "' width='28' height='" + h + "' rx='3' fill='#f5c932' stroke='none'/>" +
        "<path d='M29 26 L19 44 L26 44 L22 60 L34 39 L27 39 Z' fill='#ffffff' stroke-width='2'/>" +
        "</g></svg>";
}

// Electricity for the next gear: Gear 4 costs 100, then the step grows: x10, x20, x40, x80...
// (Gear 5 1,000, Gear 6 20,000, Gear 7 800,000, Gear 8 6.4e7, Gear 9 1e10, Gear 10 3.3e12)
function nextGearCost() {
    let k = player.g.gears + 1 - 4;
    return new Decimal(100).times(new Decimal(10).pow(k)).times(new Decimal(2).pow(k * (k - 1) / 2));
}

function getElectricityMult() {
    let perOoM = hasUpgrade('g', 14) ? 0.15 : 0.1;
    return player.g.electricity.add(1).log10().times(perOoM).add(1);
}
// Dynamo (unlocked by reaching Gear 10 once): splits the Electricity boost over 3 outlets.
// Each outlet gets the boost part x3 x its share, so an even split matches the old boost for Jelly Beans and Insight.
const DYNAMO_OUTLETS = { jb: "Jelly Beans", insight: "Insight", forge: "forge points", hq: "HQ tasks in trials", dev: "DP and Data in trials" };
const DYNAMO_STEP = 10;
function getDynamoMult(outlet) {
    let boost = getElectricityMult().sub(1);
    let spread = hasUpgrade('g', 33) ? 3.5 : 3;
    return boost.times(spread * player.g.outlets[outlet] / 100).add(1);
}
function getGearBeanMult() { return player.g.dynamo ? getDynamoMult("jb") : getElectricityMult() }
function getGearInsightMult() { return player.g.dynamo ? getDynamoMult("insight") : getElectricityMult() }
function getGearForgeMult() { return player.g.dynamo ? getDynamoMult("forge") : new Decimal(1) }
function getGearHQMult() {
    if (!inTrial()) return new Decimal(1);
    let mult = player.g.dynamo && hasMilestone('g', 5) ? getDynamoMult("hq") : new Decimal(1);
    if (hasUpgrade('g', 23)) mult = mult.times(upgradeEffect('g', 23));
    return mult;
}
function getDynamoUnused() {
    return 100 - player.g.outlets.jb - player.g.outlets.insight - player.g.outlets.forge - (player.g.outlets.hq || 0) - (player.g.outlets.dev || 0);
}
function getGearDevMult() {
    if (!inTrial() || !player.g.dynamo || !hasMilestone('g', 7)) return new Decimal(1);
    return getDynamoMult("dev");
}
function dynamoButton(outlet, change) {
    let symbol = Math.abs(change) == 100 ? (change > 0 ? "Max" : "Min") : (change > 0 ? "+" : "-");
    return {
        display() { return symbol },
        canClick() { return change > 0 ? getDynamoUnused() > 0 : player.g.outlets[outlet] > 0 },
        onClick() {
            let amount = change > 0 ? Math.min(change, getDynamoUnused()) : -Math.min(-change, player.g.outlets[outlet]);
            player.g.outlets[outlet] += amount;
        },
        style() { return { "width": "46px", "min-height": "40px", "font-size": "16px", "padding": "0", "margin": "0 3px", "--button-color": "#f5c932" } },
    };
}
// clickable ids for each outlet's row: first id + 0..3 = Min, -, +, Max
const DYNAMO_IDS = { jb: 51, insight: 61, forge: 71, hq: 81, dev: 91 };
const DYNAMO_CHANGES = [-100, -10, 10, 100];
function dynamoClickables() {
    let list = {};
    for (let outlet in DYNAMO_IDS) DYNAMO_CHANGES.forEach((c, i) => list[DYNAMO_IDS[outlet] + i] = dynamoButton(outlet, c));
    return list;
}
// -10 and +10 above the - and + buttons, lined up with them (each button is 46px + 3px on each side)
function dynamoHeader() {
    let cell = (t) => "<div style='width: 52px; font-size: 12px; color: #aaaaaa; margin-bottom: 6px;'>" + t + "</div>";
    return ["row", [
        ["display-text", cell("")], ["display-text", cell("-10")],
        ["display-text", "<div style='width: 260px;'></div>"],
        ["display-text", cell("+10")], ["display-text", cell("")],
    ]];
}
function dynamoRow(outlet) {
    let id = DYNAMO_IDS[outlet];
    return ["row", [
        ["clickable", id], ["clickable", id + 1],
        ["display-text", "<div style='width: 260px;'>" + DYNAMO_OUTLETS[outlet] + ": <b>" + player.g.outlets[outlet] + "%</b> (x" + format(getDynamoMult(outlet), 2) + ")</div>"],
        ["clickable", id + 2], ["clickable", id + 3],
    ]];
}

function getGearshiftReq() {
    return Math.min(5 + player.g.shifts, MAX_GEARS);
}
// From the 10th Gearshift on it also needs Electricity: 1e14, then each step is a bit bigger
// (+1 OoM, +1.25, +1.5, +1.75...): 1e14, 1e15, 1.78e16, 5.62e17, 3.16e19
function getGearshiftElecReq() {
    if (player.g.shifts < 9) return new Decimal(0);
    let k = player.g.shifts - 9;
    return new Decimal(10).pow(14 + k + 0.125 * k * (k - 1));
}
const MAX_SHIFTS = 25;
function getShiftInsightMult() { return Math.pow(1.2, player.g.shifts) }
function getMaxShifts() { return MAX_SHIFTS + (player.r.reachedStar6 ? 3 : 0) } // Star 6 in a trial: +3
function canGearshift() {
    if (player.g.shifts >= getMaxShifts()) return false;
    return player.g.gears >= getGearshiftReq() && player.g.electricity.gte(getGearshiftElecReq());
}
function getStartGears() {
    if (player.g.shifts >= 19) return MAX_GEARS;
    return player.g.shifts >= 2 ? 4 : START_GEARS; // 2 Gearshifts milestone (checks the count, the milestone itself is only marked a tick later)
}
function doGearshift() {
    if (!canGearshift()) return;
    player.g.shifts++;
    player.g.gears = getStartGears();
    player.g.turns = 0;
    player.g.electricity = new Decimal(0);
    player.g.gearPower = {};
    player.g.gearStart = {};
    gearAngles = {};
    if (player.g.shifts < 8) player.g.upgrades = []; // 8 Gearshifts: Electricity upgrades are kept (count, not the milestone, it's marked a tick later)
}

function getUpgradeStyleGears(upgrade) {
    if (hasUpgrade(upgrade.layer, upgrade.id)) return { "background-color": "#f5c932", "color": "#000000", "box-shadow": "0 0 15px #f5c932, inset 0 0 10px rgba(255, 255, 255, 0.6)" };
    return {};
}
const ELECTRICITY_COST = { currencyDisplayName: "Electricity", currencyInternalName: "electricity", currencyLayer: "g" };

addLayer("g", {
    name: "Gears",
    symbol: "G",
    image() { return nodeImage("gear") },
    row: 5,
    displayRow: 4,
    position: 1,
    color: "#9aa7b4",
    startData() { return {
        unlocked: false,
        points: new Decimal(0),
        gears: START_GEARS,
        turns: 0,
        electricity: new Decimal(0),
        gearPower: {},               // boost each gear gives the one before it, +0.01 per full turn (0.02 with Tighter Teeth)
        gearStart: {},               // turns of Gear 1 when each gear was added
        dynamo: false,               // reached Gear 10 once, stays through Gearshifts
        outlets: { jb: 40, insight: 30, forge: 30, hq: 0, dev: 0 },
        shifts: 0,
        bestEmployees: new Decimal(0), // most Employees reached in a trial
        hqMilestones: [],              // HQ milestones reached in any trial
        devMilestones: [],             // Data milestones reached in any trial (23 Gearshifts keeps them)
        bestOpt: {},                 // most levels of each Optimization buyable reached in a trial (18 Gearshifts keeps them)
        upgradesMoved: false,          // one-time upgrade id move (runs on the first tick, harmless for new saves)
        upgradesSwapped: false,        // same, for the Grinder/Desks switch
    }},
    resource: "Gears",
    type: "none",
    branches: ["jb"],

    update(diff) {
        if (!player.g.unlocked && inTrial() && player.s.points.gte(5)) player.g.unlocked = true;
        if (!player.g.unlocked) return;
        let realDiff = inTrial() ? diff / getTrialSpeed() : diff;
        let before = player.g.turns;
        player.g.turns += realDiff * getGearSpeed();
        // on-screen spin, capped so the teeth don't flicker
        for (let n = 1; n <= player.g.gears; n++) {
            let degPerSec = Math.min(getGearSpeed() / getGearPeriod(n) * 360, GEAR_MAX_SPIN);
            gearAngles[n] = ((gearAngles[n] || 0) + degPerSec * realDiff) % 360;
        }
        if (player.g.gears >= MAX_GEARS) player.g.dynamo = true;
        if (player.g.outlets.hq === undefined) player.g.outlets.hq = 0; // older saves
        if (player.g.outlets.dev === undefined) player.g.outlets.dev = 0;
        // one time: Dynamo Coils moved to the first row (21 -> 16), the rest of row 2 moved one spot left
        if (!player.g.upgradesMoved) {
            let moved = { 21: 16, 22: 21, 23: 22, 24: 23 };
            player.g.upgrades = player.g.upgrades.map(id => moved[id] || id);
            player.g.upgradesMoved = true;
        }
        // one time: Electric Grinder (23) and Powered Desks (24) switched places
        if (!player.g.upgradesSwapped) {
            player.g.upgrades = player.g.upgrades.map(id => id == 23 ? 24 : id == 24 ? 23 : id);
            player.g.upgradesSwapped = true;
        }
        for (let n = 1; n <= player.g.gears; n++) {
            let period = getGearPeriod(n);
            let start = player.g.gearStart[n] || 0;
            let done = Math.floor((player.g.turns - start) / period) - Math.floor((before - start) / period);
            if (done <= 0) continue;
            // only Gear 1 makes Electricity, the bigger gears boost it
            if (n == 1) player.g.electricity = player.g.electricity.add(new Decimal(done).times(getElectricityPerTurn()));
            player.g.gearPower[n] = (player.g.gearPower[n] || 0) + done * getTurnBoost();
        }
        if (inTrial()) player.g.bestEmployees = player.g.bestEmployees.max(player.hq.points);
        if (inTrial()) for (let id of player.hq.milestones) if (!player.g.hqMilestones.includes(id)) player.g.hqMilestones.push(id);
        if (player.g.bestOpt === undefined) player.g.bestOpt = {}; // older saves
        if (player.g.devMilestones === undefined) player.g.devMilestones = [];
        if (inTrial()) for (let id of player.dev.milestones) if (!player.g.devMilestones.includes(id)) player.g.devMilestones.push(id);
        if (inTrial()) for (let id of [11, 12]) player.g.bestOpt[id] = Math.max(player.g.bestOpt[id] || 0, getBuyableAmount('hq', id).toNumber());
        if (hasMilestone('g', 2) && inTrial()) for (let row = 1; row <= 4; row++) autoBuyUpgradeRow('hq', row);
    },

    layerShown() { return player.g.unlocked },
    tooltip() { return formatWhole(player.g.electricity) + " Electricity" },

    clickables: {
        ...dynamoClickables(), // Dynamo Min/-/+/Max buttons, ids 51-54, 61-64, 71-74, 81-84, 91-94
        11: {
            title: "Add a Gear",
            display() {
                if (player.g.gears >= MAX_GEARS) return "All gears added";
                let n = player.g.gears + 1;
                return "Gear " + n + "<br>" +
                       "Cost: " + formatWhole(nextGearCost()) + " Electricity";
            },
            canClick() { return player.g.gears < MAX_GEARS && player.g.electricity.gte(nextGearCost()) },
            onClick() {
                player.g.electricity = player.g.electricity.sub(nextGearCost());
                player.g.gears++;
                player.g.gearStart[player.g.gears] = player.g.turns;
                gearAngles[player.g.gears] = 0;
            },
            style() { return { "width": "220px", "min-height": "80px", "--button-color": "#9aa7b4" } },
        },
        21: {
            title: "Gearshift",
            display() {
                if (player.g.shifts >= getMaxShifts()) return "Max Gearshifts";
                return "Reset your gears, Electricity and Electricity upgrades<br>" +
                       "Needs Gear " + getGearshiftReq();
            },
            canClick() { return canGearshift() },
            onClick() { doGearshift() },
            style() { return { "width": "220px", "min-height": "80px", "--button-color": "#9aa7b4" } },
        },
    },

    upgrades: {
        11: {
            title: "Oiled Axle",
            description: "Gear 1 turns twice as fast.",
            cost: new Decimal(50),
            ...ELECTRICITY_COST,
            style() { return getUpgradeStyleGears(this) },
        },
        12: {
            title: "Copper Wiring",
            description: "x2 Electricity.",
            cost: new Decimal(500),
            ...ELECTRICITY_COST,
            unlocked() { return hasUpgrade('g', 11) },
            style() { return getUpgradeStyleGears(this) },
        },
        13: {
            title: "Tighter Teeth",
            description: "From now on, each full turn of a gear gives +2% to the gear before it instead of +1%.",
            cost: new Decimal(1250),
            ...ELECTRICITY_COST,
            unlocked() { return hasUpgrade('g', 12) },
            style() { return getUpgradeStyleGears(this) },
        },
        14: {
            title: "Power Grid",
            description: "Electricity boosts Jelly Beans and Insight +15% per OoM instead of +10%.",
            cost: new Decimal(4e4),
            ...ELECTRICITY_COST,
            unlocked() { return hasUpgrade('g', 13) },
            style() { return getUpgradeStyleGears(this) },
        },
        15: {
            title: "Flywheel",
            description: "All gears turn x1.5 faster.",
            cost: new Decimal(2.5e5),
            ...ELECTRICITY_COST,
            unlocked() { return hasUpgrade('g', 14) },
            style() { return getUpgradeStyleGears(this) },
        },
        16: {
            title: "Dynamo Coils",
            description: "x1.1 Electricity per Gearshift.",
            cost: new Decimal(2e6),
            ...ELECTRICITY_COST,
            effect() { return Math.pow(1.1, player.g.shifts) },
            effectDisplay() { return "x" + format(this.effect(), 2) },
            unlocked() { return hasUpgrade('g', 15) },
            style() { return getUpgradeStyleGears(this) },
        },
        21: {
            title: "Greased Chain",
            description: "From now on, each full turn of a gear gives +1% more to the gear before it.",
            cost: new Decimal(1.5e7),
            ...ELECTRICITY_COST,
            unlocked() { return hasUpgrade('g', 16) },
            style() { return getUpgradeStyleGears(this) },
        },
        22: {
            title: "Staff Crank",
            description: "Gear 1 turns faster based on your best Employees in a trial (+1% each).",
            cost: new Decimal(1e8),
            ...ELECTRICITY_COST,
            // trial Employees only: the most you've had in any trial
            effect() { return player.g.bestEmployees.div(100).add(1).toNumber() },
            effectDisplay() { return "x" + format(this.effect(), 2) },
            unlocked() { return hasUpgrade('g', 21) },
            style() { return getUpgradeStyleGears(this) },
        },
        23: {
            title: "Powered Desks",
            description: "Electricity boosts HQ tasks in trials.",
            cost: new Decimal(1e9),
            ...ELECTRICITY_COST,
            effect() { return player.g.electricity.add(1).log10().div(5).add(1) },
            effectDisplay() { return "x" + format(this.effect(), 2) },
            unlocked() { return hasUpgrade('g', 22) },
            style() { return getUpgradeStyleGears(this) },
        },
        24: {
            title: "Electric Grinder",
            description: "Electricity boosts Beans.",
            cost: new Decimal(5e9),
            ...ELECTRICITY_COST,
            effect() { return player.g.electricity.add(1) },
            effectDisplay() { return "x" + format(this.effect()) },
            unlocked() { return hasUpgrade('g', 23) },
            style() { return getUpgradeStyleGears(this) },
        },
        25: {
            title: "Turbine",
            description: "Gear 7 and up need fewer turns, based on HQ Projects in trial.",
            cost: new Decimal(2e10),
            ...ELECTRICITY_COST,
            effect() { return inTrial() ? 1 + player.hq.projects.toNumber() * 0.1 : 1 },
            effectDisplay() { return "/" + format(this.effect(), 2) },
            unlocked() { return hasUpgrade('g', 24) },
            style() { return getUpgradeStyleGears(this) },
        },
        26: {
            title: "Espresso Machine",
            description: "Electricity boosts Caffeine per Cup.",
            cost: new Decimal(1e11),
            ...ELECTRICITY_COST,
            effect() { return player.g.electricity.add(1).log10().add(1) },
            effectDisplay() { return "x" + format(this.effect(), 2) },
            unlocked() { return hasUpgrade('g', 25) },
            style() { return getUpgradeStyleGears(this) },
        },
        31: {
            title: "High Voltage",
            description: "Electricity x1.5 per Gearshift past 10.",
            cost: new Decimal(1e23),
            ...ELECTRICITY_COST,
            effect() { return Math.pow(1.5, Math.max(player.g.shifts - 10, 0)) },
            effectDisplay() { return "x" + format(this.effect(), 2) },
            unlocked() { return hasMilestone('g', 9) },
            style() { return getUpgradeStyleGears(this) },
        },
        32: {
            title: "Ball Bearings",
            description: "From now on, each full turn of a gear gives +1% more to the gear before it.",
            cost: new Decimal(1e25),
            ...ELECTRICITY_COST,
            unlocked() { return hasUpgrade('g', 31) },
            style() { return getUpgradeStyleGears(this) },
        },
        33: {
            title: "Surge Protector",
            description: "The Dynamo spreads Electricity x3.5 instead of x3.",
            cost: new Decimal(1e27),
            ...ELECTRICITY_COST,
            unlocked() { return hasUpgrade('g', 32) },
            style() { return getUpgradeStyleGears(this) },
        },
        34: {
            title: "Coffee Turbine",
            description: "Caffeine makes gears turn faster, +5% per OoM.",
            cost: new Decimal(1e29),
            ...ELECTRICITY_COST,
            effect() { return player.hq.caffeine.add(1).log10().times(0.05).add(1).toNumber() },
            effectDisplay() { return "x" + format(this.effect(), 2) },
            unlocked() { return hasUpgrade('g', 33) },
            style() { return getUpgradeStyleGears(this) },
        },
        35: {
            title: "Golden Wiring",
            description: "Golden chance x1.01 per OoM of Electricity past 1e31.",
            cost: new Decimal(1e31),
            ...ELECTRICITY_COST,
            effect() { return Math.pow(1.01, Math.max(player.g.electricity.add(1).log10().toNumber() - 31, 0)) },
            effectDisplay() { return "x" + format(this.effect(), 2) },
            unlocked() { return hasUpgrade('g', 34) },
            style() { return getUpgradeStyleGears(this) },
        },
        36: {
            title: "Crystal Conductor",
            description: "Sugar Crystals cost /2.",
            cost: new Decimal(5e35),
            ...ELECTRICITY_COST,
            unlocked() { return hasUpgrade('g', 35) },
            style() { return getUpgradeStyleGears(this) },
        },
    },

    milestones: {
        0: {
            requirementDescription: "1 Gearshift",
            done() { return player.g.shifts >= 1 },
            effectDescription: "- Trials start with your best Employees from any trial",
            style() { return getMilestoneStyle(this) },
        },
        1: {
            requirementDescription: "2 Gearshifts",
            done() { return player.g.shifts >= 2 },
            effectDescription: "- Start with 4 gears",
            unlocked() { return hasMilestone('g', 0) },
            style() { return getMilestoneStyle(this) },
        },
        2: {
            requirementDescription: "3 Gearshifts",
            done() { return player.g.shifts >= 3 },
            effectDescription: "- Auto-buy HQ Corporate upgrades in trials",
            unlocked() { return hasMilestone('g', 1) },
            style() { return getMilestoneStyle(this) },
        },
        3: {
            requirementDescription: "4 Gearshifts",
            done() { return player.g.shifts >= 4 },
            effectDescription: "- A new Special Flavor can drop from trials",
            unlocked() { return hasMilestone('g', 2) },
            style() { return getMilestoneStyle(this) },
        },
        4: {
            requirementDescription: "5 Gearshifts",
            done() { return player.g.shifts >= 5 },
            effectDescription: "- Trials start with every HQ milestone you reached in a trial",
            unlocked() { return hasMilestone('g', 3) },
            style() { return getMilestoneStyle(this) },
        },
        5: {
            requirementDescription: "6 Gearshifts",
            done() { return player.g.shifts >= 6 },
            effectDescription: "- A 4th Dynamo outlet: HQ tasks in trials",
            unlocked() { return hasMilestone('g', 4) },
            style() { return getMilestoneStyle(this) },
        },
        6: {
            requirementDescription: "8 Gearshifts",
            done() { return player.g.shifts >= 8 },
            effectDescription: "- Gearshift keeps your Electricity upgrades",
            unlocked() { return hasMilestone('g', 5) },
            style() { return getMilestoneStyle(this) },
        },
        7: {
            requirementDescription: "10 Gearshifts",
            done() { return player.g.shifts >= 10 },
            effectDescription: "- A 5th Dynamo outlet: Development Points and Data in trials<br>- Unlock a new research",
            unlocked() { return hasMilestone('g', 6) },
            style() { return getMilestoneStyle(this) },
        },
        8: {
            requirementDescription: "14 Gearshifts",
            done() { return player.g.shifts >= 14 },
            effectDescription: "- A new row of Jelly Bean upgrades",
            unlocked() { return hasMilestone('g', 7) },
            style() { return getMilestoneStyle(this) },
        },
        9: {
            requirementDescription: "17 Gearshifts",
            done() { return player.g.shifts >= 17 },
            effectDescription: "- A new row of Electricity upgrades",
            unlocked() { return hasMilestone('g', 8) },
            style() { return getMilestoneStyle(this) },
        },
        10: {
            requirementDescription: "18 Gearshifts",
            done() { return player.g.shifts >= 18 },
            effectDescription: "- Trials keep your Optimization buyables",
            unlocked() { return hasMilestone('g', 9) },
            style() { return getMilestoneStyle(this) },
        },
        11: {
            requirementDescription: "19 Gearshifts",
            done() { return player.g.shifts >= 19 },
            effectDescription: "- Gearshift keeps all 10 gears",
            unlocked() { return hasMilestone('g', 10) },
            style() { return getMilestoneStyle(this) },
        },
        12: {
            requirementDescription: "20 Gearshifts",
            done() { return player.g.shifts >= 20 },
            effectDescription: "- New Sugar Crystal upgrades",
            unlocked() { return hasMilestone('g', 11) },
            style() { return getMilestoneStyle(this) },
        },
        13: {
            requirementDescription: "21 Gearshifts",
            done() { return player.g.shifts >= 21 },
            effectDescription: "- Unlock a new research",
            unlocked() { return hasMilestone('g', 12) },
            style() { return getMilestoneStyle(this) },
        },
        14: {
            requirementDescription: "23 Gearshifts",
            done() { return player.g.shifts >= 23 },
            effectDescription: "- Trials keep every Data milestone reached in a trial before<br>- Unlock a new research",
            unlocked() { return hasMilestone('g', 13) },
            style() { return getMilestoneStyle(this) },
        },
        15: {
            requirementDescription: "24 Gearshifts",
            done() { return player.g.shifts >= 24 },
            effectDescription: "- Heat boosts Coffee Cups instead of Beans",
            unlocked() { return hasMilestone('g', 14) },
            style() { return getMilestoneStyle(this) },
        },
        16: {
            requirementDescription: "25 Gearshifts",
            done() { return player.g.shifts >= 25 },
            effectDescription: "- Auto-gain Employees, without resetting<br>- Auto-buy Data buyables",
            unlocked() { return hasMilestone('g', 15) },
            style() { return getMilestoneStyle(this) },
        },
        17: {
            requirementDescription: "26 Gearshifts",
            done() { return player.g.shifts >= 26 },
            effectDescription() { return "- Insight x1.2 per Gearshift<br>Currently: x" + format(getShiftInsightMult(), 2) + "<br>- Legendary perks can roll" },
            unlocked() { return hasMilestone('g', 16) && getMaxShifts() > 25 },
            style() { return getMilestoneStyle(this) },
        },
        18: {
            requirementDescription: "27 Gearshifts",
            done() { return player.g.shifts >= 27 },
            effectDescription: "- +1 base to Research Fragments",
            unlocked() { return hasMilestone('g', 17) },
            style() { return getMilestoneStyle(this) },
        },
        19: {
            requirementDescription: "28 Gearshifts",
            done() { return player.g.shifts >= 28 },
            effectDescription: "- +1 base to all Fragments<br>- Auto-buy Development upgrades",
            unlocked() { return hasMilestone('g', 18) },
            style() { return getMilestoneStyle(this) },
        },
    },

    tabFormat: {
        "Gears": {
            buttonStyle: { "border-radius": "12px", "padding": "5px 15px" },
            content: [
                "blank",
                ["display-text", function() {
                    return "You have <h2 style='color: #f5c932;'>" + formatWhole(player.g.electricity) + "</h2> Electricity<br>" +
                           (player.g.dynamo ? "x" + format(getGearBeanMult(), 2) + " Jelly Beans, x" + format(getGearInsightMult(), 2) + " Insight, x" + format(getGearForgeMult(), 2) + " forge points" : "x" + format(getElectricityMult(), 2) + " Jelly Beans and Insight");
                }],
                "blank",
                ["display-text", function() { return "<span class='info-text'>Gear 1 makes Electricity. Each full turn of a gear gives +" + format(getTurnBoost() * 100, 0) + "% to the one before it.</span>" }],
                "blank",
                // the gear train: each gear turned to where it is in its turn, every other one the other way
                ["display-text", function() {
                    // the battery always stays on the left, the gears wrap to new lines next to it when there are many
                    let html = "<div style='display: inline-flex; align-items: center; max-width: 100%;'>" +
                        "<div style='flex-shrink: 0; display: flex;'>" + batterySVG() + "</div>" +
                        "<div style='display: flex; align-items: center; flex-wrap: wrap;'>";
                    for (let n = 1; n <= player.g.gears; n++) {
                        let size = 40 + n * 10;
                        let angle = (gearAngles[n] || 0) * (n % 2 ? 1 : -1);
                        html += gearSVG(size, gearColor(n), angle % 360);
                    }
                    return html + "</div></div>";
                }],
                "blank",
                ["display-text", function() {
                    let cell = "<td style='padding: 2px 12px; text-align: left;'>";
                    let rows = "";
                    for (let n = 1; n <= player.g.gears; n++) {
                        let period = getGearPeriod(n);
                        let progress = ((player.g.turns - (player.g.gearStart[n] || 0)) % period) / period * 100;
                        rows += "<tr>" + cell + "<b style='color: " + gearColor(n) + ";'>Gear " + n + "</b></td>" +
                                cell + format(progress, 0) + "%</td>" +
                                cell + (n == 1 ? "+" + format(getElectricityPerTurn(), 2) + " Electricity per turn" : "x" + format(1 + gearBoostGiven(n), 2) + " to Gear " + (n - 1)) + "</td></tr>";
                    }
                    return "<table style='margin: 0 auto;'>" + rows + "</table>";
                }],
                "blank",
                ["clickable", 11],
                "blank",
                "hr",
                "blank",
                ["display-text", "<h3>Electricity Upgrades</h3>"],
                "blank",
                "upgrades",
                "blank",
            ],
        },
        "Dynamo": {
            unlocked() { return player.g.dynamo },
            buttonStyle: { "border-radius": "12px", "padding": "5px 15px" },
            content: [
                "blank",
                ["display-text", function() {
                    return "You have <h2 style='color: #f5c932;'>" + formatWhole(player.g.electricity) + "</h2> Electricity";
                }],
                "blank",
                ["display-text", "<span class='info-text'>Split your Electricity over what it boosts.</span>"],
                "blank",
                function() { return dynamoHeader() },
                function() { return dynamoRow("jb") },
                function() { return dynamoRow("insight") },
                function() { return dynamoRow("forge") },
                function() { return hasMilestone('g', 5) ? dynamoRow("hq") : "" },
                function() { return hasMilestone('g', 7) ? dynamoRow("dev") : "" },
                "blank",
                ["display-text", function() { return getDynamoUnused() > 0 ? "<span class='info-text'>Unused: " + getDynamoUnused() + "%</span>" : "" }],
            ],
        },
        "Gearshift": {
            unlocked() { return player.g.gears >= 5 || player.g.shifts > 0 },
            buttonStyle: { "border-radius": "12px", "padding": "5px 15px" },
            content: [
                "blank",
                ["display-text", function() {
                    return "You have done <h2 style='color: #9aa7b4;'>" + player.g.shifts + "</h2> Gearshifts<br>" +
                           "All gears turn x" + format(getShiftSpeed(), 2) + " faster";
                }],
                "blank",
                ["clickable", 21],
                ["display-text", function() {
                    let req = getGearshiftElecReq();
                    if (req.lte(0) || player.g.shifts >= getMaxShifts()) return "";
                    return "<div style='margin-top: 10px;'><b style='color: #f5c932;'>" + format(req) + "</b> Electricity needed</div>";
                }],
                "blank",
                "milestones",
            ],
        },
    },
});
