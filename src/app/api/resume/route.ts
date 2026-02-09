import { NextRequest, NextResponse } from "next/server";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

/**
 * Proxy do PDF do currículo para evitar CORS ao carregar no frontend.
 * GET /api/resume?path=students/{studentId}/resume.pdf
 */
export async function GET(request: NextRequest) {
  const path = request.nextUrl.searchParams.get("path");
  if (!path) {
    return NextResponse.json({ error: "path é obrigatório" }, { status: 400 });
  }

  const url = `${API_URL}/files/${path}`;
  const authHeader = request.headers.get("Authorization");
  const headers: HeadersInit = { "Content-Type": "application/json" };
  if (authHeader) headers["Authorization"] = authHeader;

  try {
    const res = await fetch(url, { cache: "no-store", headers });
    if (!res.ok) {
      return NextResponse.json(
        { error: "Arquivo não encontrado" },
        { status: res.status }
      );
    }
    const blob = await res.blob();
    const contentType = res.headers.get("Content-Type") || "application/pdf";
    return new NextResponse(blob, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (e) {
    console.error("[api/resume]", e);
    return NextResponse.json(
      { error: "Erro ao carregar o arquivo" },
      { status: 502 }
    );
  }
}
