var layoutInfo = {
    startTab: "c",
    startNavTab: "tree-tab",
	showTree: true,

    treeLayout: ""

    
}


// A "ghost" layer which offsets other layers in the tree
addNode("blank", {
    layerShown: "ghost",
}, 
)


addLayer("tree-tab", {
    tabFormat: [
        ["display-text", function() { return typeof chapterSwitch == "function" ? chapterSwitch(1) : "" }],
        ["tree", function() {return (layoutInfo.treeLayout ? layoutInfo.treeLayout : TREE_LAYERS)}],
    ],
    previousTab: "",
    leftTab: true,
})