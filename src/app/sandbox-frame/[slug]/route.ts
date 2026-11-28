import { NextRequest, NextResponse } from 'next/server';
import { getSealedSandboxHeaders, injectSandboxShim } from '@/lib/sandbox-shim';
import { getRawGameHtml } from '@/lib/store';
import { getTemplateById, type TemplateId } from '@/lib/templates';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const vParam = req.nextUrl.searchParams.get('v');
  const version = vParam ? Number(vParam) : null;

  if (slug.startsWith('template-')) {
    const tid = slug.replace('template-', '') as TemplateId;
    const tpl = getTemplateById(tid);
    const html = injectSandboxShim(tpl.buildHtml());
    return new NextResponse(html, { status: 200, headers: getSealedSandboxHeaders('*') });
  }

  const found = getRawGameHtml(slug, version);
  if (!found) {
    return new NextResponse('<!DOCTYPE html><html><body style="background:#0b0c1c;color:#ffc62e;font-family:monospace;display:grid;place-items:center;height:100vh;margin:0">GAME NOT FOUND</body></html>', {
      status: 404,
      headers: getSealedSandboxHeaders('*')
    });
  }

  const sealed = injectSandboxShim(found.html);
  return new NextResponse(sealed, { status: 200, headers: getSealedSandboxHeaders('*') });
}
