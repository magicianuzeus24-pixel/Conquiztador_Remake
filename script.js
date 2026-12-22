const gameScreen = document.getElementById("game-screen");

const startButton = document.getElementById("start-button");
const backButton = document.getElementById("back-button");

// =====================================
// AFISARE MENIU
// =====================================

function showMenu() {
    const menuScreen = document.getElementById("menu-screen");

    if (menuScreen) {
        menuScreen.classList.remove("hidden");
    }
}

function hideMenu() {
    const menuScreen = document.getElementById("menu-screen");

    if (menuScreen) {
        menuScreen.classList.add("hidden");
    }
}

// =====================================
// CONEXIUNE SERVER ONLINE
// =====================================

const socket = io();

let joinedOnline = false;
let onlinePlayers = [];

// =====================================
// PRIMIM LISTA JUCATORILOR
// =====================================

socket.on("players-update", function(players) {

    onlinePlayers = players;

    console.log("Jucători conectați:", players);

    const slots = [
        document.getElementById("name1"),
        document.getElementById("name2"),
        document.getElementById("name3")
    ];

    playerNames = [
        "",
        "Loc liber",
        "Loc liber",
        "Loc liber"
    ];

    slots.forEach(function(slot, index) {
        if (slot) {
            slot.textContent = "Așteaptă jucător...";
        }
    });

    players.forEach(function(player, index) {

        if (index < 3) {
            playerNames[index + 1] = player.name;

            if (slots[index]) {
                slots[index].textContent = player.name;
            }
        }

    });

    const turnMessage = document.getElementById("turn-message");

    if (turnMessage) {
        turnMessage.textContent =
            "Jucători conectați: " + players.length + "/3";
    }

});

// =====================================
// PARTIDA ESTE PLINA
// =====================================

socket.on("game-full", function() {

    alert("Partida este deja plină! Maximum 3 jucători.");

    joinedOnline = false;

    gameScreen.classList.add("hidden");
    showMenu();

});

// =====================================
// EROARE DE CONEXIUNE
// =====================================

socket.on("connect_error", function(error) {

    console.error("Eroare conexiune:", error);

    alert("Nu ne putem conecta la serverul online!");

    joinedOnline = false;

    gameScreen.classList.add("hidden");
    showMenu();

});

// =====================================
// HARTA ROMANIEI
// =====================================

let romaniaMap = null;
let mapLoaded = false;

let countyLayers = [];
let territoryOwners = [];

let currentPlayer = 1;

// =====================================
// NUMELE JUCATORILOR
// =====================================

let playerNames = [
    "",
    "Jucătorul 1",
    "Jucătorul 2",
    "Jucătorul 3"
];

// =====================================
// CULORILE JUCATORILOR
// =====================================

const neutralColor = "#3478b9";

const playerColors = {
    1: "#1677ff",
    2: "#e53935",
    3: "#f1c40f"
};

// =====================================
// PRELUARE NUME JUDET
// =====================================

function getCountyName(feature, index) {

    const properties = feature.properties || {};

    return properties.NAME_1 ||
           properties.name ||
           properties.NAME ||
           properties.county ||
           properties.judet ||
           properties.JUDET ||
           properties.nume ||
           properties.NUME ||
           "Județul " + (index + 1);
}

// =====================================
// ACTUALIZARE SCOR TERITORII
// =====================================

function updateTerritoryMessage() {

    const counts = [0, 0, 0, 0];
    let neutralCount = 0;

    territoryOwners.forEach(function(owner) {

        if (owner >= 1 && owner <= 3) {
            counts[owner]++;
        } else {
            neutralCount++;
        }

    });

    document.getElementById("score1").textContent = counts[1];
    document.getElementById("score2").textContent = counts[2];
    document.getElementById("score3").textContent = counts[3];

    document.getElementById("territory-message").textContent =
        playerNames[1] + ": " + counts[1] +
        " | " + playerNames[2] + ": " + counts[2] +
        " | " + playerNames[3] + ": " + counts[3] +
        " | Neutre: " + neutralCount;
}

// =====================================
// ACTUALIZARE MESAJ TURA
// =====================================

function updateTurnMessage() {

    document.getElementById("turn-message").textContent =
        "Este rândul lui " + playerNames[currentPlayer] + "!";
}

// =====================================
// CUCERIRE JUDET
// =====================================

function conquerCounty(index, countyName, layer) {

    if (territoryOwners[index] !== 0) {

        document.getElementById("turn-message").textContent =
            countyName + " este deja cucerit!";

        return;
    }

    territoryOwners[index] = currentPlayer;

    layer.setStyle({
        fillColor: playerColors[currentPlayer],
        color: "#ffffff",
        weight: 3,
        fillOpacity: 0.9
    });

    document.getElementById("turn-message").textContent =
        countyName + " a fost cucerit de " +
        playerNames[currentPlayer] + "!";

    updateTerritoryMessage();

    currentPlayer++;

    if (currentPlayer > 3) {
        currentPlayer = 1;
    }

    updateTurnMessage();
}

// =====================================
// RESETARE TERITORII
// =====================================

function resetTerritories() {

    currentPlayer = 1;

    territoryOwners = countyLayers.map(function() {
        return 0;
    });

    countyLayers.forEach(function(layer) {

        layer.setStyle({
            fillColor: neutralColor,
            color: "#ffffff",
            weight: 2,
            fillOpacity: 0.8
        });

    });

    updateTerritoryMessage();
    updateTurnMessage();
}

// =====================================
// INITIALIZARE HARTA ROMANIEI
// =====================================

async function initializeRomaniaMap() {

    if (!romaniaMap) {

        romaniaMap = L.map("romania-map", {
            zoomControl: true,
            attributionControl: false
        });

    }

    setTimeout(function() {
        romaniaMap.invalidateSize();
    }, 300);

    if (mapLoaded) {
        resetTerritories();
        return;
    }

    try {

        const response = await fetch("./romania-counties.geojson");

        if (!response.ok) {
            throw new Error("Fișierul GeoJSON nu a fost găsit!");
        }

        const romaniaData = await response.json();

        countyLayers = [];
        territoryOwners = [];

        const countiesLayer = L.geoJSON(romaniaData, {

            style: function() {

                return {
                    color: "#ffffff",
                    weight: 2,
                    fillColor: neutralColor,
                    fillOpacity: 0.8
                };

            },

            onEachFeature: function(feature, layer) {

                const index = countyLayers.length;
                const countyName = getCountyName(feature, index);

                countyLayers.push(layer);
                territoryOwners.push(0);

                layer.bindTooltip(countyName, {
                    permanent: true,
                    direction: "center",
                    className: "county-label",
                    opacity: 1
                });

                layer.on("click", function() {
                    conquerCounty(index, countyName, layer);
                });

            }

        });

        countiesLayer.addTo(romaniaMap);

        romaniaMap.fitBounds(countiesLayer.getBounds());

        mapLoaded = true;

        updateTerritoryMessage();
        updateTurnMessage();

        console.log("Harta României a fost încărcată!");
        console.log("Număr teritorii:", countyLayers.length);

    } catch(error) {

        console.error("EROARE HARTA:", error);

        document.getElementById("territory-message").textContent =
            "Eroare la încărcarea hărții!";

    }

}

// =====================================
// BUTON START ONLINE
// =====================================

startButton.addEventListener("click", function() {

    if (joinedOnline) {
        alert("Ești deja în sala online!");
        return;
    }

    const playerName =
        document.getElementById("player1").value.trim();

    if (playerName === "") {
        alert("Introdu numele tău!");
        return;
    }

    joinedOnline = true;

    if (!socket.connected) {
        socket.connect();
    }

    socket.emit("join-game", playerName);

    hideMenu();
    gameScreen.classList.remove("hidden");

    initializeRomaniaMap();

});

// =====================================
// BUTON INAPOI
// =====================================

backButton.addEventListener("click", function() {

    if (joinedOnline) {
        socket.disconnect();
        joinedOnline = false;
    }

    gameScreen.classList.add("hidden");
    showMenu();

});