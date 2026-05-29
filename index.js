const http = require("http");
const net = require("net");

const SERVER_PORT = 8080;

const TARGET_HOST = "94.23.123.122";
const TARGET_PORT = 22;

const server = http.createServer();

server.keepAliveTimeout = 60000;
server.headersTimeout = 65000;

server.on("upgrade", (req, socket, head) => {

    console.log("WebSocket/VPN connected");

    const target = net.connect(
        TARGET_PORT,
        TARGET_HOST,
        () => {

            socket.write(
                "HTTP/1.1 101 Switching Protocols\r\n" +
                "Upgrade: websocket\r\n" +
                "Connection: Upgrade\r\n" +
                "\r\n"
            );

            // Forward initial data if exists
            if (head && head.length > 0) {
                target.write(head);
            }

            // Client -> Target
            socket.pipe(target);

            // Target -> Client
            target.pipe(socket);
        }
    );

    // TCP KeepAlive
    target.setKeepAlive(true, 30000);

    // Disable Nagle
    target.setNoDelay(true);

    socket.setKeepAlive(true, 30000);
    socket.setNoDelay(true);

    target.on("error", (err) => {
        console.log("Target error:", err.message);
        socket.destroy();
    });

    socket.on("error", (err) => {
        console.log("Socket error:", err.message);
        target.destroy();
    });

    target.on("close", () => {
        socket.destroy();
    });

    socket.on("close", () => {
        target.destroy();
    });

});

server.on("request", (req, res) => {

    if (req.url === "/health") {

        res.writeHead(200, {
            "Content-Type": "text/plain"
        });

        res.end("OK");

        return;
    }

    res.writeHead(404);

    res.end("Not Found");
});

server.listen(SERVER_PORT, "0.0.0.0", () => {

    console.log(
        `Proxy running on port ${SERVER_PORT}`
    );
});