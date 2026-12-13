import http from 'node:http';
import route from './modules/router.js';
import { logRequest } from './modules/logger.js';

const PORT = process.env.PORT || 3000;

const server = http.createServer((request, response) => {
    const startTime = Date.now();

    response.on('finish', () => {
        const duration = Date.now() - startTime;

        logRequest({
            method: request.method,
            url: request.url,
            statusCode: response.statusCode,
            duration
        }).catch(console.error);
    });

    route(request, response);
});

server.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});