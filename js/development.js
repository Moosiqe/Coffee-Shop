const BoughtStyleDev = { 
    "background-color": "#3498DB", 
    "color": "#000000",
    "box-shadow": "0 0 15px #3498DB, inset 0 0 10px rgba(253, 254, 255, 0.77)"
};
function getUpgradeStyleDev(upgrade) {
    return hasUpgrade(upgrade.layer, upgrade.id) ? BoughtStyleDev : {};
}
// The DP that was actually drained last tick (per second), for the Overview display.
// It can be lower than getDrainRate() when you run out of DP.
let devDrainPerSec = new Decimal(0);

function getDrainRate() {
    let drainRate = new Decimal(1);

    if (hasUpgrade('hq', 21) && !inTrial()) drainRate = drainRate.times(upgradeEffect('hq', 21));
    if (hasUpgrade('hq', 24)) drainRate = drainRate.times(upgradeEffect('hq', 24));
    if (hasUpgrade('hq', 31)) drainRate = drainRate.times(3);
    if (hasUpgrade('hq', 34)) drainRate = drainRate.times(upgradeEffect('hq', 34));
    if (hasMilestone('dev', 7)) drainRate = drainRate.times(1.4);
    if (hasMilestone('dev', 8)) drainRate = drainRate.times(1.65);
    if (hasUpgrade('w', 31)) drainRate = drainRate.times(upgradeEffect('w', 31));
    if (hasUpgrade('w', 34)) drainRate = drainRate.times(upgradeEffect('w', 34));
    if (hasUpgrade('dev', 23)) drainRate = drainRate.times(upgradeEffect('dev', 23));

    return drainRate;
}

// Data milestone 4: Data divides the Employee requirement exponent (3.2)
function getEmployeeExponentDivisor() {
    return new Decimal(1).add(player.dev.data.add(1).log10().div(100));
}

function getDataDPBoost() {
    let barista = Decimal.max(1, player.b.points);
    let popularity = Decimal.max(1, player.p.points);
    return new Decimal(1).add(player.dev.data.div(barista).div(popularity));
}

function createResearchClickable(manualCost, reqUpgrade = null) {
    return {
        cost: new Decimal(manualCost),

        display() {
            let stringId = String(this.id);
            let isCurrent = player.dev.activeProject === stringId;
            let targetCost = this.cost;

            let name = layers.dev.upgrades[this.id]?.title || `Module ${this.id}`;

            return `<b>Research: ${name}</b><br><br>` +
                   `Requirement: ${formatWhole(targetCost)} Total DP<br><br>` +
                   (isCurrent ? "⏳ Running..." : "Click to allocate");
        },
        onClick() { 
            let stringId = String(this.id);
            player.dev.activeProject = (player.dev.activeProject === stringId) ? null : stringId; 
        },
        canClick() { 
            return player.dev.activeProject === null || player.dev.activeProject === String(this.id); 
        },
        unlocked() { 
            let stringId = String(this.id);
            let isDone = player.dev.researchProgress[`${stringId}_unlocked`] || hasUpgrade('dev', this.id);
            if (isDone) return false;
            if (reqUpgrade !== null) {
                if (typeof reqUpgrade === "function") return reqUpgrade();
                return hasUpgrade('dev', reqUpgrade);
            }
            return true;
        },
        style: { "--button-color": "#3498DB", "min-height": "100px", "width": "160px" }
    };
}

addLayer("dev", {
    name: "Development",
    symbol: "D",
    image() { return nodeImage("dev") },
    row: 3,
    position: 1,     
    color: "#3498DB", 
    branches: ["s", "hq"],

    startData() { return {
        unlocked: true,
        points: new Decimal(1),
        activeProject: null,         
        researchProgress: {},
        data: new Decimal(0),
        sixthStar: false, 
    }},

    resource: "Development Points",
    type: "none", 

    getDPGen() {
        let gain = new Decimal(1);
        if (player.hq && player.hq.points) gain = gain.add(player.hq.points.times(0.01)); 
        if (player.hq && player.hq.bestProjects && player.hq.bestProjects.gt(0)) {
            gain = gain.times(Decimal.pow(1.01, player.hq.bestProjects));
        }
        if (hasUpgrade('dev', 11)) gain = gain.times(2);
        if (hasUpgrade('hq', 25)) gain = gain.times(3);
        if (hasUpgrade('w', 32)) { gain = gain.times(upgradeEffect('w', 32)); }
        if (hasUpgrade('w', 33)) { gain = gain.times(upgradeEffect('w', 33)); }
        if (hasUpgrade('w', 35)) { gain = gain.times(upgradeEffect('w', 35)); }
        if (hasMilestone('dev', 5)) gain = gain.times(getDataDPBoost());
        if (hasMilestone('hq', 9)) gain = gain.times(5); // 32 Projects milestone
        if (inTrial() && researchDone("devKickstart")) gain = gain.times(3);
        gain = gain.times(getGearDevMult());
        if (inTrial() && hasUpgrade('hq', 21)) gain = gain.times(2);
        return gain;
    },

    getDataGen() {
        let gain = getBuyableAmount('dev', 11);

        gain = gain.times(buyableEffect('dev', 12));
        gain = gain.times(buyableEffect('dev', 13));
        if (hasUpgrade('dev', 24)) gain = gain.times(upgradeEffect('dev', 24));
        if (hasUpgrade('dev', 26)) gain = gain.times(upgradeEffect('dev', 26));
        if (hasUpgrade('hq', 32)) gain = gain.times(upgradeEffect('hq', 32));
        if (hasMilestone('hq', 8)) gain = gain.times(getEmployeeDataBoost());
        gain = gain.times(getGearDevMult());

        return gain;
    },

    update(diff) {
        // Nothing happens here until Developments are unlocked (HQ milestone 5)
        if (!hasMilestone('hq', 5)) return;

        // 25 Gearshifts: auto-buy the Data buyables, without spending DP
        if (hasMilestone('g', 16)) {
            for (let id of [11, 12, 13]) {
                let b = layers.dev.buyables[id];
                if (!b || (b.unlocked && !b.unlocked())) continue;
                for (let i = 0; i < 100 && b.canAfford(); i++) addBuyables('dev', id, 1);
            }
        }

        // Development Points and Data run on real time in trials, only the drain uses trial speed
        let realDiff = inTrial() ? diff / getTrialSpeed() : diff;
        let passiveGain = this.getDPGen().times(realDiff);
        player.dev.data = player.dev.data.add(this.getDataGen().times(realDiff));


        if (inTrial() && !player.dev.activeProject && bulkToggleOn("autoModules")) {
            // the cheapest open Module first
            let best = null;
            for (let id in layers.dev.modules) {
                if (!tmp.dev.clickables[id] || !tmp.dev.clickables[id].unlocked) continue;
                if (best === null || layers.dev.modules[id].getCost().lt(layers.dev.modules[best].getCost())) best = id;
            }
            if (best !== null) player.dev.activeProject = String(best);
        }

        let activeID = player.dev.activeProject;
        devDrainPerSec = new Decimal(0);
        if (activeID) {
            let progress = new Decimal(player.dev.researchProgress[activeID] || 0);
            let target = layers.dev.modules[activeID].getCost();

            // You can't drain more DP than you have (including what you make this tick),
            // or more than the module still needs
            let actualDrain = getDrainRate().times(diff)
                .min(player.dev.points.add(passiveGain))
                .min(target.sub(progress).max(0));

            passiveGain = passiveGain.sub(actualDrain);
            if (diff > 0) devDrainPerSec = actualDrain.div(diff);

            player.dev.researchProgress[activeID] = progress.add(actualDrain);

            if (player.dev.researchProgress[activeID].gte(target)) {
                player.dev.researchProgress[activeID] = new Decimal(0);
                player.dev.researchProgress[activeID + "_unlocked"] = true;
                player.dev.activeProject = null;
            }
        }
        // .max(0): rounding could leave a tiny negative, and Beanization (DP^1.5) turns that into NaN
        player.dev.points = player.dev.points.add(passiveGain).max(0);
    },
    

    layerShown() { return hasMilestone('hq', 5);},
    autoUpgrade() { return hasMilestone('g', 19) }, // 28 Gearshifts
    tooltip() { return format(player.dev.points) + " Development Points" },

    tabFormat: {
        "Overview": {
            buttonStyle: { "border-radius": "12px", "padding": "5px 15px"},
            content: [
                "blank",
                ["display-text", "<h2><span style='color: #3498DB;'>Corporate Development</span></h2>"],
                "blank",
                ["display-text", "<span class='info-text'>Generate Development Points to Research Modules which unlock upgrades.</span>"],
                "blank",
                ["display-text", function() {
                    let Name = player.dev.activeProject ? layers.dev.modules[player.dev.activeProject].name : "None";
                    let Gen = layers.dev.getDPGen();

                    // the DP really drained, which is lower than the Drain rate once your DP runs out
                    // DP gain is real time, the drain uses trial speed, so turn the drain into real seconds
                    let Drain = perSecond(player.dev.activeProject ? devDrainPerSec : new Decimal(0));

                    let netGrowth = Gen.sub(Drain);
                    // (tiny rounding leftovers count as 0, so it doesn't flicker between +0 and -0)
                    let isNegative = netGrowth.lt(Gen.times(-1e-6));
                    let isPositive = netGrowth.gt(Gen.times(1e-6));
                    let netText = (isNegative ? "-" : "+") + format(isNegative ? netGrowth.abs() : netGrowth.max(0), 2);

                    return `<div style="max-width: 700px; margin: 0 auto; text-align: left; border: 2px solid #3498DB; border-radius: 6px; background: rgba(52,152,219,0.05); overflow: hidden;">
                        <div style="padding: 12px; border-bottom: 1px solid rgba(52,152,219,0.3); line-height: 1.6;">
                            <b>Development Points:</b> <span style="color: #3498DB; font-size: 16px; font-weight: bold;">${format(player.dev.points, 2)}</span><br>

                            <span style="color: ${isPositive ? '#3498DB' : '#7F8C8D'}; font-weight: bold;">
                                ${netText} DP/s
                            </span>
                        </div>
                        <div style="padding: 12px; background: rgba(0,0,0,0.2); line-height: 1.8;">
                            <b>Active Module:</b> [ ${Name} ]<br>
                            <b>Drain:</b> <span style="color: #E74C3C;">-${format(Drain, 2)} DP/s</span>
                        </div>
                    </div>`;
                }],
                "blank",
                ["bar", "researchBar"],
                "blank",
                "hr",
                "blank",
                ["display-text", "<h3>Available Development</h3>"],
                "clickables", 
                "blank",
                "upgrades",  
            ]
        },

        "Data Center": {
            unlocked() { return hasMilestone('hq', 7) },
            buttonStyle: { "border-radius": "12px", "padding": "5px 15px" },
            content: [
                "blank",
                ["display-text", "<h2><span style='color: #67c0fc;'>Data Center</span></h2>"],
                "blank",
                ["display-text", "<span class='info-text'>Servers process Data to boost the data base.</span>"],
                "blank",
                ["display-text", function() {
                    let recipeDivisor = getDataRecipeDivisor();

                    return `<div>
                        Collected: <b><span style="color: #67c0fc; font-size: 25px;">${format(player.dev.data, 2)}</span></b> Data<br>
                        <span>(+${format(layers.dev.getDataGen(), 2)}/s)</span><br>
                        Dividing Lab Recipes requirement by: <span style="color: #9B59B6; font-size: 20px;">/${format(recipeDivisor, 2)}</span>
                        ${hasMilestone('dev', 5) ? `<br><span style="display: block; margin-top: 8px; padding-top: 8px;">
                            Multiply Development Points by: <span style="color: #3498DB; font-size: 20px;">${format(getDataDPBoost(), 2)}x</span>
                        </span>` : ''}
                    </div>`;
                }],
                "blank",
                "buyables",
                

            ]
        },
        "Data Milestones": {
           unlocked() { return player.dev.data.gte(1000)},
            buttonStyle: { "border-radius": "12px", "padding": "5px 15px" },
            content: [
                "blank",
                ["display-text", "<h2><span style='color: #67c0fc;'>Data Milestones</span></h2>"],
                "blank",
                ["display-text", "<span class='info-text'>Collect Data to unlock more milestones.</span>"],
                "blank",
                "hr",
                "blank",
                "milestones" 
            ]
        }
    },

    bars: {
        researchBar: {
            direction: RIGHT,
            width: 400,
            height: 30,
            progress() {
                if (!player.dev.activeProject) return 0;
                let activeID = player.dev.activeProject;
                
                let current = new Decimal(player.dev.researchProgress[activeID] || 0);
                let target = layers.dev.modules[activeID].getCost();
                return current.div(target).min(1).toNumber();
            },
            display() {
                if (!player.dev.activeProject) return "No Active Project";
                let activeID = player.dev.activeProject;
                
                let current = new Decimal(player.dev.researchProgress[activeID] || 0);
                let target = layers.dev.modules[activeID].getCost();
                let pct = current.div(target).times(100).max(0).min(100).toNumber();
                return "Progress: " + format(current, 1) + " / " + formatWhole(target) + " DP (" + pct.toFixed(1) + "%)";
            },
            baseStyle: { "background-color": "#2C3E50" }, 
            fillStyle: { "background-color": "#4db3f7" }, 
            borderStyle: { "border": "2px solid #7F8C8D" },
            textStyle: { "color": "#FFFFFF", "font-weight": "bold" },
        },
    },

    modules: {
        rows: 2,
        cols: 6,
        11: { get name() { return layers.dev.upgrades[11]?.title}, getCost() { return layers.dev.clickables[11]?.cost} },
        12: { get name() { return layers.dev.upgrades[12]?.title}, getCost() { return layers.dev.clickables[12]?.cost} },
        13: { get name() { return layers.dev.upgrades[13]?.title}, getCost() { return layers.dev.clickables[13]?.cost} }, 
        14: { get name() { return layers.dev.upgrades[14]?.title}, getCost() { return layers.dev.clickables[14]?.cost} },
        15: { get name() { return layers.dev.upgrades[15]?.title}, getCost() { return layers.dev.clickables[15]?.cost} },
        16: { get name() { return layers.dev.upgrades[16]?.title}, getCost() { return layers.dev.clickables[16]?.cost} },
        21: { get name() { return layers.dev.upgrades[21]?.title}, getCost() { return layers.dev.clickables[21]?.cost} },
        22: { get name() { return layers.dev.upgrades[22]?.title}, getCost() { return layers.dev.clickables[22]?.cost} },
        23: { get name() { return layers.dev.upgrades[23]?.title}, getCost() { return layers.dev.clickables[23]?.cost} },
        24: { get name() { return layers.dev.upgrades[24]?.title}, getCost() { return layers.dev.clickables[24]?.cost} },
        25: { get name() { return layers.dev.upgrades[25]?.title}, getCost() { return layers.dev.clickables[25]?.cost} },
        26: { get name() { return layers.dev.upgrades[26]?.title}, getCost() { return layers.dev.clickables[26]?.cost} },
    },

    clickables: {
        rows: 2,
        cols: 6,
        
        11: createResearchClickable("100"),          
        12: createResearchClickable("250"),           
        13: createResearchClickable("500", 11),
        14: createResearchClickable("1e3", 13),
        15: createResearchClickable("2e3", 13),
        16: createResearchClickable("8e3", 15),
        21: createResearchClickable("2.5e4", () => hasMilestone('dev', 2)),
        22: createResearchClickable("1e5", 21),
        23: createResearchClickable("1e6", 22),
        24: createResearchClickable("7.5e6", 23),
        25: createResearchClickable("2e7", 24),
        26: createResearchClickable("1e8", 25),
    },
    
    upgrades: {
        11: {
            title: "Development Boost",
            description: "2x Development Points.",
            cost: new Decimal(50), 
            unlocked() { 
                return player.dev.researchProgress["11_unlocked"];
            },
            style() { return getUpgradeStyleDev(this) }
        },
        12: {
            title: "Task Module",
            description: "Tasks based on upgrades bought.",
            cost: new Decimal(125),
            effect(){
                let modulesCompleted = player.dev.upgrades.length;
                return new Decimal().add(new Decimal(1.2).pow(modulesCompleted));
            },
            effectDisplay(){
                return format(this.effect()) + "x"
            },
            unlocked() { 
                return player.dev.researchProgress["12_unlocked"];
            },
            style() { return getUpgradeStyleDev(this) }
        },
        13: {
            title: "Project Optimization",
            description: "Tasks based on Employees again.",
            cost: new Decimal(250),
            effect() {
                return new Decimal(1).add(player.hq.points.times(0.25));
            },
            effectDisplay() { 
                return format(this.effect()) + "x"
            },
            unlocked() { 
                return player.dev.researchProgress["13_unlocked"];
            },
            style() { return getUpgradeStyleDev(this) }
        },
        14: {
            title: "Logistical Synergy",
            description: "Tasks based on Warehouse Permits.",
            cost: new Decimal(500),
            effect() {
                if (!player.w || !player.w.points) return new Decimal(1);
                return Decimal.pow(1.03, player.w.points);
            },
            effectDisplay() { 
                return format(this.effect()) + "x"
            },
            unlocked() { 
                return player.dev.researchProgress["14_unlocked"];
            },
            style() { return getUpgradeStyleDev(this) }
        },
        15: {
            title: "Beanization",
            description: "Beans boosted based on Development Points.",
            cost: new Decimal(1000),
            effect() {
                return new Decimal(1).add(player.dev.points.pow(1.5).times(0.15));
            },
            effectDisplay() { 
                return format(this.effect()) + "x"
            },
            unlocked() { 
                return player.dev.researchProgress["15_unlocked"];
            },
            style() { return getUpgradeStyleDev(this) }
        },
        16: {
            title: "Algorithmic Development",
            description: "Tasks boosted based on Development Points.",
            cost: new Decimal(4000),
            effect() {
                return new Decimal(1).add(player.dev.points.add(1).log10());
            },
            effectDisplay() { 
                return format(this.effect()) + "x"
            },
            unlocked() { 
                return player.dev.researchProgress["16_unlocked"];
            },
            style() { return getUpgradeStyleDev(this) }
        },
        21: {
            title: "Data Data Data",
            description: "Tasks boosted based on Data.",
            cost: new Decimal(1.25e4),
            effect() {
                return new Decimal(1).add(player.dev.data.add(1).sqrt().div(1.3));
            },
            effectDisplay() { 
                return format(this.effect()) + "x"
            },
            unlocked() { 
                return player.dev.researchProgress["21_unlocked"];
            },
            style() { return getUpgradeStyleDev(this) }
        },
        22: {
            title: "Bean Bean's Bean",
            description: "Data boosts Beans A LOT.",
            cost: new Decimal(5e4),
            effect() {
                let logData = player.dev.data.max(1).log10();
                let balancedExponent = logData.pow(2).times(1.35); 
                
                return Decimal.pow(10, balancedExponent);
            },
            effectDisplay() { 
                return format(this.effect()) + "x"
            },
            unlocked() { 
                return player.dev.researchProgress["22_unlocked"];
            },
            style() { return getUpgradeStyleDev(this) }
        },
        23: {
            title: "Drain it",
            description: "Drain is boosted based on Development Points.",
            cost: new Decimal(2.5e6),
            effect() {
                return new Decimal(1).add(player.dev.points.add(1).log10());
            },
            effectDisplay() { 
                return format(this.effect()) + "x"
            },
            unlocked() { 
                return player.dev.researchProgress["23_unlocked"];
            },
            style() { return getUpgradeStyleDev(this) }
        },
        24: {
            title: "Frame is coming together",
            description: "Projects are multiplying Data.",
            cost: new Decimal(2e7),
            effect() {
                return new Decimal(1).add(player.hq.projects.times(0.1));
            },
            effectDisplay() { 
                return format(this.effect()) + "x"
            },
            unlocked() {
                return player.dev.researchProgress["24_unlocked"];
            },
            style() { return getUpgradeStyleDev(this) }
        },
        25: {
            title: "Cloud Computing",
            description: "Data adds to your Optimization Rating.",
            cost: new Decimal(1.5e10),
            effect() {
                return player.dev.data.add(1).log10().pow(2);
            },
            effectDisplay() {
                return "+" + format(this.effect()) + " Rating"
            },
            unlocked() {
                return player.dev.researchProgress["25_unlocked"];
            },
            style() { return getUpgradeStyleDev(this) }
        },
        26: {
            title: "Machine Learning",
            description: "Development Points multiply Data.",
            cost: new Decimal(1e12),
            effect() {
                return new Decimal(1).add(player.dev.points.add(1).log10().times(0.5));
            },
            effectDisplay() {
                return format(this.effect()) + "x"
            },
            unlocked() {
                return player.dev.researchProgress["26_unlocked"];
            },
            style() { return getUpgradeStyleDev(this) }
        },
    },
        buyables: {
        rows: 1,
        cols: 3,
        11: {
            title: "Data-Base",
            cost(x) { 
                return new Decimal(1500).times(Decimal.pow(1.5, x)); 
            },
            display() { 
                let amount = getBuyableAmount(this.layer, this.id);
                let currentEffect = new Decimal(amount).times(1);

                return `+1 Data per level.<br><br>` +
                       `Level: <b>${formatWhole(amount)}</b><br>` +
                       `Cost: <b>${format(this.cost())}</b> DP<br><br>` +
                       `Effect: <b>+${format(currentEffect, 2)}</b> base Data/s`;
            },
            canAfford() { 
                return player.dev.points.gte(this.cost()); 
            },
            buy() {
                player.dev.points = player.dev.points.sub(this.cost());
                setBuyableAmount(this.layer, this.id, getBuyableAmount(this.layer, this.id).add(1));
            },
            unlocked() { return true;},
            style() {
                if (this.canAfford()) {
                    return { 
                        "background-color": "#67c0fc", 
                        "color": "#000000", 
                        "box-shadow": "0 0 15px #67c0fc, inset 0 0 10px rgba(253, 254, 255, 0.61)" 
                    };
                }
            },
        },
        12: {
            title: "Basic Server",
            cost(x) { return new Decimal(2500).times(Decimal.pow(1.5, x))},
            display() { 
                let amount = getBuyableAmount(this.layer, this.id);
                return `Multiply Data 1.05x per level.<br><br>` +
                       `Level: <b>${formatWhole(amount)}</b><br>` +
                       `Cost: <b>${format(this.cost())}</b> DP<br><br>` +
                       `Effect: <b>${format(this.effect(), 2)}x</b>`;
            },
            canAfford() { return player.dev.points.gte(this.cost()); },
            buy() {
                player.dev.points = player.dev.points.sub(this.cost());
                setBuyableAmount(this.layer, this.id, getBuyableAmount(this.layer, this.id).add(1));
            },
            effect(x) {
                return Decimal.pow(1.05, x);
            },
            unlocked() { return true; },
            style() {
                if (this.canAfford()) {
                    return { 
                        "background-color": "#67c0fc", 
                        "color": "#000000", 
                        "box-shadow": "0 0 15px #67c0fc, inset 0 0 10px rgba(253, 254, 255, 0.61)" 
                    };
                }
            },
        },
        13: {
            title: "Small Server",
            cost(x) { return new Decimal(5000).times(Decimal.pow(1.5, x))},
            display() { 
                let amount = getBuyableAmount(this.layer, this.id);
                return `Multiply Data 1.07x per level.<br><br>` +
                       `Level: <b>${formatWhole(amount)}</b><br>` +
                       `Cost: <b>${format(this.cost())}</b> DP<br><br>` +
                       `Effect: <b>${format(this.effect(), 2)}x</b>`;
            },
            canAfford() { return player.dev.points.gte(this.cost()); },
            buy() {
                player.dev.points = player.dev.points.sub(this.cost());
                setBuyableAmount(this.layer, this.id, getBuyableAmount(this.layer, this.id).add(1));
            },
            effect(x) {
                return Decimal.pow(1.07, x);
            },
            unlocked() { return hasMilestone('dev', 3); },
            style() {
                if (this.canAfford()) {
                    return { 
                        "background-color": "#67c0fc", 
                        "color": "#000000", 
                        "box-shadow": "0 0 15px #67c0fc, inset 0 0 10px rgba(253, 254, 255, 0.61)" 
                    };
                }
            },
        },
        
        },

        milestones: {
        0: {
            requirementDescription: "1,000 Data Collected",
            effectDescription: "- Unlock new Buyable in Optimization.",
            done() {
                return player.dev.data.gte(1000);
            },
            style() { return getMilestoneStyle(this) },
        },
        1: {
            requirementDescription: "5,000 Data Collected",
            effectDescription: "- Weaken the softcaps of Beans Go Brrr, Loyal Lads and Franchise Phenomenon.",
            done() {
                return player.dev.data.gte(5000);
            },
            style() { return getMilestoneStyle(this) },
        },
        2: {
            requirementDescription: "15,000 Data Collected",
            effectDescription: "- Unlock a new row of Development Modules/Upgrades.",
            done() {
                return player.dev.data.gte(1.5e4);
            },
            unlocked() { return hasMilestone('dev', 1)},
            style() { return getMilestoneStyle(this) },
        },
        3: {
            requirementDescription: "32,000 Data Collected",
            effectDescription: "- Unlock a new Data Server.",
            done() {
                return player.dev.data.gte(3.2e4);
            },
            unlocked() { return hasMilestone('dev', 2)},
            style() { return getMilestoneStyle(this) },
        },
        4: {
            requirementDescription: "50,000 Data Collected",
            effectDescription() {
                return "- Data lowers the Employee requirement exponent.<br>Currently: /" + format(getEmployeeExponentDivisor(), 3);
            },
            done() {
                return player.dev.data.gte(5e4);
            },
            unlocked() { return hasMilestone('dev', 3)},
            style() { return getMilestoneStyle(this) },
        },
        5: {
            requirementDescription: "150,000 Data Collected",
            effectDescription: "- Add a 2nd boost to Data: Development Points x(1 + Data / (Baristas x Popularity))",
            done() {
                return player.dev.data.gte(1.5e5);
            },
            unlocked() { return hasMilestone('dev', 4)},
            style() { return getMilestoneStyle(this) },
        },
        6: {
            requirementDescription: "225,000 Data Collected",
            effectDescription: "- Unlock a new row of Project Upgrades.",
            done() {
                return player.dev.data.gte(2.25e5);
            },
            unlocked() { return hasMilestone('dev', 5)},
            style() { return getMilestoneStyle(this) },
        },
        7: {
            requirementDescription: "300,000 Data Collected",
            effectDescription: "- 1.4x Drain.",
            done() {
                return player.dev.data.gte(3e5);
            },
            unlocked() { return hasMilestone('dev', 6)},
            style() { return getMilestoneStyle(this) },
        },
        8: {
            requirementDescription: "750,000 Data Collected",
            effectDescription: "- 1.65x Drain.",
            done() {
                return player.dev.data.gte(7.5e5);
            },
            unlocked() { return hasMilestone('dev', 7)},
            style() { return getMilestoneStyle(this) },
        },
        9: {
            requirementDescription: "1e11 Data Collected",
            effectDescription: "- Unlock the 6th Star.",
            done() {
                return player.dev.data.gte(1e11);
            },
            unlocked() { return hasMilestone('dev', 8)},
            style() { return getMilestoneStyle(this) },
        },
    },

    }

    
);
