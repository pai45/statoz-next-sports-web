import { dataFiles } from "@/mocks/players";

// Written once at build time as plain JSON files. The player pages fetch the one they need.
export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(dataFiles).map(file => ({ file }));
}
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  return Response.json(dataFiles[(await params).file]());
}
