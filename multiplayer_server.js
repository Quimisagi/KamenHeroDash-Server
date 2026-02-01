const WebSocket = require("ws");

const wss = new WebSocket.Server({ port: 8080 });

let player1 = null;
let player2 = null;
let player1Code = null;

function checkStartGame() {
  if (player1 && player2) {
    const startMsg = JSON.stringify({ type: "start" });
    player1.send(startMsg);
    player2.send(startMsg);
    console.log("Both players connected. Game started.");
  }
}

wss.on("connection", ws => {
  ws.on("message", msg => {
    try {
      const data = JSON.parse(msg.toString());

      if (data.type === "join") {
        if (data.player === 1 && !player1) {
          player1 = ws;
          ws.playerId = 1;
          ws.send(JSON.stringify({ type: "role", player: 1 }));
          console.log("Player 1 connected, waiting for code...");
        } else if (data.player === 2) {
          if (!player1) {
            ws.send(JSON.stringify({ type: "error", message: "Player 1 not connected yet" }));
            return;
          }
          ws.pending = true; // temporarily hold player 2 until code is verified
          ws.send(JSON.stringify({ type: "info", message: "Waiting for code verification" }));
          console.log("Player 2 attempting to connect");
        } else {
          ws.send(JSON.stringify({ type: "error", message: "Player slot taken or invalid" }));
          return;
        }
      } else if (data.type === "code") {
        if (ws === player1) {
          player1Code = data.value;
          console.log(`Player 1 code set: ${player1Code}`);
        } else if (ws.pending) {
          if (data.value == player1Code) {
            player2 = ws;
            ws.playerId = 2;
            ws.pending = false;
            ws.send(JSON.stringify({ type: "role", player: 2 }));
            console.log("Player 2 code matched. Connected.");
            checkStartGame();
          } else {
            ws.send(JSON.stringify({ type: "error", message: "Incorrect code" }));
            ws.close();
            console.log("Player 2 provided wrong code, connection closed.");
          }
        }
      } else {
        // Relay messages only if both players are connected
        const target = ws === player1 ? player2 : player1;
        if (target && target.readyState === WebSocket.OPEN) {
          target.send(msg.toString());
        }
      }

    } catch (err) {
      ws.send(JSON.stringify({ type: "error", message: "Invalid JSON" }));
    }
  });

  ws.on("close", () => {
    console.log(`Player ${ws.playerId || '?'} disconnected`);
    if (ws === player1) {
      player1 = null;
      player1Code = null;
      if (player2) {
        player2.send(JSON.stringify({ type: "error", message: "Player 1 disconnected" }));
        player2.close();
        player2 = null;
      }
    }
    if (ws === player2) player2 = null;
  });
});

console.log("WS server running");
