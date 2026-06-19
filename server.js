'use strict';

var http = require('http');
var fs = require('fs');
var path = require('path');
var childProcess = require('child_process');

var HOST = '127.0.0.1';
var PORT = Number(process.env.PORT || 4173);
var ROOT = __dirname;
var MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.hta': 'application/hta; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.bat': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8'
};

function safePath(urlPath) {
  var cleanPath = decodeURIComponent(urlPath.split('?')[0]).replace(/^\/+/, '') || 'index.html';
  var filePath = path.normalize(path.join(ROOT, cleanPath));
  if (filePath.indexOf(ROOT) !== 0) return null;
  return filePath;
}

function send(res, status, body, type) {
  res.writeHead(status, { 'Content-Type': type || 'text/plain; charset=utf-8' });
  res.end(body);
}

var server = http.createServer(function (req, res) {
  var filePath = safePath(req.url);
  if (!filePath) return send(res, 403, 'Forbidden');
  fs.stat(filePath, function (statError, stat) {
    if (statError) return send(res, 404, 'File not found');
    if (stat.isDirectory()) filePath = path.join(filePath, 'index.html');
    fs.readFile(filePath, function (readError, content) {
      if (readError) return send(res, 500, 'Cannot read file');
      send(res, 200, content, MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream');
    });
  });
});

function openBrowser(url) {
  if (process.env.OPEN_BROWSER === '0') return;
  var command;
  if (process.platform === 'win32') command = 'start "" "' + url + '"';
  else if (process.platform === 'darwin') command = 'open "' + url + '"';
  else command = 'xdg-open "' + url + '"';
  childProcess.exec(command, function () {
    // Browser opening is a convenience only; keep the ERP server running even if no GUI browser exists.
  });
}

server.listen(PORT, HOST, function () {
  var url = 'http://' + HOST + ':' + PORT + '/index.html';
  console.log('ERP server is running: ' + url);
  openBrowser(url);
});
