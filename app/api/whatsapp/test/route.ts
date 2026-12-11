import { NextRequest, NextResponse } from "next/server";
import { sendDirectTestMessage, validatePhoneNumber } from "@/lib/whatsapp-reminders";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { phone, message } = body;

    if (!phone) {
      return NextResponse.json(
        {
          success: false,
          code: "MISSING_PHONE",
          error: "Recipient phone number is required in the request body (e.g., '+919876543210').",
        },
        { status: 400 }
      );
    }

    // Phone format pre-validation
    const phoneCheck = validatePhoneNumber(phone);
    if (!phoneCheck.isValid) {
      return NextResponse.json(
        {
          success: false,
          code: "INVALID_PHONE_NUMBER",
          error: phoneCheck.error,
        },
        { status: 400 }
      );
    }

    const result = await sendDirectTestMessage(phoneCheck.formatted, message);

    if (!result.success) {
      const httpStatus =
        result.code === "CREDENTIALS_MISSING"
          ? 401
          : result.code === "INVALID_PHONE_NUMBER"
          ? 400
          : result.twilioCode === 572002 || result.twilioCode === 63015
          ? 422
          : 502;

      return NextResponse.json(
        {
          success: false,
          code: result.code,
          status: result.status,
          error: result.error,
          twilioCode: result.twilioCode,
          moreInfo: result.moreInfo,
          sandboxNotice: result.sandboxNotice,
          sentTo: result.sentTo,
        },
        { status: httpStatus }
      );
    }

    return NextResponse.json({
      success: true,
      code: "TEST_MESSAGE_DISPATCHED",
      messageSid: result.messageSid,
      status: result.status,
      sentTo: result.sentTo,
      messageBody: result.messageBody,
    });
  } catch (error: unknown) {
    const errorMsg = error instanceof Error ? error.message : "Internal Server Error";
    return NextResponse.json(
      { success: false, code: "UNEXPECTED_ERROR", error: errorMsg },
      { status: 500 }
    );
  }
}
