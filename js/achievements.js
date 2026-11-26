const hasGottenAchievement = { 
    "background-color": "#ffcc00", 
    "color": "#ffffff",
    "box-shadow": "0 0 15px rgb(246, 206, 97), inset 0 0 10px rgba(255, 248, 233, 0.61)"
};
function getAchievement(upgrade) {
    return hasAchievement(upgrade.layer, upgrade.id) ? hasGottenAchievement : {};
}
addLayer("a", {
    name: "Achievements",
    symbol: "🏆",
    row: "side",
    position: 0,
    color: "#ffcc00",
    
    
    startData() { return {
        unlocked: true,
    }},
    type: "none",
    tooltip() {
        let earned = player.a.achievements.length;
        return formatWhole(earned) + " Achievements";
    },
    nodeStyle: {
        "width": "75px",
        "height": "75px", 
    },
    layerShown() { return true },
  
    tabFormat: [
        "blank",
        ["display-text", "<h2>Trophy Room</h2>"],
        ["display-text", "Completing a row of Achievements, unlocks the next one!"],
        ["display-text", function() {
            let earned = player.a.achievements.length;
            let total = Object.keys(layers.a.achievements).filter(key => !isNaN(key)).length;
            let isMaxed = earned >= total;
            
            return "<span style='font-size: 14px; color: " + (isMaxed ? "#2ECC71" : "#BDC3C7") + ";'>" +
            "Progress: <b style='color: #F1C40F;'>" + earned + "</b> / <b>" + total + " Achievements Completed</b>"
        }],
        "blank",
        "hr",
        "blank",
        "achievements", 
    ],

    achievements: {
        rows() {
            if (hasAchievement('a', 46)) return 5;
            if (hasAchievement('a', 36)) return 4;
            if (hasAchievement('a', 26)) return 3;
            if (hasAchievement('a', 16)) return 2;
            return 1;
        },
        cols: 6,
        
        11: {
            name: "First Brew",
            done() { return player.c.points.gte(1) },
            tooltip: "Set your first Coffee Cup.",
            style: {"visibility": "visible !important"},
            
        },
        12: {
            name: "Bulk Order",
            done() { return player.c.points.gte(10) }, 
            tooltip: "Own 10 Coffee Cups.",
            style: {"visibility": "visible !important"},
        },
        13: {
            name: "Getting Busy", 
            done() { return player.p ? player.p.customers.gte(100) : false },
            tooltip: "Get 100 Customers.",
            style: {"visibility": "visible !important"}
        },
        14: {
            name: "Lets get some help",
            done() { return player.b && player.b.points.gte(1) },
            tooltip: "Hire 1 Barista.",
            style: {"visibility": "visible !important"}
        },
        15: {
            name: "Milk is on the way",
            done() { return hasUpgrade('c', 24) },
            tooltip: "Unlock Milk.",
            style: {"visibility": "visible !important"}
        },
        16: {
            name: "Popularity is something",
            done() { return player.p && player.p.points.gte(5) },
            tooltip: "Have 5 Popularity.",
            style: {"visibility": "visible !important"}
        },
        21: {
            name: "1 Star review",
            done() { return player.s.points.gte(1) },
            tooltip: "Unlock Stars.",
            style: {"visibility": "visible !important"},
        },
        22: {
            name: "Lab Amateur",
            done() { return player.l.researchPoints.gte(11) },
            tooltip: "Start experimenting with Recipes (11 Research Points).",
            style: {"visibility": "visible !important"},
            
        },
        23: {
            name: "You got a lot beans now",
            done() { return player.points.gte("1e100") },
            tooltip: "Get 1e100 Beans.",
            style: {"visibility": "visible !important"},
        },
        24: {
            name: "2 Star review",
            done() { return player.s.points.gte(2) },
            tooltip: "Have 2 Stars.",
            style: {"visibility": "visible !important"},
        },
        25: {
            name: "VIP's in the building",
            done() { return player.p ? player.p.vipCustomers.gte(1) : false },
            tooltip: "Get 1 VIP Customer.",
            style: {"visibility": "visible !important"},
        },
        26: {
            name: "VIP Party right?",
            done() { return player.b && player.b.points.gte(16) },
            tooltip: "Get 16 Baristas.",
            style: {"visibility": "visible !important"},
        },
        31: {
            name: "3 Star review",
            done() { return player.s.points.gte(3) },
            tooltip: "Have 3 Stars.",
            style: {"visibility": "visible !important"},
        },
        32: {
            name: "Do you have a permit?",
            done() { return player.w.points.gte(1) },
            tooltip: "Get 1 Warehouse Permit.",
            style: {"visibility": "visible !important"},
        },
        33: {
            name: "Lab Intermediate",
            done() { return player.l.researchPoints.gte(500) },
            tooltip: "Have 500 Research Points.",
            style: {"visibility": "visible !important"},
        },
        34: {
            name: "4 Star review",
            done() { return player.s.points.gte(4) },
            tooltip: "Have 4 Stars.",
            style: {"visibility": "visible !important"},
        },
        35: {
            name: "Warehouse is fillin?",
            done() { return player.w.points.gte(20) },
            tooltip: "Get 20 Warehouse Permits.",
            style: {"visibility": "visible !important"},
        },
        36: {
            name: "5 Star review",
            done() { return player.s.points.gte(5) },
            tooltip: "Have 5 Stars.",
            style: {"visibility": "visible !important"},
        },
        41: {
            name: "Lets get some work done",
            done() { return player.hq.points.gte(1) },
            tooltip: "Get 1 Employee.",
            style: {"visibility": "visible !important"},
        },
        42: {
            name: "Together we can do it",
            done() { return player.hq ? player.hq.bestProjects.gte(2) : false },
            tooltip: "Get 2 Projects.",
            style: {"visibility": "visible !important"},
        },
        43: {
            name: "We're family now",
            done() { return player.hq.points.gte(10) },
            tooltip: "Get 10 Employees.",
            style: {"visibility": "visible !important"},
        },
        44: {
            name: "Time for action",
            done() { return hasMilestone('hq', 5) },
            tooltip: "Unlock Developments",
            style: {"visibility": "visible !important"},
        },
        45: {
            name: "Development has started",
            done() { return hasUpgrade('dev', 11) },
            tooltip: `Get upgrade "Development Boost"`,
            style: {"visibility": "visible !important"},
        },
        46: {
            name: "We're Growing",
            done() { return player.dev.points.gte(1000) },
            tooltip: "Have 1000 DP",
            style: {"visibility": "visible !important"},
        },
        51: {
            name: "Big Data",
            done() { return player.dev.data.gte(1e6) },
            tooltip: "Have 1,000,000 Data.",
            style: {"visibility": "visible !important"},
        },
        52: {
            name: "Corporate Family",
            done() { return player.hq.points.gte(25) },
            tooltip: "Get 25 Employees.",
            style: {"visibility": "visible !important"},
        },
        53: {
            name: "Head in the Clouds",
            done() { return hasUpgrade('dev', 25) },
            tooltip: `Get upgrade "Cloud Computing"`,
            style: {"visibility": "visible !important"},
        },
        54: {
            name: "Smart Brewing",
            done() { return hasUpgrade('dev', 26) },
            tooltip: `Get upgrade "Machine Learning"`,
            style: {"visibility": "visible !important"},
        },
        55: {
            name: "Pipeline Dreams",
            done() { return hasUpgrade('hq', 36) },
            tooltip: `Get upgrade "Coffee Conglomerate"`,
            style: {"visibility": "visible !important"},
        },
        56: {
            name: "6 Star review",
            done() { return player.s.points.gte(6) },
            tooltip: "Have 6 Stars.",
            style: {"visibility": "visible !important"},
        },

        },
    }


   
);