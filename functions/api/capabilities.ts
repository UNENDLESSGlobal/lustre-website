import type { Env } from '../_lib/supabase.ts';

export async function onRequestGet(ctx: { env: Env }): Promise<Response> {
  const whatsappCloudReady =
    ctx.env.WHATSAPP_CLOUD_ENABLED === 'true' &&
    Boolean(ctx.env.WHATSAPP_ACCESS_TOKEN) &&
    Boolean(ctx.env.WHATSAPP_PHONE_NUMBER_ID) &&
    Boolean(ctx.env.WHATSAPP_APP_SECRET);

  return new Response(
    JSON.stringify({
      whatsapp_cloud_enabled: whatsappCloudReady,
      offers_broadcast_enabled: false,
      push_notifications_enabled: false,
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    },
  );
}
