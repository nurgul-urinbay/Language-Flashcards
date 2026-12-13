import { appendFile, mkdir } from 'node:fs/promises';

export async function logRequest({
    method,
    url,
    statusCode,
    duration
}) {
    const line = `[${new Date().toISOString()}] ${method} ${url} ${statusCode} ${duration}ms`;

    console.log(line);

    try {
        await mkdir('logs', { recursive: true });
        await appendFile('logs/requests.log', line + '\n');
    } catch (error) {
        console.error('Failed to write log:', error.message);
    }
}