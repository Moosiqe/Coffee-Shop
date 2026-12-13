// Leftover part of a buy when trial speed isn't a whole number
let baristaAutoBuys = 0;

const DRINK_BUTTON_STYLE = { "width": "90px", "height": "40px", "min-height": "40px", "margin": "4px", "font-size": "11px", "--button-color": "#E67E22" };

addLayer("b", {
    name: "Baristas",
    symbol: "B",
    image() { return nodeImage("b") },
    row: 1, 
    position: 1,
    startData() { return {
        unlocked: false,
        points: new Decimal(0), 
    }},
    color: "#E67E22", 
    requires: new Decimal(11), 
    resource: "Baristas",
    baseResource: "Coffee Cups",
    baseAmount() { return player.c.points },
    type: "static",
    base: 1.5, 
    exponent: 0.7,

    gainMult() { return new Decimal(1).div(trialFlavorEffect("blueberry")) },
    gainExp() { return new Decimal(1) },

    canBuyMax() { 
        return hasMilestone('s', 0) || hasMassUpg(11); 
    },
    autoPrestige() {
        return hasMilestone('s', 3) || hasMassUpg(11); 
    },
    resetsNothing() {
        return hasMilestone('s', 3) || hasMassUpg(11);
    },

     update(diff) {
        if (hasMilestone('s', 1)) {
            baristaAutoBuys += getTrialSpeed() * getGameSpeed();
            let times = Math.floor(baristaAutoBuys);
            baristaAutoBuys -= times;
            for (let i = 0; i < times; i++) {
                if (canBuyBuyable('b', 11)) buyBuyable('b', 11);
                if (canBuyBuyable('b', 12)) buyBuyable('b', 12);
                if (canBuyBuyable('b', 13)) buyBuyable('b', 13);
            }
        }
    },
    tabFormat: {
      "Baristas": {
        buttonStyle: { "border-radius": "12px", "padding": "5px 15px" },
        content: [
        "main-display",
        "prestige-button",
        "blank",
        function() {
            if (!inTrial()) return "";
            return ["bar", "energy"];
        },
        "blank",
        ["display-text", function() {
            if (!inTrial()) return "";
            if (autoServing()) return "Customers are served automatically.";
            if (player.jb.order < 0) return "Waiting for a customer...";
            return "A customer wants a <b>" + DRINKS[player.jb.order] + "</b>! (" + Math.ceil(player.jb.orderTime) + "s)";
        }],
        "clickables",
        ["display-text", function() {
            if (!inTrial()) return "";
            return "Streak: " + player.jb.streak + " / " + MAX_STREAK + " (+" + formatWhole(getServeEnergy()) + " energy per order)<br>" +
                   "Streak boost: " + format(getStreakMult(), 2) + "x Beans";
        }],
        "blank",
        "milestones",
        "blank",
        "hr",
        "blank",
        ["display-text", "<h3>Barista Upgrades</h3>"],
        "blank",
        "buyables",
        "blank"
        ],
      },
      "Tips": {
        unlocked() { return player.jb.tipsTotal.gt(0) },
        buttonStyle: { "border-radius": "12px", "padding": "5px 15px" },
        content: [
            "blank",
            ["display-text", function() {
                return "You have <h2 style='color: #77bf5f;'>" + format(player.jb.tips, 1) + "</h2> Tips<br>" +
                    "<span class='info-text'>Every customer you serve tips you, more with a longer streak.</span><br><br>" +
                    "Best Tips: " + format(player.jb.tipsBest, 1) + " (x" + format(getTipsBeanMult(), 2) + " Jelly Beans)";
            }],
            "blank",
            // the Tip upgrades are Jelly Bean buyables, since the Barista layer resets in trials
            ["layer-proxy", ["jb", [["row", [["buyable", 91], ["blank", ["8px", "10px"]], ["buyable", 92], ["blank", ["8px", "10px"]], ["buyable", 93], ["blank", ["8px", "10px"]], ["buyable", 94], ["blank", ["8px", "10px"]], ["buyable", 95]]]]]],
        ],
      },
    },

    bars: {
        energy: {
            direction: RIGHT,
            width: 300,
            height: 25,
            progress() { return player.jb.energy / getMaxEnergy() },
            display() {
                return "Energy: " + formatWhole(player.jb.energy) + " / " + formatWhole(getMaxEnergy()) +
                       " (Beans ^" + format(getBaristaEnergyPower(), 2) + ")";
            },
            fillStyle: { "background-color": "#27ae60" },
            textStyle: { "color": "#FFFFFF" },
        },
    },

    // --- Customer Orders (Jelly Bean Trials only) ---
    clickables: {
        11: {
            display() { return "Macchiato" },
            canClick() { return player.jb.order >= 0 },
            onClick() { serveDrink(0) },
            unlocked() { return inTrial() && !autoServing() },
            style() { return DRINK_BUTTON_STYLE },
        },
        12: {
            display() { return "Flat White" },
            canClick() { return player.jb.order >= 0 },
            onClick() { serveDrink(1) },
            unlocked() { return inTrial() && !autoServing() },
            style() { return DRINK_BUTTON_STYLE },
        },
        13: {
            display() { return "Cappuccino" },
            canClick() { return player.jb.order >= 0 },
            onClick() { serveDrink(2) },
            unlocked() { return inTrial() && !autoServing() },
            style() { return DRINK_BUTTON_STYLE },
        },
    },

    // --- MILESTONES BARISTAS ---
    milestones: {
        0: {
            requirementDescription: "1 Barista",
            done() { 
                return player.b.points.gte(1) 
            },
            effectDescription: "Unlock the Barista Efficiency buyable and a new Coffee Cups upgrade.",
            style() { return getMilestoneStyle(this) },
        },
        1: {
            requirementDescription: "3 Baristas",
            done() { 
                return player.b.points.gte(3)
            },
            effectDescription: "Unlock the Advanced Technique buyable.",
            unlocked() { return hasMilestone('b', 0) },
            style() { return getMilestoneStyle(this) },
        },
        2: {
            requirementDescription: "16 Baristas",
            done() { 
                return player.b.points.gte(16)
            },
            effectDescription: "Unlock the VIP Party? Buyable.",
            unlocked() {return hasMilestone('s', 1)},
            style() { return getMilestoneStyle(this) },
        },
    },

    // --- BUYABLES ---
    buyables: {
        rows: 1, 
        cols: 3, 
        
        11: {
            title: "Barista Efficiency",
            cost(x) { 
                let level = x || getBuyableAmount(this.layer, this.id);
                let baseScaling = new Decimal(1.70).pow(level);
                
                if (level.gte(1000)) {
                    let excess = level.sub(1000);
                    baseScaling = baseScaling.times(new Decimal(1.5).pow(excess.pow(1.5)));
                }
                
                return new Decimal(1).times(baseScaling).floor();
            },
            display() { 
                return "Train your baristas to work faster.\n\n" +
                       "Level: " + formatWhole(player.b.buyables[this.id]) + "\n" +
                       "Cost: " + format(this.cost()) + " Customers\n\n" +
                       "Effect: Multiplies Beans by " + format(buyableEffect(this.layer, this.id)) + "x"
            },
            canAfford() { 
                return player.p.customers.gte(this.cost()) 
            },
            buy() {
               if (!hasMilestone('s', 1)) {
                    player.p.customers = player.p.customers.sub(this.cost());
                }
                setBuyableAmount(this.layer, this.id, getBuyableAmount(this.layer, this.id).add(1))
            },
            effect(x) {
                let baseEffect = new Decimal(1.25).pow(x);
                
                if (hasUpgrade('c', 43)) {
                    baseEffect = baseEffect.times(upgradeEffect('c', 43));
                }

                return baseEffect;
            },
            unlocked() {
                return hasMilestone('b', 0)
            },
            style() {
                if (this.canAfford()) {
                    return { 
                        "background-color": "#E67E22", 
                        "color": "#000000", 
                        "box-shadow": "0 0 15px #E67E22, inset 0 0 10px rgba(255, 254, 253, 0.61)" 
                    };
                }
            },
            
        },
        12: {
            title: "Advanced Technique",
            cost(x) { 
                let level = x || getBuyableAmount(this.layer, this.id);
                let baseScaling = new Decimal(1.6).pow(level);
                
                if (level.gte(1000)) {
                    let excess = level.sub(1000);
                    baseScaling = baseScaling.times(new Decimal(1.5).pow(excess.pow(1.5)));
                }
                
                return new Decimal(1).times(baseScaling).floor();
            },
            display() { 
                return "Train your baristas in styling.\n\n" +
                       "Level: " + formatWhole(player.b.buyables[this.id]) + "\n" +
                       "Cost: " + format(this.cost()) + " Customers\n\n" +
                       "Effect: Multiplies Milk by " + format(buyableEffect(this.layer, this.id)) + "x"
            },
            canAfford() { 
                return player.p.customers.gte(this.cost()) 
            },
            buy() {
                if (!hasMilestone('s', 1)) {
                    player.p.customers = player.p.customers.sub(this.cost());
                }
                setBuyableAmount(this.layer, this.id, getBuyableAmount(this.layer, this.id).add(1))
            },
            effect(x) {
                return new Decimal(1.20).pow(x);
            },
            unlocked() {
                return hasMilestone('b', 1)
            },
            style() {
                if (this.canAfford()) {
                    return { 
                        "background-color": "#E67E22", 
                        "color": "#000000", 
                        "box-shadow": "0 0 15px #E67E22, inset 0 0 10px rgba(255, 254, 253, 0.61)" 
                    };
                }
            },
        },
        13: {
            title: "VIP Party?",
            cost(x) { 
                let level = x || getBuyableAmount(this.layer, this.id);
                let baseScaling = new Decimal(1.75).pow(level);
                
                if (level.gte(1000)) {
                    let excess = level.sub(1000);
                    baseScaling = baseScaling.times(new Decimal(1.5).pow(excess.pow(1.5)));
                }
                
                return new Decimal(1).times(baseScaling).floor();
            },
            display() { 
                return "Senior Staff required for these people..\n\n" +
                       "Level: " + formatWhole(player.b.buyables[this.id]) + "\n" +
                       "Cost: " + format(this.cost()) + " Customers\n\n" +
                       "Effect: Multiplies VIP Customers by " + format(buyableEffect(this.layer, this.id)) + "x"
            },
            effect(x) {
                let level = x || getBuyableAmount(this.layer, this.id);
                let baseBoost = new Decimal(1.05).pow(level);

                if (hasUpgrade('c', 72)) {
                    baseBoost = baseBoost.times(upgradeEffect('c', 72));
                }
                return baseBoost;
            },
            canAfford() { 
                return player.p.customers.gte(this.cost()); 
            },
            buy() {
                player.p.customers = player.p.customers.sub(this.cost());
                setBuyableAmount(this.layer, this.id, getBuyableAmount(this.layer, this.id).add(1));
            },
            unlocked() { 
                return hasMilestone('b', 2); 
            },
            style() {
                if (this.canAfford()) {
                    return { 
                        "background-color": "#E67E22", 
                        "color": "#000000", 
                        "box-shadow": "0 0 15px #E67E22, inset 0 0 10px rgba(255, 254, 253, 0.61)" 
                    };
                }
            },
        },
    

    },
    branches: [
        "c", "p", "s"
    ],
    hotkeys: [
        {key: "b", description: "B: Reset for Baristas", onPress(){if (canReset(this.layer)) doReset(this.layer)}},
    ],
    layerShown() { return true }
})
