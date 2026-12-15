// Jelly Bean Trials
// A trial saves every layer, starts you from zero for a few minutes, then pays Jelly Beans
// and puts your real progress back.

const TRIAL_LAYERS = ["c", "p", "b", "s", "l", "w", "hq", "dev"];

const BoughtStyleJB = {
    "background-color": "#ff6ec7",
    "color": "#000000",
    "box-shadow": "0 0 15px #ff6ec7, inset 0 0 10px rgba(255, 255, 255, 0.7)"
};
function getUpgradeStyleJB(upgrade) {
    return hasUpgrade(upgrade.layer, upgrade.id) ? BoughtStyleJB : {};
}

function inTrial() {
    return !!(player.jb && player.jb.inTrial);
}

function getTrialSpeed() {
    return 2 * flavorEffect("lemon").toNumber() * (1 + perkEffect("rushHour")) *
        (1 + researchLevel("trialSpeed") * 0.01) *
        (bulkToggleOn("fastForward") ? 1.5 : 1);
}

var trialSpeedInfoOpen = false;
function getTrialSpeedInfo() {
    let fast = [
        [true, "Beans per second"],
        [player.c.milkTabUnlocked, "Milk per second"],
        [player.p.unlocked, "Customers and VIP Customers per second"],
        [hasMilestone('s', 2), "Passive Coffee Cup gain"],
        [hasMilestone('s', 1), "Barista auto-buyer"],
        [hasMilestone('s', 3) || researchDone("autoExtract"), "Lab auto-extract"],
        [hasMilestone('hq', 5), "Development Drain"],
        [researchDone("speedReading"), "Insight gain"],
    ];
    let list = (items) => items.filter(i => i[0]).map(i => "- " + i[1]).join("<br>");
    return "<b style='color: #ff6ec7;'>Sped up by trial speed</b><br>" + list(fast);
}

function trialSpeedInfoButton() {
    // onpointerdown, not onclick: in a trial the text redraws every tick, which swallows a click before you let go
    return "<span onpointerdown='trialSpeedInfoOpen = !trialSpeedInfoOpen' style='display: inline-block; width: 18px; height: 18px; line-height: 16px; margin-right: 8px; vertical-align: middle; " +
        "border: 1.5px solid #ffffff; border-radius: 50%; color: #ffffff; background: transparent; font-size: 12px; text-align: center; cursor: pointer; box-sizing: border-box;'>?</span>";
}

function trialSpeedInfoBox(top = "28px") {
    if (!trialSpeedInfoOpen) return "";
    return "<div style='position: absolute; top: " + top + "; left: 50%; transform: translateX(-50%); z-index: 10; width: max-content; max-width: 90vw; text-align: left; " +
        "background: #0f0f0f; border: 2px solid #ff6ec7; border-radius: 8px; padding: 8px 12px; font-size: 13px;'>" + getTrialSpeedInfo() + "</div>";
}

function perSecond(amount) {
    amount = new Decimal(amount);
    return amount.times((inTrial() ? getTrialSpeed() : 1));
}

const TRIAL_LOCK = 30;
function trialLocked() {
    return inTrial() && player.jb.trialTime < TRIAL_LOCK;
}

const MAX_TRIAL_LENGTH = 1800; // 30 min, longer trials let Milk and Customers run away
const MINT_MAX = 1650; // Mint stops here, golden or not: with max Overtime and Longer Trials the base is then 30 min
function getTrialLength() {
    let length = getBaseTrialLength();
    if (bulkToggleOn("fastForward")) return Math.min(length / 2, MAX_TRIAL_LENGTH / 2);
    return Math.min(length, MAX_TRIAL_LENGTH);
}

function getBaseTrialLength() {
    // Overtime counts outside trials too when perks are kept, so the Start button shows the real length
    let overtime = inTrial() ? perkEffect("overtime") : (hasMilestone('jb', 8) ? perkValue("overtime", Math.min(player.jb.perks.overtime || 0, perkMax("overtime"))) : 0);
    return 90 + Math.min(flavorEffect("mint").toNumber(), MINT_MAX) + overtime +
        (researchDone("longerTrial") ? 15 : 0);
}

// ---------------------------------------------------------------
// Star Perks (always on in trials)
// ---------------------------------------------------------------
const PERK_RARITIES = {
    common:    { name: "Common",    weight: 70, color: "#FFFFFF", dust: 1 },
    uncommon:  { name: "Uncommon",  weight: 22, color: "#77bf5f", dust: 3 },
    rare:      { name: "Rare",      weight: 7,  color: "#5b7fff", dust: 10 },
    legendary: { name: "Legendary", weight: 1,  color: "#F1C40F", dust: 30 },
};

// base: the value of one level, empower: Star Dust can empower it
const PERKS = {
    insulatedMugs:    { name: "Insulated Mugs",    rarity: "common",    max: 3, base: 0.3,  desc: "Heat cools 30% slower" },
    doubleShot:       { name: "Double Shot",       rarity: "common",    max: 3, base: 15,   empower: true, desc: "+15 heat per Coffee Cups reset" },
    bigPot:           { name: "Big Pot",           rarity: "common",    max: 3, base: 60,   empower: true, desc: "+60 Max heat" },
    hotHands:         { name: "Hot Hands",         rarity: "common",    max: 3, base: 0.45, empower: true, desc: "Heat boosts Beans 45% more" },
    wordOfMouth:      { name: "Word of Mouth",     rarity: "common",    max: 3, base: 1.5,  empower: true, desc: "+1.5% Hype chance" },
    coffeeBreaks:     { name: "Coffee Breaks",     rarity: "common",    max: 3, base: 0.3,  desc: "Baristas tire 30% slower" },
    freshMilk:        { name: "Fresh Milk",        rarity: "common",    max: 3, base: 10,   empower: true, desc: "x10 Milk" },
    overtime:         { name: "Overtime",          rarity: "common",    max: 3, base: 7.5,  empower: true, desc: "+7.5s Trial length" },
    goingViral:       { name: "Going Viral",       rarity: "uncommon",  max: 3, base: 9,    empower: true, desc: "Hype lasts 9s longer" },
    crowdPleaser:     { name: "Crowd Pleaser",     rarity: "uncommon",  max: 3, base: 15,   empower: true, desc: "+15 to the Hype boost" },
    rushHour:         { name: "Rush Hour",         rarity: "uncommon",  max: 3, base: 0.25, empower: true, desc: "+25% Trial speed" },
    sweetTooth:       { name: "Sweet Tooth",       rarity: "uncommon",  max: 3, base: 0.3,  empower: true, desc: "+30% Jelly Beans" },
    wellRounded:      { name: "Well Rounded",      rarity: "rare",  max: 3, base: 0.1,  empower: true, desc: "+0.1 Progression per part" },
    generousGuests:   { name: "Generous Guests",   rarity: "uncommon",  max: 3, base: 0.5,  empower: true, desc: "+50% Tips" },
    regulars:         { name: "Regulars",          rarity: "rare",      max: 3, base: 10,   empower: true, desc: "x10 Customers" },
    risingStar:       { name: "Rising Star",       rarity: "rare",      max: 2, base: 0.01, desc: "Star costs ^0.99" },
    resonance:        { name: "Resonance",         rarity: "legendary", max: 1, base: 0.25, desc: "+0.25 base to all Fragments" },
};

// Star Dust: empowers a multiplier perk's base, +50% per level
const EMPOWER_MAX = 1;
function empowerLevel(id) { return Math.min((player.jb && player.jb.empower && player.jb.empower[id]) || 0, EMPOWER_MAX) }
const EMPOWER_COSTS = { common: 20, uncommon: 50, rare: 120, legendary: 300 };
function empowerCost(id) { return EMPOWER_COSTS[PERKS[id].rarity] }
function perkBase(id) {
    let base = PERKS[id].base;
    if (PERKS[id].empower) base *= 1 + 0.5 * empowerLevel(id);
    return base;
}
function empowerPerk(id) {
    if (!PERKS[id].empower || (player.jb.perks[id] || 0) < PERKS[id].max || empowerLevel(id) >= EMPOWER_MAX || player.jb.starDust < empowerCost(id)) return;
    player.jb.starDust -= empowerCost(id);
    let empower = Object.assign({}, player.jb.empower);
    empower[id] = empowerLevel(id) + 1;
    player.jb.empower = empower;
}

// the Star Dust upgrades (stars.js) can raise a perk's max level
function perkMax(id) { return PERKS[id].max + capUpLevel(id) }

function perkValue(id, level) {
    let b = perkBase(id);
    switch (id) {
        case "insulatedMugs":
        case "coffeeBreaks": return Math.pow(1 - b, level);
        case "freshMilk":
        case "regulars": return Math.pow(b, level);
        default: return b * level;
    }
}

const PERK_TOTALS = {
    insulatedMugs:    v => "Heat cools " + format((1 - v) * 100, 0) + "% slower",
    doubleShot:       v => "+" + format(v, 0) + " heat per Coffee Cups reset",
    bigPot:           v => "+" + format(v, 0) + " Max heat",
    hotHands:         v => "Heat boosts Beans " + format(v * 100, 0) + "% more",
    wordOfMouth:      v => "+" + format(v, 1) + "% Hype chance",
    coffeeBreaks:     v => "Baristas tire " + format((1 - v) * 100, 0) + "% slower",
    freshMilk:        v => "x" + format(v, 0) + " Milk",
    overtime:         v => "+" + format(v, 1) + "s Trial length",
    goingViral:       v => "Hype lasts " + format(v, 0) + "s longer",
    crowdPleaser:     v => "+" + format(v, 1) + " to the Hype boost",
    rushHour:         v => "+" + format(v * 100, 0) + "% Trial speed",
    sweetTooth:       v => "+" + format(v * 100, 0) + "% Jelly Beans",
    wellRounded:      v => "+" + format(v, 2) + " Progression per part",
    generousGuests:   v => "+" + format(v * 100, 0) + "% Tips",
    regulars:         v => "x" + format(v, 0) + " Customers",
    risingStar:       v => "Star costs ^" + format(1 - v, 3),
    resonance:        v => "+" + format(v, 2) + " base to all Fragments",
};

function perkTotalText(id) {
    let level = Math.min(player.jb.perks[id] || 0, perkMax(id));
    return PERK_TOTALS[id](perkValue(id, level));
}

function perkLevel(id) {
    if (!inTrial()) return 0;
    return Math.min(player.jb.perks[id] || 0, perkMax(id));
}

// the boost a perk gives right now, 0 (or x1) without it
function perkEffect(id) {
    return perkValue(id, perkLevel(id));
}

function perkMaxed(id) {
    return (player.jb.perks[id] || 0) >= perkMax(id);
}

// A random perk is given right away: rolls a rarity, then a perk of that rarity.
// A maxed perk turns into Star Dust instead.
// perksAllowed false: only Star Dust can come out, the Hype perk cap doesn't limit Star Dust.
// Returns true when a perk was given.
function addPerkPick(perksAllowed = true) {
    if (!inTrial() || !player.s.unlocked) return false;
    let rarity = rollRarity();
    let r = PERK_RARITIES[rarity];
    let ids = Object.keys(PERKS).filter(id => PERKS[id].rarity == rarity);
    let id = ids[Math.floor(Math.random() * ids.length)];
    if (!id || perkMaxed(id)) {
        let dust = Math.round(r.dust * shardBoost("dust"));
        player.jb.starDust += dust;
        player.jb.starDustTotal += dust;
        if (options.starDustPopups !== false) doPopup("perk", "+" + formatWhole(dust) + " Star Dust", "", 3, "#c9b8ff");
        return false;
    }
    if (!perksAllowed) return false;
    let perks = Object.assign({}, player.jb.perks);
    perks[id] = (perks[id] || 0) + 1;
    player.jb.perks = perks;
    doPopup("perk", PERKS[id].name + " Lv. " + perks[id], "", 3, r.color);
    return true;
}

function rollRarity() {
    let weights = {};
    let total = 0;
    for (let r in PERK_RARITIES) {
        if (r == "legendary" && !hasMilestone('g', 17)) continue; // no Legendary rolls before 26 Gearshifts
        weights[r] = PERK_RARITIES[r].weight;
        total += weights[r];
    }
    let roll = Math.random() * total;
    for (let r in weights) {
        roll -= weights[r];
        if (roll < 0) return r;
    }
    return "common";
}

function updatePerks() {
    for (let id in player.jb.perks) if (PERKS[id] && player.jb.perks[id] > perkMax(id)) player.jb.perks[id] = perkMax(id);
}

// ---------------------------------------------------------------
// Flavors
// chance: 20 means 20%, chance: ["in", 1000] means 1 in 1000.
// Flavors unlocked later (the ones with unlocked()) get exactly their chance,
// add rare: true to make Flavor Luck boost it.
// The normal Flavors should add up to 100, they share what's left.
// ---------------------------------------------------------------
const FLAVORS = {
    cherry: {
        name: "Cherry", color: "#e74c3c", chance: 18,
        effect(n) { return n.pow(hasUpgrade('jb', 25) ? 0.75 : 0.6).times(0.15).add(1).flavorCap(multCap(getCherryCap())) },
        display(e) { return format(e, 2) + "x Beans" + (e.gte(multCap(getCherryCap())) ? maxedText() : "") },
    },
    mocha: {
        name: "Mocha", color: "#a0522d", chance: 14,
        // Cost divisors stay small and capped, the early costs are fragile
        effect(n) { return n.sqrt().times(0.05).add(1).flavorCap(multCap(getCostFlavorCap())) },
        display(e) { return "/" + format(e, 2) + " Coffee Cups cost" + (e.gte(multCap(getCostFlavorCap())) ? maxedText() : "") },
    },
    blueberry: {
        name: "Blueberry", color: "#5b7fff", chance: 14,
        effect(n) { return n.sqrt().times(0.05).add(1).flavorCap(multCap(getCostFlavorCap())) },
        display(e) { return "/" + format(e, 2) + " Barista cost" + (e.gte(multCap(getCostFlavorCap())) ? maxedText() : "") },
    },
    lemon: {
        name: "Lemon", color: "#f1e05a", chance: 10,
        effect(n) { return n.sqrt().times(0.015).add(1).flavorCap(multCap(2)) },
        display(e) { return format(e, 2) + "x Trial speed" + (e.gte(multCap(2)) ? maxedText() : "") },
    },
    mint: {
        name: "Mint", color: "#3ddc97", chance: 10,
        effect(n) {
            let e = n.sqrt().times(2);
            if (e.gt(30)) e = e.sub(30).pow(0.7).add(30);
            return e.flavorCap(addCap(60));
        },
        display(e) { return "+" + format(e.min(MINT_MAX), 1) + "s Trial length" + (e.gte(MINT_MAX) ? " (maxed)" : e.gte(addCap(60)) ? maxedText() : "") },
    },
    grape: {
        name: "Grape", color: "#8e44ad", chance: 10,
        effect(n) { return n.sqrt().times(0.02).add(1).flavorCap(multCap(getGrapeCap())) },
        display(e) { return "/" + format(e, 2) + " Popularity cost" + (e.gte(multCap(getGrapeCap())) ? maxedText() : "") },
    },
    watermelon: {
        name: "Watermelon", color: "#ff7675", chance: 8,
        effect(n) { return n.sqrt().times(0.002).flavorCap(addCap(0.1)) },
        display(e) { return "+" + format(e, 3) + " Progression per part" + (e.gte(addCap(0.1)) ? maxedText() : "") },
    },
    coconut: {
        name: "Coconut", color: "#f5f0e1", chance: 8,
        effect(n) { return n.sqrt().times(0.05).add(1).flavorCap(multCap(3)) },
        display(e) { return format(e, 2) + "x Hype boost" + (e.gte(multCap(3)) ? maxedText() : "") },
    },
    licorice: {
        name: "Licorice", color: "#7f8c8d", chance: 4,
        effect(n) { return n.sqrt().times(2).flavorCap(addCap(100)) },
        display(e) { return "+" + format(e, 1) + " Max heat" + (e.gte(addCap(100)) ? maxedText() : "") },
    },
    bubblegum: {
        name: "Bubblegum", color: "#ff9ff3", chance: 4,
        effect(n) { return n.sqrt().times(0.05).add(1).flavorCap(multCap(3)) },
        display(e) { return "/" + format(e, 2) + " Barista tiredness" + (e.gte(multCap(3)) ? maxedText() : "") },
    },
    vanilla: {
        name: "Vanilla", color: "#f3e5ab", chance: 2.5,
        unlocked() { return hasUpgrade('jb', 13) },
        effect(n) { return n.sqrt().times(0.5).add(1).flavorCap(multCap(25)) },
        display(e) { return format(e, 2) + "x Milk" + (e.gte(multCap(25)) ? maxedText() : "") },
    },
    caramel: {
        name: "Caramel", color: "#c68e17", chance: ["in", 500], rare: true,
        unlocked() { return hasMilestone('jb', 4) },
        effect(n) { return n.times(0.1).add(1).flavorCap(multCap(getCaramelCap())) },
        display(e) { return format(e, 2) + "x Jelly Beans" + (e.gte(multCap(getCaramelCap())) ? maxedText() : "") },
    },
    honey: {
        name: "Honey", color: "#f0a30a", chance: ["in", 1500], rare: true,
        unlocked() { return researchDone("honeyFlavor") },
        effect(n) {
            // x1.05 per Honey until x5 (about 33 Honey), then x1.005 per Honey until x10 (about 172 Honey),
            // then x1.001 per Honey
            let toFive = Math.log(5) / Math.log(1.05);
            let toTen = toFive + Math.log(2) / Math.log(1.005);
            if (n.lte(toFive)) return new Decimal(1.05).pow(n);
            if (n.lte(toTen)) return new Decimal(5).times(new Decimal(1.005).pow(n.sub(toFive)));
            return new Decimal(10).times(new Decimal(1.001).pow(n.sub(toTen))).flavorCap(multCap(1e6), 0.4); // max x1,000,000, Soft Caps uses OoMs over the cap ^0.4
        },
        display(e) { return format(e, 2) + "x Insight" + (e.gte(multCap(1e6)) ? maxedText() : "") },
    },
    pistachio: {
        name: "Pistachio", color: "#93c572", chance: ["in", 50000], rare: true,
        unlocked() { return hasMilestone('jb', 9) },
        effect(n) { return new Decimal(1.03).pow(n).flavorCap(multCap(2000), 0.4) },
        display(e) { return format(e, 2) + "x Research speed" + (e.gte(multCap(2000)) ? maxedText() : "") },
    },
    cinnamon: {
        name: "Cinnamon", color: "#c0582b", chance: ["in", 1e6], rare: true, special: true, keepOnForge: true,
        unlocked() { return hasMilestone('jb', 11) },
        effect(n) { return n.times(0.002).add(1) },
        display(e) { return format(e, 2) + "x forge points" },
    },
    blueRaspberry: {
        name: "Blue Raspberry", color: "#a8d8ea", chance: ["in", 1e8], rare: true, special: true, keepOnForge: true,
        unlocked() { return hasMilestone('jb', 13) },
        effect(n) { return n.times(0.01).add(1).flavorCap(multCap(35)) },
        display(e) { return "/" + format(e, 2) + " Sugar Crystal cost" + (e.gte(multCap(35)) ? maxedText() : "") },
    },
    sourApple: {
        name: "Sour Apple", color: "#8fd14f", chance: ["in", 2.5e8], rare: true, special: true, keepOnForge: true,
        unlocked() { return researchDone("sourApple") },
        effect(n) { return n.times(0.01).add(1).flavorCap(multCap(15)) },
        display(e) { return "/" + format(e, 2) + " Crystal upgrade cost" + (e.gte(multCap(15)) ? maxedText() : "") },
    },
    cola: {
        name: "Cola", color: "#7a3b1e", chance: ["in", 1e11], rare: true, special: true, keepOnForge: true,
        unlocked() { return hasMilestone('g', 3) },
        effect(n) { return n.times(0.01).add(1).flavorCap(multCap(5)) },
        display(e) { return format(e, 2) + "x Gear speed" + (e.gte(multCap(5)) ? maxedText() : "") },
    },
    popRocks: {
        name: "Pop Rocks", color: "#e84393", chance: ["in", 1e15], rare: true, special: true, keepOnForge: true,
        unlocked() { return researchDone("popRocks") },
        effect(n) { return n.times(0.01).add(1).flavorCap(multCap(5)) },
        display(e) { return format(e, 2) + "x Electricity" + (e.gte(multCap(5)) ? maxedText() : "") },
    },
};

function getCostFlavorCap() {
    return hasUpgrade('jb', 23) ? 2.5 : 1.5;
}

function getCherryCap() {
    return researchDone("cherryOrchard") ? 1000 * (1 + getTotalResearches() * getCherryOrchardPer()) : 1000;
}

function getCherryOrchardPer() {
    return hasUpgrade('jb', 34) ? 0.05 : 0.01;
}

function getCaramelCap() {
    return researchDone("caramelVats") ? 30 : 10;
}

function getGrapeCap() {
    return hasUpgrade('jb', 23) ? 1.75 : 1.2;
}


// Flavor Forge (Forge tab, 2,000,000 Jelly Beans milestone)
const FORGE_LEVEL_MULT = 1.05;

const GOLDEN_POINTS = 100000; // forge points of one Flavor for a 1% Golden chance
const GOLDEN_MAX = 1;

function getCapBoost() {
    let boost = layers.jb.buyables[22].effect(getBuyableAmount('jb', 22)).toNumber();
    boost *= getForgeLevelMult().toNumber();
    if (hasMilestone('jb', 'g9')) boost *= 2;
    return boost;
}
function multCap(cap) { return new Decimal(cap).sub(1).times(getCapBoost()).add(1) } // caps like x3
function addCap(cap) { return new Decimal(cap).times(getCapBoost()) }               // caps like +60s

function getForgeLevelMult() {
    return new Decimal(FORGE_LEVEL_MULT).pow(player.jb.forgeLevel);
}

// Rarer Flavors are worth more: Cherry 1, Licorice 2.5, Vanilla 10, Caramel 50...
function forgeWeight(id) {
    return Math.max(1, 10 / writtenChance(id));
}

function getForgePoints() {
    let points = 0;
    for (let id in FLAVORS) {
        if (FLAVORS[id].keepOnForge) continue; // kept Flavors give no forge points
        let flavorPoints = player.jb.flavors[id].toNumber() * forgeWeight(id);
        if (player.jb.golden[id] && hasMilestone('jb', 'g2')) flavorPoints *= 2;
        points += flavorPoints;
    }
    points *= flavorEffect("cinnamon").toNumber();
    points *= getGoldenForgeMult();
    points *= buyableEffect('jb', 43).toNumber();
    if (hasUpgrade('jb', 31)) points *= upgradeEffect('jb', 31).toNumber();
    if (hasUpgrade('jb', 36)) points *= upgradeEffect('jb', 36).toNumber();
    if (crystalOwned(53)) points *= player.g.electricity.add(1).log10().times(crystalOwned(63) ? 0.1 : 0.05).add(1).toNumber();
    points *= getGearForgeMult().toNumber();
    if (researchDone("forgeTheory")) points *= getForgeTheoryMult();
    points *= shardBoost("crystal");
    return points / FORGE_POINT_DIV; // 2,500,000 weighted Flavors = 1 forge point
}

function getTotalFlavors() {
    let total = 0;
    for (let id in FLAVORS) total += player.jb.flavors[id].toNumber();
    return total;
}

// Forging turns your Flavors into forge points, you spend those on Sugar Crystals.
// Every Crystal bought makes the next one x1.1 pricier, so big or small forges don't matter.
const FORGE_POINT_DIV = 2.5e6;
const CRYSTAL_BASE_COST = 1;
const CRYSTAL_COST_SCALE = 1.1;

function getCrystalCost() {
    let cost = CRYSTAL_BASE_COST * Math.pow(CRYSTAL_COST_SCALE, player.jb.crystalsEarned.toNumber());
    if (crystalOwned(34)) cost /= 10;
    if (hasUpgrade('g', 36)) cost /= 2;
    cost /= flavorEffect("blueRaspberry").toNumber();
    return cost;
}

function getForgeLevelCost() {
    return 5 * Math.pow(5, player.jb.forgeLevel);
}

function levelUpForge() {
    if (player.jb.forgeBank < getForgeLevelCost()) return;
    player.jb.forgeBank -= getForgeLevelCost();
    player.jb.forgeLevel++;
}

function canBuyCrystal() {
    return player.jb.forgeBank >= getCrystalCost();
}

function buyCrystal() {
    if (!canBuyCrystal()) return;
    player.jb.forgeBank -= getCrystalCost();
    player.jb.crystals = player.jb.crystals.add(1);
    player.jb.crystalsEarned = player.jb.crystalsEarned.add(1);
}

function goldenChance(id) {
    // very rare: 1% at 100,000 forge points of that Flavor, grows with the square root
    // (plain count here, not the Crystal weight, or the weight cancels out the rarity below)
    let chance = 0.01 * Math.sqrt(player.jb.flavors[id].toNumber() / GOLDEN_POINTS);
    // rarer Flavors are harder to turn Golden: x1 for Cherry (18%), lower going down the list
    chance *= Math.sqrt(writtenChance(id) / 18);
    if (crystalOwned(32)) chance *= 2;
    if (hasMilestone('jb', 'g3')) chance *= 1.5;
    if (hasMilestone('jb', 14)) chance *= 2;
    chance *= buyableEffect('jb', 73).toNumber();
    chance *= buyableEffect('jb', 81).toNumber();
    if (hasUpgrade('g', 35)) chance *= upgradeEffect('g', 35);
    return Math.min(chance, GOLDEN_MAX);
}

function getGoldenCount() {
    return Object.keys(FLAVORS).filter(id => player.jb.golden[id]).length;
}

function goldenMilestoneStyle(milestone) {
    if (!hasMilestone(milestone.layer, milestone.id)) return {};
    return {
        "background-color": "#FFD700",
        "border-color": "#FFD700",
        "color": "#000000",
        "box-shadow": "0 0 15px #FFD700, inset 0 0 10px rgba(255, 255, 255, 0.61)",
    };
}

function getGoldenBeanMult() {
    return hasMilestone('jb', 'g6') ? Math.pow(1.1, getGoldenCount()) : 1;
}

function getGoldenForgeMult() {
    return hasMilestone('jb', 'g1') ? Math.pow(1.05, getGoldenCount()) : 1;
}

function formatGoldenChance(id) {
    let chance = goldenChance(id) * 100;
    if (chance <= 0) return "0%";
    if (chance < 1) return "1 in " + formatWhole(100 / chance);
    return format(chance, 2) + "%";
}

function goldenCell(id) {
    if (!hasMilestone('jb', 10) || player.jb.golden[id]) return "";
    return "<span style='color: #b8a040;'>Golden " + formatGoldenChance(id) + "</span>";
}

function canForge() {
    return !inTrial() && getForgePoints() >= 1;
}

function forgeFlavors() {
    if (!canForge()) return;
    let newGolden = [];
    for (let id in FLAVORS) {
        if (!player.jb.golden[id] && Math.random() < goldenChance(id)) {
            player.jb.golden[id] = true;
            newGolden.push(FLAVORS[id].name);
        }
    }
    let points = getForgePoints(); // before the Flavors reset below
    player.jb.forgeBank += points;
    player.jb.forgeTotal += points;
    for (let id in FLAVORS) {
        if (FLAVORS[id].keepOnForge) continue;
        let keep = crystalOwned(31) ? 0.05 : 0;
        if (crystalOwned(31) && hasMilestone('jb', 'g7')) keep += 0.2;
        player.jb.flavors[id] = player.jb.flavors[id].times(keep).floor();
    }
    player.jb.lastForge = "+" + format(points, 2) + " forge points" +
        (newGolden.length ? " | Golden: " + newGolden.join(", ") : "");
}

// A node in the Forge tree, paid in Sugar Crystals.
// max: 1 = one-time, more = levels up to that cap. parents: the nodes it hangs from,
// you need at least one level in each of them first.
function crystalNode(o) {
    return {
        title: o.title,
        purchaseLimit: new Decimal(o.max),
        branches: (o.parents || []).map(p => [p, "#f39c12", 4]),
        cost(x) { return new Decimal(o.base).times(new Decimal(o.scale || 1).pow(x)).div(flavorEffect("sourApple")).floor().max(1) },
        effect(x) { return o.effect ? o.effect(x) : x },
        display() {
            let lvl = getBuyableAmount(this.layer, this.id);
            let text = (typeof o.desc == "function" ? o.desc() : o.desc) + "\n\n";
            if (o.max > 1) text += "Level: " + formatWhole(lvl) + " / " + o.max + "\n";
            if (lvl.gte(o.max)) text += o.max > 1 ? "Maxed" : "Bought";
            else if (!crystalParentsOwned(o.parents)) text += "Needs the upgrade above it";
            else text += "Cost: " + formatWhole(this.cost()) + " Sugar Crystals";
            if (o.effectText) text += "\n\nEffect: " + o.effectText(buyableEffect(this.layer, this.id));
            return text;
        },
        canAfford() { return crystalParentsOwned(o.parents) && player.jb.crystals.gte(this.cost()) },
        buy() {
            player.jb.crystals = player.jb.crystals.sub(this.cost());
            setBuyableAmount(this.layer, this.id, getBuyableAmount(this.layer, this.id).add(1));
        },
        unlocked() { return hasMilestone('jb', 10) && crystalNodeVisible(o.parents) && (!o.needs || o.needs()) },
        parentList: o.parents || [],
        style() {
            let style = { "width": "125px", "height": "125px", "font-size": "10px", "padding": "4px" };
            if (getBuyableAmount(this.layer, this.id).gte(o.max)) {
                style["background-color"] = "#f39c12";
                style["color"] = "#000000";
                style["box-shadow"] = "0 0 15px #f39c12, inset 0 0 10px rgba(255, 255, 255, 0.6)";
            }
            else if (this.canAfford()) {
                style["background-color"] = "#ff6ec7";
                style["box-shadow"] = "0 0 15px #ff6ec7, inset 0 0 10px rgba(255, 255, 255, 0.6)";
            }
            return style;
        },
    };
}

// a row of the Forge tree, takes no space until one of its nodes shows
function crystalRow(ids, last) {
    return function() {
        if (!ids.some(id => tmp.jb.buyables[id].unlocked)) return "";
        let items = [];
        ids.forEach((id, i) => { if (i) items.push(["blank", ["8px", "10px"]]); items.push(["buyable", id]) });
        return ["column", last ? [["row", items]] : [["row", items], ["blank", "24px"]]];
    }
}

function crystalNodeVisible(parents) {
    return crystalParentsOwned(parents);
}

const CRYSTAL_NODES = [31, 21, 22, 23, 32, 33, 34, 41, 42, 43, 51, 52, 53, 61, 62, 63, 71, 72, 73, 81];

function crystalParentsOwned(parents) {
    return (parents || []).every(p => getBuyableAmount('jb', p).gte(1));
}

function gearRowDone() { return player.g.unlocked && crystalOwned(51) && crystalOwned(52) && crystalOwned(53) }
function crystalRow6Done() { return player.g.shifts >= 20 && crystalOwned(61) && crystalOwned(62) && crystalOwned(63) }
function crystalRow7Maxed() { return [71, 72, 73].every(id => getBuyableAmount('jb', id).gte(tmp.jb.buyables[id].purchaseLimit)) }

var crystalRespecArmed = false;

// what all owned levels would cost now, so Sour Apple changes since buying don't matter
function crystalSpent() {
    let total = new Decimal(0);
    for (let id of CRYSTAL_NODES) {
        let lvl = getBuyableAmount('jb', id).toNumber();
        for (let i = 0; i < lvl; i++) total = total.add(layers.jb.buyables[id].cost(new Decimal(i)));
    }
    return total;
}

const CRYSTAL_RESPEC_COOLDOWN = 600;
// real time, saved, so reloading doesn't skip it
function crystalRespecWait() {
    return CRYSTAL_RESPEC_COOLDOWN - (Date.now() - (player.jb.lastRespec || 0)) / 1000;
}

function respecCrystals() {
    player.jb.lastRespec = Date.now();
    player.jb.crystals = player.jb.crystals.add(crystalSpent());
    for (let id of CRYSTAL_NODES) setBuyableAmount('jb', id, new Decimal(0));
}

function crystalOwned(id) {
    return getBuyableAmount('jb', id).gte(1);
}

function getGoldenMult() {
    let base = hasMilestone('jb', 'g8') ? 1.4 : hasMilestone('jb', 'g5') ? 1.25 : hasMilestone('jb', 'g4') ? 1.15 : 1.1; // 14, 10 and 5 Golden Flavors milestones
    return base + buyableEffect('jb', 42).toNumber();
}

// Past a cap: stops there, or keeps growing slowly with Soft Caps
// set while a shelved Flavor is worked out: its cap goes up x1.25 for the trial (x10 becomes x12.5)
let ignoringFlavorCap = false;

// harsh = true for Flavors that multiply per Flavor (Honey, Pistachio): their uncapped value is huge,
// so Soft Caps uses the log of the OoMs over the cap instead
Decimal.prototype.flavorCap = function(cap, harsh) {
    if (ignoringFlavorCap) cap = new Decimal(cap).times(1.25);
    if (this.lte(cap)) return this;
    if (!crystalOwned(33)) return new Decimal(cap);
    // Soft Caps: +10% of the cap per 10x over it, grows forever but slowly
    let over = this.div(cap).log10();
    if (harsh === true) over = over.add(1).log10(); // harsher: +10% per 10x more OoMs
    else if (harsh) over = over.pow(harsh); // a number: the OoMs over the cap ^harsh (looser than true)
    let extra = over.times(0.1).add(1);
    return new Decimal(cap).times(extra);
};

function maxedText() {
    if (ignoringFlavorCap) return " (shelf max)";
    return crystalOwned(33) ? " (softcapped)" : " (maxed)";
}

// ---------------------------------------------------------------
// Shelf Space (Warehouse twist in trials)
// ---------------------------------------------------------------
function getShelfMult(id) {
    return 1.25; // only rare Flavors go on shelves
}
const PERMITS_PER_SHELF = 10;
const MAX_SHELVES = 3;

function getShelfSlots() {
    if (!inTrial()) return 0;
    // shelves you reached stay for the rest of the trial, even if a reset takes Permits away
    let permits = Math.max(player.w.points.toNumber(), player.jb.bestPermits);
    return Math.min(Math.floor(permits / PERMITS_PER_SHELF), MAX_SHELVES);
}

function canShelve(id) {
    return FLAVORS[id].rare && !FLAVORS[id].special && flavorUnlocked(id) && player.jb.flavors[id].gt(0);
}

function shelfFlavors() {
    return Object.keys(FLAVORS).filter(canShelve);
}

function onShelf(id) {
    return inTrial() && player.jb.shelf.includes(id);
}

function toggleShelf(id) {
    if (!inTrial()) return;
    if (onShelf(id)) player.jb.shelf = player.jb.shelf.filter(x => x != id);
    else if (player.jb.shelf.length < getShelfSlots()) player.jb.shelf = player.jb.shelf.concat([id]);
}

function shelfButton(id) {
    return {
        display() {
            return "<b style='color: " + FLAVORS[id].color + ";'>" + FLAVORS[id].name + "</b><br>" + (onShelf(id) ? "On the shelf" : "");
        },
        canClick() { return onShelf(id) || player.jb.shelf.length < getShelfSlots() },
        onClick() { toggleShelf(id) },
        unlocked() { return inTrial() && canShelve(id) },
        style() {
            return { "width": "100px", "min-height": "50px", "font-size": "11px", "margin": "3px",
                     "--button-color": onShelf(id) ? "#77bf5f" : "#6e6e6e" };
        },
    };
}

// 1,000 Jelly Beans milestone: Beans x(1 + total JB)^0.25, only in trials
// (anyway = true shows the value outside trials too, for the milestone text)
function getBeanBoost(anyway) {
    if (!hasMilestone('jb', 7) || (!inTrial() && !anyway)) return new Decimal(1);
    return player.jb.total.add(1).pow(0.25);
}

function getDoubleDropChance() {
    let chance = hasUpgrade('jb', 24) ? 0.1 : 0;
    chance += 0.02 * getBuyableAmount('jb', 23).toNumber();
    return Math.min(chance, 1);
}

function flavorUnlocked(id) {
    return !FLAVORS[id].unlocked || FLAVORS[id].unlocked();
}

function getUnlockedFlavors() {
    return Object.keys(FLAVORS).filter(flavorUnlocked);
}

function writtenChance(id) {
    let chance = FLAVORS[id].chance;
    if (Array.isArray(chance)) return 100 / chance[1];
    return chance;
}

// Flavor Luck multiplies the chance of rare Flavors only (the ones with rare: true)
function getFlavorLuck() {
    let luck = 1;
    if (hasUpgrade('jb', 21)) luck *= 2;
    if (hasMilestone('jb', 5)) luck *= 1.5;
    if (researchDone("bulkBeans") && !bulkToggleOn("bulkBeans")) luck *= BULK_LUCK_MULT;
    return luck;
}

function getLuckFor(id) {
    return FLAVORS[id].rare ? getFlavorLuck() : 1;
}

function hasExactChance(id) {
    return !!FLAVORS[id].unlocked;
}

// The real drop chance in %, the base Flavors share what the others leave
function getFlavorChance(id) {
    if (!flavorUnlocked(id)) return 0;
    if (hasExactChance(id)) return writtenChance(id) * getLuckFor(id);

    let rareTotal = 0;
    let normalTotal = 0;
    for (let other of getUnlockedFlavors()) {
        if (hasExactChance(other)) rareTotal += writtenChance(other) * getLuckFor(other);
        else normalTotal += writtenChance(other);
    }
    return writtenChance(id) / normalTotal * (100 - rareTotal);
}

function formatFlavorChance(id) {
    let chance = getFlavorChance(id);
    if (chance < 1) return "1 in " + formatWhole(100 / chance);
    return format(chance, 1) + "%";
}

// Lemon and Mint work outside trials too, so the button shows the right time
function flavorEffect(id) {
    let amount = player.jb.flavors[id];
    if (!FLAVORS[id].rare) {
        if (hasUpgrade('jb', 16)) amount = amount.times(1.75);
        if (hasMilestone('jb', 6)) amount = amount.times(1.5);
    }
    if (FLAVORS[id].special) amount = amount.times(buyableEffect('jb', 41));
    amount = amount.times(buyableEffect('jb', 21));
    if (onShelf(id)) amount = amount.times(getShelfMult(id));
    ignoringFlavorCap = onShelf(id);
    let effect = FLAVORS[id].effect(amount);
    ignoringFlavorCap = false;
    if (player.jb.golden[id]) effect = effect.times(getGoldenMult()); // Golden Flavor, after the cap so it goes over it
    return effect;
}

function boostText(id) {
    let effect = flavorEffect(id);
    ignoringFlavorCap = onShelf(id); // so the text shows the shelf cap
    let text = FLAVORS[id].display(effect);
    ignoringFlavorCap = false;
    if (player.jb.golden[id]) return text;
    if (text.includes("(maxed)") || text.includes("(softcapped)") || text.includes("(shelf max)")) return "<span style='color: #ff6ec7;'>" + text + "</span>";
    return text;
}

function trialFlavorEffect(id) {
    if (!inTrial()) return id === "mint" ? new Decimal(0) : new Decimal(1);
    return flavorEffect(id);
}

function rollFlavor() {
    let roll = Math.random() * 100;
    for (let id of getUnlockedFlavors()) {
        roll -= getFlavorChance(id);
        if (roll < 0) return id;
    }
    return "cherry";
}

function hasHotCoffee() {
    return inTrial();
}

function getMaxHeat() {
    return 100 + flavorEffect("licorice").toNumber() + perkEffect("bigPot");
}

function getHeatPerReset() {
    return 15 + perkEffect("doubleShot");
}

function getCoolingSpeed() {
    return 2 * perkEffect("insulatedMugs");
}

function addCoffeeHeat() {
    if (!hasHotCoffee()) return;
    player.jb.heat = Math.min(player.jb.heat + getHeatPerReset(), getMaxHeat());
    // it starts cooling right away, so remember that it was full (Hot Stuff achievement)
    if (player.jb.heat >= getMaxHeat()) player.jb.heatMaxed = true;
}

// Passive Coffee Cups (3 Stars): heat every 2 seconds, more Cups/s give more,
// full reset heat at 1e10 Cups/s
const PASSIVE_HEAT_TIME = 2;
let passiveHeatTimer = 0;

function getPassiveHeat() {
    let cupsPerSec = tmp.c.resetGain.times(tmp.c.passiveGeneration);
    let fill = Math.min(cupsPerSec.add(1).log10().toNumber() / 10, 1);
    return getHeatPerReset() * fill;
}

function addPassiveHeat() {
    let heat = getPassiveHeat();
    if (!isFinite(heat)) return; // a broken Cups/s value must not turn heat (and Beans) into NaN
    player.jb.heat = Math.min(player.jb.heat + heat, getMaxHeat());
    if (player.jb.heat >= getMaxHeat()) player.jb.heatMaxed = true;
}

function heatBoostsCups() { return player.g.shifts >= 24 }

function getHeatMult() {
    if (!hasHotCoffee()) return new Decimal(1);
    return new Decimal(1).add(player.jb.heat / 25 * (1 + perkEffect("hotHands")));
}

const HYPE_BASE_CHANCE = 1;         // in %
const HYPE_MAX_CHANCE = 20;         // in %
const HYPE_MAX_OOM = 500;           // the max chance is reached at 1e500 Customers
const HYPE_CHANCE_PER_OOM = (HYPE_MAX_CHANCE - HYPE_BASE_CHANCE) / HYPE_MAX_OOM;
const HYPE_MULT = 10;
const HYPE_LENGTH = 10;             // real seconds

function getHypeChance() {
    // No new Hype can start while one is running, so it never stacks
    let chance = HYPE_BASE_CHANCE + boostCustomers().add(1).log10().toNumber() * HYPE_CHANCE_PER_OOM;
    chance = Math.min(chance, HYPE_MAX_CHANCE);
    return chance + perkEffect("wordOfMouth"); // Word of Mouth perk, +0.5% each (on top of the cap, chance is in %)
}

function updateHype(realTime) {
    if (!player.p.unlocked) return;
    if (player.jb.hypeTime > 0) {
        player.jb.hypeTime = Math.max(player.jb.hypeTime - realTime, 0);
        return;
    }
    player.jb.hypeRoll += realTime;
    while (player.jb.hypeRoll >= 1) {
        player.jb.hypeRoll -= 1;
        if (Math.random() * 100 < getHypeChance()) {
            player.jb.hypeTime = HYPE_LENGTH + perkEffect("goingViral");
            if (Math.random() < HYPE_PICK_CHANCE * perkChanceMult() && addPerkPick(player.jb.hypePicks < HYPE_PICK_MAX)) player.jb.hypePicks++;
            player.jb.hypeRoll = 0;
            break;
        }
    }
}

function getHypeMult() {
    if (!inTrial() || player.jb.hypeTime <= 0) return new Decimal(1);
    return new Decimal(HYPE_MULT + perkEffect("crowdPleaser")).times(flavorEffect("coconut"));
}

const DRINKS = ["Macchiato", "Flat White", "Cappuccino"];
const ORDER_TIME = 7;     // real seconds a customer waits
const ORDER_DELAY = 1.5;    // real seconds until the next customer
const MISS_PENALTY = 5;  // energy lost
const MAX_STREAK = 100;

function getOrderDelay() {
    if (autoServing()) return AUTO_ORDER_DELAY;
    return ORDER_DELAY;
}

// Star Discount research serves every customer, they come slower then
const AUTO_ORDER_DELAY = 1.35; // real seconds between customers, streak 100 at 2:15
function autoServing() {
    return inTrial() && researchDone("starDiscount");
}

function getServeEnergy() {
    return 10 + player.jb.streak * 2;
}

function noOrdersServed() {
    return player.jb.trialOrders > 0 && player.jb.trialServed == 0;
}

function newOrder() {
    player.jb.order = Math.floor(Math.random() * DRINKS.length);
    player.jb.orderTime = ORDER_TIME + getBuyableAmount('jb', 91).toNumber();
    player.jb.trialOrders++;
    if (autoServing()) serveDrink(player.jb.order);
}

function missOrder() {
    player.jb.energy = Math.max(player.jb.energy - MISS_PENALTY, 0);
    player.jb.streak = 0;
    player.jb.order = -1;
    player.jb.orderTime = getOrderDelay();
}

const ORDER_PICK_CHANCE = 0.05;
const HYPE_PICK_CHANCE = 0.1;
const HYPE_PICK_MAX = 5; // per trial

// Lucky Charm research doubles both perk chances
function perkChanceMult() { return researchDone("autoUpgrades") ? 2 : 1 }

function serveDrink(drink) {
    if (!inTrial() || player.jb.order < 0) return;
    if (drink !== player.jb.order) return missOrder();

    player.jb.energy = Math.min(player.jb.energy + getServeEnergy(), getMaxEnergy());
    player.jb.streak = Math.min(player.jb.streak + 1, MAX_STREAK);
    if (Math.random() < ORDER_PICK_CHANCE * perkChanceMult()) addPerkPick();
    player.jb.trialServed++;
    let tips = getTipGain();
    player.jb.tips = player.jb.tips.add(tips);
    player.jb.tipsTotal = player.jb.tipsTotal.add(tips);
    player.jb.tipsBest = player.jb.tipsBest.max(player.jb.tips);
    player.jb.order = -1;
    player.jb.orderTime = getOrderDelay();
}

function getAutoServeTime() {
    let lvl = Math.min(getBuyableAmount('jb', 95).toNumber(), layers.jb.buyables[95].purchaseLimit.toNumber());
    return lvl > 0 ? 11 - lvl : 0;
}

function updateOrders(realTime) {
    if (!player.b.unlocked) return;
    if (getAutoServeTime() > 0) {
        player.jb.autoServeTimer = (player.jb.autoServeTimer || 0) + realTime;
        if (player.jb.order >= 0 && player.jb.autoServeTimer >= getAutoServeTime()) {
            player.jb.autoServeTimer = 0;
            serveDrink(player.jb.order);
        }
    }
    player.jb.orderTime -= realTime;
    if (player.jb.orderTime > 0) return;

    if (player.jb.order < 0) newOrder();
    else missOrder();
}

function getMaxEnergy() {
    return 100;
}

function getTiredSpeed() {
    return 0.5 / flavorEffect("bubblegum").toNumber() * perkEffect("coffeeBreaks") * Math.pow(0.9, getBuyableAmount('jb', 92).toNumber());
}

// Tired Baristas slow everything down: Beans/sec is raised to this power
// (1 at full energy, 0.5 when exhausted), it's only a punishment
function getBaristaEnergyPower() {
    if (!inTrial()) return 1;
    return 0.5 + player.jb.energy / getMaxEnergy() / 2;
}

function getStreakMult() {
    if (!inTrial()) return new Decimal(1);
    return new Decimal(1.1 + getBuyableAmount('jb', 93).toNumber() * 0.01).pow(Math.min(player.jb.streak, MAX_STREAK));
}

// ---------------------------------------------------------------
// Tips: every served order gives Tips, kept between trials
// ---------------------------------------------------------------
function getTipGain() {
    let gain = new Decimal(1 + player.jb.streak * 0.02).times(buyableEffect('jb', 94)).times(1 + perkEffect("generousGuests"));
    if (researchDone("autoLab")) gain = gain.times(1.25);
    if (autoServing()) gain = gain.div(2); // served for you, so half
    return gain;
}

function getTipsBeanMult() {
    return player.jb.tipsBest.add(1).log10().times(0.1).add(1);
}

function tipBuyable(o) {
    return {
        title: o.title,
        purchaseLimit: new Decimal(o.max),
        cost(x) { return new Decimal(o.base).times(new Decimal(o.scale).pow(x)).floor() },
        effect(x) { return o.effect ? o.effect(x) : x },
        display() {
            let lvl = getBuyableAmount(this.layer, this.id);
            let text = (typeof o.desc === "function" ? o.desc() : o.desc) + "\n\nLevel: " + formatWhole(lvl) + " / " + o.max + "\n";
            text += lvl.gte(o.max) ? "Maxed" : "Cost: " + formatWhole(this.cost()) + " Tips";
            return text;
        },
        canAfford() { return player.jb.tips.gte(this.cost()) },
        buy() {
            player.jb.tips = player.jb.tips.sub(this.cost());
            setBuyableAmount(this.layer, this.id, getBuyableAmount(this.layer, this.id).add(1));
        },
        unlocked() { return player.jb.tipsTotal.gt(0) },
        style() {
            let style = { "width": "150px", "height": "120px", "font-size": "11px" };
            if (getBuyableAmount(this.layer, this.id).gte(o.max)) {
                style["background-color"] = "#E67E22";
                style["color"] = "#000000";
                style["box-shadow"] = "0 0 15px #E67E22, inset 0 0 10px rgba(255, 254, 253, 0.61)";
            } else if (this.canAfford()) {
                style["background-color"] = "#77bf5f";
                style["color"] = "#000000";
                style["box-shadow"] = "0 0 15px #a6f18d, inset 0 0 10px rgba(246, 255, 246, 0.61)";
            }
            return style;
        },
    };
}

// ---------------------------------------------------------------
// Jelly Bean milestones: in trials you always have the first few
// upgrades/milestones of a layer, 1 at the milestone and 1 more every KEEP_STEP times more
// ---------------------------------------------------------------
const KEEP_STEP = 3;

// total Jelly Beans for each kept Barista milestone, and the free levels every kept Barista buyable gets
const BARISTA_KEEP_AT = [75, 450, 5500];
const BARISTA_FREE_LEVELS = [5, 15, 80];

function getKeptAmount(start) {
    if (player.jb.total.lt(start)) return 0;
    return Math.floor(player.jb.total.div(start).log10().toNumber() / Math.log10(KEEP_STEP) + 1e-9) + 1;
}

function keptText(kept, total, start) {
    let next = Array.isArray(start) ? start[kept] : new Decimal(start).times(Decimal.pow(KEEP_STEP, kept));
    let text = "Currently: " + kept + " / " + total;
    if (kept < total) text += "<br>Next: " + format(next) + " Jelly Beans";
    return text;
}

function sortedIds(list) {
    return Object.keys(list).filter(id => !isNaN(id)).sort((a, b) => a - b);
}

// Milk upgrades are rows 4, 5 and 7 of Coffee Cups, the rest are coffee upgrades
function coffeeUpgradeIds() {
    return sortedIds(layers.c.upgrades).filter(id => !['4', '5', '7'].includes(id[0]));
}

function milkUpgradeIds() {
    return sortedIds(layers.c.upgrades).filter(id => ['4', '5', '7'].includes(id[0]));
}

function getKeptCupUpgrades() {
    if (!hasMilestone('jb', 0)) return [];
    return coffeeUpgradeIds().slice(0, getKeptAmount(10)).map(Number);
}

function getKeptMilkUpgrades() {
    if (!hasMilestone('jb', 3)) return [];
    return milkUpgradeIds().slice(0, getKeptAmount(100)).map(Number);
}

function getKeptCustomerUpgrades() {
    if (!hasMilestone('jb', 1)) return [];
    return sortedIds(layers.p.upgrades).slice(0, getKeptAmount(25)).map(Number);
}

function getKeptBaristaMilestones() {
    if (!hasMilestone('jb', 2)) return [];
    return sortedIds(layers.b.milestones).slice(0, BARISTA_KEEP_AT.filter(n => player.jb.total.gte(n)).length);
}

function isUnlocked(layer, type, id) {
    let item = tmp[layer] && tmp[layer][type] && tmp[layer][type][id];
    return !!item && item.unlocked !== false;
}

// Runs every tick in a trial, also gives them back after resets
function giveKeptItems() {
    if (researchDone("keepStar") && player.s.points.lt(1)) {
        player.s.points = new Decimal(1);
        player.s.unlocked = true;
    }
    if (researchDone("keepStar2") && player.s.points.lt(2)) {
        player.s.points = new Decimal(2);
        player.s.unlocked = true;
    }
    if (researchDone("keepStar3") && player.s.points.lt(3)) {
        player.s.points = new Decimal(3);
        player.s.unlocked = true;
    }
    if (researchDone("keepStar4") && player.s.points.lt(4)) {
        player.s.points = new Decimal(4);
        player.s.unlocked = true;
    }
    if (researchDone("keepStar6") && player.s.points.lt(6)) {
        player.s.points = new Decimal(6);
        player.s.unlocked = true;
    }
    // 1 Gearshift: always at least your best Employees from any trial
    if (hasMilestone('g', 0) && player.hq.points.lt(player.g.bestEmployees)) {
        player.hq.points = player.g.bestEmployees;
        player.hq.unlocked = true;
    }
    // 5 Gearshifts: every HQ milestone reached in a trial before
    if (hasMilestone('g', 4)) {
        for (let id of player.g.hqMilestones) if (!hasMilestone('hq', id) && isUnlocked('hq', 'milestones', id)) player.hq.milestones.push(id);
    }
    // 23 Gearshifts: every Data milestone reached in a trial before
    if (player.g.shifts >= 23 && player.g.devMilestones) {
        for (let id of player.g.devMilestones) if (!hasMilestone('dev', id) && isUnlocked('dev', 'milestones', id)) player.dev.milestones.push(id);
    }
    // 18 Gearshifts: your best Optimization buyable levels from any trial
    if (player.g.shifts >= 18 && player.g.bestOpt) {
        for (let id of [11, 12]) {
            let best = player.g.bestOpt[id] || 0;
            if (getBuyableAmount('hq', id).lt(best)) setBuyableAmount('hq', id, new Decimal(best));
        }
    }
    // 3e10 Jelly Beans milestone: always at least 5 Stars, once Star 5 was reached in a trial (Gears unlocked)
    if (hasMilestone('jb', 15) && player.g.unlocked && player.s.points.lt(5)) {
        player.s.points = new Decimal(5);
        player.s.unlocked = true;
    }

    // 200 Jelly Beans milestone: 1 Popularity and the first Popularity milestone
    if (hasMilestone('jb', 4)) {
        if (player.p.points.lt(1)) {
            player.p.points = new Decimal(1);
            player.p.unlocked = true;
        }
        if (!hasMilestone('p', 0)) player.p.milestones.push("0");
    }

    for (let id of getKeptCupUpgrades()) {
        if (!hasUpgrade('c', id) && isUnlocked('c', 'upgrades', id)) player.c.upgrades.push(id);
    }
    for (let id of getKeptMilkUpgrades()) {
        if (!hasUpgrade('c', id) && isUnlocked('c', 'upgrades', id)) player.c.upgrades.push(id);
    }
    for (let id of getKeptCustomerUpgrades()) {
        player.p.unlocked = true;
        if (!hasUpgrade('p', id) && isUnlocked('p', 'upgrades', id)) player.p.upgrades.push(id);
    }
    let keptB = 0;
    for (let id of getKeptBaristaMilestones()) {
        if (!isUnlocked('b', 'milestones', id)) break;
        keptB++;
        if (!hasMilestone('b', id)) player.b.milestones.push(id);
        // also have the Baristas that milestone needs (1, 3 and 16)
        let needed = new Decimal(BARISTA_MILESTONE_AMOUNTS[id] || 0);
        if (player.b.points.lt(needed)) {
            player.b.points = needed;
            player.b.unlocked = true;
        }
    }
    if (keptB > 0) {
        let free = new Decimal(BARISTA_FREE_LEVELS[keptB - 1]);
        for (let i = 0; i < keptB; i++) {
            if (getBuyableAmount('b', 11 + i).lt(free)) setBuyableAmount('b', 11 + i, free);
        }
    }
}

const BARISTA_MILESTONE_AMOUNTS = { 0: 1, 1: 3, 2: 16 };

function countAll(key) {
    let total = 0;
    for (let layer of TRIAL_LAYERS) total += player[layer][key].length;
    if (key == "upgrades") total -= player.s.upgrades.length; // Star Dust upgrades aren't trial progress
    return total;
}

// Bean Loop research: Jelly Beans boost themselves, JB^0.01,
// past x1.5 only a third of the extra counts
function getBeanLoopMult() {
    let mult = player.jb.points.add(1).pow(0.01);
    if (mult.lte(1.5)) return mult;
    return mult.sub(1.5).div(3).add(1.5);
}

function getJellyBeanBreakdown() {
    let beans = player.jb.trialBestBeans.add(1).log10();
    let cups = player.c.best.max(player.c.points).add(1).log10();
    let popularity = player.p.best.max(player.p.points).add(1).log10();
    let baristas = player.b.best.max(player.b.points);
    let stars = player.s.points;
    let upgrades = new Decimal(countAll("upgrades"));
    let milestones = new Decimal(countAll("milestones"));

    let parts = [
        { name: "Beans", amount: beans.pow(0.6).div(3), from: format(player.jb.trialBestBeans) + " best Beans" },
        { name: "Coffee Cups", amount: cups.pow(0.7).div(2), from: format(player.c.best.max(player.c.points)) + " best Cups" },
        { name: "Popularity", amount: popularity, from: format(player.p.best.max(player.p.points)) + " best Popularity" },
        { name: "Baristas", amount: baristas.sqrt(), from: formatWhole(baristas) + " Baristas" },
        { name: "Stars", amount: stars.times(1.5), from: formatWhole(stars) + " Stars" },
        { name: "Upgrades", amount: upgrades.div(8), from: formatWhole(upgrades) + " bought" },
        { name: "Milestones", amount: milestones.div(4), from: formatWhole(milestones) + " reached" },
    ];

    // Resets inside a trial (Popularity, Baristas...) wipe Cups, upgrades and milestones,
    // so every part keeps the best it reached this trial and the total never goes down
    if (inTrial()) {
        parts.forEach((part, i) => {
            if (!part.amount.eq(part.amount)) part.amount = new Decimal(0); // NaN keeps the peak instead
            part.amount = part.amount.max(player.jb.trialPeaks[i] || 0);
            player.jb.trialPeaks[i] = part.amount.toNumber();
        });
        stars = stars.max(parts[4].amount.div(1.5));
        upgrades = upgrades.max(parts[5].amount.times(8));
        milestones = milestones.max(parts[6].amount.times(4));
    }

    let raw = new Decimal(0);
    let progression = 0;
    for (let part of parts) {
        raw = raw.add(part.amount);
        if (part.amount.gte(0.5)) progression++;
    }

    let perProgression = flavorEffect("watermelon").add(0.15).add(perkEffect("wellRounded"));
    let progressionMult = perProgression.times(Math.max(progression - 1, 0)).add(1);
    // Stars, upgrades and milestones are each worth a little extra on top (Stars the most)
    let starMult = new Decimal(1.15).pow(stars);
    let upgradeMult = new Decimal(1.01).pow(upgrades);
    let milestoneMult = new Decimal(1.02).pow(milestones);
    let totalMult = progressionMult.times(starMult).times(upgradeMult).times(milestoneMult);
    if (hasUpgrade('jb', 11)) totalMult = totalMult.times(upgradeEffect('jb', 11));
    if (hasUpgrade('jb', 12)) totalMult = totalMult.times(upgradeEffect('jb', 12));
    if (hasUpgrade('jb', 14)) totalMult = totalMult.times(upgradeEffect('jb', 14));
    totalMult = totalMult.times(flavorEffect("caramel"));
    if (hasUpgrade('jb', 15)) totalMult = totalMult.times(upgradeEffect('jb', 15));
    totalMult = totalMult.times(1 + perkEffect("sweetTooth"));
    if (bulkToggleOn("bulkBeans")) totalMult = totalMult.times(getBulkMult());
    if (researchDone("beanLoop")) totalMult = totalMult.times(getBeanLoopMult());
    if (hasUpgrade('jb', 35)) totalMult = totalMult.times(1.5);
    if (hasUpgrade('jb', 41)) totalMult = totalMult.times(upgradeEffect('jb', 41));
    if (hasUpgrade('jb', 42)) totalMult = totalMult.times(upgradeEffect('jb', 42));
    if (hasUpgrade('jb', 43)) totalMult = totalMult.times(upgradeEffect('jb', 43));
    if (hasUpgrade('jb', 46)) totalMult = totalMult.times(2);
    totalMult = totalMult.times(getGoldenBeanMult());
    totalMult = totalMult.times(getGearBeanMult());
    totalMult = totalMult.times(buyableEffect('jb', 62));
    totalMult = totalMult.times(buyableEffect('jb', 72));
    totalMult = totalMult.times(getHQProjectBeanMult());
    totalMult = totalMult.times(getTipsBeanMult());
    totalMult = totalMult.times(shardBoost("jb"));
    if (inTrial() && !player.jb.trialActive) totalMult = totalMult.times(0.1); // Cold Coffee: no mouse or key input this trial
    if (inTrial() && noOrdersServed()) totalMult = totalMult.times(0.75); // customers came but none were served

    let base = raw.pow(0.75);
    if (hasUpgrade('jb', 22)) base = base.add(getExtraScoop());

    let exact = base.times(totalMult);
    let total = exact.floor();

    return { parts, raw, base, progression, progressionMult, starMult, upgradeMult, milestoneMult, totalMult, exact, total };
}

// Extra Scoop: grows from +0 at the start of a trial to +5 at 1:45
function getExtraScoop() {
    let max = hasMilestone('jb', 'g8') ? 10 : 5; // 14 Golden Flavors milestone: +5, full at 2:45
    let fillTime = hasMilestone('jb', 'g8') ? 165 : 105;
    if (!inTrial()) return max;
    return max * Math.min(player.jb.trialTime / fillTime, 1);
}

// 2 decimals, always rounded down (9.999 shows as 9.99, not 10.00)
function formatDown(amount) {
    return format(new Decimal(amount).times(100).floor().div(100), 2);
}

// ---------------------------------------------------------------
// Starting and ending trials
// ---------------------------------------------------------------
function startTrial() {
    if (inTrial()) return;

    let saved = { points: player.points, layers: {} };
    for (let layer of TRIAL_LAYERS) saved.layers[layer] = player[layer];
    player.jb.saved = JSON.stringify(saved);

    for (let layer of TRIAL_LAYERS) player[layer] = getStartLayerData(layer);
    player.points = new Decimal(modInfo.initialStartPoints);

    // Star Perks reset every trial, unless you have the 10,000 Jelly Beans milestone
    if (!hasMilestone('jb', 8)) player.jb.perks = {};
    player.jb.hypePicks = 0;
    player.jb.shelf = [];
    player.jb.bestPermits = 0;

    player.jb.inTrial = true;
    player.jb.trialActive = false; // the Start click itself doesn't count
    player.jb.trialOrders = 0;
    player.jb.trialServed = 0;
    showBrewingTab();
    player.jb.trialTime = 0;
    player.jb.trialBestBeans = player.points;
    player.jb.trialPeaks = [0, 0, 0, 0, 0, 0, 0];
    player.jb.heat = 0;
    player.jb.hypeTime = 0;
    player.jb.hypeRoll = 0;
    player.jb.order = -1;
    player.jb.orderTime = getOrderDelay();
    player.jb.streak = 0;
    player.jb.energy = getMaxEnergy();
    giveKeptStartCurrency();
    player.tab = "c";
}

// start a trial with the cost of the last kept Coffee Cups upgrade
// (not Milk or Customers: those boost Beans, and late kept costs like 1e725 Milk were a huge free boost)
function keptLastCost(layer, ids) {
    if (!ids.length) return decimalZero;
    let cost = layers[layer].upgrades[ids[ids.length - 1]].cost;
    return new Decimal(typeof cost === "function" ? cost() : cost);
}

function giveKeptStartCurrency() {
    player.c.points = player.c.points.max(keptLastCost('c', getKeptCupUpgrades()));
}

// the Start button waits a moment before the trial begins
const TRIAL_START_DELAY = 500;
let trialStarting = false;

function queueStartTrial() {
    if (trialStarting || inTrial() || trialCooldownLeft() > 0) return;
    trialStarting = true;
    setTimeout(() => { trialStarting = false; startTrial(); }, TRIAL_START_DELAY);
}

// after a trial the Start button waits a few seconds, so a fast extra click doesn't start a new one
const TRIAL_COOLDOWN = 5000;
let trialCooldownUntil = 0;
function trialCooldownLeft() { return Math.max(trialCooldownUntil - Date.now(), 0) / 1000 }

function endTrial() {
    if (!inTrial()) return;
    trialCooldownUntil = Date.now() + TRIAL_COOLDOWN;

    let data = getJellyBeanBreakdown();
    let gain = data.total;
    player.jb.points = player.jb.points.add(gain);
    player.jb.total = player.jb.total.add(gain);
    player.jb.lastGain = gain;
    player.jb.lastCold = !player.jb.trialActive;
    player.jb.lastNoOrders = noOrdersServed();
    if (gain.gt(player.jb.bestGain)) player.jb.bestGain = gain;
    player.jb.trials++;

    // Every Jelly Bean earned is also one Flavor drop
    let drops = {};
    let dropCount = gain.toNumber();
    if (dropCount <= 1000) {
        for (let i = 0; i < dropCount; i++) {
            let id = rollFlavor();
            let amount = Math.random() < getDoubleDropChance() ? 2 : 1;
            drops[id] = (drops[id] || 0) + amount;
        }
    } else {
        // Too many to roll one by one, split them by drop chance instead
        for (let id of getUnlockedFlavors()) {
            let expected = dropCount * (1 + getDoubleDropChance()) * getFlavorChance(id) / 100;
            drops[id] = Math.floor(expected);
            if (Math.random() < expected - drops[id]) drops[id]++; // the leftover part is a real chance

        }
    }
    for (let id in drops) player.jb.flavors[id] = player.jb.flavors[id].add(drops[id]);
    let dropText = [];
    let dropOrder = Object.keys(drops).filter(id => drops[id] > 0).sort((a, b) => getFlavorChance(b) - getFlavorChance(a));
    for (let id of dropOrder) dropText.push("<span style='color: " + FLAVORS[id].color + ";'>+" + formatWhole(drops[id]) + " " + FLAVORS[id].name + "</span>");
    player.jb.lastDrops = dropText.length ? dropText.join(", ") : "nothing";

    let saved = JSON.parse(player.jb.saved);
    for (let layer of TRIAL_LAYERS) {
        let layerData = saved.layers[layer];
        fixData(getStartLayerData(layer), layerData);
        player[layer] = layerData;
    }
    player.points = new Decimal(saved.points);

    player.jb.inTrial = false;
    showBrewingTab();
    player.jb.saved = "";
    player.jb.trialTime = 0;
    player.tab = "jb";
}

function formatTrialTime(seconds) {
    seconds = Math.max(Math.ceil(seconds), 0);
    let min = Math.floor(seconds / 60);
    let sec = seconds % 60;
    return min + ":" + (sec < 10 ? "0" : "") + sec;
}

addLayer("jb", {
    name: "Jelly Bean Trials",
    symbol: "JB",
    image() { return nodeImage("jb") },
    row: 4,
    position: 0,
    startData() { return {
        unlocked: false,
        points: new Decimal(0),
        total: new Decimal(0),
        inTrial: false,
        trialTime: 0,
        trialBestBeans: new Decimal(0),
        trialPeaks: [0, 0, 0, 0, 0, 0, 0], // best value of each Jelly Bean part this trial
        heat: 0,
        heatMaxed: false, // ever filled the heat bar (Hot Stuff achievement)
        finishedTrial: false, // ever let a trial run to the end (Marathon achievement)
        hypeTime: 0, // Hype, real seconds left
        hypeRoll: 0,
        order: -1, // drink the current customer wants, -1 when nobody is waiting
        orderTime: 0,
        streak: 0,
        energy: 100,
        tips: new Decimal(0),
        tipsTotal: new Decimal(0),
        tipsBest: new Decimal(0),
        autoServeTimer: 0,
        lastRespec: 0,
        perks: {}, // Star Perks got this trial, id: level
        hypePicks: 0,
        starDust: 0,
        starDustTotal: 0,
        empower: {},
        starDustUnlocked: false, // Star Dust upgrades shown
        starDustBought: [], // Star Dust upgrades bought, kept here since the Stars layer resets every trial
        buyablesSwapped: false, // old saves had Lab Coffee as 11 and Thinking Cap as 12
        // Flavor Forge
        forgeLevel: 0,
        crystals: new Decimal(0),
        crystalsEarned: new Decimal(0), // all Crystals ever got from forging
        forgeTotal: 0,                  // forge points of every forge so far
        forgeBank: 0,                   // forge points you can still spend on Sugar Crystals
        forgeDivided: false,            // old saves had forge points 2,500,000x bigger
        shelf: [],                      // Flavors on the Warehouse shelves this trial
        bestPermits: 0,                 // most Warehouse Permits this trial (shelves stay for the trial)
        found: {}, // Flavors you've had at least 1 of, ever (Forge only shows these)
        golden: Object.fromEntries(Object.keys(FLAVORS).map(id => [id, false])), // every key from the start, so the tabs update
        lastForge: "",
        saved: "",
        lastGain: new Decimal(0),
        bestGain: new Decimal(0),
        trials: 0,
        lastDrops: "",
        trialActive: false, // any mouse or key input during this trial
        lastCold: false,    // the last trial had no input at all
        trialOrders: 0,     // customers that ordered this trial
        trialServed: 0,     // orders served this trial
        lastNoOrders: false, // the last trial had customers but none were served
        flavors: {
            cherry: new Decimal(0),
            mocha: new Decimal(0),
            blueberry: new Decimal(0),
            lemon: new Decimal(0),
            mint: new Decimal(0),
            grape: new Decimal(0),
            watermelon: new Decimal(0),
            coconut: new Decimal(0),
            licorice: new Decimal(0),
            bubblegum: new Decimal(0),
            vanilla: new Decimal(0),
            caramel: new Decimal(0),
            honey: new Decimal(0),
            pistachio: new Decimal(0),
            cinnamon: new Decimal(0),
            blueRaspberry: new Decimal(0),
            sourApple: new Decimal(0),
            cola: new Decimal(0),
            popRocks: new Decimal(0),
        },
    }},
    color: "#ff6ec7",
    resource: "Jelly Beans",
    type: "none",
    branches: ["hq", "dev"],
    tooltip() { return formatWhole(player.jb.points) + " Jelly Beans" },
    layerShown() {
        return player.jb.unlocked || player.s.points.gte(6) || player.dev.sixthStar;
    },

    update(diff) {
        for (let id in FLAVORS) if (!player.jb.found[id] && (player.jb.flavors[id].gt(0) || player.jb.golden[id])) player.jb.found[id] = true;
        // all shelves unlocked: every Flavor that fits goes on a shelf by itself
        if (getShelfSlots() >= MAX_SHELVES) for (let id of shelfFlavors()) if (!onShelf(id)) player.jb.shelf = player.jb.shelf.concat([id]);
        // one time: move the levels over after Thinking Cap (11) and Lab Coffee (12) switched ids
        // one time: forge points became 2,500,000x smaller
        if (!player.jb.forgeDivided) {
            player.jb.forgeBank /= FORGE_POINT_DIV;
            player.jb.forgeTotal /= FORGE_POINT_DIV;
            player.jb.forgeDivided = true;
        }
        if (!player.jb.buyablesSwapped) {
            let old11 = player.jb.buyables[11];
            player.jb.buyables[11] = player.jb.buyables[12];
            player.jb.buyables[12] = old11;
            player.jb.buyablesSwapped = true;
        }
        if (!player.jb.unlocked &&(player.s.points.gte(6) || player.dev.sixthStar)) player.jb.unlocked = true;
        if (!inTrial()) return;

        // diff is sped up by trial and game speed, these run on real time
        player.jb.trialTime += realDiff;
        player.jb.trialBestBeans = player.jb.trialBestBeans.max(player.points);
        giveKeptItems();
        player.jb.bestPermits = Math.max(player.jb.bestPermits, player.w.points.toNumber());
        player.jb.heat = Math.max(player.jb.heat - getCoolingSpeed() * realDiff, 0); // cools on real time
        if (isNaN(player.jb.heat)) player.jb.heat = 0;
        if (isNaN(player.jb.energy)) player.jb.energy = getMaxEnergy();
        updateHype(realDiff);
        updateOrders(realDiff);
        updatePerks();
        // Baristas only get tired while a customer is waiting for their order
        if (player.b.points.gt(0) && player.jb.order >= 0) {
            let energyChange = -getTiredSpeed() * realDiff; // real time, only orders give energy back
            player.jb.energy = Math.min(Math.max(player.jb.energy + energyChange, 0), getMaxEnergy());
        }
        getJellyBeanBreakdown();
        if (player.jb.trialTime >= getTrialLength()) {
            if (getTrialLength() >= 105) player.jb.finishedTrial = true; // Marathon achievement: a full trial of at least 1:45
            endTrial();
        }
    },

    clickables: {
        11: {
            title() { return isConfirming("endTrial") ? "Confirm" : inTrial() ? "End Trial" : trialStarting ? "Starting..." : "Start Trial" },
            display() {
                if (isConfirming("endTrial")) return "Click again to end the trial early.";
                if (trialStarting) return "";
                if (inTrial()) {
                    if (trialLocked()) return "You can leave in " + Math.ceil(TRIAL_LOCK - player.jb.trialTime) + "s";
                    return "Leave now and collect " + formatWhole(getJellyBeanBreakdown().total) + " Jelly Beans.<br>" +
                           formatTrialTime(getTrialLength() - player.jb.trialTime) + " left";
                }
                if (trialCooldownLeft() > 0) return "You can start again in " + Math.ceil(trialCooldownLeft()) + "s";
                return "Start over from nothing for " + formatTrialTime(getTrialLength()) + ".<br>" +
                       "Your progress is saved and comes back after.";
            },
            canClick() { return !trialLocked() && (inTrial() || trialCooldownLeft() <= 0) },
            onClick() {
                if (inTrial()) {
                    if (trialLocked()) return;
                    if (askConfirm("endTrial")) endTrial();
                } else {
                    queueStartTrial();
                }
            },
            style() {
                // the glow is set in general-style.css, the engine's button style overrides it here
                return {
                    "width": "220px", "height": "110px", "border-radius": "16px",
                    "--button-color": inTrial() ? "#e74c3c" : "#ff6ec7",
                };
            },
        },
        21: {
            title() { return isConfirming("forge") ? "Confirm" : "Forge" },
            display() {
                if (inTrial()) return "Can't forge during a trial.";
                if (isConfirming("forge")) return "Click again to forge. All your Flavors go back to 0.";
                return "Reset all Flavors for " + format(getForgePoints(), 2) + " forge points.";
            },
            canClick() { return canForge() },
            onClick() {
                if (askConfirm("forge")) forgeFlavors();
            },
            unlocked() { return hasMilestone('jb', 10) },
            style() { return { "width": "220px", "height": "110px", "border-radius": "16px", "--button-color": "#f39c12" } },
        },
        22: {
            title: "Buy Sugar Crystal",
            display() {
                return "Cost: " + format(getCrystalCost(), 2) + " forge points";
            },
            canClick() { return canBuyCrystal() },
            onClick() { buyCrystal() },
            onHold() { buyCrystal() }, // hold the button to keep buying (after a short wait, then 20 per second)
            unlocked() { return hasMilestone('jb', 10) },
            style() { return { "width": "220px", "height": "110px", "border-radius": "16px", "margin-left": "10px", "--button-color": "#f39c12" } },
        },
        23: {
            title: "Level Up Forge",
            display() {
                return "Forge Level " + player.jb.forgeLevel + " → " + (player.jb.forgeLevel + 1) + "<br>" +
                       "Cost: " + format(getForgeLevelCost(), 2) + " forge points";
            },
            canClick() { return player.jb.forgeBank >= getForgeLevelCost() },
            onClick() { levelUpForge() },
            unlocked() { return hasMilestone('jb', 10) },
            style() { return { "width": "220px", "height": "110px", "border-radius": "16px", "margin-left": "10px", "--button-color": "#e8734a" } },
        },
        24: {
            display() {
                let wait = crystalRespecWait();
                if (wait > 0) return formatTrialTime(wait);
                return crystalRespecArmed ? "Confirm" : "Respec";
            },
            tooltip: "Refunds all Sugar Crystals spent on Crystal Upgrades",
            canClick() { return crystalRespecWait() <= 0 && crystalSpent().gt(0) },
            onClick() {
                if (!crystalRespecArmed) {
                    crystalRespecArmed = true;
                    setTimeout(() => crystalRespecArmed = false, 3000);
                    return;
                }
                crystalRespecArmed = false;
                respecCrystals();
            },
            unlocked() { return hasMilestone('jb', 10) },
            style() { return { "width": "70px", "min-height": "0", "height": "26px", "padding": "0", "border-radius": "8px", "font-size": "11px", "--button-color": "#f39c12" } },
        },
    },

    tabFormat: {
        "Trial": {
            buttonStyle: { "border-radius": "12px", "padding": "5px 15px" },
            content: [
                "main-display",
                "blank",
                ["clickables", [1]],
                "blank",
                ["display-text", function() {
                    let pink = (text) => "<b style='color: #ff6ec7;'>" + text + "</b>";

                    if (!inTrial()) {
                        let text = trialSpeedInfoButton() + "Trial Speed " + pink(format(getTrialSpeed()) + "x") + "  ·  Best " + pink(formatWhole(player.jb.bestGain) + " JB");
                        if (player.jb.trials > 0) {
                            text += "<br><br>Last trial: " + formatWhole(player.jb.lastGain) + " JB";
                            let penalties = [];
                            if (player.jb.lastCold) penalties.push("Your coffee got cold, nothing happened (x0.1)");
                            if (player.jb.lastNoOrders) penalties.push("Customers left, you were on your phone (x0.75)");
                            text += "<br>Penalties: " + (penalties.length ? "<br>" + penalties.join("<br>") : "none");
                        }
                        if (player.jb.lastDrops) text += "<br><br>Last drops:<br>" + player.jb.lastDrops.split(", ").join("<br>");
                        return "<div style='position: relative;'>" + text + trialSpeedInfoBox() + "</div>"
                    }

                    let data = getJellyBeanBreakdown();
                    return "<div style='position: relative;'>" +
                           trialSpeedInfoButton() + "Trial Speed " + pink(format(getTrialSpeed()) + "x") + "<br>" +
                           "Base: " + pink(formatDown(data.base)) + "<br>" +
                           "Progression: " + pink("×" + formatDown(data.progressionMult)) + "<br>" +
                           "Jelly Bean multiplier: " + pink("×" + formatDown(data.totalMult)) + "<br>" +
                           "Jelly Beans this trial: " + pink(formatDown(data.exact)) +
                           "<div style='position: relative; height: 0;'>" + trialSpeedInfoBox("10px") + "</div></div>";
                }],
            ]
        },
        "Flavors": {
            buttonStyle: { "border-radius": "12px", "padding": "5px 15px" },
            content: [
                "main-display",
                "blank",
                ["display-text", function() {
                    let text = "Flavors drop after every trial and only work inside trials.";
                    if (getDoubleDropChance() > 0) text += "<br>" + format(getDoubleDropChance() * 100, 0) + "% double drop chance.";
                    return "<span class='info-text'>" + text + "</span>";
                }],
                ["display-text", function() {
                    if (getFlavorLuck() <= 1) return "";
                    return "<div style='margin-top: 6px;'></div>Luck: <b style='color: #2ECC71;'>x" + format(getFlavorLuck(), 2) + "</b>";
                }],
                "blank",
                ["display-text", function() {
                    let cell = "<td style='padding: 2px 12px; text-align: left;'>";
                    let rows = "<tr><td colspan='4' style='padding: 2px 12px; text-align: left; color: #95A5A6; font-size: 12px;'>Normal</td></tr>";
                    let shownGroup = "Normal";
                    for (let id of getUnlockedFlavors()) {
                        let flavor = FLAVORS[id];
                        let amount = player.jb.flavors[id];
                        let chance = formatFlavorChance(id);

                        // Normal, then Rare, then Special (the ones that work outside trials)
                        let group = flavor.special ? "Special" : flavor.rare ? "Rare" : "Normal";
                        if (group != shownGroup) {
                            rows += "<tr><td colspan='4' style='padding: 8px 12px 2px; text-align: left; color: #95A5A6; font-size: 12px;'>" + (group == "Special" ? "Special (kept on Forge)" : group) + "</td></tr>";
                            shownGroup = group;
                        }

                        if (amount.lte(0)) {
                            rows += "<tr style='color: #555;'>" + cell + "???</td>" + cell + "0</td>" + cell + chance + "</td>" + cell + "</td></tr>";
                        } else {
                            rows += "<tr" + (player.jb.golden[id] ? " style='color: #FFD700;'" : "") + ">" + cell + "<b style='color: " + flavor.color + ";'>" + flavor.name + "</b>" + (player.jb.golden[id] ? " (Golden)" : "") + "</td>" +
                                    cell + formatWhole(amount) + "</td>" +
                                    cell + chance + "</td>" +
                                    cell + boostText(id) + "</td></tr>";
                        }
                    }
                    return "<table style='margin: 0 auto;'>" + rows + "</table>";
                }],
            ]
        },
        "Upgrades": {
            buttonStyle: { "border-radius": "12px", "padding": "5px 15px" },
            content: [
                "main-display",
                "blank",
                "upgrades",
                "blank",
                ["row", [["buyable", 11], ["blank", ["10px", "10px"]], ["buyable", 12]]],
            ]
        },
        "Forge": {
            unlocked() { return hasMilestone('jb', 10) },
            buttonStyle: { "border-radius": "12px", "padding": "5px 15px", "border-color": "#e8734a" },
            content: [
                ["display-text", function() {
                    return "You have <h2 style='color: #f39c12;'>" + formatWhole(player.jb.crystals) + "</h2> Sugar Crystals<br>" +
                           "Forge Level " + player.jb.forgeLevel + " (all Flavor caps x" + format(getForgeLevelMult(), 2) + ")";
                }],
                "blank",
                ["row", [["clickable", 21], ["clickable", 22], ["clickable", 23]]],
                ["display-text", function() {
                    return "You have <b style='color: #e8734a;'>" + format(player.jb.forgeBank, 2) + "</b> forge points";
                }],
                ["display-text", function() {
                    let text = player.jb.lastForge ? "Last forge: " + player.jb.lastForge + "<br>" : "";
                    return text + "<span class='info-text'>Golden Flavors boost x" + format(getGoldenMult(), 2) + ", even past the cap.</span>";
                }],
                "blank",
                "hr",
                "blank",
                ["display-text", "<h3>Golden Chances</h3><br><span class='info-text'>for the next forge</span>"],
                ["display-text", function() {
                    let cell = "<td style='padding: 2px 8px; text-align: left; font-size: 12px;'>";
                    let ids = getUnlockedFlavors().filter(id => !player.jb.golden[id] && player.jb.found[id]);
                    if (ids.length == 0) return "Every Flavor is Golden!";
                    let rows = "";
                    let half = Math.ceil(ids.length / 2);
                    for (let i = 0; i < half; i++) {
                        rows += "<tr>";
                        for (let id of [ids[i], ids[i + half]].filter(x => x)) {
                            let chance = formatGoldenChance(id);
                            rows += cell + "<span style='color: " + FLAVORS[id].color + ";'>" + FLAVORS[id].name + "</span></td>" + cell + chance + "</td>";
                        }
                        rows += "</tr>";
                    }
                    return "<table style='margin: 0 auto;'>" + rows + "</table>";
                }],
                "blank",
                "hr",
                "blank",
                ["row", [["display-text", "<h3>Crystal Upgrades</h3>"], ["blank", ["10px", "1px"]], ["clickable", 24]]],
                "blank",
                // newest rows on top (like the milestones), the first nodes at the bottom
                crystalRow([81]),
                crystalRow([71, 72, 73]),
                crystalRow([61, 62, 63]),
                crystalRow([52, 51, 53]),
                crystalRow([23]),
                crystalRow([33]),
                crystalRow([41, 34, 42]),
                crystalRow([43, 31, 32]),
                crystalRow([22, 21], true),
                "blank",
            ]
        },
        "Milestones": {
            unlocked() { return player.jb.total.gte(10) || hasMilestone('jb', 0) },
            buttonStyle: { "border-radius": "12px", "padding": "5px 15px" },
            content: [
                "main-display",
                ["display-text", function() { return "You have earned " + formatWhole(player.jb.total) + " Jelly Beans in total" }],
                "blank",
                ["microtabs", "milestones", { "border-style": "none" }],
            ]
        },
    },

    microtabs: {
        milestones: {
            "Jelly": {
                content: [
                    ["milestones", function() { return Object.keys(layers.jb.milestones).filter(id => !id.startsWith("g")).reverse() }],
                ]
            },
            "Golden": {
                unlocked() { return hasMilestone('jb', 10) },
                buttonStyle: { "border-color": "#FFD700" },
                content: [
                    ["display-text", function() { return "You have " + getGoldenCount() + " / " + Object.keys(FLAVORS).length + " Golden Flavors" }],
                    "blank",
                    ["milestones", function() { return Object.keys(layers.jb.milestones).filter(id => id.startsWith("g")).reverse() }],
                ]
            },
        },
    },

    milestones: {
        0: {
            requirementDescription: "10 Jelly Beans",
            done() { return player.jb.total.gte(10) },
            effectDescription() {
                return "- Always have your Coffee Cups upgrades in trials<br>" +
                       keptText(getKeptCupUpgrades().length, coffeeUpgradeIds().length, 10);
            },
            style() { return getMilestoneStyle(this) },
        },
        1: {
            requirementDescription: "25 Jelly Beans",
            done() { return player.jb.total.gte(25) },
            effectDescription() {
                return "- Always have your Customer upgrades in trials<br>" +
                       keptText(getKeptCustomerUpgrades().length, sortedIds(layers.p.upgrades).length, 25);
            },
            unlocked() { return hasMilestone('jb', 0) },
            style() { return getMilestoneStyle(this) },
        },
        2: {
            requirementDescription: "75 Jelly Beans",
            done() { return player.jb.total.gte(75) },
            effectDescription() {
                return "- Always have your Barista milestones and their Baristas in trials,<br>" +
                       keptText(getKeptBaristaMilestones().length, sortedIds(layers.b.milestones).length, BARISTA_KEEP_AT);
            },
            unlocked() { return hasMilestone('jb', 1) },
            style() { return getMilestoneStyle(this) },
        },
        3: {
            requirementDescription: "100 Jelly Beans",
            done() { return player.jb.total.gte(100) },
            effectDescription() {
                return "- Always have your Milk upgrades in trials<br>" +
                       keptText(getKeptMilkUpgrades().length, milkUpgradeIds().length, 100);
            },
            unlocked() { return hasMilestone('jb', 2) },
            style() { return getMilestoneStyle(this) },
        },
        4: {
            requirementDescription: "200 Jelly Beans",
            done() { return player.jb.total.gte(200) },
            effectDescription: "- A rare Flavor can drop from trials<br>- Always have 1 Popularity and the first Popularity milestone in trials",
            unlocked() { return hasMilestone('jb', 3) },
            style() { return getMilestoneStyle(this) },
        },
        5: {
            requirementDescription: "300 Jelly Beans",
            done() { return player.jb.total.gte(300) },
            effectDescription: "- x1.5 Flavor Luck (only affects Flavors rarer than Normal)",
            unlocked() { return hasMilestone('jb', 4) },
            style() { return getMilestoneStyle(this) },
        },
        6: {
            requirementDescription: "400 Jelly Beans",
            done() { return player.jb.total.gte(400) },
            effectDescription: "- Normal Flavor boosts are stronger even more",
            unlocked() { return hasMilestone('jb', 5) },
            style() { return getMilestoneStyle(this) },
        },
        7: {
            requirementDescription: "1,000 Jelly Beans",
            done() { return player.jb.total.gte(1000) },
            effectDescription() { return "- Total Jelly Beans boost Beans in trials<br>Currently: " + format(getBeanBoost(true), 2) + "x" },
            unlocked() { return hasMilestone('jb', 6) },
            style() { return getMilestoneStyle(this) },
        },
        8: {
            requirementDescription: "10,000 Jelly Beans",
            done() { return player.jb.total.gte(1e4) },
            effectDescription: "- Star Perks stay between trials",
            // shows once you reached Star 1 in a trial (same moment Research unlocks)
            unlocked() { return hasMilestone('jb', 7) && player.r.unlocked },
            style() { return getMilestoneStyle(this) },
        },
        9: {
            requirementDescription: "25,000 Jelly Beans",
            done() { return player.jb.total.gte(25000) },
            effectDescription: "- A new rare Flavor can drop from trials",
            unlocked() { return hasMilestone('jb', 8) },
            style() { return getMilestoneStyle(this) },
        },
        10: {
            requirementDescription: "1,500,000 Jelly Beans",
            done() { return player.jb.total.gte(1.5e6) },
            effectDescription: "- Unlock the Flavor Forge",
            unlocked() { return hasMilestone('jb', 9) },
            style() { return getMilestoneStyle(this) },
        },
        11: {
            requirementDescription: "7,500,000 Jelly Beans",
            done() { return player.jb.total.gte(7.5e6) },
            effectDescription: "- A new Special Flavor can drop from trials",
            unlocked() { return hasMilestone('jb', 10) },
            style() { return getMilestoneStyle(this) },
        },
        12: {
            requirementDescription: "200,000,000 Jelly Beans",
            done() { return player.jb.total.gte(2e8) },
            effectDescription: "- A new row of Jelly Bean upgrades",
            unlocked() { return hasMilestone('jb', 11) },
            style() { return getMilestoneStyle(this) },
        },
        13: {
            requirementDescription: "750,000,000 Jelly Beans",
            done() { return player.jb.total.gte(7.5e8) },
            effectDescription: "- A new Special Flavor can drop from trials",
            unlocked() { return hasMilestone('jb', 12) },
            style() { return getMilestoneStyle(this) },
        },
        14: {
            requirementDescription: "1e10 Jelly Beans",
            done() { return player.jb.total.gte(1e10) },
            effectDescription: "- Golden chances x2",
            unlocked() { return hasMilestone('jb', 13) },
            style() { return getMilestoneStyle(this) },
        },
        15: {
            requirementDescription: "5e10 Jelly Beans",
            done() { return player.jb.total.gte(5e10) },
            effectDescription: "- Once you've reached Star 5 in a trial, every trial starts with 5 Stars",
            unlocked() { return hasMilestone('jb', 14) },
            style() { return getMilestoneStyle(this) },
        },
        16: {
            requirementDescription: "2e18 Jelly Beans",
            done() { return player.jb.total.gte(2e18) },
            effectDescription() { return "- x1.05 Electricity per Jelly Bean milestone<br>Currently: x" + format(getJbMilestoneElecMult(), 2) },
            unlocked() { return hasMilestone('jb', 15) && hasMilestone('g', 12) },
            style() { return getMilestoneStyle(this) },
        },
        g1: {
            requirementDescription: "1 Golden Flavor",
            done() { return getGoldenCount() >= 1 },
            effectDescription() { return "- Forge points x1.05 per Golden Flavor<br>Currently: x" + format(getGoldenForgeMult(), 2) },
            unlocked() { return hasMilestone('jb', 10) },
            style() { return goldenMilestoneStyle(this) },
        },
        g2: {
            requirementDescription: "3 Golden Flavors",
            done() { return getGoldenCount() >= 3 },
            effectDescription: "- Golden Flavors count double for forge points",
            unlocked() { return hasMilestone('jb', 'g1') },
            style() { return goldenMilestoneStyle(this) },
        },
        g4: {
            requirementDescription: "5 Golden Flavors",
            done() { return getGoldenCount() >= 5 },
            effectDescription: "- Golden Flavor boost x1.1 -> x1.15",
            unlocked() { return hasMilestone('jb', 'g2') },
            style() { return goldenMilestoneStyle(this) },
        },
        g3: {
            requirementDescription: "6 Golden Flavors",
            done() { return getGoldenCount() >= 6 },
            effectDescription: "- Golden chances x1.5",
            unlocked() { return hasMilestone('jb', 'g4') },
            style() { return goldenMilestoneStyle(this) },
        },
        g6: {
            requirementDescription: "8 Golden Flavors",
            done() { return getGoldenCount() >= 8 },
            effectDescription() { return "- Jelly Beans x1.1 per Golden Flavor<br>Currently: x" + format(getGoldenBeanMult(), 2) },
            unlocked() { return hasMilestone('jb', 'g3') },
            style() { return goldenMilestoneStyle(this) },
        },
        g5: {
            requirementDescription: "10 Golden Flavors",
            done() { return getGoldenCount() >= 10 },
            effectDescription: "- Golden Flavor boost x1.15 -> x1.25",
            unlocked() { return hasMilestone('jb', 'g6') },
            style() { return goldenMilestoneStyle(this) },
        },
        g7: {
            requirementDescription: "12 Golden Flavors",
            done() { return getGoldenCount() >= 12 },
            effectDescription: "- Crystal Core keeps +20%<br>- Auto-buy Warehouse upgrades",
            unlocked() { return hasMilestone('jb', 'g5') },
            style() { return goldenMilestoneStyle(this) },
        },
        g8: {
            requirementDescription: "14 Golden Flavors",
            done() { return getGoldenCount() >= 14 },
            effectDescription: "- Golden Flavor boost x1.25 -> x1.4<br>- Extra Scoop +5",
            unlocked() { return hasMilestone('jb', 'g7') },
            style() { return goldenMilestoneStyle(this) },
        },
        g9: {
            requirementDescription: "17 Golden Flavors",
            done() { return getGoldenCount() >= 17 },
            effectDescription: "- Every Flavor cap x2",
            unlocked() { return hasMilestone('jb', 'g8') },
            style() { return goldenMilestoneStyle(this) },
        },
        g10: {
            requirementDescription: "19 Golden Flavors",
            done() { return getGoldenCount() >= 19 },
            effectDescription: "- +1 base to all Fragments",
            unlocked() { return hasMilestone('jb', 'g9') },
            style() { return goldenMilestoneStyle(this) },
        },
    },

    buyables: {
        11: {
            title: "Thinking Cap",
            cost(x) { return new Decimal(5000).times(new Decimal(3.5).pow(x)) },
            effect(x) { return new Decimal(1.25).pow(x) },
            display() {
                return "Get more Insight.\n\n" +
                       "Level: " + formatWhole(getBuyableAmount(this.layer, this.id)) + "\n" +
                       "Cost: " + formatWhole(this.cost()) + " Jelly Beans\n\n" +
                       "Effect: x" + format(buyableEffect(this.layer, this.id), 2) + " Insight";
            },
            canAfford() { return player.jb.points.gte(this.cost()) },
            buy() {
                player.jb.points = player.jb.points.sub(this.cost());
                setBuyableAmount(this.layer, this.id, getBuyableAmount(this.layer, this.id).add(1));
            },
            unlocked() { return player.r.unlocked }, 
        },
        12: {
            title: "Lab Coffee",
            cost(x) { return new Decimal(5000).times(new Decimal(15).pow(x)) },
            effect(x) { return new Decimal(1.5).pow(x) },
            display() {
                return "Researches finish faster.\n\n" +
                       "Level: " + formatWhole(getBuyableAmount(this.layer, this.id)) + "\n" +
                       "Cost: " + formatWhole(this.cost()) + " Jelly Beans\n\n" +
                       "Effect: x" + format(buyableEffect(this.layer, this.id), 2) + " Research speed";
            },
            canAfford() { return player.jb.points.gte(this.cost()) },
            buy() {
                player.jb.points = player.jb.points.sub(this.cost());
                setBuyableAmount(this.layer, this.id, getBuyableAmount(this.layer, this.id).add(1));
            },
            unlocked() { return player.r.unlocked },
        },

        // --- Flavor Forge tree, paid in Sugar Crystals ---
        31: crystalNode({ title: "Crystal Core", desc: () => "Forging keeps " + (hasMilestone('jb', 'g7') ? 25 : 5) + "% of every Flavor.", max: 1, base: 1, parents: [21, 22] }),
        21: crystalNode({ title: "Concentrate", desc: "All Flavor boosts x1.1 per level.", max: 10, base: 2, scale: 2,
            effect: x => new Decimal(1.1).pow(x), effectText: e => "x" + format(e, 2) }),
        22: crystalNode({ title: "Taller Caps", desc: "Every Flavor cap +25% per level.", max: 2, base: 1, scale: 25,
            effect: x => new Decimal(1).add(x.times(0.25)), effectText: e => "+" + format(e.sub(1).times(100), 0) + "%" }),
        23: crystalNode({ title: "Extra Drops", desc: "+2% double drop chance per level.", max: 10, base: 2, scale: 2, parents: [33],
            effect: x => x.times(0.02), effectText: e => "+" + format(e.times(100), 0) + "%" }),
        32: crystalNode({ title: "Golden Luck", desc: "Golden chances x2.", max: 1, base: 12, parents: [21] }),
        33: crystalNode({ title: "Soft Caps", desc: "Flavors keep growing past their caps, just a lot slower.", max: 1, base: 50, parents: [34] }),
        34: crystalNode({ title: "Crystal Haul", desc: "Sugar Crystals cost /10.", max: 1, base: 15, parents: [31] }),
        41: crystalNode({ title: "Special Polish", desc: "Special Flavor boosts x1.1 per level.", max: 5, base: 20, scale: 2, parents: [43],
            effect: x => new Decimal(1.1).pow(x), effectText: e => "x" + format(e, 2) }),
        42: crystalNode({ title: "Gilded Edge", desc: "Golden Flavor boost +0.05 per level.", max: 2, base: 30, scale: 2, parents: [32],
            effect: x => x.times(0.05), effectText: e => "+" + format(e, 2) }),
        43: crystalNode({ title: "Hot Forge", desc: "Forge points x1.1 per level.", max: 5, base: 30, scale: 1.75, parents: [22],
            effect: x => new Decimal(1.1).pow(x), effectText: e => "x" + format(e, 2) }),
        // --- Gear nodes (after Star 5 in a trial) ---
        51: crystalNode({ title: "Crystal Gears", desc: "All gears turn x1.25 faster per level.", max: 4, base: 60, scale: 2, parents: [23], needs: () => player.g.unlocked,
            effect: x => new Decimal(1.25).pow(x), effectText: e => "x" + format(e, 2) }),
        52: crystalNode({ title: "Charged Crystals", desc: "Electricity x1.5 per level.", max: 3, base: 80, scale: 2, parents: [51], needs: () => player.g.unlocked,
            effect: x => new Decimal(1.5).pow(x), effectText: e => "x" + format(e, 2) }),
        53: crystalNode({ title: "Sugar Battery", desc: "Electricity also boosts forge points, +5% per OoM.", max: 1, base: 150, parents: [51], needs: () => player.g.unlocked }),
        // --- shows once all three Gear nodes are done (each line goes to the node below) ---
        61: crystalNode({ title: "Overclock", desc: "Each Gearshift makes gears x1.15 faster instead of x1.1.", max: 1, base: 250, parents: [52], needs: gearRowDone }),
        62: crystalNode({ title: "Sweet Current", desc: "Jelly Beans x1.1 per level.", max: 5, base: 200, scale: 2, parents: [51], needs: gearRowDone,
            effect: x => new Decimal(1.1).pow(x), effectText: e => "x" + format(e, 2) }),
        63: crystalNode({ title: "Full Charge", desc: "Sugar Battery gives +10% per OoM instead of +5%.", max: 1, base: 300, parents: [53], needs: gearRowDone }),
        // --- 20 Gearshifts, once the row below is done ---
        71: crystalNode({ title: "Live Wire", desc: "Electricity x2 per level.", max: 3, base: 4000, scale: 1.35, parents: [61], needs: crystalRow6Done,
            effect: x => new Decimal(2).pow(x), effectText: e => "x" + format(e, 2) }),
        72: crystalNode({ title: "Candy Rush", desc: "Jelly Beans x1.15 per level.", max: 5, base: 3200, scale: 1.35, parents: [62], needs: crystalRow6Done,
            effect: x => new Decimal(1.15).pow(x), effectText: e => "x" + format(e, 2) }),
        73: crystalNode({ title: "Golden Glaze", desc: "Golden chances x1.5 per level.", max: 5, base: 6400, scale: 1.35, parents: [63], needs: crystalRow6Done,
            effect: x => new Decimal(1.5).pow(x), effectText: e => "x" + format(e, 2) }),
        91: tipBuyable({ title: "Patience", desc: "Customers wait +1 second per level.", max: 5, base: 10, scale: 2 }),
        92: tipBuyable({ title: "Stamina", desc: "Baristas tire x0.9 slower per level.", max: 5, base: 15, scale: 2 }),
        93: tipBuyable({ title: "Good Service", desc: "The streak boost goes +0.01 per level.", max: 5, base: 25, scale: 2 }),
        94: tipBuyable({ title: "Big Tippers", desc: "Tips x1.75 per level.", max: 10, base: 20, scale: 3, effect: x => new Decimal(1.75).pow(x) }),
        95: tipBuyable({ title: "Extra Barista", max: 10, base: 50, scale: 2.5,
            desc: () => {
                let lvl = getBuyableAmount('jb', 95).toNumber();
                if (lvl == 0) return "Unlock auto serving customers.";
                return "Serves 1 customer every " + getAutoServeTime() + " seconds.";
            } }),
        // --- final node, once the three above are maxed ---
        81: crystalNode({ title: "Golden Touch", desc: "Golden chances x2 per level.", max: 10, base: 5000, scale: 1.5, parents: [72], needs: crystalRow7Maxed,
            effect: x => new Decimal(2).pow(x), effectText: e => "x" + format(e, 2) }),
    },

    upgrades: {
        11: {
            title: "Cherry Picking",
            description: "Cherries slightly boost Jelly Beans.",
            cost: new Decimal(5),
            effect() {
                let raw = player.jb.flavors.cherry.sqrt().times(0.02).add(1);
                if (raw.lte(5)) return raw;
                if (!researchDone("sourApple")) return new Decimal(5);
                return raw.div(5).pow(0.25).times(5); // Sour Discovery: no cap, but past x5 it grows ^0.25
            },
            effectDisplay() { return format(this.effect(), 2) + "x" },
            style() { return getUpgradeStyleJB(this) },
        },
        12: {
            title: "Personal Best",
            description: "Your best trial boosts Jelly Beans.",
            cost: new Decimal(10),
            effect() { return player.jb.bestGain.add(1).pow(0.1) },
            effectDisplay() { return format(this.effect(), 2) + "x" },
            unlocked() { return hasUpgrade('jb', 11) },
            style() { return getUpgradeStyleJB(this) },
        },
        13: {
            title: "New Flavor",
            description: "A new Flavor can drop from trials.",
            cost: new Decimal(20),
            unlocked() { return hasUpgrade('jb', 12) },
            style() { return getUpgradeStyleJB(this) },
        },
        14: {
            title: "Sugar Rush",
            description: "Trial speed boosts Jelly Beans.",
            cost: new Decimal(28),
            effect() { return new Decimal(getTrialSpeed()).sqrt() },
            effectDisplay() { return format(this.effect(), 2) + "x" },
            unlocked() { return hasUpgrade('jb', 13) },
            style() { return getUpgradeStyleJB(this) },
        },
        15: {
            title: "Momentum",
            description: "The longer a trial runs, the more Jelly Beans it gives.",
            cost: new Decimal(50),
            effect() {
                if (!inTrial()) return new Decimal(1);
                // x2 at 3 minutes, x5 (max) at 30 minutes
                let minutes = Math.min(player.jb.trialTime / 60, 30);
                return new Decimal(1 + 0.516 * Math.pow(minutes, 0.602));
            },
            effectDisplay() { return format(this.effect(), 2) + "x" },
            unlocked() { return hasUpgrade('jb', 14) },
            style() { return getUpgradeStyleJB(this) },
        },
        16: {
            title: "Double Dip",
            description: "Normal Flavor boosts are stronger.",
            cost: new Decimal(65),
            unlocked() { return hasUpgrade('jb', 15) },
            style() { return getUpgradeStyleJB(this) },
        },
        21: {
            title: "Lucky Bag",
            description: "x2 Flavor Luck, rare Flavors drop twice as often.",
            cost: new Decimal(100),
            unlocked() { return hasUpgrade('jb', 16) },
            style() { return getUpgradeStyleJB(this) },
        },
        22: {
            title: "Extra Scoop",
            description() { return "Up to +" + (hasMilestone('jb', 'g8') ? 10 : 5) + " base Jelly Beans, it fills up until " + (hasMilestone('jb', 'g8') ? "2:45" : "1:45") + " into the trial." },
            cost: new Decimal(125),
            effectDisplay() { return "+" + formatDown(getExtraScoop()) },
            unlocked() { return hasUpgrade('jb', 21) },
            style() { return getUpgradeStyleJB(this) },
        },
        23: {
            title: "Bigger Bags",
            description: "Mocha, Blueberry and Grape's caps are raised.",
            cost: new Decimal(150),
            unlocked() { return hasUpgrade('jb', 22) },
            style() { return getUpgradeStyleJB(this) },
        },
        24: {
            title: "Double Drop",
            description: "Every Flavor drop has a 10% chance to give 2.",
            cost: new Decimal(325),
            unlocked() { return hasUpgrade('jb', 23) },
            style() { return getUpgradeStyleJB(this) },
        },
        25: {
            title: "Cherry on Top",
            description: "Cherries are a whole lot stronger.",
            cost: new Decimal(500),
            unlocked() { return hasUpgrade('jb', 24) },
            style() { return getUpgradeStyleJB(this) },
        },
        26: {
            title: "Study Snacks",
            description: "Researches finish twice as fast.",
            cost: new Decimal(2500),
            unlocked() { return hasUpgrade('jb', 25) && player.r.unlocked },
            style() { return getUpgradeStyleJB(this) },
        },
        31: {
            title: "Crystal Memory",
            description: "Every Sugar Crystal ever made gives +1% forge points.",
            cost: new Decimal(1e8),
            effect() { return player.jb.crystalsEarned.times(0.01).add(1) },
            effectDisplay() { return format(this.effect(), 2) + "x" },
            unlocked() { return hasMilestone('jb', 12) },
            style() { return getUpgradeStyleJB(this) },
        },
        32: {
            title: "Research Grant",
            description: "Unlock 2 new researches, Insight x1.35 per Forge Level.",
            cost: new Decimal(1.5e8),
            effect() { return new Decimal(1.35).pow(player.jb.forgeLevel) },
            effectDisplay() { return format(this.effect(), 2) + "x" },
            unlocked() { return hasUpgrade('jb', 31) },
            style() { return getUpgradeStyleJB(this) },
        },
        33: {
            title: "Forge Fueled Study",
            description: "Researches finish x1.25 faster per Forge Level.",
            cost: new Decimal(1.75e8),
            effect() { return new Decimal(1.25).pow(player.jb.forgeLevel) },
            effectDisplay() { return format(this.effect(), 2) + "x" },
            unlocked() { return hasUpgrade('jb', 32) },
            style() { return getUpgradeStyleJB(this) },
        },
        34: {
            title: "Orchard Expansion",
            description: "Cherry Orchard gives +5% per research instead of +1%.",
            cost: new Decimal(2e8),
            unlocked() { return hasUpgrade('jb', 33) },
            style() { return getUpgradeStyleJB(this) },
        },
        35: {
            title: "Bigger Jar",
            description: "x1.5 Jelly Beans.",
            cost: new Decimal(3e8),
            unlocked() { return hasUpgrade('jb', 34) },
            style() { return getUpgradeStyleJB(this) },
        },
        36: {
            title: "Sweet Fuel",
            description: "Jelly Beans boost forge points.",
            cost: new Decimal(5e8),
            effect() { return player.jb.points.add(1).log10().div(10).add(1) },
            effectDisplay() { return format(this.effect(), 2) + "x" },
            unlocked() { return hasUpgrade('jb', 35) },
            style() { return getUpgradeStyleJB(this) },
        },
        41: {
            title: "Dev Beans",
            description: "Development Points boost Jelly Beans (trials only).",
            cost: new Decimal(1e13),
            effect() { return inTrial() ? player.dev.points.add(1).log10().div(10).add(1) : new Decimal(1) },
            effectDisplay() { return format(this.effect(), 2) + "x" },
            unlocked() { return hasMilestone('g', 8) },
            style() { return getUpgradeStyleJB(this) },
        },
        42: {
            title: "Charged Beans",
            description: "Electricity boosts Jelly Beans.",
            cost: new Decimal(1e14),
            effect() { return player.g.electricity.add(1).log10().times(0.05).add(1) },
            effectDisplay() { return format(this.effect(), 2) + "x" },
            unlocked() { return hasUpgrade('jb', 41) },
            style() { return getUpgradeStyleJB(this) },
        },
        43: {
            title: "Crystal Candy",
            description: "x1.05 Jelly Beans per Sugar Crystal Upgrades you own.",
            cost: new Decimal(1e15),
            effect() { return Decimal.pow(1.05, CRYSTAL_NODES.filter(id => crystalOwned(id)).length) },
            effectDisplay() { return format(this.effect(), 2) + "x" },
            unlocked() { return hasUpgrade('jb', 42) },
            style() { return getUpgradeStyleJB(this) },
        },
        44: {
            title: "Caffeine Kick",
            description: "Trial speed boosts Caffeine gain.",
            cost: new Decimal(2.5e15),
            effect() { return new Decimal(getTrialSpeed()).sqrt() },
            effectDisplay() { return format(this.effect(), 2) + "x" },
            unlocked() { return hasUpgrade('jb', 43) },
            style() { return getUpgradeStyleJB(this) },
        },
        45: {
            title: "Golden Gears",
            description: "Gears turn 5% faster per Golden Flavor.",
            cost: new Decimal(2e16),
            effect() { return 1 + getGoldenCount() * 0.05 },
            effectDisplay() { return format(this.effect(), 2) + "x" },
            unlocked() { return hasUpgrade('jb', 44) },
            style() { return getUpgradeStyleJB(this) },
        },
        46: {
            title: "Final Jar",
            description: "x2 Jelly Beans.",
            cost: new Decimal(2.5e17),
            unlocked() { return hasUpgrade('jb', 45) },
            style() { return getUpgradeStyleJB(this) },
        },
    },
})

// Cold Coffee: only clicking a button during a trial counts as activity
document.addEventListener("click", function(event) {
    if (typeof player === "undefined" || !player.jb || !player.jb.inTrial) return;
    if (event.target.closest && event.target.closest("button")) player.jb.trialActive = true;
}, true); 

layers.w.clickables = Object.fromEntries(Object.keys(FLAVORS).map((id, i) => [101 + i, shelfButton(id)]));
