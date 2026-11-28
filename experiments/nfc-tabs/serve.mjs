import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const page = await readFile(new URL("./index.html", import.meta.url));
createServer((req, res) => {
  if (new URL(req.url, "http://localhost").pathname !== "/") {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }).end(page);
}).listen(8767, "127.0.0.1", () => console.log("http://127.0.0.1:8767/"));
