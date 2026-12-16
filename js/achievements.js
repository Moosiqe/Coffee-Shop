const hasGottenAchievement = { 
    "background-color": "#ffcc00", 
    "color": "#ffffff",
    "box-shadow": "0 0 15px rgb(246, 206, 97), inset 0 0 10px rgba(255, 248, 233, 0.61)"
};
function getAchievement(upgrade) {
    return hasAchievement(upgrade.layer, upgrade.id) ? hasGottenAchievement : {};
}

function achievementRowDone(r) {
    let ids = [];
    for (let c = 1; c <= 6; c++) if (layers.a.achievements[r * 10 + c]) ids.push(r * 10 + c);
    return ids.length > 0 && ids.every(id => hasAchievement('a', id));
}

function achievementRows(first, last) {
    let rows = [];
    for (let r = first; r <= Math.min(last, tmp.a.achievements.rows); r++) {
        let row = [];
        for (let c = 1; c <= 6; c++) if (layers.a.achievements[r * 10 + c]) row.push(["achievement", r * 10 + c]);
        if (row.length) rows.push(["row", row]);
    }
    return ["column", rows];
}

function achievementHeader() { return [
    "blank",
    ["display-text", "<h2>Trophy Room</h2>"],
    ["display-text", "<span class='info-text'>Completing a row of Achievements unlocks the next one!</span>"],
    ["display-text", function() {
        let earned = player.a.achievements.length;
        let total = Object.keys(layers.a.achievements).filter(key => !isNaN(key)).length;
        let isMaxed = earned >= total;
        return "<span style='font-size: 14px; color: " + (isMaxed ? "#2ECC71" : "#BDC3C7") + ";'>" +
        "Progress: <b style='color: #F1C40F;'>" + earned + "</b> / <b>" + total + " Achievements Completed</b>"
    }],
    "blank",
    "hr",
    "blank",
]}
addLayer("a", {
    name: "Achievements",
    symbol: "A",
    image() { return nodeImage("a") },
    row: "side",
    position: 0,
    color: "#ffcc00",
    
    
    startData() { return {
        unlocked: true,
    }},
    type: "none",
    tooltip() {
        let earned = player.a.achievements.length;
        return formatWhole(earned) + " Achievements";
    },
    nodeStyle: {
        "width": "75px",
        "height": "75px", 
    },
    layerShown() { return true },
  
    tabFormat: {
        "Chapter 1": {
            buttonStyle: { "border-radius": "12px", "padding": "5px 15px" },
            content: achievementHeader().concat([function() { return achievementRows(1, 12) }, ["blank", "60px"]]),
        },
        "Chapter 2": {
            buttonStyle: { "border-radius": "12px", "padding": "5px 15px" },
            unlocked() { return typeof perspectiveUnlocked == "function" && perspectiveUnlocked() },
            content: achievementHeader().concat([function() { return achievementRows(13, 30) }, ["blank", "60px"]]),
        },
    },

    achievements: {
        rows() {
            let rows = 1;
            while (achievementRowDone(rows) && layers.a.achievements[(rows + 1) * 10 + 1]) rows++;
            return rows;
        },
        cols: 6,
        
        11: {
            name: "First Brew",
            done() { return player.c.points.gte(1) },
            tooltip: "Set your first Coffee Cup.",
            style: {"visibility": "visible !important"},
            
        },
        12: {
            name: "Bulk Order",
            done() { return player.c.points.gte(10) }, 
            tooltip: "Own 10 Coffee Cups.",
            style: {"visibility": "visible !important"},
        },
        13: {
            name: "Getting Busy", 
            done() { return player.p ? player.p.customers.gte(100) : false },
            tooltip: "Get 100 Customers.",
            style: {"visibility": "visible !important"}
        },
        14: {
            name: "Lets get some help",
            done() { return player.b && player.b.points.gte(1) },
            tooltip: "Hire 1 Barista.",
            style: {"visibility": "visible !important"}
        },
        15: {
            name: "Milk is on the way",
            done() { return hasUpgrade('c', 24) },
            tooltip: "Unlock Milk.",
            style: {"visibility": "visible !important"}
        },
        16: {
            name: "Popularity is something",
            done() { return player.p && player.p.points.gte(5) },
            tooltip: "Have 5 Popularity.",
            style: {"visibility": "visible !important"}
        },
        21: {
            name: "1 Star review",
            done() { return player.s.points.gte(1) },
            tooltip: "Unlock Stars.",
            style: {"visibility": "visible !important"},
        },
        22: {
            name: "Lab Amateur",
            done() { return player.l.researchPoints.gte(11) },
            tooltip: "Start experimenting with Recipes (11 Research Points).",
            style: {"visibility": "visible !important"},
            
        },
        23: {
            name: "You got a lot beans now",
            done() { return player.points.gte("1e100") },
            tooltip: "Get 1e100 Beans.",
            style: {"visibility": "visible !important"},
        },
        24: {
            name: "2 Star review",
            done() { return player.s.points.gte(2) },
            tooltip: "Have 2 Stars.",
            style: {"visibility": "visible !important"},
        },
        25: {
            name: "VIP's in the building",
            done() { return player.p ? player.p.vipCustomers.gte(1) : false },
            tooltip: "Get 1 VIP Customer.",
            style: {"visibility": "visible !important"},
        },
        26: {
            name: "VIP Party right?",
            done() { return player.b && player.b.points.gte(16) },
            tooltip: "Get 16 Baristas.",
            style: {"visibility": "visible !important"},
        },
        31: {
            name: "3 Star review",
            done() { return player.s.points.gte(3) },
            tooltip: "Have 3 Stars.",
            style: {"visibility": "visible !important"},
        },
        32: {
            name: "Do you have a permit?",
            done() { return player.w.points.gte(1) },
            tooltip: "Get 1 Warehouse Permit.",
            style: {"visibility": "visible !important"},
        },
        33: {
            name: "Lab Intermediate",
            done() { return player.l.researchPoints.gte(500) },
            tooltip: "Have 500 Research Points.",
            style: {"visibility": "visible !important"},
        },
        34: {
            name: "4 Star review",
            done() { return player.s.points.gte(4) },
            tooltip: "Have 4 Stars.",
            style: {"visibility": "visible !important"},
        },
        35: {
            name: "Warehouse is fillin?",
            done() { return player.w.points.gte(20) },
            tooltip: "Get 20 Warehouse Permits.",
            style: {"visibility": "visible !important"},
        },
        36: {
            name: "5 Star review",
            done() { return player.s.points.gte(5) },
            tooltip: "Have 5 Stars.",
            style: {"visibility": "visible !important"},
        },
        41: {
            name: "Lets get some work done",
            done() { return player.hq.points.gte(1) },
            tooltip: "Get 1 Employee.",
            style: {"visibility": "visible !important"},
        },
        42: {
            name: "Together we can do it",
            done() { return player.hq ? player.hq.bestProjects.gte(2) : false },
            tooltip: "Get 2 Projects.",
            style: {"visibility": "visible !important"},
        },
        43: {
            name: "We're family now",
            done() { return player.hq.points.gte(10) },
            tooltip: "Get 10 Employees.",
            style: {"visibility": "visible !important"},
        },
        44: {
            name: "Time for action",
            done() { return hasMilestone('hq', 5) },
            tooltip: "Unlock Developments",
            style: {"visibility": "visible !important"},
        },
        45: {
            name: "Development has started",
            done() { return hasUpgrade('dev', 11) },
            tooltip: `Get upgrade "Development Boost"`,
            style: {"visibility": "visible !important"},
        },
        46: {
            name: "We're Growing",
            done() { return player.dev.points.gte(1000) },
            tooltip: "Have 1000 DP",
            style: {"visibility": "visible !important"},
        },
        51: {
            name: "Big Data",
            done() { return player.dev.data.gte(1e6) },
            tooltip: "Have 1,000,000 Data.",
            style: {"visibility": "visible !important"},
        },
        52: {
            name: "Corporate Family",
            done() { return player.hq.points.gte(25) },
            tooltip: "Get 25 Employees.",
            style: {"visibility": "visible !important"},
        },
        53: {
            name: "Head in the Clouds",
            done() { return hasUpgrade('dev', 25) },
            tooltip: `Get upgrade "Cloud Computing"`,
            style: {"visibility": "visible !important"},
        },
        54: {
            name: "Smart Brewing",
            done() { return hasUpgrade('dev', 26) },
            tooltip: `Get upgrade "Machine Learning"`,
            style: {"visibility": "visible !important"},
        },
        55: {
            name: "Pipeline Dreams",
            done() { return hasUpgrade('hq', 36) },
            tooltip: `Get upgrade "Coffee Conglomerate"`,
            style: {"visibility": "visible !important"},
        },
        56: {
            name: "6 Star review",
            done() { return player.s.points.gte(6) },
            tooltip: "Have 6 Stars.",
            style: {"visibility": "visible !important"},
        },

        // --- Jelly Bean Trials ---
        61: {
            name: "Sweet Start",
            done() { return player.jb.total.gte(1) },
            tooltip: "Earn your first Jelly Bean.",
            style: {"visibility": "visible !important"},
        },
        62: {
            name: "Hot Stuff",
            done() { return player.jb.heatMaxed },
            tooltip: "Fill the heat bar to max in a trial.",
            style: {"visibility": "visible !important"},
        },
        63: {
            name: "Hyped Up",
            done() { return inTrial() && player.jb.hypeTime > 0 },
            tooltip: "Get Hype in a trial.",
            style: {"visibility": "visible !important"},
        },
        64: {
            name: "Perfect Service",
            done() { return player.jb.streak >= 15 },
            tooltip: "Serve 15 orders in a row.",
            style: {"visibility": "visible !important"},
        },
        65: {
            name: "Flavor Collector",
            done() {
                let normal = Object.keys(FLAVORS).filter(id => !FLAVORS[id].unlocked || id === "vanilla");
                return normal.every(id => player.jb.flavors[id].gt(0));
            },
            tooltip: "Find 11 normal Flavors.",
            style: {"visibility": "visible !important"},
        },
        66: {
            name: "Bag of Beans",
            done() { return player.jb.total.gte(100) },
            tooltip: "Earn 100 Jelly Beans in total.",
            style: {"visibility": "visible !important"},
        },
        71: {
            name: "Full Row",
            done() { return [11, 12, 13, 14, 15, 16].every(id => hasUpgrade('jb', id)) },
            tooltip: "Buy the first 6 Jelly Bean upgrades.",
            style: {"visibility": "visible !important"},
        },
        72: {
            name: "Marathon",
            done() { return player.jb.finishedTrial },
            tooltip: "Let a trial of at least 1:45 run all the way to the end.",
            style: {"visibility": "visible !important"},
        },
        73: {
            name: "Sticky Situation",
            done() { return Object.keys(FLAVORS).some(id => FLAVORS[id].rare && player.jb.flavors[id].gt(0)) },
            tooltip: "Find your first rare Flavor.",
            style: {"visibility": "visible !important"},
        },
        74: {
            name: "Big Haul",
            done() { return player.jb.bestGain.gte(100) },
            tooltip: "Earn 100 Jelly Beans in a single trial.",
            style: {"visibility": "visible !important"},
        },
        75: {
            name: "Sweet Collection",
            done() { return player.jb.total.gte(500) },
            tooltip: "Earn 500 Jelly Beans in total.",
            style: {"visibility": "visible !important"},
        },
        76: {
            name: "Jelly Thousandaire?",
            done() { return player.jb.total.gte(1000) },
            tooltip: "Earn 1,000 Jelly Beans in total.",
            style: {"visibility": "visible !important"},
        },
        81: {
            name: "Starry Eyed",
            done() { return Object.keys(player.jb.perks).length > 0 },
            tooltip: "Pick your first Star Perk.",
            style: {"visibility": "visible !important"},
        },
        82: {
            name: "Lab Assistant",
            done() { return Object.values(player.r.levels).some(lvl => lvl > 0) },
            tooltip: "Finish your first Research.",
            style: {"visibility": "visible !important"},
        },
        83: {
            name: "Sticky Fingers",
            done() { return player.jb.flavors.honey.gt(0) },
            tooltip: "Find a Honey Flavor.",
            style: {"visibility": "visible !important"},
        },
        84: {
            name: "Ten Ten Thousand Beans",
            done() { return player.jb.total.gte(1e5) },
            tooltip: "Earn 100,000 Jelly Beans in total.",
            style: {"visibility": "visible !important"},
        },
        85: {
            name: "Star Collector",
            done() { return inTrial() && player.s.points.gte(3) },
            tooltip: "Reach Star 3 in a trial.",
            style: {"visibility": "visible !important"},
        },
        86: {
            name: "Forged in Sugar",
            done() { return player.jb.forgeTotal > 0 },
            tooltip: "Do a Flavor Forge reset.",
            style: {"visibility": "visible !important"},
        },
        91: {
            name: "Golden Hour",
            done() { return Object.values(player.jb.golden).some(g => g) },
            tooltip: "Turn a Flavor Golden.",
            style: {"visibility": "visible !important"},
        },
        92: {
            name: "Crystal Clear",
            done() { return CRYSTAL_NODES.some(id => getBuyableAmount('jb', id).gte(layers.jb.buyables[id].purchaseLimit)) },
            tooltip: "Max a Sugar Crystal upgrade.",
            style: {"visibility": "visible !important"},
        },
        93: {
            name: "Cinnamon Roll",
            done() { return player.jb.flavors.cinnamon.gt(0) },
            tooltip: "Find a Cinnamon Flavor.",
            style: {"visibility": "visible !important"},
        },
        94: {
            name: "Gold Rush",
            done() { return getGoldenCount() >= 3 },
            tooltip: "Have 3 Golden Flavors.",
            style: {"visibility": "visible !important"},
        },
        95: {
            name: "Fourth Star Shine",
            done() { return inTrial() && player.s.points.gte(4) },
            tooltip: "Reach Star 4 in a trial.",
            style: {"visibility": "visible !important"},
        },
        96: {
            name: "The Grind Is On",
            done() { return inTrial() && player.s.points.gte(5) },
            tooltip: "Reach Star 5 in a trial.",
            style: {"visibility": "visible !important"},
        },
        101: {
            name: "Gear Up",
            done() { return player.g.unlocked },
            tooltip: "Unlock Gears.",
            style: {"visibility": "visible !important"},
        },
        102: {
            name: "Live Wire",
            done() { return player.g.electricity.gte(1e6) },
            tooltip: "Reach 1,000,000 Electricity.",
            style: {"visibility": "visible !important"},
        },
        103: {
            name: "Shifting Gears",
            done() { return player.g.shifts >= 1 },
            tooltip: "Do your first Gearshift.",
            style: {"visibility": "visible !important"},
        },
        104: {
            name: "Full Set",
            done() { return player.g.gears >= MAX_GEARS },
            tooltip: "Have all 10 gears.",
            style: {"visibility": "visible !important"},
        },
        105: {
            name: "Power Plant",
            done() { return player.g.electricity.gte(1e20) },
            tooltip: "Reach 1e20 Electricity.",
            style: {"visibility": "visible !important"},
        },
        106: {
            name: "Fizzy Lifting",
            done() { return player.jb.flavors.cola.gt(0) },
            tooltip: "Find a Cola Flavor.",
            style: {"visibility": "visible !important"},
        },
        111: {
            name: "Bookworm",
            done() { return Object.keys(RESEARCHES).filter(id => !RESEARCHES[id].repeatable && researchDone(id)).length >= 25 },
            tooltip: "Finish 25 one-time researches.",
            style: {"visibility": "visible !important"},
        },
        112: {
            name: "Overdrive",
            done() { return player.g.shifts >= 10 },
            tooltip: "Reach 10 Gearshifts.",
            style: {"visibility": "visible !important"},
        },
        113: {
            name: "Crystal Tower",
            done() { return crystalOwned(81) },
            tooltip: "Buy Golden Touch.",
            style: {"visibility": "visible !important"},
        },
        114: {
            name: "Pop Goes the Bean",
            done() { return player.jb.flavors.popRocks.gt(0) },
            tooltip: "Find a Pop Rocks Flavor.",
            style: {"visibility": "visible !important"},
        },
        115: {
            name: "Midas Touch",
            done() { return getGoldenCount() >= 17 },
            tooltip: "Have 17 Golden Flavors.",
            style: {"visibility": "visible !important"},
        },
        116: {
            name: "Six Stars, Again",
            done() { return inTrial() && player.s.points.gte(6) },
            tooltip: "Reach Star 6 in a trial.",
            style: {"visibility": "visible !important"},
        },
        // --- Shards, the last row of Chapter 1 ---
        121: {
            name: "Shiny Splinter",
            done() { return player.sh.fragments.length >= 1 },
            tooltip: "Find your first Fragment.",
            style: {"visibility": "visible !important"},
        },
        122: {
            name: "Top Gear",
            done() { return player.g.shifts >= 28 },
            tooltip: "Reach 28 Gearshifts.",
            style: {"visibility": "visible !important"},
        },
        123: {
            name: "One Piece",
            done() { return shardsDone() >= 1 },
            tooltip: "Complete 1 shard.",
            style: {"visibility": "visible !important"},
        },
        124: {
            name: "Halfway Home",
            done() { return shardsDone() >= 3 },
            tooltip: "Complete 3 shards.",
            style: {"visibility": "visible !important"},
        },
        125: {
            name: "Fragment Hoarder",
            done() { return player.sh.fragments.length >= 15 },
            tooltip: "Find 15 Fragments.",
            style: {"visibility": "visible !important"},
        },
        126: {
            name: "Through the Portal",
            done() { return player.sh.enteredPortal === true },
            tooltip: "Enter the portal.",
            style: {"visibility": "visible !important"},
        },

        },
    }


   
);
