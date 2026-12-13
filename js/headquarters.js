const BoughtStyleHQ = { 
    "background-color": "#bf0202", 
    "color": "#000000",
    "box-shadow": "0 0 15px #bf0202, inset 0 0 10px rgba(255, 253, 253, 0.73)"
};
function getUpgradeStyleHQ(upgrade) {
    return hasUpgrade(upgrade.layer, upgrade.id) ? BoughtStyleHQ : {};
}

// Corporate upgrades need you to HAVE enough Projects, they don't take them.
// (Spending them made the Tasks needed drop, so they came right back.)
const PROJECT_REQUIREMENT = {
    currencyDisplayName: "Projects",
    currencyInternalName: "projects",
    currencyLayer: "hq",
    costText: "Require",
    canAfford() { return player.hq.projects.gte(this.cost) },
    pay() {},
};

// ---------------------------------------------------------------
// HQ trial twist (Jelly Bean Trials only):
// Caffeine: every cycle each Employee drinks 1 Coffee Cup, it becomes Caffeine, Caffeine speeds up tasks
// ---------------------------------------------------------------
const CUPS_PER_EMPLOYEE = 1;

function hqTwistActive() {
    return inTrial() && player.hq.points.gt(0);
}

function getCaffeineMult() {
    if (!inTrial()) return new Decimal(1);
    let perOoM = hasMilestone('hq', 1) ? 0.15 : 0.1;
    return player.hq.caffeine.add(1).log10().times(perOoM).add(1);
}

// 9 Projects milestone (trials only): x1.05 Jelly Beans per Project this trial
function getHQProjectBeanMult() {
    if (!inTrial() || !hasMilestone('hq', 3)) return new Decimal(1);
    return new Decimal(1.05).pow(player.hq.projects);
}

// HQ milestone 8: every 12 Employees add +1x to Data
function getEmployeeDataBoost() {
    return new Decimal(1).add(player.hq.points.div(12));
}

function getTaskMultiplier() {
    let taskMultiplier = new Decimal(1);

    if (hasUpgrade('hq', 12)) taskMultiplier = taskMultiplier.times(2);
    if (hasUpgrade('hq', 15)) taskMultiplier = taskMultiplier.times(2);
    if (hasUpgrade('hq', 16)) taskMultiplier = taskMultiplier.times(2);
    if (hasUpgrade('hq', 22)) taskMultiplier = taskMultiplier.times(2);
    if (hasUpgrade('hq', 26)) taskMultiplier = taskMultiplier.times(upgradeEffect('hq', 26));
    if (hasUpgrade('dev', 12)) taskMultiplier = taskMultiplier.times(upgradeEffect('dev', 12));
    if (hasUpgrade('dev', 13)) taskMultiplier = taskMultiplier.times(upgradeEffect('dev', 13));
    if (hasUpgrade('dev', 14)) taskMultiplier = taskMultiplier.times(upgradeEffect('dev', 14));
    if (hasUpgrade('dev', 16)) taskMultiplier = taskMultiplier.times(upgradeEffect('dev', 16));
    if (hasUpgrade('dev', 21)) taskMultiplier = taskMultiplier.times(upgradeEffect('dev', 21));

    return taskMultiplier;
}
addLayer("hq", { 
    name: "Head Quarters",
    symbol: "HQ",
    image() { return nodeImage("hq") },
    row: 3, 
    position: 0,
    startData() { return {
        unlocked: false,
        points: new Decimal(0),       
        tasks: new Decimal(0),       
        taskTimer: 0,                 
        projects: new Decimal(0),     
        bestProjects: new Decimal(0), 
        or: new Decimal(0),
        caffeine: new Decimal(0),
    }},
    color: "#bf0202",
    requires() { return new Decimal(inTrial() ? "1e1750" : "1e1700") },
    exponent() {
        let exp = new Decimal(3.2);
        if (hasMilestone('dev', 4)) exp = exp.div(getEmployeeExponentDivisor());
        return exp;
    },
    resource: "Employees",
    baseResource: "Beans",
    baseAmount() { return player.points }, 
    type: "static",
    // 25 Gearshifts: Employees come by themselves, without a reset
    canBuyMax() { return player.g.shifts >= 25 || hasMassUpg(13) },
    autoPrestige() { return player.g.shifts >= 25 || hasMassUpg(13) },
    resetsNothing() { return player.g.shifts >= 25 || hasMassUpg(13) },
    hotkeys: [
        {key: "h", description: "H: Reset for Employees", onPress(){if (canReset(this.layer)) doReset(this.layer)}},
    ],
    branches: [
        "s"
    ],
    layerShown() { 
        return hasMilestone('s', 4) || player.hq.unlocked; 
    },
    timerMax() {
        let baseTime = new Decimal(10);
        if (hasUpgrade('hq', 11)) {baseTime = baseTime.sub(2);}
        if (hasMilestone('hq', 0)) {baseTime = baseTime.sub(1);}
        if (hasMilestone('hq', 2)) {baseTime = baseTime.sub(1);}
        if (hasUpgrade('hq', 14)) {baseTime = baseTime.sub(upgradeEffect('hq', 14))}
        if (hasUpgrade('hq', 23)) {baseTime = baseTime.sub(0.5);}
        if (hasUpgrade('hq', 35)) {baseTime = baseTime.sub(1);}
        if (inTrial() && researchDone("nightShift")) baseTime = baseTime.sub(1);
        return baseTime.max(0.01); 
    },
    getOR() {
        let projects = player.hq.bestProjects || new Decimal(0);
        let modules = new Decimal(player.dev?.upgrades?.length || 0);
        // total Research Points minted, so moving points into the mix doesn't change it
        let research = getBuyableAmount('l', 11).add(getBuyableAmount('l', 12));

        let fromProjects = projects.gt(0) ? projects.pow(1.05) : new Decimal(0);
        let fromModules = modules.gt(0) ? modules.pow(1.75) : new Decimal(0);
        let fromResearch = research.gt(0) ? research.pow(0.5) : new Decimal(0);
        let fromData = hasUpgrade('dev', 25) ? upgradeEffect('dev', 25) : new Decimal(0);

        let baseOR = fromProjects.add(fromModules).add(fromResearch).add(fromData);

        // Rating is never spent, the buyables just need you to reach their cost
        return {
            total: baseOR,
            fromProjects: fromProjects,
            fromModules: fromModules,
            fromResearch: fromResearch,
            fromData: fromData,
            projectsCount: projects,
            modulesCount: modules,
            researchCount: research
        };
    },

    tabFormat: {
        "Overview": {
            buttonStyle: { "border-radius": "12px", "padding": "5px 15px" },
            content: [
                "main-display",
                "blank",
                "prestige-button",
                "blank",
                "hr",
                "blank",
                
                ["bar", "taskBar"], 
                "blank",
                ["display-text", function() {
                    let taskRate = new Decimal(player.hq.points || 0).times(getTaskMultiplier()).times(getCaffeineMult()).times(getGearHQMult());
                    let currentTimeLimit = layers.hq.timerMax(); 
                    
                    let timeString = "";
                    if (currentTimeLimit.lt(1)) {
                        let msValue = currentTimeLimit.times(1000).floor();
                        timeString = "every <b style='color: #E74C3C;'>" + formatWhole(msValue) + " ms</b>";
                    } else {
                        timeString = "every " + format(currentTimeLimit, 2) + " seconds";
                    }
                    return "<span class='info-text'>Employees complete: <b style='color: #27AE60;'>+" +
                           formatWhole(taskRate) + " Tasks</b> " + timeString + "</span>";
                }],
                function() {
                    if (!hqTwistActive()) return "";
                    let caffeine = "Caffeine: <b style='color: #8B4513;'>" + formatWhole(player.hq.caffeine) + "</b> (x" + format(getCaffeineMult(), 2) + " tasks)<br>" +
                        "<span class='info-text'>Every cycle each Employee drinks " + CUPS_PER_EMPLOYEE + " Coffee Cup</span>";
                    return ["column", ["blank", ["display-text", caffeine]]];
                },
                "blank",
                ["display-text", function() {
                    return "Completed Projects: <h3 style='color: #e6b14e; display: inline;'>" + formatWhole(player.hq.projects) + "</h3><br>" +
                           "<span class='info-text'>Best Project: " + formatWhole(player.hq.bestProjects) + "</span>";
                }],
                "blank",
                "hr",
                "blank",
                "milestones",
            ]
        },
        "Upgrades": {
            buttonStyle: { "border-radius": "12px", "padding": "5px 15px" },
            content: [
                "main-display",
                "blank",
                ["display-text", "<h3>Corporate Upgrades</h3>"],
                ["display-text", function() {
                    return "<span class='info-text'>Reach the required <b>Completed Projects</b> to buy upgrades, they are not spent.</span><br>" +
                           "Current: <b style='color: #e6b14e;'>" + formatWhole(player.hq.projects) + " Projects</b> Available";
                }],
                "blank",
                "hr",
                "blank",
                "upgrades", 
            ]
        },
        "Optimization": {
            unlocked() { return hasMilestone('hq', 7) },
            buttonStyle: { "border-radius": "12px", "padding": "5px 15px" },
            content: [
                "main-display",
                "blank",
                ["display-text", function() {
                    let data = layers.hq.getOR();

                    return `<h2>Optimization Rating: <span style="color: #bf0202;">${format(data.total, 2)}</span></h2>
                    <div style="font-family: monospace; max-width: 650px; margin: 10px auto; text-align: left; background: rgba(204, 46, 46, 0.05); border: 1px solid #bf0202; padding: 12px; border-radius: 6px; line-height: 1.6; color: #DFE4EA;">
                        <b>Current Breakdown:</b><br>
                       • Projects:  <span style="color: #bf0202;">+${format(data.fromProjects, 2)}</span>  (${formatWhole(data.projectsCount)} Completed)<br>
                        • Developed:    <span style="color: #bf0202;">+${format(data.fromModules, 2)}</span>  (${formatWhole(data.modulesCount)} Modules Discovered)<br>
                        • Research Points:  <span style="color: #bf0202;">+${format(data.fromResearch, 2)}</span>  (${formatWhole(data.researchCount)} Research Points)<br>
                        ${hasUpgrade('dev', 25) ? `• Cloud Data:  <span style="color: #bf0202;">+${format(data.fromData, 2)}</span>  (${format(player.dev.data)} Data)<br>` : ''}
                    </div>`;
                }],
                "blank",
                "hr",
                "blank",
                ["display-text", "<h3>Optimization Buyables</h3>"],
                "blank",
                "buyables", 
                "blank",
            ]
        }
    },

    update(diff) {
        if (getBuyableAmount('hq', 11).gt(23)) setBuyableAmount('hq', 11, new Decimal(23)); // Friction Reduction cap (older saves)
        if (player.g.bestOpt && player.g.bestOpt[11] > 23) player.g.bestOpt[11] = 23;
        if (getBuyableAmount('hq', 12).gt(50)) setBuyableAmount('hq', 12, new Decimal(0)); // Dairy Expansion was uncapped and broke Milk, those saves buy it again
        if (player.g.bestOpt && player.g.bestOpt[12] > 50) player.g.bestOpt[12] = 0;
        if (getBuyableAmount('hq', 12).gt(23)) setBuyableAmount('hq', 12, new Decimal(23));
        if (player.g.bestOpt && player.g.bestOpt[12] > 23) player.g.bestOpt[12] = 23;
        // saves broken by the uncapped Dairy Expansion: Milk starts over instead of staying NaN or Infinity
        if (!player.c.milk.eq(player.c.milk) || player.c.milk.mag === Infinity) player.c.milk = new Decimal(0);
        if (!player.hq.unlocked) return;
        let maxTime = new Decimal(layers.hq.timerMax()).toNumber();

        // in trials the task cycle runs on real time, trial speed doesn't speed it up (for now)
        player.hq.taskTimer = Number(player.hq.taskTimer || 0) + Number(inTrial() ? diff / getTrialSpeed() : diff);

        if (player.hq.taskTimer >= maxTime) {
            // A long tick (like offline time) can hold several cycles, and leftover time carries over
            let cycles = Math.floor(player.hq.taskTimer / maxTime);
            player.hq.taskTimer -= cycles * maxTime;

            let employeeCount = new Decimal(player.hq.points || 0);
            if (inTrial()) {
                let drunk = employeeCount.times(CUPS_PER_EMPLOYEE * cycles).min(player.c.points).floor();
                player.c.points = player.c.points.sub(drunk);
                let perCup = hasUpgrade('g', 26) ? upgradeEffect('g', 26) : new Decimal(1);
                if (hasUpgrade('jb', 44)) perCup = perCup.times(upgradeEffect('jb', 44));
                player.hq.caffeine = player.hq.caffeine.add(drunk.times(perCup));
            }
            let totalTaskGain = employeeCount.times(getTaskMultiplier()).times(getCaffeineMult()).times(getGearHQMult()).times(cycles);
            player.hq.tasks = new Decimal(player.hq.tasks || 0).add(totalTaskGain);

            let required = new Decimal(layers.hq.tasksNeeded());
            while (player.hq.tasks.gte(required)) {
                player.hq.tasks = player.hq.tasks.sub(required);
                player.hq.projects = new Decimal(player.hq.projects || 0).add(1);

                if (player.hq.projects.gt(player.hq.bestProjects)) {
                    player.hq.bestProjects = player.hq.projects;
                }
                required = new Decimal(layers.hq.tasksNeeded());
            }

           
        }
        if (hasMilestone('hq', 0) && !inTrial()) { 
            player.s.points = player.s.points.max(2);
        }
        if (hasMilestone('hq', 1) && !inTrial()) { 
            player.s.points = player.s.points.max(3);
        }
        if (hasMilestone('hq', 2) && !inTrial()) { 
            player.s.points = player.s.points.max(4);
        }
        if (hasMilestone('hq', 3) && !inTrial()) { 
            player.s.points = player.s.points.max(5);
        }
        // The 6th Star has to be bought once, after that HQ resets keep it
        if (player.s.points.gte(6)) player.dev.sixthStar = true;
        if (hasMilestone('dev', 9) && player.dev.sixthStar) {
            player.s.points = player.s.points.max(6);
        }
        if (hasMilestone('hq', 4) && !inTrial()) {
            autoBuyUpgradeRow('c', 6); // Row 4 Coffee Cups
            autoBuyUpgradeRow('c', 7); // Row 3 Milk
            autoBuyUpgradeRow('p', 3); // Row 3 Customers
        }
        if (hasMilestone('hq', 10) && !inTrial()) {
            for (let row = 1; row <= 3; row++) autoBuyUpgradeRow('w', row);
        }

    },

    

    

    tasksNeeded() {
        let currentProjects = player.hq.projects || new Decimal(0);
        let needed = new Decimal(10).times(new Decimal(1.75).pow(currentProjects));

        if (hasUpgrade('hq', 33)) needed = needed.div(upgradeEffect('hq', 33));

        return needed.max(1).floor();
    },

    bars: {
        taskBar: {
            direction: RIGHT,
            width: 400,
            height: 30,
            progress() {
               let maxTasks = layers.hq.tasksNeeded();
                return player.hq.tasks.div(maxTasks).min(1);
            },
            display() {
                let maxTasks = layers.hq.tasksNeeded();
                return "Progress: " + formatWhole(player.hq.tasks) + " / " + formatWhole(maxTasks) + " Tasks";
            },
            baseStyle: { "background-color": "#2C3E50" }, 
            fillStyle: { "background-color": "#27AE60" }, 
            borderStyle: { "border": "2px solid #7F8C8D" },
            textStyle: { "color": "#FFFFFF", "font-weight": "bold" },
        },
    },

    milestones: {
        0: {
            requirementDescription: "2 Projects Completed",
            done() { return player.hq.bestProjects.gte(2) },
            effectDescription() { return inTrial() ? "- -1s task completion" : "- Keep 2 stars on HQ reset<br> - -1s task completion<br> - ^1.2 Beans and ^1.1 Milk" },
            style() { return getMilestoneStyle(this) },
        },
        1: {
            requirementDescription: "3 Projects Completed",
            done() { return player.hq.bestProjects.gte(3) },
            effectDescription() { return inTrial() ? "- Caffeine boosts tasks +15% per OoM instead of +10%" : "- Keep 3 stars on HQ reset" },
            style() { return getMilestoneStyle(this) },
        },
        2: {
            requirementDescription: "5 Projects Completed",
            done() { return player.hq.bestProjects.gte(5) },
            effectDescription() { return (inTrial() ? "" : "- Keep 4 stars on HQ reset<br>") + " - -1s task completion" },
            unlocked() { return hasMilestone('hq', 1) },
            style() { return getMilestoneStyle(this) },
        },
        3: {
            requirementDescription: "9 Projects Completed",
            done() { return player.hq.bestProjects.gte(9) },
            effectDescription() { return inTrial() ? "- Jelly Beans x1.05 per Project this trial<br>Currently: x" + format(getHQProjectBeanMult(), 2) : " - Keep 5 stars on HQ reset <br> - Auto-collect Warehouse Permits" },
            unlocked() { return hasMilestone('hq', 2) },
            style() { return getMilestoneStyle(this) },
        },
        4: {
            requirementDescription: "10 Projects Completed",
            done() { return player.hq.bestProjects.gte(10) && !inTrial() }, // not in trials, so no pop-up either
            effectDescription: " - Auto-Buy the last rows of Coffee Cups, Milk, and Customers ",
            unlocked() { return hasMilestone('hq', 3) && !inTrial() }, // hidden in trials
            style() { return getMilestoneStyle(this) },
        },
        5: {
            requirementDescription: "12 Projects Completed",
            done() { return player.hq.bestProjects.gte(12) },
            effectDescription() { return inTrial() ? "- Unlock new researches<br>- Unlock Developments" : "- Auto-Buy Lab Upgrades<br>- Unlock Developments" },
            unlocked() { return hasMilestone('hq', 4) || (inTrial() && hasMilestone('hq', 3)) }, // in trials it follows the 9 Projects one
            style() { return getMilestoneStyle(this) },
        },
        6: {
            requirementDescription: "19 Projects Completed",
            done() { return player.hq.bestProjects.gte(19) },
            effectDescription: "- Unlock a new row of Warehouse upgrades",
            unlocked() { return hasMilestone('hq', 5) },
            style() { return getMilestoneStyle(this) },
        },
        7: {
            requirementDescription: "25 Projects Completed",
            done() { return player.hq.bestProjects.gte(25) },
            effectDescription: " - Unlock Optimization Tab<br> - Unlock Data Center",
            unlocked() { return hasMilestone('hq', 6) },
            style() { return getMilestoneStyle(this) },
        },
        8: {
            requirementDescription: "26 Projects Completed",
            done() { return player.hq.bestProjects.gte(26) },
            effectDescription() {
                return " - Employees boost Data<br>Currently: " + format(getEmployeeDataBoost()) + "x";
            },
            unlocked() { return hasMilestone('hq', 7) },
            style() { return getMilestoneStyle(this) },
        },
        9: {
            requirementDescription: "32 Projects Completed",
            done() { return player.hq.bestProjects.gte(32) },
            effectDescription: " - 5x Development Points",
            unlocked() { return hasMilestone('hq', 8) },
            style() { return getMilestoneStyle(this) },
        },
        10: {
            requirementDescription: "37 Projects Completed",
            done() { return player.hq.bestProjects.gte(37) },
            effectDescription: " - Auto-Buy Warehouse upgrades",
            unlocked() { return hasMilestone('hq', 9) && !inTrial() },
            style() { return getMilestoneStyle(this) },
        },
        11: {
            requirementDescription: "39 Projects Completed",
            done() { return player.hq.bestProjects.gte(39) },
            effectDescription: " - Improve Development Scaling 2.0 (Data ^0.5 -> ^0.85)<br> - Improve Employees are exhausting (0.2 -> 0.35 per Employee)",
            unlocked() { return hasMilestone('hq', 10) || (inTrial() && hasMilestone('hq', 9)) },
            style() { return getMilestoneStyle(this) },
        },
    },
    upgrades: {
        11: {
            title: "Efficiency Shift",
            description: "Reduces the task completion by 2 seconds.",
            cost: new Decimal(1),
            ...PROJECT_REQUIREMENT,
            unlocked() { return player.hq.unlocked },
            style() { return getUpgradeStyleHQ(this) }
        },
        12: {
            title: "Productivity",
            description: "Employees work double-time, completing 2 Tasks.",
            cost: new Decimal(2),
            ...PROJECT_REQUIREMENT,
            unlocked() { return hasUpgrade('hq', 11) },
            style() { return getUpgradeStyleHQ(this) }
        },
        13: {
            title: "Project Bean 2026",
            description: "Projects heavily boost Beans",
            cost: new Decimal(3),
            ...PROJECT_REQUIREMENT,
            effect() {
                let projectsCount = player.hq.projects;
                let Exponent = projectsCount.pow(1.5); 
                return new Decimal(2).pow(Exponent);
            },
            effectDisplay() { return format(this.effect()) + "x" },
            unlocked() { return hasUpgrade('hq', 12) },
            style() { return getUpgradeStyleHQ(this) }
        },
        14: {
            title: "Time is precious",
            description: "Reduces the task completion based on Employees.",
            cost: new Decimal(4),
            ...PROJECT_REQUIREMENT,
            effect() {
                let employees = player.hq.points;
                if (employees.lt(1)) return new Decimal(0);
                
                return employees.log10().times(0.5);
            },
            effectDisplay() { return "-" + format(this.effect(), 2) + "s" },
            unlocked() { return hasUpgrade('hq', 13) },
            style() { return getUpgradeStyleHQ(this) }
        },
        15: {
            title: "Productivity 2.0",
            description: "Employees work quadruple-time, completing 4 Tasks.",
            cost: new Decimal(5),
            ...PROJECT_REQUIREMENT,
            unlocked() { return hasUpgrade('hq', 14) },
            style() { return getUpgradeStyleHQ(this) }
        },
        16: {
            title: "Hard working pays they say",
            description: "Employees work octuple-time, completing 8 Tasks.",
            cost: new Decimal(6),
            ...PROJECT_REQUIREMENT,
            unlocked() { return hasUpgrade('hq', 15) },
            style() { return getUpgradeStyleHQ(this) }
        },
        21: {
            title: "Overclocked",
            description() { return inTrial() ? "2x Development Points." : "4x Drain." },
            cost: new Decimal(13),
            ...PROJECT_REQUIREMENT,
            effect() {
                return new Decimal(inTrial() ? 2 : 4);
            },
            unlocked() {
                return hasMilestone('hq', 5);
            },
            style() { return getUpgradeStyleHQ(this) }
        },
        22: {
            title: "OverTasked",
            description: "2x Tasks.",
            cost: new Decimal(14),
            ...PROJECT_REQUIREMENT,
            effect() {
                return new Decimal(2);
            },
            unlocked() {
                return hasUpgrade('hq', 21);
            },
            style() { return getUpgradeStyleHQ(this) }
        },
        23: {
            title: "This helps a lot actually",
            description: "Reduces the task completion by 0.5 seconds.",
            cost: new Decimal(16),
            ...PROJECT_REQUIREMENT,
            unlocked() {
                return hasUpgrade('hq', 22);
            },
            style() { return getUpgradeStyleHQ(this) }
        },
        24: {
            title: "Employees are exhausting",
            description: "Drain is multiplied based on Employees.",
            cost: new Decimal(19),
            ...PROJECT_REQUIREMENT,
            effect() {
                // 0.2 per Employee, the 39 Projects milestone makes it 0.35
                let perEmployee = hasMilestone('hq', 11) ? 0.35 : 0.2;
                return new Decimal(1).add(player.hq.points.times(perEmployee));
            },
            effectDisplay() { 
                return format(upgradeEffect(this.layer, this.id)) + "x" 
            },
            unlocked() {
                return hasUpgrade('hq', 23);
            },
            style() { return getUpgradeStyleHQ(this) }
        },
        25: {
            title: "Development Progress",
            description: "3x Development Points.",
            cost: new Decimal(21),
            ...PROJECT_REQUIREMENT,
            unlocked() {
                return hasUpgrade('hq', 24);
            },
            style() { return getUpgradeStyleHQ(this) }
        },
        26: {
            title: "Technological Overhaul",
            description: "Tasks based on Development Points.",
            cost: new Decimal(22),
            ...PROJECT_REQUIREMENT,
            effect() {
                return new Decimal(1).add(player.dev.points.add(1).log10());
            },
            effectDisplay() { 
                return format(upgradeEffect(this.layer, this.id)) + "x" 
            },
            unlocked() { 
                return hasUpgrade('hq', 25);
            },
            style() { return getUpgradeStyleHQ(this) } 
        },
        31: {
            title: "Speed up",
            description: "3x Drain.",
            cost: new Decimal(41),
            ...PROJECT_REQUIREMENT,
            unlocked() {
                return hasMilestone('dev', 6);
            },
            style() { return getUpgradeStyleHQ(this) }
        },
        32: {
            title: "Server Racks",
            description: "Employees multiply Data.",
            cost: new Decimal(42),
            ...PROJECT_REQUIREMENT,
            effect() {
                return new Decimal(1).add(player.hq.points.sqrt());
            },
            effectDisplay() { return format(this.effect()) + "x" },
            unlocked() { return hasUpgrade('hq', 31) },
            style() { return getUpgradeStyleHQ(this) }
        },
        33: {
            title: "Middle Management",
            description: "Projects need fewer Tasks based on Employees.",
            cost: new Decimal(44),
            ...PROJECT_REQUIREMENT,
            effect() {
                return new Decimal(1).add(player.hq.points.add(1).log10()).min(2.5);
            },
            effectDisplay() {
                let text = "/" + format(this.effect());
                if (this.effect().gte(2.5)) text += " (maxed)";
                return text;
            },
            unlocked() { return hasUpgrade('hq', 32) },
            style() { return getUpgradeStyleHQ(this) }
        },
        34: {
            title: "Corporate Synergy",
            description: "Drain is multiplied based on Optimization Rating.",
            cost: new Decimal(47),
            ...PROJECT_REQUIREMENT,
            effect() {
                return new Decimal(1).add(layers.hq.getOR().total.add(1).log10());
            },
            effectDisplay() { return format(this.effect()) + "x" },
            unlocked() { return hasUpgrade('hq', 33) },
            style() { return getUpgradeStyleHQ(this) }
        },
        35: {
            title: "Night Shift",
            description: "Reduces the task completion by 1 second.",
            cost: new Decimal(50),
            ...PROJECT_REQUIREMENT,
            unlocked() { return hasUpgrade('hq', 34) },
            style() { return getUpgradeStyleHQ(this) }
        },
        36: {
            title: "Coffee Conglomerate",
            description: "x1e3 Coffee Cups.",
            cost: new Decimal(57),
            ...PROJECT_REQUIREMENT,
            unlocked() { return hasUpgrade('hq', 35) },
            style() { return getUpgradeStyleHQ(this) }
        },
    },

    buyables: {
        rows: 1,
        cols: 2,

        11: {
            title: "Friction Reduction",
            purchaseLimit: new Decimal(23), // a power on Beans, stops at ^1.25
            cost(x) {
                let level = x || getBuyableAmount(this.layer, this.id);
                let baseScaling = new Decimal(1.1).pow(level);
                
                return new Decimal(88).times(baseScaling).floor();
            },
            
            canAfford() { 
                let currentOR = layers.hq.getOR().total;
                return currentOR.gte(this.cost());
            },
            buy() {
                setBuyableAmount(this.layer, this.id, getBuyableAmount(this.layer, this.id).add(1));
            },
            effect(x) {
                return new Decimal(1.01).pow(x).min(1.25);
            },
            display() { 
                let lvl = getBuyableAmount(this.layer, this.id);
                return "Exponentially boost Beans.\n\n" +
                       "Level: " + formatWhole(lvl) + "\n" +
                       (lvl.gte(23) ? "Fully Optimized" : "Cost: " + format(this.cost()) + " Rating") + "\n\n" +
                       "Effect: ^" + format(buyableEffect(this.layer, this.id))
            },
            unlocked() {
                return true;
            },
            style() {
                if (this.canAfford()) {
                    return { 
                        "background-color": "#bf0202", 
                        "color": "#000000", 
                        "box-shadow": "0 0 15px #bf0202, inset 0 0 10px rgba(255, 253, 253, 0.78)" 
                    };
                }
            },
        },
        12: {
            title: "Dairy Expansion",
            purchaseLimit: new Decimal(23), // a power on Milk, stops at ^1.25
            cost(x) { 
                let level = x || getBuyableAmount(this.layer, this.id);
                let baseScaling = new Decimal(1.1).pow(level);
                return new Decimal(110).times(baseScaling).floor();
            },
            canAfford() { 
                let currentOR = layers.hq.getOR().total;
                return currentOR.gte(this.cost());
            },
            buy() {
                setBuyableAmount(this.layer, this.id, getBuyableAmount(this.layer, this.id).add(1));
            },
            effect(x) {
                return new Decimal(1.01).pow(x).min(1.25);
            },
            display() { 
                let lvl = getBuyableAmount(this.layer, this.id);
                return "Exponentially boost Milk.\n\n" +
                       "Level: " + formatWhole(lvl) + "\n" +
                       (lvl.gte(23) ? "Fully Optimized" : "Cost: " + format(this.cost()) + " Rating") + "\n\n" +
                       "Effect: ^" + format(buyableEffect(this.layer, this.id), 2);
            },
            unlocked() {
                return hasMilestone('dev', 0);
            },
            style() {
                if (this.canAfford()) {
                    return { 
                        "background-color": "#bf0202", 
                        "color": "#000000", 
                        "box-shadow": "0 0 15px #bf0202, inset 0 0 10px rgba(255, 253, 253, 0.78)" 
                    };
                }
            },
        }
    }
    
    
})
