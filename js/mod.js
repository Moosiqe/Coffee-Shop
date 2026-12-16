let modInfo = {
	name: "Coffee Shop",
	author: "Moosiqe",
	pointsName: "Beans",
	modFiles: [
		"tree.js",
		"Chapter 1/cups.js", "Chapter 1/popularity.js", "Chapter 1/barista.js", "Chapter 1/stars.js", "Chapter 1/lab.js", "Chapter 1/warehouse.js",
		"Chapter 1/headquarters.js", "achievements.js", "Chapter 1/development.js", "Chapter 1/jellybean.js", "Chapter 1/research.js",
		"Chapter 1/gears.js", "Chapter 1/shards.js",
	],

	discordName: "",
	discordLink: "",
	initialStartPoints: new Decimal (1),
	offlineLimit: 1,
}



let VERSION = {
	num: "0.34",
	name: "Jelly Bean",
}

let changelog = [
	{
		version: "v0.34", name: "Save Fixes",
		info: "- Fixed the game freezing with an Invalid value message<br>- Optimized the export file",
		more: "- The freeze came from very high passive gain breaking Coffee Cups<br>" +
			"- Broken values are reset when a save loads, and the message shows which value broke<br>" +
			"- Importing works again while the game is frozen<br>" +
			"- Old saves still import<br>" +
			"- Exporting during a trial saves your game from before the trial",
	},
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
		let button = entry.more ? "<span onpointerdown=\"changelogOpen['" + entry.version + "'] = !changelogOpen['" + entry.version + "']\" style='display: inline-block; width: 18px; height: 18px; line-height: 16px; margin-left: 8px; vertical-align: middle; " +
			"border: 1.5px solid #ffffff; border-radius: 50%; color: #ffffff; font-size: 12px; text-align: center; cursor: pointer; box-sizing: border-box;'>?</span>" : ""
		html += "<h3>" + entry.version + " | " + entry.name + button + "</h3><br>" + entry.info + "<br>"
		if (open) html += "<div style='display: inline-block; margin-top: 6px; color: #BDC3C7; font-size: 13px;'>" + entry.more + "</div><br>"
		html += "<br>"
	}
	return html
}

let winText = `Congratulations! You have reached the end and beaten this game, but for now...`

var doNotCallTheseFunctionsEveryTick = ["blowUpEverything"]

function getStartPoints(){
    return new Decimal(modInfo.initialStartPoints)
}

function canGenPoints(){
	return true
}

function getMilestoneStyle(milestone) {
	if (!hasMilestone(milestone.layer, milestone.id)) return {}
	let color = tmp[milestone.layer].color
	return {
		"background-color": color,
		"color": "#000000",
		"box-shadow": "0 0 15px " + color + ", inset 0 0 10px rgba(255, 255, 255, 0.61)"
	}
}

function autoBuyUpgradeRow(layer, row) {
	for (let col = 1; col <= 9; col++) {
		let id = row * 10 + col
		if (!tmp[layer].upgrades[id]) continue
		if (!hasUpgrade(layer, id) && canAffordUpgrade(layer, id)) buyUpgrade(layer, id)
	}
}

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
	if (inTrial()) gain = softcap(gain, new Decimal("1e5500"), new Decimal(0.1))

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

function addedPlayerData() { return {
	presetsFound: {},
	realTimePlayed: 0,
}}

function inChapter2() {
	return typeof perspectiveUnlocked == "function" && perspectiveUnlocked() && player.navTab == "space-tab"
}

var displayThings = [
	function() {
		if (!inTrial()) return ""
		return "<span style='color: #ff6ec7;'>Jelly Bean Trial: " + formatTrialTime(getTrialLength() - player.jb.trialTime) +
			" left | " + formatWhole(getJellyBeanBreakdown().total) + " Jelly Beans</span>"
	},
	function() {
		if (!inTrial()) return ""
		if (player.jb.hypeTime <= 0) return "&nbsp;"
		return "<b style='color: #9b59b6;'>HYPE!</b> " + format(getHypeMult(), 2) + "x Customers for " + Math.ceil(player.jb.hypeTime) + "s"
	},
]

function isEndgame() {
	return player.points.gte(new Decimal("e280000000"))
}



var backgroundStyle = {

}

function maxTickLength() {
	return(10)
}

function fixOldSave(oldVersion){
	if (oldVersion <= "0.2") player.realTimePlayed = player.timePlayed
}
