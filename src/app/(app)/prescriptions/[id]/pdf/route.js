import { getSession } from '@/lib/session';
import { can } from '@/lib/access';
import { fetchPrescriptionPdf } from '@/lib/services/prescriptionService';

// Streams the prescription PDF. The bearer token is attached here, server-side, and never reaches the browser.
export async function GET(_request, { params }) {
  const session = await getSession();
  if (!session) return new Response('Unauthorized', { status: 401 });
  if (!can(session.roles, 'prescriptions')) return new Response('Forbidden', { status: 403 });

  const { id } = await params;
  try {
    const result = await fetchPrescriptionPdf(id);
    if (result.status !== 200) {
      const status = result.status === 404 || result.status === 422 ? 404 : result.status === 401 ? 401 : 502;
      return new Response(status === 404 ? 'Not found' : 'Could not load the PDF', { status });
    }
    return new Response(result.buffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${result.filename.replace(/[^\w.\-]/g, '_')}"`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch {
    return new Response('Could not reach the server', { status: 502 });
  }
}
