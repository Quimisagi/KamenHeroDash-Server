const WebSocket = require("ws");

const wss = new WebSocket.Server({ port: 8080 });

let player1 = null;
let player2 = null;

wss.on("connection", ws => {
  // Assign player slots
  if (!player1) {
    player1 = ws;
    ws.playerId = 1;
    console.log("Player 1 connected");
    ws.send(JSON.stringify({ type: "role", player: 1 }));
  } else if (!player2) {
    player2 = ws;
    ws.playerId = 2;
    console.log("Player 2 connected");
    ws.send(JSON.stringify({ type: "role", player: 2 }));
  } else {
    ws.send(JSON.stringify({ type: "error", message: "Server full" }));
    ws.close();
    return;
  }

  ws.on("message", msg => {
    console.log(`From P${ws.playerId}:`, msg.toString());

    // Relay only to the other player
    const target = ws === player1 ? player2 : player1;
    if (target && target.readyState === WebSocket.OPEN) {
      target.send(msg.toString());
    }
  });

  ws.on("close", () => {
    console.log(`Player ${ws.playerId} disconnected`);

    if (ws === player1) player1 = null;
    if (ws === player2) player2 = null;
  });
});

console.log("WS server running on ws://localhost:8080");
