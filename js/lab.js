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

function getDataRecipeDivisor() {
    return new Decimal(1).add(player.dev.data.add(1).sqrt());
}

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

// Mixture Presets: once a recipe's ratio is found (first level bought) its preset stays forever,
// through every reset and trial (saved outside the Lab layer, in player.presetsFound)
function presetFound(id) {
    return !!(player.presetsFound && player.presetsFound[id]);
}

function recipeRatioText(id, percentText, beans, milk) {
    if (presetFound(id)) return "Ratio: " + beans + " Beans : " + milk + " Milk\n\n";
    return "Target Ratio: " + percentText + ".\n\n";
}

addLayer("l", {
    name: "Espresso Lab",
    symbol: "L",
    image() { return nodeImage("l") },
    row: 2,
    position: -1, 
    startData() { return {
        unlocked: true,
        points: new Decimal(0),
        
        researchPoints: new Decimal(0),
        beanUnits: new Decimal(0), 
        milkUnits: new Decimal(0), 
        
        macchiatoLevel: new Decimal(0),
        flatWhiteLevel: new Decimal(0),
        cappuccinoLevel: new Decimal(0),
        autoSwitchTimer: 0,   
        autoPresetIndex: 31,
    }},

    
    color: "#9B59B6",
    type: "none",
    update(diff) {
        if (!player.presetsFound) player.presetsFound = {};
        for (let id of [51, 52, 53]) if (getBuyableAmount('l', id).gt(0)) player.presetsFound[id] = true;
        // Auto-extract Research Data, up to 25 levels per second (at least 1 per tick)
        if (hasMilestone('s', 3) || hasMassUpg(11) || (inTrial() && researchDone("autoExtract"))) {
            // trial speed also speeds it up outside trials (in trials diff is already sped up)
            let maxLevelsThisFrame = Math.min(Math.max(1, Math.floor(25 * diff * (inTrial() ? 1 : getTrialSpeed()))), 500);
            autoExtract(11, maxLevelsThisFrame);
            autoExtract(12, maxLevelsThisFrame);
        }
        // no mixture switching needed, it only checks the Research Point requirement
        if ((hasMilestone('hq', 5) && !inTrial()) || hasMassUpg(11) || (inTrial() && researchDone("autoLab"))) {
            for (let buyableId = 51; buyableId <= 53; buyableId++) {
                let targetBuyable = layers.l.buyables[buyableId];
                // capped per tick, so a huge amount of Research Points can't freeze the game
                let bought = 0;
                while (bought < 100 && targetBuyable && targetBuyable.unlocked() && canPayRecipe(targetBuyable.cost(getBuyableAmount('l', buyableId)))) {
                    targetBuyable.buy();
                    bought++;
                }
            }
        }
    },
    
    tabFormat: [
        "blank",
        ["display-text", "<h2>The Espresso Laboratory</h2>"],
        "blank",
        ["display-text", "<span class='info-text'>Welcome to the Lab. Here you will convert massive ingredient reserves into Research Points to test new Coffee Recipes.</span>"],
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
        ["display-text", "<span class='info-text'>You need the exact ratio to buy upgrades</span>"],
        ["display-text", "<h4>Adjust Bean & Milk Density:</h4>"],  
        "blank",
        ["row", [
            ["buyable", 21], ["buyable", 22], 
            "blank", "blank", 
            ["buyable", 23], ["buyable", 24]
        ]],
        "blank",
        ["display-text", function() {
            if (presetFound(51) || presetFound(52) || presetFound(53)) return "<b>Mixture Presets:</b>";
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
                return recipeRatioText(51, "63.64% Beans / 36.36% Milk", 7, 4) +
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
                return recipeRatioText(52, "37.04% Beans / 62.96% Milk", 10, 17) +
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
                return recipeRatioText(53, "15.94% Beans / 84.06% Milk", 11, 58) +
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
            unlocked() { return presetFound(51) },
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
                        "--button-color": "#9B59B6", // color and glow come from general-style.css
                        "width": "75px", "height": "65px", "min-height": "75px", "margin": "2px",
                    };
                } 
            }
        },
        32: {
            title: "Preset 2",
            display() { return "37.04% - 62.96%" },
            unlocked() { return presetFound(52) },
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
                        "--button-color": "#9B59B6",
                        "width": "75px", "height": "65px", "min-height": "75px", "margin": "2px",
                    };
                } 
            }
        },
        33: {
            title: "Preset 3",
            display() { return "15.94% - 84.06%" },
            unlocked() { return presetFound(53) },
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
                        "--button-color": "#9B59B6",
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
        return formatWhole(player.l.researchPoints) + " Research Points";
    },
    
    tooltipLocked() {
        return "Espresso Lab (Unlock via Star Milestone 1)";
    },

    layerShown() {
        // Stars only reset on an HQ reset, so once HQ is unlocked the Lab stays visible
        return player.s.points.gte(1) || player.hq.unlocked;
    }
})
