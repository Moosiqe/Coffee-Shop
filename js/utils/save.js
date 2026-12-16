// ************ Save stuff ************
let getModID = () => modInfo.id ?? `${modInfo.name.replace(/\s+/g, '-')}-${modInfo.author.replace(/\s+/g, '-')}`;

function save(force) {
	NaNcheck(player)
	if (NaNalert && !force) return
	localStorage.setItem(getModID(), btoa(unescape(encodeURIComponent(JSON.stringify(player)))));
	localStorage.setItem(getModID()+"_options", btoa(unescape(encodeURIComponent(JSON.stringify(options)))));

}
function startPlayerBase() {
	return {
		tab: layoutInfo.startTab,
		navTab: (layoutInfo.showTree ? layoutInfo.startNavTab : "none"),
		time: Date.now(),
		notify: {},
		versionType: getModID(),
		version: VERSION.num,
		beta: VERSION.beta,
		timePlayed: 0,
		keepGoing: false,
		hasNaN: false,

		points: modInfo.initialStartPoints,
		subtabs: {},
		lastSafeTab: (readData(layoutInfo.showTree) ? "none" : layoutInfo.startTab)
	};
}
function getStartPlayer() {
	playerdata = startPlayerBase();

	if (addedPlayerData) {
		extradata = addedPlayerData();
		for (thing in extradata)
			playerdata[thing] = extradata[thing];
	}

	playerdata.infoboxes = {};
	for (layer in layers) {
		playerdata[layer] = getStartLayerData(layer);

		if (layers[layer].tabFormat && !Array.isArray(layers[layer].tabFormat)) {
			playerdata.subtabs[layer] = {};
			playerdata.subtabs[layer].mainTabs = Object.keys(layers[layer].tabFormat)[0];
		}
		if (layers[layer].microtabs) {
			if (playerdata.subtabs[layer] == undefined)
				playerdata.subtabs[layer] = {};
			for (item in layers[layer].microtabs)
				playerdata.subtabs[layer][item] = Object.keys(layers[layer].microtabs[item])[0];
		}
		if (layers[layer].infoboxes) {
			if (playerdata.infoboxes[layer] == undefined)
				playerdata.infoboxes[layer] = {};
			for (item in layers[layer].infoboxes)
				playerdata.infoboxes[layer][item] = false;
		}

	}
	return playerdata;
}
function getStartLayerData(layer) {
	layerdata = {};
	if (layers[layer].startData)
		layerdata = layers[layer].startData();

	if (layerdata.unlocked === undefined)
		layerdata.unlocked = true;
	if (layerdata.total === undefined)
		layerdata.total = decimalZero;
	if (layerdata.best === undefined)
		layerdata.best = decimalZero;
	if (layerdata.resetTime === undefined)
		layerdata.resetTime = 0;
	if (layerdata.forceTooltip === undefined)
		layerdata.forceTooltip = false;

	layerdata.buyables = getStartBuyables(layer);
	if (layerdata.noRespecConfirm === undefined) layerdata.noRespecConfirm = false
	if (layerdata.clickables == undefined)
		layerdata.clickables = getStartClickables(layer);
	layerdata.spentOnBuyables = decimalZero;
	layerdata.upgrades = [];
	layerdata.milestones = [];
	layerdata.lastMilestone = null;
	layerdata.achievements = [];
	layerdata.challenges = getStartChallenges(layer);
	layerdata.grid = getStartGrid(layer);
	layerdata.prevTab = ""

	return layerdata;
}
function getStartBuyables(layer) {
	let data = {};
	if (layers[layer].buyables) {
		for (id in layers[layer].buyables)
			if (isPlainObject(layers[layer].buyables[id]))
				data[id] = decimalZero;
	}
	return data;
}
function getStartClickables(layer) {
	let data = {};
	if (layers[layer].clickables) {
		for (id in layers[layer].clickables)
			if (isPlainObject(layers[layer].clickables[id]))
				data[id] = "";
	}
	return data;
}
function getStartChallenges(layer) {
	let data = {};
	if (layers[layer].challenges) {
		for (id in layers[layer].challenges)
			if (isPlainObject(layers[layer].challenges[id]))
				data[id] = 0;
	}
	return data;
}
function getStartGrid(layer) {
	let data = {};
	if (! layers[layer].grid) return data
	if (layers[layer].grid.maxRows === undefined) layers[layer].grid.maxRows=layers[layer].grid.rows
	if (layers[layer].grid.maxCols === undefined) layers[layer].grid.maxCols=layers[layer].grid.cols

	for (let y = 1; y <= layers[layer].grid.maxRows; y++) {
		for (let x = 1; x <= layers[layer].grid.maxCols; x++) {
			data[100*y + x] = layers[layer].grid.getStartData(100*y + x)
		}
	}
	return data;
}

function fixSave() {
	defaultData = getStartPlayer();
	fixData(defaultData, player);

	for (layer in layers) {
		if (player[layer].best !== undefined)
			player[layer].best = new Decimal(player[layer].best);
		if (player[layer].total !== undefined)
			player[layer].total = new Decimal(player[layer].total);

		if (layers[layer].tabFormat && !Array.isArray(layers[layer].tabFormat)) {

			if (!Object.keys(layers[layer].tabFormat).includes(player.subtabs[layer].mainTabs))
				player.subtabs[layer].mainTabs = Object.keys(layers[layer].tabFormat)[0];
		}
		if (layers[layer].microtabs) {
			for (item in layers[layer].microtabs)
				if (!Object.keys(layers[layer].microtabs[item]).includes(player.subtabs[layer][item]))
					player.subtabs[layer][item] = Object.keys(layers[layer].microtabs[item])[0];
		}
	}
}
function fixData(defaultData, newData) {
	for (item in defaultData) {
		if (defaultData[item] == null) {
			if (newData[item] === undefined)
				newData[item] = null;
		}
		else if (Array.isArray(defaultData[item])) {
			if (newData[item] === undefined)
				newData[item] = defaultData[item];

			else
				fixData(defaultData[item], newData[item]);
		}
		else if (defaultData[item] instanceof Decimal) {
			if (newData[item] === undefined)
				newData[item] = defaultData[item];

			else
				newData[item] = new Decimal(newData[item]);
		}
		else if ((!!defaultData[item]) && (typeof defaultData[item] === "object")) {
			if (newData[item] === undefined || (typeof defaultData[item] !== "object"))
				newData[item] = defaultData[item];

			else
				fixData(defaultData[item], newData[item]);
		}
		else {
			if (newData[item] === undefined)
				newData[item] = defaultData[item];
		}
	}
}
function load() {
	let get = localStorage.getItem(getModID());

	if (get === null || get === undefined) {
		player = getStartPlayer();
		options = getStartOptions();
	}
	else {
		player = Object.assign(getStartPlayer(), JSON.parse(decodeURIComponent(escape(atob(get)))));
		fixSave();
		fixInfinities(player);
		reportRepairs(repairNaNs(player, getStartPlayer()));
		loadOptions();
	}

	if (options.offlineProd) {
		if (player.offTime === undefined)
			player.offTime = { remain: 0 };
		player.offTime.remain += (Date.now() - player.time) / 1000;
	}
	player.time = Date.now();
	versionCheck();
	changeTheme();
	changeTreeQuality();
	updateLayers();
	setupModInfo();

	setupTemp();
	updateTemp();
	updateTemp();
	updateTabFormats()
	loadVue();
}

function loadOptions() {
	let get2 = localStorage.getItem(getModID()+"_options");
	if (get2) 
		options = Object.assign(getStartOptions(), JSON.parse(decodeURIComponent(escape(atob(get2)))));
	else 
		options = getStartOptions()
	if (themes.indexOf(options.theme) < 0) theme = "default"
	fixData(options, getStartOptions())

}

function setupModInfo() {
	modInfo.changelog = changelog;
	modInfo.winText = winText ? winText : `Congratulations! You have reached the end and beaten this game, but for now...`;

}
function fixNaNs() {
	fixInfinities(player);
	NaNcheck(player);
}
function fixInfinities(data) {
	for (let key in data) {
		let value = data[key];
		if (value === Infinity || value === -Infinity) data[key] = Math.sign(value) * Number.MAX_VALUE;
		else if (value instanceof Decimal) {
			if (value.mag === Infinity || value.mag === -Infinity) data[key] = new Decimal(value.sign < 0 ? -Number.MAX_VALUE : Number.MAX_VALUE);
		}
		else if (value && (Array.isArray(value) || value.constructor === Object)) fixInfinities(value);
	}
}
function NaNcheck(data, path) {
	for (let item in data) {
		let where = path ? path + "." + item : item;
		if (data[item] == null) {
		}
		else if (Array.isArray(data[item])) {
			NaNcheck(data[item], where);
		}
		else if (data[item] !== data[item] || checkDecimalNaN(data[item])) {
			if (!NaNalert) {
				clearInterval(interval);
				NaNalert = true;
				alert("Invalid value found in player, named '" + where + "'. Please let the creator of this mod know! Refresh the page and it will be reset.")
				return
			}
		}
		else if (data[item] instanceof Decimal) {
		}
		else if ((!!data[item]) && (data[item].constructor === Object)) {
			NaNcheck(data[item], where);
		}
	}
}

function repairNaNs(data, defaults, path, fixed) {
	fixed = fixed || [];
	for (let key in data) {
		let value = data[key], def = defaults ? defaults[key] : undefined, where = path ? path + "." + key : key;
		if (value == null) continue;
		if (value !== value || checkDecimalNaN(value)) {
			let points = data.points;
			if ((key == "total" || key == "best") && points instanceof Decimal && points.eq(points)) data[key] = new Decimal(points);
			else if (def instanceof Decimal) data[key] = new Decimal(def);
			else if (typeof def == "number") data[key] = def;
			else data[key] = value instanceof Decimal ? new Decimal(0) : 0;
			fixed.push(where);
		}
		else if (Array.isArray(value) || value.constructor === Object) repairNaNs(value, def, where, fixed);
	}
	return fixed;
}
function reportRepairs(fixed) {
	if (!fixed.length) return;
	console.warn("Repaired NaN values:", fixed);
	setTimeout(() => alert("Some broken values in your save were reset: " + fixed.join(", ") + ". Please let the creator of this mod know!"), 500);
}
function chooseSaveMethod(action) {
	if (document.getElementById("saveMethodPopup")) return;
	let back = document.createElement("div");
	back.id = "saveMethodPopup";
	back.style.cssText = "position: fixed; inset: 0; z-index: 100000; background: rgba(0, 0, 0, 0.6); display: flex; align-items: center; justify-content: center;";
	let box = document.createElement("div");
	box.style.cssText = "background: #1a1a1a; border: 2px solid #ffffff; border-radius: 12px; padding: 16px 20px; text-align: center; color: #ffffff;";
	box.innerHTML = "<div style='margin-bottom: 12px;'>" + (action == "export" ? "Export to" : "Import from") + "</div>";
	let close = () => back.remove();
	back.onclick = e => { if (e.target == back) close() };
	for (let clip of [false, true]) {
		let b = document.createElement("button");
		b.className = "opt";
		b.textContent = clip ? "Clipboard" : "File";
		b.onclick = () => {
			close();
			if (action == "export") exportSave(clip);
			else importSave(clip ? prompt("Paste your save here") : undefined);
		};
		box.appendChild(b);
	}
	back.appendChild(box);
	document.body.appendChild(back);
}
const SAVE_PREFIX = "cs1:";
function stripDefaults(data, defaults) {
	for (let key in data) {
		if (!defaults || !(key in defaults)) continue;
		let value = data[key], def = defaults[key];
		if (value && def && value.constructor === Object && def.constructor === Object) {
			stripDefaults(value, def);
			if (Object.keys(value).length == 0) delete data[key];
		}
		else if (JSON.stringify(value) === JSON.stringify(def)) delete data[key];
	}
	return data;
}
function shortNumber(n) {
	if (!isFinite(n) || (Number.isInteger(n) && Math.abs(n) < 1e15)) return n;
	if (Math.abs(n) >= 1e15 || Math.abs(n) < 1) return Number(n.toPrecision(3));
	return Number(n.toFixed(2));
}
function shortNumberString(s) {
	if (/^-?\d+(\.\d+)?(e[+-]?\d+)?$/.test(s)) return String(shortNumber(Number(s)));
	let tower = s.match(/^(e+)(-?\d+(\.\d+)?(e[+-]?\d+)?)$/);
	if (tower) return tower[1] + Number(Number(tower[2]).toPrecision(8));
	return s;
}
function shortenNumbers(data) {
	for (let key in data) {
		let value = data[key];
		if (typeof value == "number") data[key] = shortNumber(value);
		else if (typeof value == "string") data[key] = shortNumberString(value);
		else if (value && typeof value == "object") shortenNumbers(value);
	}
	return data;
}
async function compressText(text) {
	let stream = new Blob([text]).stream().pipeThrough(new CompressionStream("deflate-raw"));
	let bytes = new Uint8Array(await new Response(stream).arrayBuffer());
	let bin = "";
	for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
	return btoa(bin);
}
async function decompressText(base64) {
	let bin = atob(base64), bytes = new Uint8Array(bin.length);
	for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
	let stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
	return await new Response(stream).text();
}
async function encodeExport() {
	if (typeof CompressionStream == "undefined") return btoa(JSON.stringify(player));
	let data = JSON.parse(JSON.stringify(player));
	if (data.jb && data.jb.inTrial && data.jb.saved) {
		let saved = JSON.parse(data.jb.saved);
		for (let layer in saved.layers) data[layer] = saved.layers[layer];
		data.points = saved.points;
		data.jb.inTrial = false;
		data.jb.saved = "";
		data.jb.trialTime = 0;
		data.tab = "jb";
	}
	stripDefaults(data, JSON.parse(JSON.stringify(getStartPlayer())));
	shortenNumbers(data);
	return SAVE_PREFIX + await compressText(JSON.stringify(data));
}
async function decodeImport(str) {
	if (!str.startsWith(SAVE_PREFIX)) return JSON.parse(atob(str));
	return JSON.parse(await decompressText(str.slice(SAVE_PREFIX.length)));
}
async function exportSave(clipboard = false) {
	let str = await encodeExport();
	if (clipboard) {
		copySaveText(str);
		return;
	}
	let date = new Date().toISOString().slice(0, 10);
	let link = document.createElement("a");
	link.href = URL.createObjectURL(new Blob([str], { type: "text/plain" }));
	link.download = "Coffee Shop Save " + date + ".txt";
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
	setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
function copySaveText(str) {
	let fallback = () => {
		let el = document.createElement("textarea");
		el.value = str;
		document.body.appendChild(el);
		el.select();
		document.execCommand("copy");
		document.body.removeChild(el);
		alert("Save copied to clipboard");
	};
	if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(str).then(() => alert("Save copied to clipboard"), fallback);
	else fallback();
}
async function importSave(imported = undefined, forced = false) {
	if (imported === undefined) {
		let input = document.createElement("input");
		input.type = "file";
		input.accept = ".txt,text/plain";
		input.onchange = () => {
			let file = input.files[0];
			if (!file) return;
			let reader = new FileReader();
			reader.onload = () => importSave(reader.result, forced);
			reader.readAsText(file);
		};
		input.click();
		return;
	}
	if (imported === null) return;
	imported = String(imported).replace(/[\s"'`]/g, "");
	if (imported == "") return;
	let data;
	try {
		data = await decodeImport(imported);
	} catch (e) {
		alert("That save couldn't be read. Make sure you copied the whole save.");
		return;
	}
	try {
		tempPlr = Object.assign(getStartPlayer(), data);
		if (tempPlr.versionType != getModID() && !forced && !confirm("This save appears to be for a different mod! Are you sure you want to import?"))
			return;
		player = tempPlr;
		player.versionType = getModID();
		fixSave();
		fixInfinities(player);
		repairNaNs(player, getStartPlayer());
		versionCheck();
		save(true);
		window.location.reload();
	} catch (e) {
		console.error(e);
		alert("That save was read, but loading it failed: " + e.message + ". Please let the creator of this mod know!");
		return;
	}
}
function versionCheck() {
	let setVersion = true;

	if (player.versionType === undefined || player.version === undefined) {
		player.versionType = getModID();
		player.version = 0;
	}

	if (setVersion) {
		if (player.versionType == getModID() && VERSION.num > player.version) {
			player.keepGoing = false;
			if (fixOldSave)
				fixOldSave(player.version);
		}
		player.versionType = getStartPlayer().versionType;
		player.version = VERSION.num;
		player.beta = VERSION.beta;
	}
}
var saveInterval = setInterval(function () {
	if (player === undefined)
		return;
	if (tmp.gameEnded && !player.keepGoing)
		return;
	if (options.autosave)
		save();
}, 5000);

window.onbeforeunload = () => {
    if (player.autosave) {
        save();
    }
};