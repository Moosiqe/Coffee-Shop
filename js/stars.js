let starDustInfoOpen = false;
let perksInfoOpen = false;

// round ? button that flips a global open/closed flag
function infoButton(flag, extraStyle = "") {
    return "<span onpointerdown='" + flag + " = !" + flag + "' style='display: inline-block; width: 18px; height: 18px; line-height: 16px; vertical-align: middle; " + extraStyle +
        "border: 1.5px solid #ffffff; border-radius: 50%; color: #ffffff; font-size: 12px; text-align: center; cursor: pointer; box-sizing: border-box;'>?</span>";
}

function starDustInfoButton() {
    return infoButton("starDustInfoOpen", "margin-left: 8px;");
}

function starDustInfo() {
    if (!starDustInfoOpen) return "";
    let dust = Object.values(PERK_RARITIES).map(r => "<span style='color: " + r.color + ";'>" + r.name + "</span> " + r.dust).join(", ");
    return "<div style='display: inline-block; margin: 6px 0; color: #BDC3C7; font-size: 13px;'>" +
        "Getting a perk you already maxed gives Star Dust instead: " + dust + ".<br><br>" +
        "Empower makes maxed perks 50% stronger.<br><br>" +
        (player.jb.starDustUnlocked ? "" : "Empower " + starDustUnlockPerks().map(id => PERKS[id].name).join(", ").replace(/, ([^,]*)$/, " and $1") + " to unlock Star Dust upgrades.<br><br>") +
        "Star Dust stays between trials.<br><br>" +
        "<button class='upg can' style='min-height: 0; width: auto; padding: 2px 10px; font-size: 11px;" + (options.starDustPopups === false ? " background-color: #e74c3c !important; box-shadow: 0 0 15px #e74c3c, inset 0 0 10px rgba(255, 255, 255, 0.6) !important;" : "") + "' onpointerdown='options.starDustPopups = options.starDustPopups === false'>" +
        "Star Dust pop-ups: " + (options.starDustPopups !== false ? "ON" : "OFF") + "</button></div><br>";
}

// Star Dust upgrades: +1 max level for the perks that still help after Star 5 in a trial.
// What's bought is kept in player.jb.starDustBought, the Stars layer resets every trial
const CAP_UP_PERKS = { overtime: 11, freshMilk: 12, rushHour: 13, sweetTooth: 14, regulars: 15, risingStar: 16 };
const CAP_UP_COSTS = { common: 40, uncommon: 100, rare: 240 };
const CAP_UP_COST_OVERRIDES = { regulars: 160 }; // these don't use their rarity's cost

function starDustBought(id) { return !!(player.jb && player.jb.starDustBought && player.jb.starDustBought.map(Number).includes(Number(id))) }
function capUpLevel(perk) { return CAP_UP_PERKS[perk] && starDustBought(CAP_UP_PERKS[perk]) ? 1 : 0 }

// shown once their perks are empowered (Rising Star can't be), and stay after that
function starDustUnlockPerks() { return Object.keys(CAP_UP_PERKS).filter(id => PERKS[id].empower) }
function starDustUpgradesUnlocked() {
    if (!player.jb.starDustUnlocked && starDustUnlockPerks().every(id => empowerLevel(id) > 0)) player.jb.starDustUnlocked = true;
    return !!player.jb.starDustUnlocked;
}

// stars.js loads before jellybean.js, so PERKS is only read when used
function starDustUpgrade(perk) {
    let cost = () => CAP_UP_COST_OVERRIDES[perk] || CAP_UP_COSTS[PERKS[perk].rarity];
    return {
        // fullDisplay, no cost field: the engine would check and show it in Stars, Star Dust is paid in pay()
        fullDisplay() {
            return "<h3>" + PERKS[perk].name + "+</h3><br>+1 max level for " + PERKS[perk].name + "." +
                (starDustBought(this.id) ? "" : "<br><br>Cost: " + cost() + " Star Dust");
        },
        canAfford() { return player.jb.starDust >= cost() },
        pay() {
            player.jb.starDust -= cost();
            player.jb.starDustBought = player.jb.starDustBought.concat([Number(this.id)]);
        },
        unlocked() { return starDustUpgradesUnlocked() },
        style() {
            if (starDustBought(this.id)) return { "background-color": "#c9b8ff", "color": "#000000", "box-shadow": "0 0 15px #c9b8ff, inset 0 0 10px rgba(255, 255, 255, 0.6)" };
            return {};
        },
    };
}

addLayer("s", {
    name: "Restaurant Stars",
    symbol: "S",
    image() { return nodeImage("s") },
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
        let base = this.baseCost(x);
        // no next Star: Infinity ^ a power can turn into NaN, and "Beans >= NaN" counts as true, which gave free Stars
        if (!base.isFinite()) return new Decimal(Infinity);
        let cost = base.pow(1 - perkEffect("risingStar"));
        if (inTrial() && new Decimal(x).eq(5)) return cost; // Star 6 in a trial: Rising Star only, no Star Discount
        if (inTrial() && researchDone("starDiscount")) cost = cost.pow(0.6063);
        return cost;
    },
    baseCost(x) {
        let currentStars = new Decimal(x);

        // Each Star costs about what you have when the previous Star's content is done
        if (currentStars.eq(0)) return new Decimal("1e36");
        if (currentStars.eq(1)) return new Decimal(inTrial() ? "1e100" : "1e62"); 
        if (currentStars.eq(2)) return new Decimal(inTrial() ? "1e550" : "1e333"); 
        if (currentStars.eq(3)) return new Decimal(inTrial() ? "1e900" : "1e650");
        if (currentStars.eq(4)) return new Decimal(inTrial() ? "1e2890" : "1e1600");
        if (currentStars.eq(5) && hasMilestone('dev', 9)) return new Decimal(inTrial() ? "1e5705" : "1e5036");

        return new Decimal(Infinity);
    },
    getResetGain() {
        return this.canReset() ? new Decimal(1) : new Decimal(0);
    },
    getNextAt() {
        return this.cost(player.s.points);
    },
    canReset() {
        let cost = this.cost(player.s.points);
        return cost.isFinite() && player.points.gte(cost);
    },
    prestigeButtonText() {
        let next = this.cost(player.s.points);
        if (!next.isFinite()) return "The next Star is not available";

        return "Reset for <b>+1</b> Star<br><br>Req: " + format(player.points) + " / " + format(next) + " Beans";
    },

    update(diff) {
        // give the Star Dust upgrades back after the Stars layer reset
        for (let id of player.jb.starDustBought) if (!hasUpgrade('s', id)) player.s.upgrades.push(Number(id));

        if (hasMilestone('s', 0)) {
            autoBuyUpgradeRow('c', 1);
            autoBuyUpgradeRow('c', 2);
        }
        // (Barista buyables are already auto-bought by Star milestone 1)
        if (hasMilestone('s', 2)) {
            autoBuyUpgradeRow('c', 3);
            autoBuyUpgradeRow('c', 4);
            autoBuyUpgradeRow('c', 5);
            autoBuyUpgradeRow('p', 1);
            autoBuyUpgradeRow('p', 2);
        }
        // 12 Golden Flavors milestone: auto-buy Warehouse upgrades
        if (hasMilestone('jb', 'g7')) {
            for (let row = 1; row <= 3; row++) autoBuyUpgradeRow('w', row);
        }
        
    },
    canBuyMax: false,
    resetsNothing: false,

    tabFormat: {
        "Stars": {
            buttonStyle: { "border-radius": "12px", "padding": "5px 15px" },
            content: [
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
            ]
        },
        "Perks": {
            // also outside trials once perks are kept (10,000 Jelly Beans milestone)
            unlocked() { return inTrial() || hasMilestone('jb', 8) },
            buttonStyle: { "border-radius": "12px", "padding": "5px 15px" },
            content: [
                ["display-text", function() {
                    let text = "You have <h2 style='color: " + tmp.s.color + "; text-shadow: 0 0 10px " + tmp.s.color + ";'>" + formatWhole(player.s.points) + "</h2> Stars" +
                        infoButton("perksInfoOpen", "margin-left: 8px;");
                    if (!perksInfoOpen) return text;
                    let keep = "<b style='color: #ffffff'>" + (hasMilestone('jb', 8) ? "Perks stay between trials." : "Perks reset every trial.") + "</b>";
                    return text + "<br><span class='info-text'>You get random perks while playing a trial.<br>" +
                        "Every served order has a " + (ORDER_PICK_CHANCE * perkChanceMult() * 100) + "% chance to give one.<br>" +
                        "Every Hype has a " + (HYPE_PICK_CHANCE * perkChanceMult() * 100) + "% chance, at most " + HYPE_PICK_MAX + " perks per trial.<br>" + keep + "</span>";
                }],
                ["display-text", function() {
                    if (player.jb.starDustTotal <= 0) return "";
                    return "<br>You have <b style='color: #c9b8ff;'>" + formatWhole(player.jb.starDust) + "</b> Star Dust" + starDustInfoButton() + "<br>" + starDustInfo();
                }],
                "blank",
                ["display-text", function() {
                    let cell = "<td style='padding: 2px 12px; text-align: left;'>";
                    let order = Object.keys(PERK_RARITIES);
                    let rows = "";
                    let ids = Object.keys(player.jb.perks).filter(id => PERKS[id]).sort((a, b) => order.indexOf(PERKS[a].rarity) - order.indexOf(PERKS[b].rarity));
                    for (let id of ids) {
                        let level = Math.min(player.jb.perks[id], perkMax(id));
                        let empower = "";
                        // Empower shows from the perk's normal max, also after a Star Dust upgrade raised it
                        if (player.jb.starDustTotal > 0 && PERKS[id].empower && level >= PERKS[id].max) {
                            if (empowerLevel(id) >= EMPOWER_MAX) empower = "<span style='color: #c9b8ff;'>Empowered</span>";
                            else empower = "<button class='upg " + (player.jb.starDust >= empowerCost(id) ? "can" : "locked") + "' style='min-height: 0; width: auto; padding: 2px 8px; font-size: 11px;' " +
                                "onpointerdown=\"empowerPerk('" + id + "')\">Empower: " + formatWhole(empowerCost(id)) + " Star Dust</button>";
                        }
                        rows += "<tr>" + cell + "<b style='color: " + PERK_RARITIES[PERKS[id].rarity].color + ";'>" + PERKS[id].name + "</b></td>" +
                                cell + (level >= perkMax(id) ? "<span style='color: #FFD700;'>" : "<span>") +
                                "Lv. " + level + " / " + perkMax(id) + "</span></td>" + cell + perkTotalText(id) + "</td>" + cell + empower + "</td></tr>";
                    }
                    if (rows == "") return "No perks yet, serve orders in a trial to get one.";
                    return "<table style='margin: 0 auto;'>" + rows + "</table>";
                }],
                "blank",
                "upgrades",
            ]
        },
    },

    upgrades: {
        11: starDustUpgrade("overtime"),
        12: starDustUpgrade("freshMilk"),
        13: starDustUpgrade("rushHour"),
        14: starDustUpgrade("sweetTooth"),
        15: starDustUpgrade("regulars"),
        16: starDustUpgrade("risingStar"),
    },

    milestones: {
        0: {
            requirementDescription: "⭐ 1 Coffee Shop Star",
            done() { return player.s.points.gte(1) },
            effectDescription() {
                return `- Unlock The Espresso Lab <br> - Auto-Buy Row 1-2 Coffee Cups <br> - +^0.05 Beans per Star <br> - Bulk-Buy Coffee Cups, Popularity, and Baristas <br> - Coffee Cups no longer spend Beans` +
                    (inTrial() ? "<br> - More Jelly Bean milestones<br> - Unlock Research" : "");
            },
            style() { return getMilestoneStyle(this) },
        },
        1: {
            requirementDescription: "⭐⭐ 2 Coffee Shop Stars",
            done() { return player.s.points.gte(2) },
            effectDescription() { return "- A ton of new upgrades everywhere <br> - New Milestones for Popularity and Baristas <br> - " + (inTrial() ? "Auto-Buy Barista Buyables" : "Auto-Buy first two Barista Buyables") },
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
            effectDescription() { return "- Unlock the Ultimate Upgrades on almost every layer <br> - Auto-Collect Popularity and Baristas" + (inTrial() ? "" : " <br> - Auto-Buy Bean and Milk Data") },
            unlocked() {return hasMilestone('s', 2)},
            style() { return getMilestoneStyle(this) },
        },
        4: {
            requirementDescription: "⭐⭐⭐⭐⭐ 5 Coffee Shop Stars",
            done() { return player.s.points.gte(5) },
            effectDescription() { return "- Unlock the next layer of the game" + (inTrial() ? "<br> - Unlock Gears" : "") },
            unlocked() {return hasMilestone('s', 3)},
            style() { return getMilestoneStyle(this) },
        },
        5: {
            requirementDescription: "⭐⭐⭐⭐⭐⭐ 6 Coffee Shop Stars",
            done() { return player.s.points.gte(6) },
            effectDescription() { return inTrial() ? "- Unlock Shards Layer<br>- +3 max Gearshifts" : "- Unlock Jelly Bean Trials" },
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
