/** Validate the public browser boundary before stripping Origin for a service binding. */
export const proxyBrowserApi = async (
  request: Request,
  api: { fetch(request: Request): Promise<Response> },
): Promise<Response> => {
  const origin = request.headers.get("origin");
  const ownOrigin = new URL(request.url).origin;
  const fetchSite = request.headers.get("sec-fetch-site");
  if ((origin !== null && origin !== ownOrigin) || fetchSite === "cross-site") {
    return Response.json(
      { success: false, error: { code: "FORBIDDEN", message: "Origin is not allowed" } },
      {
        status: 403,
        headers: { "cache-control": "no-store", "x-content-type-options": "nosniff" },
      },
    );
  }
  const headers = new Headers(request.headers);
  headers.delete("origin");
  return await api.fetch(new Request(request, { headers }));
};
