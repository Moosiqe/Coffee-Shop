addLayer("s", { 
    name: "Restaurant Stars",
    symbol: "S",
    row: 2, 
    position: 0,
    startData() { return {
        unlocked: false,
        points: new Decimal(0),
        starsUnlocked: false,
    }},
    color: "#F1C40F",
    resource: "Stars",
    baseResource: "Beans",
    baseAmount() { return player.points }, 
    type: "custom",

    requires() {
        return this.cost(player.s.points);
    },
    cost(x) {
        let currentStars = new Decimal(x);

        // Each Star costs about what you have when the previous Star's content is done
        if (currentStars.eq(0)) return new Decimal("1e36");
        if (currentStars.eq(1)) return new Decimal("1e62");
        if (currentStars.eq(2)) return new Decimal("1e333");
        if (currentStars.eq(3)) return new Decimal("1e625");
        if (currentStars.eq(4)) return new Decimal("1e1600");
        if (currentStars.eq(5) && hasMilestone('dev', 9)) return new Decimal("1e5036");

        // the next Star isn't available (yet)
        return new Decimal(Infinity);
    },
    getResetGain() {
        return this.canReset() ? new Decimal(1) : new Decimal(0);
    },
    getNextAt() {
        return this.cost(player.s.points);
    },
    canReset() {
        return player.points.gte(this.cost(player.s.points));
    },
    prestigeButtonText() {
        let next = this.cost(player.s.points);
        if (!next.isFinite()) return "The next Star is not available";

        return "Reset for <b>+1</b> Star<br><br>Req: " + format(player.points) + " / " + format(next) + " Beans";
    },

    update(diff) {
        // buy Row 1-2 Coffee Cups Upgrades
        if (hasMilestone('s', 0)) {
            autoBuyUpgradeRow('c', 1);
            autoBuyUpgradeRow('c', 2);
        }
        // buy Row 3 Coffee, Row 1-2 Milk and Row 1-2 Popularity Upgrades
        // (Barista buyables are already auto-bought by Star milestone 1)
        if (hasMilestone('s', 2)) {
            autoBuyUpgradeRow('c', 3);
            autoBuyUpgradeRow('c', 4);
            autoBuyUpgradeRow('c', 5);
            autoBuyUpgradeRow('p', 1);
            autoBuyUpgradeRow('p', 2);
        }
        
    },
    canBuyMax: false,
    resetsNothing: false,

    // --- VISUAL INTERFACE GRID ---
    tabFormat: [
        "main-display",
        "prestige-button",
        "blank",
        ["display-text", function() {
            // Same formula as in getPointGen() (mod.js)
            let activeMultiplier = player.s.points.times(0.05).add(1);
            return "Current Stars are shining: <h3 style='color: #F1C40F; display: inline;'>^" + format(activeMultiplier) + "</h3> Beans."
        }],
        "blank",
        "hr",
        "blank",
        "milestones"
    ],

    milestones: {
        0: {
            requirementDescription: "⭐ 1 Coffee Shop Star",
            done() { return player.s.points.gte(1) },
            effectDescription: `- Unlock The Espresso Lab <br> - Auto-Buy Row 1-2 Coffee Cups <br> - +^0.05 Beans per Star <br> - Bulk-Buy Coffee Cups, Popularity, and Baristas <br> - Coffee Cups no longer spend Beans`,
            style() { return getMilestoneStyle(this) },
        },
        1: {
            requirementDescription: "⭐⭐ 2 Coffee Shop Stars",
            done() { return player.s.points.gte(2) },
            effectDescription: "- A ton of new upgrades everywhere <br> - New Milestones for Popularity and Baristas <br> - Auto-Buy first two Barista Buyables",
            unlocked() {return hasMilestone('s', 0)},
            style() { return getMilestoneStyle(this) },
        },
        2: {
            requirementDescription: "⭐⭐⭐ 3 Coffee Shop Stars",
            done() { return player.s.points.gte(3) },
            effectDescription: "- Unlock Warehouse <br> - A lot more Automation <br> - Turn Coffee Cups Passive",
            unlocked() {return hasMilestone('s', 1)},
            style() { return getMilestoneStyle(this) },
        },
        3: {
            requirementDescription: "⭐⭐⭐⭐ 4 Coffee Shop Stars",
            done() { return player.s.points.gte(4) },
            effectDescription: "- Unlock the Ultimate Upgrades on almost every layer <br> - Auto-Collect Popularity and Baristas <br> - Auto-Buy Bean and Milk Data" ,
            unlocked() {return hasMilestone('s', 2)},
            style() { return getMilestoneStyle(this) },
        },
        4: {
            requirementDescription: "⭐⭐⭐⭐⭐ 5 Coffee Shop Stars",
            done() { return player.s.points.gte(5) },
            effectDescription: "- Unlock the next layer of the game",
            unlocked() {return hasMilestone('s', 3)},
            style() { return getMilestoneStyle(this) },
        },
        5: {
            requirementDescription: "⭐⭐⭐⭐⭐⭐ 6 Coffee Shop Stars",
            done() { return player.s.points.gte(6) },
            effectDescription: "- Unlock ????? ???? ?????? (Coming Soon)",
            unlocked() {return hasMilestone('dev', 9)},
            style() { return getMilestoneStyle(this) },
        }
    },

    hotkeys: [
        {key: "s", description: "S: Reset for Stars", onPress(){if (canReset(this.layer)) doReset(this.layer)}},
    ],
    branches: [ 
    ],

    layerShown() { 
        return player.c.points.gte(30) || player.s.points.gte(1) || player.hq.points.gte(1);
    } 
})
