let shelfInfoOpen = false;
const BoughtStyleWarehouse = {
    "background-color": "#1ABC9C", 
    "color": "#000000",
    "box-shadow": "0 0 15px #1ABC9C, inset 0 0 10px rgba(253, 255, 255, 0.61)"
};
function getUpgradeStyleWarehouse(upgrade) {
    return hasUpgrade(upgrade.layer, upgrade.id) ? BoughtStyleWarehouse : {};
}
addLayer("w", { 
    name: "Warehouse",
    symbol: "W",
    image() { return nodeImage("w") },
    row: 2, 
    position: 1,
    
    startData() { return {
        unlocked: false,
        points: new Decimal(0),
    }},

    color: "#1ABC9C",
    resource: "Warehouse Permits",
    type: "static", 
    requires: new Decimal("1e475"),
    exponent() {
        let baseExponent = new Decimal(2.72); 

        if (hasUpgrade('w', 15)) {
            baseExponent = baseExponent.div(upgradeEffect('w', 15));
        }
        return baseExponent;
    },
    baseResource: "Beans",
    baseAmount() { return player.points },
    resetsNothing() {
        return hasMilestone('s', 3) || hasMassUpg(11);
    },

    layerShown() { 
        return player.s.points.gte(3) || player.w.unlocked; 
    },

    autoPrestige() {
        return (hasMilestone('hq', 3) && !inTrial()) || hasMassUpg(11) || (inTrial() && researchDone("autoPermits"));
    },
    hotkeys: [
        {key: "w", description: "W: Reset for Warehouse Permits", onPress(){if (canReset(this.layer)) doReset(this.layer)}},
    ],
    canBuyMax: true,

    tabFormat: [
        "main-display",
        "prestige-button",
        "blank",
        "hr",
        "blank",
        ["display-text", "<h3>Warehouse Logistical Upgrades</h3>"],
        "blank",
        "upgrades",
        function() {
            if (!inTrial()) return "";
            let buttons = Object.keys(FLAVORS).map((id, i) => ["clickable", 101 + i]);
            let rows = [];
            for (let i = 0; i < buttons.length; i += 5) rows.push(["row", buttons.slice(i, i + 5)]);
            return ["column", [
                "blank",
                "hr",
                "blank",
                ["display-text", "<h3 style='display: inline;'>Shelf Space</h3>" + infoButton("shelfInfoOpen", "margin-left: 8px;") +
                    (shelfInfoOpen ? "<br><span class='info-text'>A shelf every 10 Permits, up to 3.<br>Rare Flavors on a shelf get x1.25.</span>" : "")],
                ["display-text", "Shelves used: " + player.jb.shelf.length + " / " + getShelfSlots()],
                "blank",
            ].concat(rows)];
        },
    ],
    // the Shelf Space buttons (clickables) are added in jellybean.js, after the Flavor list exists

    upgrades: {
        rows: 3,
        cols: 5,
        
        11: {
            title: "Lab Logistics",
            description: "Beans are boosted by total RP (Research Points) extracted.",
            cost: new Decimal(3),
            effect() {
                // every RP ever extracted, so using RP in the mixer doesn't lower the boost
                let totalRP = getBuyableAmount('l', 11).add(getBuyableAmount('l', 12));
                return new Decimal(1.06).pow(totalRP);
            },
            effectDisplay() { return format(this.effect()) + "x" },
            style() { return getUpgradeStyleWarehouse(this) }
        },
        12: {
            title: "Moree Coffee Cups",
            description: "Each Warehouse Upgrade you own adds +6/s to Coffee Cups",
            cost: new Decimal(5),
            unlocked() { return hasUpgrade('w', 11) },
            effect() {
                let upgCount = player.w.upgrades ? player.w.upgrades.length : 0;
                
                if (hasUpgrade('w', 12)) return new Decimal(upgCount).times(6);
                return new Decimal(0);
            },
            effectDisplay() { return "+" + formatWhole(this.effect()) + "/s" },
            style() { return getUpgradeStyleWarehouse(this) }
        },
        13: {
            title: "Quantum Pumping",
            description: "RP boosts Milk.",
            cost: new Decimal(6),
            effect() {
                let labPoints = player.l.researchPoints || new Decimal(0);
                

                return new Decimal(1.07).pow(labPoints);
            },
            effectDisplay() { return format(this.effect()) + "x" },
            unlocked() { return hasUpgrade('w', 12) },
            style() { return getUpgradeStyleWarehouse(this) }
        },
        14: {
            title: "Boxes -> Lab",
            description: "Permits divide Lab Upgrade costs.",
            cost: new Decimal(8), 
            effect() {
                let permits = player.w.points;
                let permitsLog = permits.add(1).log10();

                let baseEffect = new Decimal(2.8).pow(permitsLog);
                
                if (hasUpgrade('w', 23)) {
                    baseEffect = baseEffect.times(upgradeEffect('w', 23));
                }
                
                return baseEffect;
            },
             effectDisplay() { return " /" + format(this.effect()) },
            unlocked() { return hasUpgrade('w', 13) },
            style() { return getUpgradeStyleWarehouse(this) }
        },
         15: {
            title: "Optimization",
            description: "RP divides Permit exponent.",
            cost: new Decimal(10), 
            
            effect() {
                let labPoints = player.l.researchPoints || new Decimal(0);
                let rawLog = labPoints.add(1).log10();
                
                return new Decimal(1).add(rawLog.times(0.01));
            },
            effectDisplay() { return " /" + format(this.effect(), 3) },
            unlocked() { return hasUpgrade('w', 14) },
            style() { return getUpgradeStyleWarehouse(this) }
        },
        21: {
            title: "Chemical Prestige",
            description: "RP boosts VIP Customers.",
            cost: new Decimal(12),
            unlocked() { return hasMilestone('s', 3) },
             effect() {
                let labPoints = player.l.researchPoints ? new Decimal(player.l.researchPoints) : new Decimal(0);
                let rpLog = labPoints.add(1).log10();
                
                return new Decimal(3.50).pow(rpLog);
            },
            effectDisplay() { return format(this.effect(), 2) + "x" },
            style() { return getUpgradeStyleWarehouse(this) }
        },
        22: {
            title: "Coffee Belts Rollin'",
            description: "Just x3/s Coffee Cups ",
            cost: new Decimal(14),
            unlocked() { return hasUpgrade('w', 21) },
            effect() {
                return new Decimal(3);
            },
            style() { return getUpgradeStyleWarehouse(this) }
        },
        23: {
            title: "Synergistic Overhaul",
            description: "Boosts Upgrade 14's power based on Permits.",
            cost: new Decimal(15),
            unlocked() { return hasUpgrade('w', 22) },
             effect() {
                return player.w.points.add(1).pow(1.01);
            },
            effectDisplay() { return format(this.effect(), 2) + "x" },
            style() { return getUpgradeStyleWarehouse(this) }
        },
        24: {
            title: "Mass Logistics",
            description: "Multiply Milk & Customers by 1e20x.",
            cost: new Decimal(19),
            unlocked() { return hasUpgrade('w', 23) }, 
            effect() {
                return new Decimal("1e20");
            },
            effectDisplay() { return format(this.effect(),0) + "x" },
            style() { return getUpgradeStyleWarehouse(this) }
        },
        25: {
            title: "Industrial Cups",
            description: "Coffee Cups go to the next level.",
            cost: new Decimal(20),
            unlocked() { return hasUpgrade('w', 24) },
            effect() {
                let permits = player.w.points || new Decimal(0);
                
                return new Decimal(1.50).pow(permits);
            },
            effectDisplay() { return format(this.effect(), 2) + "x" },
            style() { return getUpgradeStyleWarehouse(this) }
        },
        31: {
            title: "Overclocked Logistics",
            description: "Drain is multiplied based on Warehouse Permits.",
            cost: new Decimal(26),
            effect() {
                return new Decimal(1).add(player.w.points.times(0.135));
            },
            effectDisplay() { 
                return format(upgradeEffect(this.layer, this.id)) + "x"
            },
            unlocked() {
                return hasMilestone('hq', 6);
            },
            style() { return getUpgradeStyleWarehouse(this) } 
        },
        32: {
            title: "Development Scaling",
            description: "Development Points are boosted based on Warehouse Permits.",
            cost: new Decimal(27),
            effect() {
                return new Decimal(1).add(player.w.points.times(0.1));
            },
            effectDisplay() { 
                return format(this.effect()) + "x"
            },
            unlocked() {
                return hasUpgrade('w', 31);  
            },
            style() { return getUpgradeStyleWarehouse(this) } 
        },
        33: {
            title: "Development Scaling 2.0",
            description: "Development Points are slightly boosted based on Data.",
            cost: new Decimal(30),
            effect() {
                // was sqrt (^0.5), the 39 Projects milestone makes it ^0.85
                let exponent = hasMilestone('hq', 11) ? 0.85 : 0.5;
                return new Decimal(1).add(player.dev.data.add(1).pow(exponent).log10());
            },
            effectDisplay() { 
                return format(this.effect()) + "x"
            },
            unlocked() {
                return hasUpgrade('w', 32);  
            },
            style() { return getUpgradeStyleWarehouse(this) } 
        },
        34: {
            title: "Data is heavy",
            description: "Drain is boosted based on Data.",
            cost: new Decimal(31),
            effect() {
                // .max(1) so having 0 Data doesn't give log2(0) = -Infinity
                return new Decimal(1).add(player.dev.data.pow(1.05).div(1.3).sqrt().max(1).log2());
            },
            effectDisplay() { 
                return format(this.effect()) + "x"
            },
            unlocked() {
                return hasUpgrade('w', 33);  
            },
            style() { return getUpgradeStyleWarehouse(this) } 
        },
        35: {
            title: "Development Scaling 3.0",
            description: "Development Points are quite boosted based on Data.",
            cost: new Decimal(32),
            effect() {
                // .max(1) so having 0 Baristas doesn't divide by zero
                let Division = player.b.points.max(1).pow(1.85);
                return new Decimal(1).add(player.dev.data.div(Division));
            },
            effectDisplay() { 
                return format(this.effect()) + "x"
            },
            unlocked() {
                return hasUpgrade('w', 34);  
            },
            style() { return getUpgradeStyleWarehouse(this) } 
        },
        
    },

     

    branches: ["s"]
});

// Permit Office research: in trials, Warehouse upgrades only require Permits instead of spending them
function permitsNotSpent() {
    return inTrial() && researchDone("autoPermits");
}
for (let id in layers.w.upgrades) {
    let upg = layers.w.upgrades[id];
    if (typeof upg !== "object") continue;
    upg.canAfford = function() { return player.w.points.gte(tmp.w.upgrades[id].cost) };
    upg.pay = function() { if (!permitsNotSpent()) player.w.points = player.w.points.sub(tmp.w.upgrades[id].cost) };
    upg.costText = function() { return permitsNotSpent() ? "Require" : "Cost" };
}
