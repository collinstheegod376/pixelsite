import { NextRequest, NextResponse } from 'next/server';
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
    const tpl = getTemplateById(slug.replace('template-', '') as TemplateId);
    return new NextResponse(tpl.buildHtml(), {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' }
    });
  }

  const found = getRawGameHtml(slug, version);
  if (!found) {
    return new NextResponse('Not found', { status: 404 });
  }
  return new NextResponse(found.html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' }
  });
}
