const WebSocket = require("ws");

const wss = new WebSocket.Server({ port: 8080 });

let player1 = null;
let player2 = null;
let waitingQueue = [];

function checkStartGame() {
  if (player1 && player2) {
    // Notify both players that the game is starting
    const startMsg = JSON.stringify({ type: "start" });
    player1.send(startMsg);
    player2.send(startMsg);
    console.log("Both players connected. Game started.");
  }
}

wss.on("connection", ws => {
  waitingQueue.push(ws);

  ws.on("message", msg => {
    try {
      const data = JSON.parse(msg.toString());

      if (data.type === "join") {
        // Assign player slots based on received data
        if (data.player === 1 && !player1) {
          player1 = ws;
          ws.playerId = 1;
          ws.send(JSON.stringify({ type: "role", player: 1 }));
          console.log("Player 1 connected");
        } else if (data.player === 2 && !player2) {
          player2 = ws;
          ws.playerId = 2;
          ws.send(JSON.stringify({ type: "role", player: 2 }));
          console.log("Player 2 connected");
        } else {
          ws.send(JSON.stringify({ type: "error", message: "Player slot taken or invalid" }));
          return;
        }

        checkStartGame();
      } else {
        // Relay messages only if both players are connected
        console.log(data)
        const target = ws === player1 ? player2 : player1;
        if (target && target.readyState === WebSocket.OPEN) {
          console.log("Sended")
          target.send(msg.toString());
        }
      }
    } catch (err) {
      ws.send(JSON.stringify({ type: "error", message: "Invalid JSON" }));
    }
  });

  ws.on("close", () => {
    console.log(`Player ${ws.playerId || '?'} disconnected`);
    if (ws === player1) player1 = null;
    if (ws === player2) player2 = null;

    // Optionally, reset waiting queue
    waitingQueue = waitingQueue.filter(w => w !== ws);
  });
});

console.log("WS server running");

