export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const match = url.pathname.match(
      /^\/media\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i
    );

    if (match) {
      if (!["GET", "HEAD"].includes(request.method)) {
        return new Response("Method Not Allowed", {
          status: 405,
        });
      }

      const target =
        `https://PROJECT_ID.supabase.co/functions/v1/media-file/${match[1]}`;

      const headers = new Headers();

      for (const name of ["accept", "range", "if-range"]) {
        const value = request.headers.get(name);
        if (value) headers.set(name, value);
      }

      const upstream = await fetch(target, {
        method: request.method,
        headers,
      });

      const responseHeaders = new Headers(upstream.headers);
      responseHeaders.set("Cache-Control", "no-store");

      return new Response(upstream.body, {
        status: upstream.status,
        headers: responseHeaders,
      });
    }

    return env.ASSETS.fetch(request);
  },
};

