export async function logRequest({
    method,
    url,
    statusCode,
    duration
}) {
    console.log(
        `[${new Date().toISOString()}] ${method} ${url} ${statusCode} ${duration}ms`
    );
}