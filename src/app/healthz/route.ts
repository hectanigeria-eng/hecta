// The frontend can serve its public pages independently of the API.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ status: "ok", service: "hecta-web" });
}
