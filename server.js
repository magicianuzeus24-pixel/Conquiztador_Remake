const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);

const io = new Server(server);

const PORT = process.env.PORT || 3000;

// PUBLICAM INTERFATA JOCULUI
app.use(express.static(__dirname));

let players = [];

io.on("connection", (socket) => {

    console.log("Un jucător s-a conectat:", socket.id);

    socket.on("join-game", (playerName) => {

        if (players.length >= 3) {
            socket.emit("game-full");
            return;
        }

        const player = {
            id: socket.id,
            name: playerName
        };

        players.push(player);

        io.emit("players-update", players);

        console.log(playerName + " a intrat în joc.");

    });

    socket.on("disconnect", () => {

        players = players.filter(
            player => player.id !== socket.id
        );

        io.emit("players-update", players);

        console.log("Un jucător s-a deconectat.");

    });

});

server.listen(PORT, "0.0.0.0", () => {
    console.log("CONQUIZTADOR REMAKE rulează pe portul " + PORT);
});