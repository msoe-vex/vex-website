export interface Env {
    CLIENT_ID: string;
    CLIENT_SECRET: string;
}

const ALLOWED_ORIGINS = new Set([
    "https://msoevex.com",
    "https://www.msoevex.com",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]);

const worker = {
    async fetch(request: Request, env: Env): Promise<Response> {
        const originHeader = request.headers.get("Origin");
        const allowedOrigin = originHeader && ALLOWED_ORIGINS.has(originHeader) ? originHeader : null;

        if (originHeader && !allowedOrigin) {
            return jsonResponse({ error: "Origin not allowed" }, 403, null);
        }

        // Handle CORS Preflight
        if (request.method === "OPTIONS") {
            return new Response(null, {
                status: 204,
                headers: corsHeaders(allowedOrigin),
            });
        }

        const url = new URL(request.url);

        // POST /token or POST /
        if (request.method === "POST" && (url.pathname === "/token" || url.pathname === "/" || url.pathname === "/api/token")) {
            try {
                const body = (await request.json().catch(() => null)) as { code?: unknown } | null;
                if (!body || typeof body.code !== "string" || body.code.trim().length === 0) {
                    return jsonResponse({ error: "Missing or invalid 'code' parameter in request body" }, 400, allowedOrigin);
                }

                if (!env.CLIENT_ID || !env.CLIENT_SECRET) {
                    return jsonResponse(
                        { error: "Cloudflare Worker is missing CLIENT_ID or CLIENT_SECRET environment variables." },
                        500,
                        allowedOrigin
                    );
                }

                // Exchange authorization code with GitHub OAuth / GitHub App endpoint
                const ghResponse = await fetch("https://github.com/login/oauth/access_token", {
                    method: "POST",
                    headers: {
                        Accept: "application/json",
                        "Content-Type": "application/json",
                        "User-Agent": "Raider-Robotics-Auth-Worker",
                    },
                    body: JSON.stringify({
                        client_id: env.CLIENT_ID,
                        client_secret: env.CLIENT_SECRET,
                        code: body.code.trim(),
                    }),
                });

                if (!ghResponse.ok) {
                    console.error("GitHub OAuth endpoint returned non-OK status:", ghResponse.status);
                    return jsonResponse(
                        { error: "Upstream GitHub authentication service returned an error" },
                        502,
                        allowedOrigin
                    );
                }

                const ghData = (await ghResponse.json().catch(() => ({}))) as {
                    access_token?: string;
                    token_type?: string;
                    scope?: string;
                    expires_in?: number;
                    refresh_token?: string;
                    refresh_token_expires_in?: number;
                    error?: string;
                    error_description?: string;
                };

                if (ghData.error || !ghData.access_token) {
                    return jsonResponse(
                        { error: ghData.error_description || ghData.error || "GitHub did not return an access token" },
                        400,
                        allowedOrigin
                    );
                }

                return jsonResponse({
                    token: ghData.access_token,
                    access_token: ghData.access_token,
                    expires_in: ghData.expires_in,
                    refresh_token: ghData.refresh_token,
                }, 200, allowedOrigin);
            } catch (err: unknown) {
                console.error("Cloudflare Worker error:", err);
                return jsonResponse({ error: "Internal worker error" }, 500, allowedOrigin);
            }
        }

        return jsonResponse(
            {
                message: "Raider Robotics GitHub Auth Worker",
                usage: "Send POST to /token with { code: 'github_oauth_code' }",
            },
            200,
            allowedOrigin
        );
    },
};

export default worker;

function corsHeaders(allowedOrigin: string | null): Record<string, string> {
    const headers: Record<string, string> = {
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "Access-Control-Max-Age": "86400",
    };
    if (allowedOrigin) {
        headers["Access-Control-Allow-Origin"] = allowedOrigin;
        headers["Vary"] = "Origin";
    }
    return headers;
}

function jsonResponse(data: unknown, status = 200, allowedOrigin: string | null = null): Response {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            "Content-Type": "application/json",
            ...corsHeaders(allowedOrigin),
        },
    });
}
