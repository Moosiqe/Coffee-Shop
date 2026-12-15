let modInfo = {
	name: "Coffee Shop",
	author: "Moosiqe",
	pointsName: "Beans",
	modFiles: ["cups.js", "tree.js", "popularity.js", "barista.js", "stars.js", "lab.js", "warehouse.js", "headquarters.js", "achievements.js", "development.js", "jellybean.js", "research.js", "gears.js", "shards.js"],

	discordName: "",
	discordLink: "",
	initialStartPoints: new Decimal (1), // Used for hard resets and new players
	offlineLimit: 1,  // In hours
}



// Set your version in num and name
let VERSION = {
	num: "0.33",
	name: "Jelly Bean",
}

// newest first. info: the important part, always shown. more: behind the ? button
let changelog = [
	{
		version: "v0.33", name: "Feedback Changes",
		info: "- QoL changes",
		more: "- Lab Assistant research now gives x1.25 Tips instead of serving the first customer<br>" +
			"- Extra Barista goes up to level 10<br>" +
			"- Reordered Crystal Upgrades<br>" +
			"- Added a Respec button for Crystal Upgrades, with a 10 minute cooldown<br>" +
			"- Reset buttons have a short cooldown to prevent double resets<br>" +
			"- Export and Import let you choose between a file or the clipboard",
	},
	{
		version: "v0.32", name: "Bug fixes + Rebalance",
		info: "- Fixed NaN and game complete screens after long trials<br>- Fixed the game freezing late in trials",
		more: "<b>Balance</b><br>- Rebalanced late game Milk and Customers<br>- Trials last up to 30 minutes, 15 with Fast Forward<br>- Rebalanced some late game upgrades and buyables<br><br>" +
			"<b>Fixes</b><br>" +
			"- Mobile scaling is off for now<br>" +
			"- and other smaller fixes",
	},
	{
		version: "v0.31", name: "Bug fixes + QoL Update",
		info: "- Lots of bugs fixed",
		more: "<b>Balance</b><br>- Bulk Beans keeps your Flavor Luck, and Flavor Luck mode gives x2 on top<br><br>" +
			"<b>Fixes & QoL</b><br>" +
			"- With all 3 shelves, Flavors go on the shelves by themselves<br>" +
			"- Saves are now exported and imported as a file<br>" +
			"- 5s cooldown before starting a new trial<br>" +
			"- Less lag on mobile<br>" +
			"- Buyables shrink to fit small screens<br>" +
			"- Fixed a NaN error after very long trials<br>" +
			"- and other smaller fixes",
	},
	{
		version: "v0.3", name: "Jelly Bean Update",
		info: "- 4 new layers<br>- 42 new Achievements",
		more: "<b>Balance</b><br>- Rebalanced HQ and Development<br><br>" +
			"<b>Options</b><br>- New node icons and shapes<br><br>" +
			"<b>Fixes</b><br>" +
			"- NaN issues<br>" +
			"- and other smaller fixes",
	},
	{
		version: "v0.2", name: "Headquarters Update",
		info: "- 2 new layers<br>- Achievements! 30 of them<br>- A Huge revamp",
		more: "<b>Balance</b><br>- Rebalanced the whole game<br><br>" +
			"<b>Fixes & QoL</b><br>" +
			"- Star requirements now show the exact amount you need<br>" +
			"- Customer, VIP and Milk per second displays now match the real gain<br>" +
			"- Mixture Presets stay unlocked from the right milestone<br>" +
			"- Lab auto-extract pays the right price for every level<br>" +
			"- and other smaller fixes",
	},
	{
		version: "v0.11", name: "Mandatory bug fixes + QoL Update",
		info: "- Bug fixes and quality of life",
		more: "- Corrected lab ratios<br>- Added presets once the recipe is found<br>- and other smaller changes",
	},
	{
		version: "v0.1", name: "Release",
		info: "- 3 Layers<br>- A lot of BEANS",
	},
]

let changelogOpen = {}

function changelogHtml() {
	let html = "<h1>Changelog</h1><br><br>"
	for (let entry of changelog) {
		let open = changelogOpen[entry.version]
		// same ? button as Trial Speed, onpointerdown so a redraw can't swallow the click
		let button = entry.more ? "<span onpointerdown=\"changelogOpen['" + entry.version + "'] = !changelogOpen['" + entry.version + "']\" style='display: inline-block; width: 18px; height: 18px; line-height: 16px; margin-left: 8px; vertical-align: middle; " +
			"border: 1.5px solid #ffffff; border-radius: 50%; color: #ffffff; font-size: 12px; text-align: center; cursor: pointer; box-sizing: border-box;'>?</span>" : ""
		html += "<h3>" + entry.version + " | " + entry.name + button + "</h3><br>" + entry.info + "<br>"
		if (open) html += "<div style='display: inline-block; margin-top: 6px; color: #BDC3C7; font-size: 13px;'>" + entry.more + "</div><br>"
		html += "<br>"
	}
	return html
}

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

// Buys every affordable upgrade in one row of a layer (row 3 = upgrades 31-39, missing ids are skipped)
function autoBuyUpgradeRow(layer, row) {
	for (let col = 1; col <= 9; col++) {
		let id = row * 10 + col
		if (!tmp[layer].upgrades[id]) continue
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
	if (hasMilestone('hq', 0) && !inTrial()) {gain = gain.pow(1.2)}
	if (hasUpgrade('hq', 13)) {gain = gain.times(upgradeEffect('hq', 13))}
	gain = gain.pow(buyableEffect('hq', 11))

	// --- Development Upgrades ---
	if (hasUpgrade('dev', 15)) {gain = gain.times(upgradeEffect('dev', 15))}
	if (hasUpgrade('dev', 22)) {gain = gain.times(upgradeEffect('dev', 22))}

	// --- Jelly Bean Flavors (only inside a trial) ---
	gain = gain.times(trialFlavorEffect("cherry"))
	if (!heatBoostsCups()) gain = gain.times(getHeatMult())
	gain = gain.times(getStreakMult())
	gain = gain.times(getBeanBoost())
	if (hasUpgrade('g', 24)) gain = gain.times(upgradeEffect('g', 24))
	gain = gain.pow(getBaristaEnergyPower())

	// --- Softcap ---
	gain = softcap(gain, new Decimal("1e5000"), new Decimal(0.1))
	if (inTrial()) gain = softcap(gain, new Decimal("1e5500"), new Decimal(0.1)) // a second one in trials, just past the Star 6 cost

	// Safety net: a broken (NaN) part would turn Beans into NaN for good, so skip this tick
	// and log the suspects once, so the console shows which one broke
	if (gain.isNan()) {
		if (!window.pointGenNaNLogged) {
			window.pointGenNaNLogged = true
			console.warn("Bean gain is NaN, parts:", {
				cherry: trialFlavorEffect("cherry").toString(), heat: getHeatMult().toString(), heatValue: player.jb.heat,
				streak: getStreakMult().toString(), beanBoost: getBeanBoost().toString(),
				energyPower: getBaristaEnergyPower(), energy: player.jb.energy,
				lab51: buyableEffect('l', 51).toString(), hq11: buyableEffect('hq', 11).toString(), b11: buyableEffect('b', 11).toString(),
				stars: player.s.points.toString(),
			})
		}
		return new Decimal(0)
	}
	return gain
}

// You can add non-layer related variables that should to into "player" and be saved here, along with default values
function addedPlayerData() { return {
	presetsFound: {}, // Mixture Presets you've found, kept forever (lab.js)
	realTimePlayed: 0, // time played without trial speed (Info tab)
}}

// Display extra things at the top of the page
var displayThings = [
	function() {
		if (!inTrial()) return ""
		return "<span style='color: #ff6ec7;'>Jelly Bean Trial: " + formatTrialTime(getTrialLength() - player.jb.trialTime) +
			" left | " + formatWhole(getJellyBeanBreakdown().total) + " Jelly Beans</span>"
	},
	function() {
		if (!inTrial()) return ""
		// the line is always there in a trial (empty without Hype), so the tree doesn't move when Hype starts
		if (player.jb.hypeTime <= 0) return "&nbsp;"
		return "<b style='color: #9b59b6;'>HYPE!</b> " + format(getHypeMult(), 2) + "x Customers for " + Math.ceil(player.jb.hypeTime) + "s"
	},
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
	// up to v0.2 trial speed also sped up Time Played, from the next update both count real time.
	// Real Time Played starts at their Time Played once, so both match
	if (oldVersion <= "0.2") player.realTimePlayed = player.timePlayed
}
