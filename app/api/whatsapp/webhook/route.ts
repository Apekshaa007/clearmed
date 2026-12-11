import { NextRequest, NextResponse } from "next/server";
import { validateTwilioSignature, handleIncomingMessage } from "@/lib/twilio";
import { TwilioWebhookBody } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const bodyParams: Record<string, string> = {};

    formData.forEach((value, key) => {
      if (typeof value === "string") {
        bodyParams[key] = value;
      }
    });

    // In production, validate Twilio signature to prevent spoofing
    if (process.env.NODE_ENV === "production") {
      const isValid = validateTwilioSignature(req, bodyParams);
      if (!isValid) {
        return new NextResponse("Forbidden: Invalid Twilio Signature", { status: 403 });
      }
    }

    const webhookBody: TwilioWebhookBody = {
      MessageSid: bodyParams.MessageSid || "",
      AccountSid: bodyParams.AccountSid || "",
      From: bodyParams.From || "",
      To: bodyParams.To || "",
      Body: bodyParams.Body || "",
      NumMedia: bodyParams.NumMedia,
      MediaUrl0: bodyParams.MediaUrl0,
      MediaContentType0: bodyParams.MediaContentType0,
      SmsStatus: bodyParams.SmsStatus,
    };

    // Update delivery status in store if status callback
    const messageStatus = (bodyParams.MessageStatus || bodyParams.SmsStatus || "") as any;
    if (webhookBody.MessageSid && messageStatus) {
      const { updateNotificationStatus } = await import("@/lib/whatsapp-reminders");
      updateNotificationStatus(webhookBody.MessageSid, messageStatus);
    }

    // Process adherence acknowledgement or photo verification
    await handleIncomingMessage(webhookBody);

    const twimlResponse =
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
      "<Response>\n" +
      "  <Message>✅ Recorded</Message>\n" +
      "</Response>";

    return new NextResponse(twimlResponse, {
      status: 200,
      headers: {
        "Content-Type": "text/xml",
      },
    });
  } catch (error: unknown) {
    console.error("Twilio Webhook Error:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal Server Error";
    return new NextResponse(
      `<?xml version="1.0" encoding="UTF-8"?><Response><Message>Error: ${errorMessage}</Message></Response>`,
      { status: 500, headers: { "Content-Type": "text/xml" } }
    );
  }
}
