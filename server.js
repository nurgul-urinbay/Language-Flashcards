import http from 'node:http';
import { URL } from 'node:url'; 

import processCards from './modules/storage.js';
import route from './modules/router.js';
import logging from './modules/logger.js';

const server = http.createServer((request, response) => {
  response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  response.end('Server works!');
});

server.listen(3000, () => {
  console.log('Server is running at 3000');
});

const myURL = new URL('http://localhost:3000');
console.log(myURL.href);