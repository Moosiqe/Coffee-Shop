const BoughtStyleCustomers = { 
    "background-color": "#3498DB", 
    "color": "#000000",
    "box-shadow": "0 0 15px #3498DB, inset 0 0 10px rgba(253, 254, 255, 0.61)"
};
function getUpgradeStyleCustomers(upgrade) {
    return hasUpgrade(upgrade.layer, upgrade.id) ? BoughtStyleCustomers : {};
}

// Customers per second, used by both update() and the tab display
function getCustomerGain() {
    let customerGain = player.p.points.pow(1.38)

    if (hasUpgrade('p', 13)) customerGain = customerGain.times(upgradeEffect('p', 13))
    if (hasUpgrade('c', 22)) customerGain = customerGain.times(upgradeEffect('c', 22))
    if (hasUpgrade('c', 23)) customerGain = customerGain.times(upgradeEffect('c', 23))
    if (hasUpgrade('c', 42)) customerGain = customerGain.times(upgradeEffect('c', 42))
    if (hasUpgrade('c', 45)) customerGain = customerGain.times(upgradeEffect('c', 45))
    customerGain = customerGain.times(buyableEffect('l', 52))
    if (hasUpgrade('c', 34)) customerGain = customerGain.times(upgradeEffect('c', 34))
    if (hasUpgrade('p', 21)) customerGain = customerGain.times(upgradeEffect('p', 21))
    if (hasUpgrade('p', 32)) customerGain = customerGain.times(upgradeEffect('p', 32))
    if (hasUpgrade('w', 24)) customerGain = customerGain.times(upgradeEffect('w', 24))

    return customerGain
}

// VIP Customers per second (needs Popularity milestone 1)
function getVipGain() {
    if (!hasMilestone('p', 1)) return new Decimal(0)

    let vipGain = player.p.customers.add(1).pow(0.09).div(1e6)

    if (hasUpgrade('c', 52)) vipGain = vipGain.times(upgradeEffect('c', 52))
    if (hasUpgrade('c', 53)) vipGain = vipGain.times(upgradeEffect('c', 53))
    vipGain = vipGain.times(buyableEffect('b', 13))
    if (hasUpgrade('w', 21)) vipGain = vipGain.times(upgradeEffect('w', 21))
    if (hasUpgrade('c', 71)) vipGain = vipGain.times(upgradeEffect('c', 71))

    return vipGain
}
addLayer("p", {
    name: "Popularity", // This is optional, only used in a few places, If absent it just uses the layer id.
    symbol: "P", // This appears on the layer's node. Default is the id with the first letter capitalized
    position: 0, // Horizontal position within a row. By default it uses the layer id and sorts in alphabetical order
    startData() { return {
        visible: true,
        unlocked: false,
		points: new Decimal(0),
        customers: new Decimal(0),
        vipCustomers: new Decimal(0),
    }},
    color: "#5cd238",
    requires: new Decimal(10), // Can be a function that takes requirement increases into account
    resource: "Popularity", // Name of prestige currency
    baseResource: "Coffee Cups", // Name of resource prestige is based on
    baseAmount() {return player.c.points}, // Get the current amount of baseResource
    type: "static", // normal: cost to gain currency depends on amount gained. static: cost depends on how much you already have
    base: 1.1, // Base for the exponent of the static formula
    exponent: 1.45, // Prestige currency exponent
    gainMult() { // Calculate the multiplier for main currency from bonuses
        mult = new Decimal(1)
        return mult
    },
    gainExp() { // Calculate the exponent on main currency from bonuses
        return new Decimal(1)
    },
    canBuyMax() { 
        return hasMilestone('s', 0); 
    },
    autoPrestige() {
        return hasMilestone('s', 3); 
    },
    resetsNothing() {
        return hasMilestone('s', 3);
    },

    update(diff) {
        if (player.p.unlocked) {
            // VIPs are based on the customers you had at the start of this tick
            player.p.vipCustomers = player.p.vipCustomers.add(getVipGain().times(diff));
            player.p.customers = player.p.customers.add(getCustomerGain().times(diff));
        }
    },

    tabFormat: [
        "main-display",
        "prestige-button",
        "blank",
        ["display-text", function() { 
            return "You have <h2 style='color: #3498DB'>" + format(player.p.customers) + "</h2> Customers." 
        }],
        ["display-text", function() {
            return "(+" + format(getCustomerGain()) + "/s)"
        }],
         // --- VIP Customer Display Ticker ---
        ["display-text", function() {
            if (!hasMilestone('p', 1)) return "";
            return "You have <h3 style='color: #F39C12; display: inline;'>" + format(player.p.vipCustomers) + "</h3> VIP Customers (+" + format(getVipGain()) + "/s)"
        }],
        "milestones",
        "hr",
        "blank",
        ["display-text", "<h3>Customer Upgrades</h3>"],
        "blank",
        "upgrades"
    ],
            // --- Milestones ---
    milestones: {
        0: {
            requirementDescription: "1000 Customers",
            done() { 
                return player.p.customers.gte(1e3) 
            },
            effectDescription: "Unlock bulk-buying for Coffee Cups.",
            style() { return getMilestoneStyle(this) },
        },
        1: {
            requirementDescription: "1e18 Customers",
            done() { 
                return player.p.customers.gte(1e18) 
            },
            effectDescription: "Unlock VIP Customers.",
            unlocked() {return hasMilestone('s', 1)},
            style() { return getMilestoneStyle(this) },
        },
        2: {
            requirementDescription: "1e300 Customers",
            done() { 
                return player.p.customers.gte("1e300") 
            },
            effectDescription: "1e50x Beans.",
            unlocked() {return hasUpgrade('w', 24)},
            style() { return getMilestoneStyle(this) },
        },
    },

    row: 1, 
    hotkeys: [
        {key: "p", description: "P: Reset for Popularity", onPress(){if (canReset(this.layer)) doReset(this.layer)}},
    ],
    layerShown(){return true},

    branches: [
        "c", "s"
    ],
    
    upgrades: {
        rows: 3,
        cols: 5,
        11: {
            title: "Loyal Lads",
            description: "Customers multiply Beans.",
            cost: new Decimal(15),
            effect() {
                let baseEffect = player[this.layer].customers.add(1).pow(0.21);
                // 5k Data milestone weakens the softcap
                let power = hasMilestone('dev', 1) ? 0.45 : 0.05;
                return softcap(baseEffect, new Decimal("1e50"), new Decimal(power));
            },
            effectDisplay() {
                let currentEffect = this.effect();

                if (currentEffect.gte("1e50")) {
                    return "<span style='color: #cd0b0b; font-weight: bold;'>" + format(currentEffect) + "x (softcapped)</span>";
                }
                return format(currentEffect) + "x"; 
            },
            // --- ADD THESE 3 LINES TO CHANGE THE CURRENCY ---
            currencyDisplayName: "Customers",       // The name shown when you hover over the cost
            currencyInternalName: "customers",      // The exact variable name inside startData()
            currencyLayer: "p",                     // The layer ID where this variable lives ("p")
            currencyLocation() { return player.p },
            style() { return getUpgradeStyleCustomers(this) }
        },
        12: {
            title: "Beans for Days",
            description: "Unlock a new upgrade for Coffee Cups.",
            cost: new Decimal(100),

            currencyDisplayName: "Customers",       
            currencyInternalName: "customers",      
            currencyLayer: "p",                   
            unlocked() {
                return hasUpgrade('p', 11)
            },
            style() { return getUpgradeStyleCustomers(this) }
        },
        13: {
            title: "Popularity Boost",
            description: "Being popular attracts more customers.",
            cost: new Decimal(1e3),
            effect() {
                return player[this.layer].points.times(0.5).add(1);
            },
            effectDisplay() { 
                return format(upgradeEffect(this.layer, this.id)) + "x" 
            },

            currencyDisplayName: "Customers",       
            currencyInternalName: "customers",     
            currencyLayer: "p",                     
            currencyLocation() { return player.p },
            unlocked() {
                return hasUpgrade('p', 12)
            },
            style() { return getUpgradeStyleCustomers(this) }
        },
        14: {
            title: "We gone viral",
            description: "Customers boost Milk",
            cost: new Decimal(1.5e5),
            effect() {
                return player[this.layer].customers.add(1).pow(0.13);
            },
            effectDisplay() { 
                return format(upgradeEffect(this.layer, this.id)) + "x" 
            },
            currencyDisplayName: "Customers",       
            currencyInternalName: "customers",      
            currencyLayer: "p",                     
            currencyLocation() { return player.p }, 
            unlocked() { return hasUpgrade('c', 41) },
            style() { return getUpgradeStyleCustomers(this) } 
        },
        15: {
            title: "Franchise Phenomenon",
            description: "Customers like BEANSS so much now, they boost beans.",
            cost: new Decimal(1e10),
            effect() {
                let baseEffect = player[this.layer].customers.add(1).pow(0.32);
                // 5k Data milestone weakens the softcap
                let power = hasMilestone('dev', 1) ? 0.40 : 0.05;
                return softcap(baseEffect, new Decimal("1e100"), new Decimal(power));
            },
            effectDisplay() {
                let currentEffect = this.effect();

                if (currentEffect.gte("1e100")) {
                    return "<span style='color: #cd0b0b; font-weight: bold;'>" + format(currentEffect) + "x (softcapped)</span>";
                }
                return format(currentEffect) + "x"; 
            },
            currencyDisplayName: "Customers",       
            currencyInternalName: "customers",      
            currencyLayer: "p",                     
            currencyLocation() { return player.p }, 
            unlocked() { return hasUpgrade('p', 14) },
            style() { return getUpgradeStyleCustomers(this) }
        },
        21: {
            title: "Elite Word-of-Mouth",
            description: "VIP's multiply Customers",
            cost: new Decimal(1e20),
            effect() {
                return player.p.vipCustomers.add(1).log10().times(2).add(1);
            },
            effectDisplay() { 
                return format(this.effect()) + "x" 
            },
            currencyDisplayName: "Customers",       
            currencyInternalName: "customers",      
            currencyLayer: "p",                     
            currencyLocation() { return player.p }, 
            unlocked() { return hasMilestone('p', 1) },
            style() { return getUpgradeStyleCustomers(this) }
        },
        22: {
            title: "VIP Endorsement",
            description: "VIP's have discovered BEANZ and boosts it.",
            cost: new Decimal("1e25"),
            currencyDisplayName: "Customers",       
            currencyInternalName: "customers",      
            currencyLayer: "p",                     
            currencyLocation() { return player.p }, 

            unlocked() { 
                return hasUpgrade('p', 21)
            },
            effect() {
                return player.p.vipCustomers.add(1).pow(0.45);
            },
            effectDisplay() { return format(this.effect()) + "x" },
            style() { return getUpgradeStyleCustomers(this) }
        },
        23: {
            title: "VIP Supply Logistics",
            description: "VIP's are doing the work for Milk.",
            cost: new Decimal("3e25"), 
            currencyDisplayName: "Customers",       
            currencyInternalName: "customers",      
            currencyLayer: "p",                     
            currencyLocation() { return player.p }, 

            unlocked() { 
                return hasUpgrade('p', 22)
            },
            effect() {
                return player.p.vipCustomers.add(1.22).pow(0.5);
            },
            effectDisplay() { return format(this.effect()) + "x" },
            style() { return getUpgradeStyleCustomers(this) }
        },
        24: {
            title: "Franchise Royalty",
            description: "Multiply Beans based on first two Barista buyables.",
            cost: new Decimal("2e26"), 
            currencyDisplayName: "Customers",       
            currencyInternalName: "customers",      
            currencyLayer: "p",                     
            currencyLocation() { return player.p }, 

            unlocked() { 
                return hasUpgrade('p', 23)
            },
            effect() {
                let level11 = getBuyableAmount('b', 11);
                let level12 = getBuyableAmount('b', 12);
                let combinedStaffLevels = level11.add(level12);
                
                return new Decimal(1.02).pow(combinedStaffLevels);
            },
            effectDisplay() { return format(this.effect()) + "x" },
            style() { return getUpgradeStyleCustomers(this) }
        },
        25: {
            title: "The Grand Franchise",
            description: "A VIP Customer bought the Espresso Lab Recipes.",
            cost: new Decimal("1e43"), 
            currencyDisplayName: "Customers",       
            currencyInternalName: "customers",      
            currencyLayer: "p",                     
            currencyLocation() { return player.p }, 

            unlocked() { 
                return hasUpgrade('p', 24); 
            },
           effect() {
                let vipLogSteps = player.p.vipCustomers.add(1).log10();
                let baseEffect = new Decimal(1.4).pow(vipLogSteps);
                
                if (hasUpgrade('p', 34)) {
                    baseEffect = baseEffect.times(upgradeEffect('p', 34));
                }
                return baseEffect;
            },
            effectDisplay() { 
                return format(this.effect()) + "x" 
            },
            style() { return getUpgradeStyleCustomers(this) }
        },
        31: {
            title: "Logistical Infusion",
            description: "Milk gets boosted by Permits.",
            cost: new Decimal("1e179"),
            currencyDisplayName: "Customers",       
            currencyInternalName: "customers",      
            currencyLayer: "p", 
            unlocked() { return hasMilestone('s', 3) },
            effect() {
                let permits = player.w.points || new Decimal(0);
                return new Decimal(2.50).pow(permits);
            },
            effectDisplay() { return format(this.effect(), 2) + "x" },
            style() { return getUpgradeStyleCustomers(this) }
        },
        32: {
            title: "Mass Market",
            description: "Beans Multiply Customers, crazy right?",
            cost: new Decimal("1e196"), 
            currencyDisplayName: "Customers",       
            currencyInternalName: "customers",      
            currencyLayer: "p", 
            unlocked() { return hasUpgrade('p', 31) }, 
            effect() {
                let beans = player.points || new Decimal(0);
                
                return new Decimal(1).add(beans.pow(0.01));
            },
            effectDisplay() { return format(this.effect()) + "x" },
            style() { return getUpgradeStyleCustomers(this) }
        },
        33: {
            title: "Traffic Flow",
            description: "Very basic stuff, Customer boosts Milk.",
            cost: new Decimal("1e267"),
            currencyDisplayName: "Customers",       
            currencyInternalName: "customers",      
            currencyLayer: "p", 
            unlocked() { return hasUpgrade('p', 32) }, 
            effect() {
                let customers = player.p.customers || new Decimal(0);
                let customerLog = customers.add(1).log10();
                return new Decimal(1.15).pow(customerLog);
            },
            effectDisplay() { return format(this.effect(), 2) + "x" },
            style() { return getUpgradeStyleCustomers(this) }
        },
        34: {
            title: "Lab Marketing",
            description: "Improve The Grand Franchise.",
            cost: new Decimal("1e315"),
            currencyDisplayName: "Customers",       
            currencyInternalName: "customers",      
            currencyLayer: "p",
            unlocked() { return hasUpgrade('p', 33) },
            effect() {
                let customers = player.p.customers || new Decimal(0);
                let customerLog = customers.add(1).log10();
                
                return new Decimal(1.09).pow(customerLog.div(1.5));
            },
            effectDisplay() { return format(this.effect(), 2) + "x" },
            style() { return getUpgradeStyleCustomers(this) }
        },
        35: {
            title: "ULTRA DIVIDER",
            description: "Divide Lab Upgrade costs once again...",
            cost: new Decimal("1e382"), 
            currencyDisplayName: "Customers",       
            currencyInternalName: "customers",      
            currencyLayer: "p",
            unlocked() { return hasUpgrade('p', 34) },
            effect() {
                let customers = player.p.customers;
                let customerLog10 = customers.add(1).log10().log10();

                return new Decimal(11).pow(customerLog10);
            },
            effectDisplay() { return "/" + format(this.effect(), 2) },
            style() { return getUpgradeStyleCustomers(this) }
        },
    }
    
})