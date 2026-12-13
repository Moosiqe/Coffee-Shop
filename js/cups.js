const BoughtStyle = { 
    "background-color": "#6b6155", 
    "color": "#000000",
    "box-shadow": "0 0 15px #aca195, inset 0 0 10px rgba(255, 254, 253, 0.61)"
};
const BoughtStyleMilk = { 
    "background-color": "#d8d4d0", 
    "color": "#000000",
    "box-shadow": "0 0 15px #ffffff, inset 0 0 10px rgba(255, 255, 255, 0.61)"
};
function getUpgradeStyle(upgrade, themeType) {
    if (hasUpgrade(upgrade.layer, upgrade.id)) {

        if (themeType === 'milk') return BoughtStyleMilk;
        return BoughtStyle;
    }
    return {};
}

function showBrewingTab() {
    if (player.subtabs && player.subtabs.c) player.subtabs.c.mainTabs = "Brewing";
}

// Milk and Customers keep growing, but what they boost is harshly softcapped past these
function boostMilk() { return softcap(player.c.milk, new Decimal("1e100000"), new Decimal(0.1)) }
function boostCustomers() { return softcap(player.p.customers, new Decimal("1e50000"), new Decimal(0.1)) }

const C73_SOFTCAP2 = new Decimal("1e6900"); // "No milk = no Coffee?" 2nd softcap

function getMilkGain() {
    let milkGain = player.points.add(1).pow(0.125)

    if (hasUpgrade('c', 25)) milkGain = milkGain.times(upgradeEffect('c', 25))
    milkGain = milkGain.times(buyableEffect('b', 12))
    if (hasUpgrade('c', 44)) milkGain = milkGain.times(upgradeEffect('c', 44))
    if (hasUpgrade('p', 14)) milkGain = milkGain.times(upgradeEffect('p', 14))
    milkGain = milkGain.times(buyableEffect('l', 53))
    if (hasUpgrade('c', 51)) milkGain = milkGain.times(upgradeEffect('c', 51))
    if (hasUpgrade('p', 23)) milkGain = milkGain.times(upgradeEffect('p', 23))
    if (hasUpgrade('w', 13)) milkGain = milkGain.times(upgradeEffect('w', 13))
    if (hasUpgrade('p', 31)) milkGain = milkGain.times(upgradeEffect('p', 31))
    if (hasUpgrade('p', 33)) milkGain = milkGain.times(upgradeEffect('p', 33))
    if (hasUpgrade('c', 73)) milkGain = milkGain.times(upgradeEffect('c', 73))
    if (hasUpgrade('w', 24)) milkGain = milkGain.times(upgradeEffect('w', 24))
    milkGain = milkGain.times(trialFlavorEffect("vanilla"))
    milkGain = milkGain.times(perkEffect("freshMilk"))

    if (hasMilestone('hq', 0) && !inTrial()) milkGain = milkGain.pow(1.1)
    milkGain = milkGain.pow(buyableEffect('hq', 12))

    return milkGain
}
function heatBarText() {
    return "Heat: " + formatWhole(player.jb.heat) + " / " + formatWhole(getMaxHeat()) + " (" + format(getHeatMult(), 2) + (heatBoostsCups() ? "x Coffee Cups)" : "x Beans)");
}

addLayer("c", {
    name: "Coffee Cups", 
    symbol: "C", 
    image() { return nodeImage("c") },
    position: 0,
    startData() { return {
        unlocked: true,
		points: new Decimal(0),
        milk: new Decimal(0), 
        milkTabUnlocked: false,
    }},
    color: "#56514b",
    requires: new Decimal(10), 
    resource: "Coffee Cups", 
    baseResource: "Beans", 
    baseAmount() {return player.points}, 
    type: "static",
    exponent: 1.375,
    gainMult() {
        return new Decimal(1).div(trialFlavorEffect("mocha"));
    },
    
    canBuyMax() { 
        let hasUnlockMilestone = hasMilestone('s', 0) || hasMilestone('p', 0) || hasMassUpg(11);
        return hasUnlockMilestone; 
    },
    autoPrestige() { return hasMassUpg(11) }, // Morning Routine: collects Coffee Cups for you
    passiveGeneration() {
         if (hasMilestone('s', 2)) {
            let basePassive = new Decimal(10);
            
            if (hasUpgrade('w', 12)) {
                basePassive = basePassive.add(upgradeEffect('w', 12));
            }
            if (hasUpgrade('c', 61)) {
                basePassive = basePassive.add(upgradeEffect('c', 61));
            }
            if (hasUpgrade('w', 22)) {
                basePassive = basePassive.times(upgradeEffect('w', 22));
            }
            if (hasUpgrade('c', 63)) {
                basePassive = basePassive.times(upgradeEffect('c', 63));
            }
            if (hasUpgrade('w', 25)) {
                basePassive = basePassive.times(upgradeEffect('w', 25));
            }
            if (hasUpgrade('c', 64)) {
                basePassive = basePassive.times(3);
            }
            // Secret: 5 Stars give x5 passive Coffee Cups (not mentioned in the milestone)
            if (hasMilestone('s', 4)) {
                basePassive = basePassive.times(5);
            }
            if (hasUpgrade('hq', 36)) {
                basePassive = basePassive.times(1e3);
            }
            if (heatBoostsCups()) basePassive = basePassive.times(getHeatMult());
            return basePassive;
        }
        
        return new Decimal(0);
    },
    canReset() {
        if (hasMilestone('s', 2)) return false;

        return player.points.gte(getNextAt("c"));
    },
    resetsNothing() { 
        return hasMilestone('s', 0) || hasMassUpg(11); 
    },
    
    update(diff) {
        // a broken value (NaN) starts over instead of breaking the save
        if (!player.points.eq(player.points) || player.points.mag === Infinity) player.points = new Decimal(10);
        if (!player.c.points.eq(player.c.points)) player.c.points = new Decimal(0);
        // Milk Steamers can be given without being bought (kept upgrades in trials), which skips onPurchase
        if (hasUpgrade('c', 24)) player.c.milkTabUnlocked = true;
        if (player.c.milkTabUnlocked) {
            player.c.milk = player.c.milk.add(getMilkGain().times(diff));
        }

        // Hot Coffee: once Cups are passive there are no resets, so heat comes every 2 seconds instead
        if (hasHotCoffee() && hasMilestone('s', 2)) {
            passiveHeatTimer += diff;
            if (passiveHeatTimer >= PASSIVE_HEAT_TIME) {
                passiveHeatTimer = 0;
                addPassiveHeat();
            }
        } else passiveHeatTimer = 0;

    },

    onPrestige(gain) {
        addCoffeeHeat();
    },

    bars: {
        heat: {
            direction: RIGHT,
            width: 300,
            height: 25,
            progress() { return player.jb.heat / getMaxHeat() },
            display() { return heatBarText() },
            fillStyle: { "background-color": "#e67e22" },
            // long numbers shrink the text so it stays on one line
            textStyle() { return { "color": "#FFFFFF", "white-space": "nowrap", "font-size": Math.min(16, 290 / (0.55 * heatBarText().length)) + "px" } },
        },
    },

    tabFormat: {
        "Brewing": {
            buttonStyle: { "border-radius": "12px", "padding": "5px 15px" },
            content: [
                "main-display",
                function() {
                    if (hasMilestone('s', 2)) return "";
                    return "prestige-button";
                },
                ["display-text", function() {
                    if (!hasMilestone('s', 2)) return "";
                    let cupGain = tmp.c.resetGain.times(tmp.c.passiveGeneration);
                    return "(+" + format(perSecond(cupGain)) + " Coffee Cups/s)";
                }],
                "blank",
                function() {
                    if (!hasHotCoffee()) return "";
                    return ["bar", "heat"];
                },
                "hr",
                "blank",
                ["display-text", "<h3>Coffee Cups Upgrades</h3>"],
                "blank",
                ["upgrades", [1, 2, 3, 6]]
            ]
        },
        "Milk Station": {
            buttonStyle: { "border-radius": "12px", "padding": "5px 15px" },
            unlocked() { return player.c.milkTabUnlocked }, 
            content: [
                "main-display",
                "blank",
                ["display-text", function() {
                    return "You have <h2 style='color: #FDFEFE; text-shadow: 0 0 5px #BDC3C7;'>" + format(player.c.milk) + "</h2> Milk."
                }],
                
                ["display-text", function() {
                    return "(+" + format(perSecond(getMilkGain())) + "/sec)"
                }],
                "blank",
                "hr",
                "blank",
                ["display-text", "<h3>Milk Upgrades</h3>"],
                "blank",
                // after a Popularity or Barista reset, only the owned ones show until Milk Steamers is bought again
                function() {
                    if (hasUpgrade('c', 24)) return ["upgrades", [4, 5, 7]];
                    let rows = [];
                    for (let r of [4, 5, 7]) {
                        let owned = player.c.upgrades.filter(id => Math.floor(id / 10) == r).sort((a, b) => a - b);
                        if (owned.length) rows.push(["row", owned.map(id => ["upgrade", id])]);
                    }
                    if (rows.length == 0) return ["display-text", "<span class='info-text'>Buy Milk Steamers again to see the Milk upgrades.</span>"];
                    return ["column", rows];
                },
            ]
        }
    },
    
    row: 0,
    hotkeys: [
        {key: "c", description: "C: Reset for Coffee Cups", onPress(){if (canReset(this.layer)) doReset(this.layer)}},
    ],
    layerShown(){return true},

    doReset(resettingLayer) {
        if (layers[resettingLayer].row > this.row) showBrewingTab();

        if (resettingLayer == "s" || resettingLayer == "w" || resettingLayer == "hq") {
            layerDataReset(this.layer);
            return;
        }

        // Milk upgrades (rows 4, 5 and 7) are kept, coffee upgrades are lost
        if (layers[resettingLayer].row > this.row) {
            player.c.points = new Decimal(0);
            player.c.upgrades = player.c.upgrades.filter(upg => ['4', '5', '7'].includes(String(upg)[0]));
        }
    },

    upgrades: {
        rows: 7, 
        cols: 5, 
        // --- COFFEE CUPS UPGRADES ---
        11: {
            title: "Larger Cups",
            description: "Increase Beans based on Coffee Cups.",
            cost: new Decimal(1),
            effect() {
                return player[this.layer].points.add(1).pow(0.84)
            },
            effectDisplay() { return format(upgradeEffect(this.layer, this.id))+"x" },
            style() { return getUpgradeStyle(this) }
        },
        12: {
            title: "Normal Cups",
            description: "x2 Beans.",
            cost: new Decimal(2),
            unlocked() { return hasUpgrade('c', 11) },
            style() { return getUpgradeStyle(this) }
        },
        13: {
            title: "CoFFee BeAnS",
            description: "Cups = Beans.",
            cost: new Decimal(3),
            effect() {
                return player[this.layer].points.add(1).pow(1.12)
            },
            unlocked() { return hasUpgrade('c', 12) },
            effectDisplay() { return format(upgradeEffect(this.layer, this.id))+"x" },
            style() { return getUpgradeStyle(this) }
            
        },
        14: {
            title: "Caffeine Rush",
            description: "You need this now.. x4 Beans.",
            cost: new Decimal(5),
            unlocked() { return hasUpgrade('c', 13) },
            style() { return getUpgradeStyle(this) }
        },
        15: {
            title: "Beans Go Brrr",
            description: "Beans multiply Beans.",
            cost: new Decimal(6),
            effect() {
                let baseEffect = player.points.add(1).pow(0.41);
                // 5k Data milestone weakens the softcap a little (this one feeds on Beans, so careful)
                let power = hasMilestone('dev', 1) ? 0.15 : 0.05;
                return softcap(baseEffect, new Decimal("1e400"), new Decimal(power));
            },
            effectDisplay() {
                let currentEffect = this.effect();

                if (currentEffect.gte("1e400")) {
                    return "<span style='color: #cd0b0b; font-weight: bold;'>" + format(currentEffect) + "x (softcapped)</span>";
                }
                return format(currentEffect) + "x"; 
            },
            unlocked() { return hasUpgrade('c', 14) },
            style() { return getUpgradeStyle(this) }
        },
        21: {
            title: "Premium Roast",
            description: "Gain 5x more Beans.",
            cost: new Decimal(11),
            
            unlocked() {
                return hasUpgrade('p', 12)
            },
            style() { return getUpgradeStyle(this) }
        },
        22: {
            title: "Expert Supervision",
            description: "Barista Efficiency level boosts Customers.",
            cost: new Decimal(12), 
            effect() {
                let trainingLevel = getBuyableAmount('b', 11);
                return trainingLevel.times(0.25).add(1);
            },
            effectDisplay() { 
                return format(upgradeEffect(this.layer, this.id)) + "x" 
            },
            unlocked() { 
                return hasMilestone('b', 0); 
            },
            style() { return getUpgradeStyle(this) }
        },
        23: {
            title: "Cup of the Day",
            description: "Coffee Cups multiply Customers.",
            cost: new Decimal(13),
            effect() {
                return player[this.layer].points.times(0.2).add(1);
            },
            effectDisplay() { 
                return format(upgradeEffect(this.layer, this.id)) + "x" 
            },
            
            unlocked() {
                return hasUpgrade('c', 22)
            },
            style() { return getUpgradeStyle(this) }
        },
        24: {
            title: "Milk Steamers",
            description: "Unlocks Milk, it is based on Beans.",
            cost: new Decimal(15), 
            onPurchase() {
                player.c.milkTabUnlocked = true;
            },
            unlocked() { return hasUpgrade('c', 23) },
            style() { return getUpgradeStyle(this) }
        },
        25: {
            title: "Expert Frothing",
            description: "Baristas boost Milk.",
            cost: new Decimal(18),  
            effect() {
                return player.b.points.times(0.5).add(1);
            },
            effectDisplay() { 
                return format(upgradeEffect(this.layer, this.id)) + "x" 
            },
            unlocked() { 
                return hasUpgrade('c', 41) 
            },
            style() { return getUpgradeStyle(this) }
        },
        31: {
            title: "Caffeine Lab Synergy",
            description: "Total Research Points multiply Beans.",
            cost: new Decimal(60),
            unlocked() { return hasMilestone('s', 1) },
            effect() { 
                 let totalRPCreated = getBuyableAmount('l', 11).add(getBuyableAmount('l', 12));
                return new Decimal(1.05).pow(totalRPCreated);
            },
            effectDisplay() { return format(this.effect()) + "x" },
            style() { return getUpgradeStyle(this) }
        },
        32: {
            title: "Crowd Catalysis",
            description: "Customers boost Bean gain.",
            cost: new Decimal(70),
            unlocked() { return hasUpgrade('c', 31) },
            effect() { 
                return boostCustomers().add(1).pow(0.08); 
            },
            effectDisplay() { return format(this.effect()) + "x" },
            style() { return getUpgradeStyle(this) }
        },
        33: {
            title: "BEANZ TAKE OVER",
            description: "Beans multiply Beans.",
            cost: new Decimal(72),
            unlocked() { return hasUpgrade('c', 32) },
            effect() {
                return player.points.add(1).pow(0.045)
            },
            effectDisplay() { return format(upgradeEffect(this.layer, this.id))+"x" },
            style() { return getUpgradeStyle(this) }
        },
        34: {
            title: "Scientific Franchise",
            description: "Customers are multiplied by Classic Macchiato recipe level.",
            cost: new Decimal(80),
            unlocked() { return hasUpgrade('c', 33) },
            effect() {
                let macchLevel = getBuyableAmount('l', 51);
                return macchLevel.times(2).add(1); 
            },
            effectDisplay() { return format(this.effect()) + "x" },
            style() { return getUpgradeStyle(this) }
        },
        35: {
            title: "The Grand Espresso",
            description: "Every upgrade purchased x1.12 boost Espresso Lab Recipes.",
            cost: new Decimal(120),
            unlocked() { return hasUpgrade('c', 34) },
            effect() {
                let totalUpgs = (player.c.upgrades?.length || 0) + 
                                (player.p.upgrades?.length || 0) + 
                                (player.b.upgrades?.length || 0);
                return new Decimal(1.12).pow(totalUpgs);
            },
            effectDisplay() { return format(this.effect()) + "x" },
            style() { return getUpgradeStyle(this) }
        },
        61: {
            title: "ULTIMATE VIP Brewing",
            description: "VIP's boost passive Coffee Cup generation per OoM.",
            cost: new Decimal(4e3), 
            unlocked() { return hasMilestone('s', 3) },
            effect() {
                let vips = player.p.vipCustomers || new Decimal(0);
                let vipOoM = vips.add(1).log10();
                
                if (hasUpgrade('c', 61)) return vipOoM;
                return new Decimal(0);
            },
            effectDisplay() { return "+" + format(this.effect(), 2) + "/s" },
            style() { return getUpgradeStyle(this) }
        },
        62: {
            title: "Caffeinated Brainstorming",
            description: "Coffee Cups divide Lab Upgrade costs.",
            cost: new Decimal(5e4),
            unlocked() { return hasUpgrade('c', 61) },
            effect() {
                let cupsLog = player.c.points.add(1).log10();

                return new Decimal(1.5).pow(cupsLog);
            },
            effectDisplay() { return " /" + format(this.effect()) },
            style() { return getUpgradeStyle(this) }
        },
        63: {
            title: "Self-Refilling Cups",
            description: "Coffee Cups boost itself.",
            cost: new Decimal(2e5),
            unlocked() { return hasUpgrade('c', 62) },
            effect() {
                let cups = player.c.points;
                let cupsLog = cups.add(1).log10();
                
                // at least x1: Employees can drink every Cup (Caffeine), and x0 would stop Cup gain for good
            return cupsLog.pow(1.12).max(1);
            },
            effectDisplay() { return format(this.effect()) + "x" },
            style() { return getUpgradeStyle(this) }
        },
        64: {
            title: "Extra Spicy Beans",
            description: "1e20x Beans & 3x Coffee Cups.",
            cost: new Decimal(3e5),
            unlocked() { return hasUpgrade('c', 63) },
            effect() {
                return new Decimal("1e20");
            },
            effectDisplay() { return format(this.effect()) + "x" },
            style() { return getUpgradeStyle(this) }
        },
        65: {
            title: "MATRIX DIVIDER",
            description: "Divide Lab Upgrade costs one last time...",
            cost: new Decimal(5e10),
            unlocked() { return hasUpgrade('c', 64) },
            effect() {
                let cups = player.c.points;
                let cupsLog2 = cups.add(1).log2();
        
                return new Decimal(1.28).pow(cupsLog2);
            },
            effectDisplay() { return "/" + format(this.effect(), 2) },
            style() { return getUpgradeStyle(this) }
        },
        
        // --- MILK UPGRADES ---
        41: {
            title: "Condensed Creamer",
            description: "Milk multiplies Beans.",
            cost: new Decimal(250),
            effect() {
                let baseEffect = boostMilk().add(1).pow(0.35);
                if (baseEffect.gt("1e100")) {
                    let excess = baseEffect.div("1e100");
                    baseEffect = new Decimal("1e100").times(excess.pow(0.1));
                }
                return baseEffect;
            },
            effectDisplay() { 
                let rawEffect = boostMilk().add(1).pow(0.35);
                
                if (rawEffect.gt("1e100")) {
                    return "<span style='color: #cd0b0b; font-weight: bold;'>" + format(this.effect()) + "x (softcapped)</span>";
                }
                return format(this.effect()) + "x"; 
            },
            currencyDisplayName: "Milk",
            currencyInternalName: "milk",
            currencyLayer: "c",
            currencyLocation() { return player.c },
            unlocked() { return hasUpgrade('c', 24) } ,
            style() { return getUpgradeStyle(this, 'milk') }
        },
        42: {
            title: "Creamy Froth",
            description: "Milk multiplies Customers.",
            cost: new Decimal(2e4),
            effect() {
                return boostMilk().add(1).pow(0.18);
            },
            effectDisplay() { 
                return format(upgradeEffect(this.layer, this.id)) + "x" 
            },
            currencyDisplayName: "Milk",
            currencyInternalName: "milk",
            currencyLayer: "c",
            currencyLocation() { return player.c },
            unlocked() { return hasUpgrade('c', 41) },
            style() { return getUpgradeStyle(this, 'milk') }
        },
        43: {
            title: "Pasteurization",
            description: "Milk multiplies the effectiveness of Barista Efficiency.",
            cost: new Decimal(2.5e5),
            effect() {
                return boostMilk().add(1).pow(0.025);
            },
            effectDisplay() { 
                return format(upgradeEffect(this.layer, this.id)) + "x" 
            },
            currencyDisplayName: "Milk",
            currencyInternalName: "milk",
            currencyLayer: "c",
            currencyLocation() { return player.c },
            unlocked() { return hasUpgrade('c', 42) },
            style() { return getUpgradeStyle(this, 'milk') }
        },
        44: {
            title: "Chilled Tanks",
            description: "Customers multiply Milk.",
            cost: new Decimal(5e6),
            effect() {
                 return boostCustomers().add(1).pow(0.22);
            },
            effectDisplay() { 
                return format(upgradeEffect(this.layer, this.id)) + "x" 
            },
            currencyDisplayName: "Milk",
            currencyInternalName: "milk",
            currencyLayer: "c",
            currencyLocation() { return player.c },
            unlocked() { return hasUpgrade('c', 43) },
            style() { return getUpgradeStyle(this, 'milk') }
        },
        45: {
            title: "You may order now!",
            description: "Milk multiplies Customers.",
            cost: new Decimal(2e9),
            effect() {
                return boostMilk().add(1).pow(0.2);
            },
            effectDisplay() { 
                return format(upgradeEffect(this.layer, this.id)) + "x" 
            },
            currencyDisplayName: "Milk",
            currencyInternalName: "milk",
            currencyLayer: "c",
            currencyLocation() { return player.c },
            unlocked() { return hasUpgrade('c', 44) },
            style() { return getUpgradeStyle(this, 'milk') }
        },
        
        51: {
            title: "Milk Chemistry",
            description: "Milk is boosted by Baristas.",
            cost: new Decimal(1e24),
            effect() {
                return player.b.points.pow(1.75).add(1.25);
            },
            effectDisplay() { return format(this.effect()) + "x" },
            currencyDisplayName: "Milk",
            currencyInternalName: "milk",
            currencyLayer: "c",
            currencyLocation() { return player.c },
            unlocked() { return hasMilestone('s', 1) },
            style() { return getUpgradeStyle(this, 'milk') }
        },
        52: {
            title: "Premium Marketing",
            description: "Milk boosts VIP Customers.",
            cost: new Decimal("1e32"), 
            
            effect() {
                let baseMilkGen = boostMilk().add(1).pow(0.09);
                return baseMilkGen.add(1).log10().times(0.5).add(1);
            },
            effectDisplay() { return format(this.effect()) + "x" },
            currencyDisplayName: "Milk",
            currencyInternalName: "milk",
            currencyLayer: "c",
            currencyLocation() { return player.c },
            unlocked() { return hasMilestone('p', 1) },
            style() { return getUpgradeStyle(this, 'milk') }
        },
        53: {
            title: "Elites like Milk",
            description: "Milk boosts VIP Customers again.",
            cost: new Decimal("1e36"), 
            
            effect() {
                let baseMilkGen = boostMilk().add(1).pow(0.64);
                return baseMilkGen.add(1).log10().times(0.55).add(1);
            },
            effectDisplay() { return format(this.effect()) + "x" },
            currencyDisplayName: "Milk",
            currencyInternalName: "milk",
            currencyLayer: "c",
            currencyLocation() { return player.c },
            unlocked() { return hasUpgrade('c', 52) },
            style() { return getUpgradeStyle(this, 'milk') }
        },
        54: {
            title: "What makes Beans + Milk?",
            description: "Milk multiplies Beans.",
            cost: new Decimal("1e38"),
            effect() {
                return boostMilk().add(1.25).pow(0.055);
            },
            effectDisplay() { 
                return format(upgradeEffect(this.layer, this.id)) + "x" 
            },
            currencyDisplayName: "Milk",
            currencyInternalName: "milk",
            currencyLayer: "c",
            currencyLocation() { return player.c },
            unlocked() { return hasUpgrade('c', 53) },
            style() { return getUpgradeStyle(this, 'milk') }
        },
        55: {
            title: "The Grand Macchiato",
            description: "Milk floods the Espresso Lab Recipes.",
            cost: new Decimal("1e70"), 
            unlocked() { 
                return hasUpgrade('c', 54);
            },
            effect() {
                let milkExponentSteps = boostMilk().add(1).log10();
                let baseEffect = new Decimal(1.055).pow(milkExponentSteps);
                
                if (hasUpgrade('c', 74)) {
                    baseEffect = baseEffect.times(upgradeEffect('c', 74));
                }
                return baseEffect;
            },
            currencyDisplayName: "Milk",
            currencyInternalName: "milk",
            currencyLayer: "c",
            currencyLocation() { return player.c },
            effectDisplay() { 
                return format(this.effect()) + "x" 
            },
            style() { return getUpgradeStyle(this, 'milk') }
        },
        71: {
            title: "Premium Blending",
            description: "Milk boosts VIP Customers.",
            cost: new Decimal("1e247"), 
            
            effect() {
                let baseMilkGen = boostMilk().add(1).pow(0.45);
                return baseMilkGen.add(1).log10().times(0.5).add(1);
            },
            effectDisplay() { return format(this.effect()) + "x" },
            currencyDisplayName: "Milk",
            currencyInternalName: "milk",
            currencyLayer: "c",
            currencyLocation() { return player.c },
            unlocked() { return hasMilestone('s', 3) },
            style() { return getUpgradeStyle(this, 'milk') }
        },
        72: {
            title: "Automation Tuning",
            description: "Milk boosts a VIP Party?",
            cost: new Decimal("1e376"),
            currencyDisplayName: "Milk",
            currencyInternalName: "milk",
            currencyLayer: "c",
            unlocked() { return hasUpgrade('c', 71) }, 
            effect() {
                let milk = boostMilk();
                let milkLog = milk.add(1).log10();

                return new Decimal(1.05).pow(milkLog);
            },
            effectDisplay() { return format(this.effect()) + "x" },
            style() { return getUpgradeStyle(this, 'milk') }
        },
        73: {
            title: "No milk = no Coffee?",
            description: "Coffee Cups boost Milk",
            cost: new Decimal("1e378"),
            currencyDisplayName: "Milk",
            currencyInternalName: "milk",
            currencyLayer: "c",
            unlocked() { return hasUpgrade('c', 72) },
            effect() {
                let cups = player.c.points;
                let baseEffect = new Decimal(1.25).pow(cups.add(1).pow(0.27));

                // heavy softcap, it grows really fast with Coffee Cups
                let effect = softcap(baseEffect, new Decimal("1e200"), new Decimal(0.05));
                // very harsh softcap on the exponent, so boosting Coffee Cups can't make Milk explode
                if (effect.gte(C73_SOFTCAP2)) effect = Decimal.pow(10, effect.log10().div(C73_SOFTCAP2.log10()).pow(0.1).times(C73_SOFTCAP2.log10()));
                return effect;
            },
            effectDisplay() {
                let currentEffect = this.effect();

                if (currentEffect.gte(C73_SOFTCAP2)) {
                    return "<span style='color: #e67e22; font-weight: bold;'>" + format(currentEffect) + "x (softcapped^2)</span>";
                }
                if (currentEffect.gte("1e200")) {
                    return "<span style='color: #cd0b0b; font-weight: bold;'>" + format(currentEffect) + "x (softcapped)</span>";
                }
                return format(currentEffect, 2) + "x";
            },
            style() { return getUpgradeStyle(this, 'milk') }
        },
        74: {
            title: "Lab Infusion",
            description: "Improve The Grand Macchiato.",
            cost: new Decimal("1e623"), 
            currencyDisplayName: "Milk",
            currencyInternalName: "milk",
            currencyLayer: "c",
            unlocked() { return hasUpgrade('c', 73) },
            effect() {
                let milk = boostMilk();
                
                return new Decimal(1.05).pow(milk.add(1).log10().div(1.5));
            },
            effectDisplay() { return format(this.effect(), 2) + "x" },
            style() { return getUpgradeStyle(this, 'milk') }
        },
        75: {
            title: "ULTIMATE DIVIDER",
            description: "Divide Lab Upgrade costs again...",
            cost: new Decimal("1e725"),
            currencyDisplayName: "Milk",
            currencyInternalName: "milk",
            currencyLayer: "c",
            unlocked() { return hasUpgrade('c', 74) },
            effect() {
                let milk = boostMilk();
                let milkLog10 = milk.add(1).log10().log10();

                return new Decimal(10.3).pow(milkLog10);
            },
            effectDisplay() { return "/" + format(this.effect(), 2) },
            style() { return getUpgradeStyle(this, 'milk') }
        },
        
        
    },

})

// Coffee Cups upgrades (paid in Cups, not Milk) cost nothing once Cups are passive (Star milestone 3)
for (let id in layers.c.upgrades) {
    let upg = layers.c.upgrades[id];
    if (isNaN(id) || upg.currencyInternalName || upg.pay || upg.canAfford) continue;
    upg.canAfford = function() { return player.c.points.gte(tmp.c.upgrades[id].cost) };
    upg.pay = function() {
        if (!hasMilestone('s', 2)) player.c.points = player.c.points.sub(tmp.c.upgrades[id].cost);
    };
}

// Owned Milk upgrades (rows 4, 5, 7) always stay visible, even when the upgrade before them was reset
for (let id in layers.c.upgrades) {
    let upg = layers.c.upgrades[id];
    if (isNaN(id) || ![4, 5, 7].includes(Math.floor(id / 10)) || typeof upg.unlocked !== "function") continue;
    let oldUnlocked = upg.unlocked;
    upg.unlocked = function() { return hasUpgrade('c', id) || oldUnlocked.call(this) };
}
        
    
