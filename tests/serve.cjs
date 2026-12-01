const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path");
const root = path.resolve(process.env.POWER_KIDS_TEST_DIST || "dist");
http
  .createServer((req, res) => {
    const p = path.resolve(
      root,
      "." + new URL(req.url, "http://localhost").pathname,
    );
    if (!p.startsWith(root + path.sep) && p !== root) {
      res.writeHead(403);
      return res.end();
    }
    const target =
      fs.existsSync(p) && fs.statSync(p).isFile()
        ? p
        : path.join(root, "index.html");
    res.setHeader(
      "Content-Type",
      {
        ".js": "application/javascript",
        ".html": "text/html",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".ttf": "font/ttf",
      }[path.extname(target)] || "application/octet-stream",
    );
    fs.createReadStream(target).pipe(res);
  })
  .listen(Number(process.env.POWER_KIDS_TEST_PORT || 3000), "127.0.0.1");
