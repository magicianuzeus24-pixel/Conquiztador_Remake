const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

app.use(express.static(__dirname));

let players = [];
let owners = {};
let currentTurn = 0;

function sendGameState() {
    io.emit("game-state", {
        players: players,
        owners: owners,
        currentPlayerId: players.length
            ? players[currentTurn].id
            : null
    });
}

io.on("connection", (socket) => {

    console.log("Jucător conectat:", socket.id);

    socket.on("join-game", (playerName) => {

        if (players.some(p => p.id === socket.id)) return;

        if (players.length >= 3) {
            socket.emit("game-full");
            return;
        }

        players.push({
            id: socket.id,
            name: String(playerName).trim().slice(0, 20)
        });

        if (players.length === 1) currentTurn = 0;

        io.emit("players-update", players);
        sendGameState();

        console.log(playerName + " a intrat în joc.");
    });

    socket.on("conquer-county", (countyName) => {

        const playerIndex = players.findIndex(
            p => p.id === socket.id
        );

        if (playerIndex === -1) return;
        if (playerIndex !== currentTurn) return;
        if (typeof countyName !== "string") return;
        if (owners[countyName]) return;

        owners[countyName] = socket.id;

        currentTurn = (currentTurn + 1) % players.length;

        sendGameState();
    });

    socket.on("disconnect", () => {

        const oldLength = players.length;

        players = players.filter(p => p.id !== socket.id);

        if (players.length !== oldLength) {
            // Resetăm partida când se schimbă lista jucătorilor.
            owners = {};
            currentTurn = 0;

            io.emit("players-update", players);
            sendGameState();
        }

        console.log("Jucător deconectat:", socket.id);
    });
});

server.listen(PORT, "0.0.0.0", () => {
    console.log("CONQUIZTADOR REMAKE rulează pe portul " + PORT);
});