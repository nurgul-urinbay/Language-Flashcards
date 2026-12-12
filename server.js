import http from 'node:http';
import route from './modules/router.js';

const server = http.createServer((request, response) => {
    route(request, response);
});

server.listen(3000, () => {
    console.log('Server is running at http://localhost:3000');
});
