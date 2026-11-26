let modInfo = {
	name: "Coffee Shop",
	author: "Moosiqe",
	pointsName: "Beans",
	modFiles: ["cups.js", "tree.js", "popularity.js", "barista.js", "stars.js", "lab.js", "warehouse.js", "headquarters.js", "achievements.js", "development.js"],

	discordName: "",
	discordLink: "",
	initialStartPoints: new Decimal (1), // Used for hard resets and new players
	offlineLimit: 1,  // In hours
}



// Set your version in num and name
let VERSION = {
	num: "0.2",
	name: "Headquarters",
}

let changelog = `<h1>Changelog:</h1><br>
	<h3>v0.1 | Release</h3><br>
		- 3 Layers.<br>
		- A lot of BEANS <br><br>
	<h3>v0.11 | Mandatory bug fixes + QoL Update </h3><br>
		- corrected lab ratios<br>
		- added presets once the recipe is found <br>
		- and other smaller changes<br><br>
	<h3>v0.2 | Headquarters Update</h3><br>
		- 2 new layers<br>
		- More Stars to collect <br>
		- New row of Warehouse upgrades <br>
		- Achievements! 30 of them <br><br>
		<b>Balance</b><br>
		- Rebalanced the whole game<br><br>
		<b>Fixes & QoL</b><br>
		- Star requirements now show the exact amount you need <br>
		- Customer, VIP and Milk per second displays now match the real gain <br>
		- Mixture Presets stay unlocked from the right milestone <br>
		- Obtained milestones are colored in their layer's color <br>
		- Lab auto-extract pays the right price for every level <br>
		- and other smaller fixes`

let winText = `Congratulations! You have reached the end and beaten this game, but for now...`

// If you add new functions anywhere inside of a layer, and those functions have an effect when called, add them here.
// (The ones here are examples, all official functions are already taken care of)
var doNotCallTheseFunctionsEveryTick = ["blowUpEverything"]

function getStartPoints(){
    return new Decimal(modInfo.initialStartPoints)
}

// Determines if it should show points/sec
function canGenPoints(){
	return true
}

// Colors an obtained milestone in its layer's color (like the bought upgrades)
function getMilestoneStyle(milestone) {
	if (!hasMilestone(milestone.layer, milestone.id)) return {}
	let color = tmp[milestone.layer].color
	return {
		"background-color": color,
		"color": "#000000",
		"box-shadow": "0 0 15px " + color + ", inset 0 0 10px rgba(255, 255, 255, 0.61)"
	}
}

// Buys every affordable upgrade in one row of a layer (row 3 = upgrades 31-35)
function autoBuyUpgradeRow(layer, row) {
	for (let col = 1; col <= 5; col++) {
		let id = row * 10 + col
		if (!hasUpgrade(layer, id) && canAffordUpgrade(layer, id)) buyUpgrade(layer, id)
	}
}

// Calculate points/sec!
function getPointGen() {
	if(!canGenPoints())
		return new Decimal(0)
	let gain = new Decimal(1)
    
	// --- Coffee Cups Upgrades ---
	if (hasUpgrade('c', 11)) gain = gain.times(upgradeEffect('c', 11))
	if (hasUpgrade('c', 12)) gain = gain.times(2)
	if (hasUpgrade('c', 13)) gain = gain.times(upgradeEffect('c', 13))
	if (hasUpgrade('c', 14)) gain = gain.times(4)
	if (hasUpgrade('c', 15)) gain = gain.times(upgradeEffect('c', 15))
	if (hasUpgrade('c', 21)) gain = gain.times(5)
	if (hasUpgrade('c', 22)) gain = gain.times(upgradeEffect('c', 22))
	if (hasUpgrade('c', 31)) gain = gain.times(upgradeEffect('c', 31))
	if (hasUpgrade('c', 32)) gain = gain.times(upgradeEffect('c', 32))
	if (hasUpgrade('c', 33)) gain = gain.times(upgradeEffect('c', 33))
	if (hasUpgrade('c', 64)) gain = gain.times(upgradeEffect('c', 64))
		
	
	// --- Popularity Upgrades & other ---
	//if (player.p.unlocked) {
        //let customerBoost = player.p.customers.times(0.1).add(1);
        //gain = gain.times(customerBoost);
    //}
	if (hasUpgrade('p', 11)) gain = gain.times(upgradeEffect('p', 11))
	if (hasUpgrade('p', 15)) {gain = gain.times(upgradeEffect('p', 15))}
	if (hasUpgrade('p', 22)) {gain = gain.times(upgradeEffect('p', 22))}
	if (hasUpgrade('p', 24)) {gain = gain.times(upgradeEffect('p', 24));}
	if (hasMilestone('p', 2)) {gain = gain.times("1e50");}
	// --- Barista Upgrades ---
	if (hasMilestone('b', 0)) {gain = gain.times(buyableEffect('b', 11))}

	// --- Milk Upgrades ---
	if (hasUpgrade('c', 41)) {gain = gain.times(upgradeEffect('c', 41))}
	if (hasUpgrade('c', 54)) {gain = gain.times(upgradeEffect('c', 54))}

	// --- Lab Upgrades ---
	gain = gain.times(buyableEffect('l', 51))

	// --- Star Upgrades ---
	if (player.s.points.gt(0)) {
		let starExponent = player.s.points.times(0.05).add(1);
		gain = gain.pow(starExponent);
	}
	// --- Warehouse Upgrades ---
	if (hasUpgrade('w', 11)) {gain = gain.times(upgradeEffect('w', 11))}
    
	// --- HQ Upgrades ---
	if (hasMilestone('hq', 0)) {gain = gain.pow(1.2)}
	if (hasUpgrade('hq', 13)) {gain = gain.times(upgradeEffect('hq', 13))}
	gain = gain.pow(buyableEffect('hq', 11))

	// --- Development Upgrades ---
	if (hasUpgrade('dev', 15)) {gain = gain.times(upgradeEffect('dev', 15))}
	if (hasUpgrade('dev', 22)) {gain = gain.times(upgradeEffect('dev', 22))}

	// --- Softcap ---
	gain = softcap(gain, new Decimal("1e5000"), new Decimal(0.1))
	return gain
}

// You can add non-layer related variables that should to into "player" and be saved here, along with default values
function addedPlayerData() { return {
}}

// Display extra things at the top of the page
var displayThings = [
]

// Determines when the game "ends"
function isEndgame() {
	return player.points.gte(new Decimal("e280000000"))
}



// Less important things beyond this point!

// Style for the background, can be a function
var backgroundStyle = {

}

// You can change this if you have things that can be messed up by long tick lengths
function maxTickLength() {
	return(10) // Default is 1 hour which is just arbitrarily large
}

// Use this if you need to undo inflation from an older version. If the version is older than the version that fixed the issue,
// you can cap their current resources with this.
function fixOldSave(oldVersion){
}
