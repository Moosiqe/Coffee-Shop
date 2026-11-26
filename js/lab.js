function getLabPercentages() {
    let total = player.l.beanUnits.add(player.l.milkUnits);
    if (total.eq(0)) return { beans: new Decimal(0), milk: new Decimal(0) };
    
    let rawBeans = player.l.beanUnits.div(total).times(100);
    let rawMilk = player.l.milkUnits.div(total).times(100);

    return {
        beans: new Decimal(rawBeans.toFixed(2)),
        milk: new Decimal(rawMilk.toFixed(2))
    };
};

// Data from the Data Center divides recipe requirements
function getDataRecipeDivisor() {
    return new Decimal(1).add(player.dev.data.add(1).sqrt());
}

// Everything that divides the Research Point requirement of the recipes (51-53)
function getRecipeCostDivisor() {
    let divisor = new Decimal(1);

    if (hasUpgrade('w', 14)) divisor = divisor.times(upgradeEffect('w', 14));
    if (hasUpgrade('c', 62)) divisor = divisor.times(upgradeEffect('c', 62));
    if (hasUpgrade('c', 65)) divisor = divisor.times(upgradeEffect('c', 65));
    if (hasUpgrade('c', 75)) divisor = divisor.times(upgradeEffect('c', 75));
    if (hasUpgrade('p', 35)) divisor = divisor.times(upgradeEffect('p', 35));
    if (player.dev.data.gt(0)) divisor = divisor.times(getDataRecipeDivisor());

    return divisor;
}

// Everything that multiplies the effect of all three recipes
function getRecipeEffectMult() {
    let mult = new Decimal(1);

    if (hasUpgrade('c', 35)) mult = mult.times(upgradeEffect('c', 35));
    if (hasUpgrade('c', 55)) mult = mult.times(upgradeEffect('c', 55));
    if (hasUpgrade('p', 25)) mult = mult.times(upgradeEffect('p', 25));

    return mult;
}

// Do you have enough free RP for a recipe level? A broken (NaN) cost never counts as affordable,
// because in break_eternity "x >= NaN" is true, which would let the auto-buy loop run forever.
function canPayRecipe(cost) {
    if (cost.isNan()) return false;
    return player.l.researchPoints.gte(cost);
}

// Buys one level at a time so every level is paid at its own price
function autoExtract(id, maxLevels) {
    let buyable = layers.l.buyables[id];
    let bought = 0;
    while (bought < maxLevels && buyable.canAfford()) {
        buyable.buy();
        bought++;
    }
}

addLayer("l", { 
    name: "Espresso Lab",
    symbol: "L",
    row: 2,
    position: -1, 
    startData() { return {
        unlocked: true,
        points: new Decimal(0),
        
        // 🌟 CUSTOM LAB WALLETS 🌟
        researchPoints: new Decimal(0),
        beanUnits: new Decimal(0), 
        milkUnits: new Decimal(0), 
        
        // Individual recipe level trackers
        macchiatoLevel: new Decimal(0),
        flatWhiteLevel: new Decimal(0),
        cappuccinoLevel: new Decimal(0),
        autoSwitchTimer: 0,   
        autoPresetIndex: 31,
    }},

    
    color: "#9B59B6",
    type: "none",
    update(diff) {
        // Auto-extract Research Data, up to 25 levels per second (at least 1 per tick)
        if (hasMilestone('s', 3)) {
            let maxLevelsThisFrame = Math.max(1, Math.floor(25 * diff));
            autoExtract(11, maxLevelsThisFrame);
            autoExtract(12, maxLevelsThisFrame);
        }
        if (hasMilestone('hq', 5)) { 
            if (isNaN(player.l.autoPresetIndex) || player.l.autoPresetIndex === undefined) {
                player.l.autoPresetIndex = 31;
            }

            player.l.autoSwitchTimer = Number(player.l.autoSwitchTimer || 0) + Number(diff);

            if (player.l.autoSwitchTimer >= 1.5) {
                player.l.autoSwitchTimer = 0; 

                let currentClickable = layers.l.clickables[player.l.autoPresetIndex];

                if (currentClickable && currentClickable.unlocked() && currentClickable.canClick()) {
                    currentClickable.onClick();
                }

                for (let buyableId = 51; buyableId <= 53; buyableId++) {
                    let targetBuyable = layers.l.buyables[buyableId];
                    // capped, so a broken cost can never freeze the game
                    let bought = 0;
                    while (bought < 10000 && targetBuyable && targetBuyable.unlocked() && targetBuyable.canAfford()) {
                        targetBuyable.buy();
                        bought++;
                    }
                }
                updateTemp();

                player.l.autoPresetIndex = Number(player.l.autoPresetIndex) + 1;
                if (player.l.autoPresetIndex > 33) {
                    player.l.autoPresetIndex = 31; 
                }
            }
        }
    },
    
    // --- BASELINE INTERFACE LAYOUT ---
    tabFormat: [
        "blank",
        ["display-text", "<h2>The Espresso Laboratory</h2>"],
        "blank",
        ["display-text", "Welcome to the Lab. Here you will convert massive ingredient reserves into Research Points to test new Coffee Recipes."],
        "blank",
        ["display-text", function() {
            return "🧪 Research Lab Vault: <h3 style='color: #9B59B6; display: inline;'>" + formatWhole(player.l.researchPoints) + " Research Points</h3>"
        }],
        "blank",
        ["display-text", "<h3>Data Extraction Terminals</h3>"],
        "blank",
        ["row", [["buyable", 11], ["buyable", 12]]],
        "blank",
        ["display-text", function() {
            let bUnits = player.l.beanUnits;
            let mUnits = player.l.milkUnits;
            let total = bUnits.add(mUnits);

            if (total.eq(0)) return "Chamber Status: <span style='color: #7F8C8D;'>Empty (Set mixer quantities below to begin blending)</span>";

            let beanPercent = bUnits.times(100).div(total);
            let milkPercent = mUnits.times(100).div(total);

            return "Current Mixture Ratios:<br>" +
                   "🫘 Beans Focus: <h3 style='color: #E67E22; display: inline;'>" + format(beanPercent) + "%</h3> (" + formatWhole(bUnits) + " Units)<br>" +
                   "🥛 Milk Froth:  <h3 style='color: #3498DB; display: inline;'>" + format(milkPercent) + "%</h3> (" + formatWhole(mUnits) + " Units)"
        }],
        "blank",
        ["display-text", "<h4>You need the exact ratio to buy upgrades</h4>"],
        // --- RENDER CATEGORY BUTTON GROUPS ---
        ["display-text", "<h4>Adjust Bean & Milk Density:</h4>"],  
        "blank",
        ["row", [
            ["buyable", 21], ["buyable", 22], 
            "blank", "blank", 
            ["buyable", 23], ["buyable", 24]
        ]],
        "blank",
        ["display-text", function() {
            // The header text only prints if at least one preset button is visible
            let anyPreset = getBuyableAmount('l', 51).gt(0) || getBuyableAmount('l', 52).gt(0) || getBuyableAmount('l', 53).gt(0);
            if (anyPreset || hasMilestone('hq', 1)) return "<b>Mixture Presets:</b>";
            return "";
        }],
        ["clickables", [3]],
        ["row", [["buyable", 51], ["buyable", 52], ["buyable", 53]]],
        "blank",
    ],

    buyables: {
        rows: 3,
        cols: 3,

        11: {
            title: "Extract Research Data (Beans)",
            cost(x) { 
                return new Decimal(1e10).times(new Decimal(1e3).pow(x)) 
            },
            display() { 
                return "Centrifuge your standard bean reserves into scientific data.\n\n" +
                       "Research Points Minted: " + formatWhole(getBuyableAmount(this.layer, this.id)) + "\n" +
                       "Cost: " + format(this.cost()) + " Beans\n\n" +
                       "Adds +1 Research Point to your lab vault."
            },
            canAfford() { 
                return player.points.gte(this.cost()) 
            },
            buy() {
                player.points = player.points.sub(this.cost())
                setBuyableAmount(this.layer, this.id, getBuyableAmount(this.layer, this.id).add(1))
                player.l.researchPoints = player.l.researchPoints.add(1)
            },
            canBuyMax: true, 
            resetsNothing: true, 
            unlocked() { return true },
            style() {
                if (this.canAfford()) {
                    return { 
                        "background-color": "#9B59B6", 
                        "color": "#000000", 
                        "box-shadow": "0 0 15px #9B59B6, inset 0 0 10px rgba(255, 253, 255, 0.61)" 
                    };
                }
            },
        },
        12: {
            title: "Extract Research Data (Milk)",
            cost(x) { 
                return new Decimal(1e3).times(new Decimal(1e2).pow(x)) 
            },
            display() { 
                return "Analyze your milk station supply curves for new variables.\n\n" +
                       "Research Points Minted: " + formatWhole(getBuyableAmount(this.layer, this.id)) + "\n" +
                       "Cost: " + format(this.cost()) + " Milk\n\n" +
                       "Adds +1 Research Point to your lab vault."
            },
            canAfford() { 
                return player.c.milk.gte(this.cost()) 
            },
            buy() {
                player.c.milk = player.c.milk.sub(this.cost())
                setBuyableAmount(this.layer, this.id, getBuyableAmount(this.layer, this.id).add(1))
                player.l.researchPoints = player.l.researchPoints.add(1)
            },
            canBuyMax: true,
            resetsNothing: true,
            unlocked() { return true },
            style() {
                if (this.canAfford()) {
                    return { 
                        "background-color": "#9B59B6", 
                        "color": "#000000", 
                        "box-shadow": "0 0 15px #9B59B6, inset 0 0 10px rgba(255, 253, 255, 0.61)" 
                    };
                }
            },
        },
        // MILK MIX ADJUSTMENT BUTTONS
        21: {
            title: "🫘 -",
            cost(x) { return new Decimal(0) },
            display() { return "" }, 
            canAfford() { return player.l.beanUnits.gt(0) },
            buy() { 
                player.l.beanUnits = player.l.beanUnits.sub(1)
                player.l.researchPoints = player.l.researchPoints.add(1)
            },
            unlocked() { return true },
            style() {
                if (this.canAfford()) {
                    return { 
                        "background-color": "#9B59B6", 
                        "color": "#000000", 
                        "box-shadow": "0 0 15px #9B59B6, inset 0 0 10px rgba(255, 253, 255, 0.61)",
                        "width": "65px", "height": "65px", "min-height": "65px", "margin": "2px",
                    };
                } else return {"width": "65px", "height": "65px", "min-height": "65px", "margin": "2px",}
            },
            
        },
        22: {
            title: "🫘 +",
            cost(x) { return new Decimal(0) },
            display() { return "" },
            canAfford() { return player.l.researchPoints.gte(1) },
            buy() { 
                player.l.researchPoints = player.l.researchPoints.sub(1)
                player.l.beanUnits = player.l.beanUnits.add(1) 
            },
            unlocked() { return true },
            style() {
                if (this.canAfford()) {
                    return { 
                        "background-color": "#9B59B6", 
                        "color": "#000000", 
                        "box-shadow": "0 0 15px #9B59B6, inset 0 0 10px rgba(255, 253, 255, 0.61)",
                        "width": "65px", "height": "65px", "min-height": "65px", "margin": "2px",
                    };
                } else return {"width": "65px", "height": "65px", "min-height": "65px", "margin": "2px",}
            },
        },
        23: {
            title: "🥛 -",
            cost(x) { return new Decimal(0) },
            display() { return "" },
            canAfford() { return player.l.milkUnits.gt(0) },
            buy() { 
                player.l.milkUnits = player.l.milkUnits.sub(1)
                player.l.researchPoints = player.l.researchPoints.add(1)
            },
            unlocked() { return true },
            style() {
                if (this.canAfford()) {
                    return { 
                        "background-color": "#9B59B6", 
                        "color": "#000000", 
                        "box-shadow": "0 0 15px #9B59B6, inset 0 0 10px rgba(255, 253, 255, 0.61)",
                        "width": "65px", "height": "65px", "min-height": "65px", "margin": "2px",
                    };
                } else return {"width": "65px", "height": "65px", "min-height": "65px", "margin": "2px",}
            },
        },
        24: {
            title: "🥛 +",
            cost(x) { return new Decimal(0) },
            display() { return "" },
            canAfford() { return player.l.researchPoints.gte(1) },
            buy() { 
                player.l.researchPoints = player.l.researchPoints.sub(1)
                player.l.milkUnits = player.l.milkUnits.add(1) 
            },
            unlocked() { return true },
            style() {
                if (this.canAfford()) {
                    return { 
                        "background-color": "#9B59B6", 
                        "color": "#000000", 
                        "box-shadow": "0 0 15px #9B59B6, inset 0 0 10px rgba(255, 253, 255, 0.61)",
                        "width": "65px", "height": "65px", "min-height": "65px", "margin": "2px",
                    };
                } else return {"width": "65px", "height": "65px", "min-height": "65px", "margin": "2px",}
            },
        },

        // RECIPE Upgrades
        51: {
            title: "Classic Macchiato",
            cost(x) {
                return new Decimal(1.2).pow(x).div(getRecipeCostDivisor()).floor();
            },
            effect(x) {
                return new Decimal(3).pow(x).times(getRecipeEffectMult());
            },
            
            display() { 
                let amt = getBuyableAmount(this.layer, this.id);
                return "Target Ratio: 63.64% Beans / 36.36% Milk.\n\n" +
                       "Level: " + formatWhole(amt) + "\n" +
                       "Require: " + formatWhole(this.cost()) + " Research Points\n\n" +
                       "Currently: " + format(this.effect()) + "x Beans."
            },
            canAfford() {
                let mix = getLabPercentages();
                
                let exactCombo = mix.beans.eq(63.64) && mix.milk.eq(36.36);
                return exactCombo && canPayRecipe(this.cost());
            },
            buy() {
                setBuyableAmount(this.layer, this.id, getBuyableAmount(this.layer, this.id).add(1));
            },
            unlocked() { return true },
            style() {
                if (this.canAfford()) {
                    return { 
                        "background-color": "#9B59B6", 
                        "color": "#000000", 
                        "box-shadow": "0 0 15px #9B59B6, inset 0 0 10px rgba(255, 253, 255, 0.61)" 
                    };
                }
            },
        },

        52: {
            title: "Velvet Flat White",
            cost(x) {
                return new Decimal(2).times(new Decimal(1.25).pow(x)).div(getRecipeCostDivisor()).floor();
            },
            effect(x) {
                return new Decimal(2.5).pow(x).times(getRecipeEffectMult());
            },
            display() { 
                let amt = getBuyableAmount(this.layer, this.id);
                return "Target Ratio: 37.04% Beans / 62.96% Milk.\n\n" +
                       "Level: " + formatWhole(amt) + "\n" +
                       "Require: " + formatWhole(this.cost()) + " Research Points\n\n" +
                       "Currently: " + format(this.effect()) + "x Customers."
            },
            canAfford() {
                let mix = getLabPercentages();
                
                let exactCombo = mix.beans.eq(37.04) && mix.milk.eq(62.96);
                return exactCombo && canPayRecipe(this.cost());
            },
            buy() {
                setBuyableAmount(this.layer, this.id, getBuyableAmount(this.layer, this.id).add(1));
            },
            unlocked() { return true },
            style() {
                if (this.canAfford()) {
                    return { 
                        "background-color": "#9B59B6", 
                        "color": "#000000", 
                        "box-shadow": "0 0 15px #9B59B6, inset 0 0 10px rgba(255, 253, 255, 0.61)" 
                    };
                }
            },
        },

        53: {
            title: "Nitro Cold Brew",
            cost(x) {
                return new Decimal(2).times(new Decimal(1.251).pow(x)).div(getRecipeCostDivisor()).floor();
            },
            effect(x) {
                return new Decimal(4).pow(x).times(getRecipeEffectMult());
            },
            display() { 
                let amt = getBuyableAmount(this.layer, this.id);
                return "Target Ratio: 15.94% Beans / 84.06% Milk.\n\n" +
                       "Level: " + formatWhole(amt) + "\n" +
                       "Require: " + formatWhole(this.cost()) + " Research Points\n\n" +
                       "Currently: " + format(this.effect()) + "x Milk."
            },
            canAfford() {
                let mix = getLabPercentages();
                
                let exactCombo = mix.beans.eq(15.94) && mix.milk.eq(84.06);
                return exactCombo && canPayRecipe(this.cost());
            },
            buy() {
                setBuyableAmount(this.layer, this.id, getBuyableAmount(this.layer, this.id).add(1));
            },
            unlocked() { return true },
            style() {
                if (this.canAfford()) {
                    return { 
                        "background-color": "#9B59B6", 
                        "color": "#000000", 
                        "box-shadow": "0 0 15px #9B59B6, inset 0 0 10px rgba(255, 253, 255, 0.61)" 
                    };
                }
            },
        }
    },
    clickables: {
        31: {
            title: "Preset 1",
            display() { return "63.64% - 36.36%" },
            unlocked() { return getBuyableAmount('l', 51).gt(0) || hasMilestone('hq', 1)  },
            canClick() {
                let currentAllocated = player.l.beanUnits.add(player.l.milkUnits);
                let potentialPoints = player.l.researchPoints.add(currentAllocated);
                return potentialPoints.gte(11); 
            },
            onClick() {
                let currentAllocated = player.l.beanUnits.add(player.l.milkUnits);
                player.l.researchPoints = player.l.researchPoints.add(currentAllocated);

                player.l.beanUnits = new Decimal(7);
                player.l.milkUnits = new Decimal(4);

                let newAllocated = player.l.beanUnits.add(player.l.milkUnits);
                player.l.researchPoints = player.l.researchPoints.sub(newAllocated);

                
                updateTemp();
            },
            style() {
                if (this.unlocked() && this.canClick()) {
                    return {
                        "background-color": "#9B59B6", 
                        "color": "#000000", 
                        "box-shadow": "0 0 15px #9B59B6, inset 0 0 10px rgba(255, 253, 255, 0.61)",
                        "width": "75px", "height": "65px", "min-height": "75px", "margin": "2px",
                    };
                } 
            }
        },
        32: {
            title: "Preset 2",
            display() { return "37.04% - 62.96%" },
            unlocked() { return getBuyableAmount('l', 52).gt(0) || hasMilestone('hq', 1)  },
            canClick() { 
                let currentAllocated = player.l.beanUnits.add(player.l.milkUnits);
                let potentialPoints = player.l.researchPoints.add(currentAllocated);
                return potentialPoints.gte(27); 
            },
            onClick() {
                let currentAllocated = player.l.beanUnits.add(player.l.milkUnits);
                player.l.researchPoints = player.l.researchPoints.add(currentAllocated);

                player.l.beanUnits = new Decimal(10);
                player.l.milkUnits = new Decimal(17);

                let newAllocated = player.l.beanUnits.add(player.l.milkUnits);
                player.l.researchPoints = player.l.researchPoints.sub(newAllocated);
                updateTemp();
            },
            style() {
                if (this.unlocked() && this.canClick()) {
                    return {
                        "background-color": "#9B59B6", 
                        "color": "#000000", 
                        "box-shadow": "0 0 15px #9B59B6, inset 0 0 10px rgba(255, 253, 255, 0.61)",
                        "width": "75px", "height": "65px", "min-height": "75px", "margin": "2px",
                    };
                } 
            }
        },
        33: {
            title: "Preset 3",
            display() { return "15.94% - 84.06%" },
            unlocked() { return getBuyableAmount('l', 53).gt(0) || hasMilestone('hq', 1)  },
            canClick() { 
                let currentAllocated = player.l.beanUnits.add(player.l.milkUnits);
                let potentialPoints = player.l.researchPoints.add(currentAllocated);
                return potentialPoints.gte(69);  
            },
            onClick() {
                let currentAllocated = player.l.beanUnits.add(player.l.milkUnits);
                player.l.researchPoints = player.l.researchPoints.add(currentAllocated);

                player.l.beanUnits = new Decimal(11);
                player.l.milkUnits = new Decimal(58);

                let newAllocated = player.l.beanUnits.add(player.l.milkUnits);
                player.l.researchPoints = player.l.researchPoints.sub(newAllocated);
                updateTemp();
            },
          style() {
                if (this.unlocked() && this.canClick()) {
                    return {
                        "background-color": "#9B59B6", 
                        "color": "#000000", 
                        "box-shadow": "0 0 15px #9B59B6, inset 0 0 10px rgba(255, 253, 255, 0.61)",
                        "width": "75px", "height": "65px", "min-height": "75px", "margin": "2px",
                    };
                } 
            }
        },
    },
    
    branches: [
        "s" 
    ],
    tooltip() {
        // Automatically reads and formats your lab point storage vault
        return formatWhole(player.l.researchPoints) + " Research Points";
    },
    
    // Displays this clean indicator if the player hovers over it before earning Star #1
    tooltipLocked() {
        return "Espresso Lab (Unlock via Star Milestone 1)";
    },

    layerShown() {
        // Stars only reset on an HQ reset, so once HQ is unlocked the Lab stays visible
        return player.s.points.gte(1) || player.hq.unlocked;
    }
})
