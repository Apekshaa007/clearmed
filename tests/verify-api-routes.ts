import path from "path";
import fs from "fs";
import { NextRequest } from "next/server";

// Load environment variables natively from .env.local
const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx > 0) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      process.env[key] = val;
    }
  }
}

import { POST as handleTestMessage } from "../app/api/whatsapp/test/route";
import { POST as handleSendReminder } from "../app/api/whatsapp/send-reminder/route";
import { POST as handleSchedulerPost, GET as handleSchedulerGet } from "../app/api/whatsapp/scheduler/route";

async function testApiRoutes() {
  console.log("=================================================");
  console.log("   CLEARMED WHATSAPP API ROUTES TEST SUITE       ");
  console.log("=================================================\n");

  // 1. Test /api/whatsapp/test - Missing phone
  console.log("1. Testing POST /api/whatsapp/test (Missing phone)...");
  const req1 = new NextRequest("http://localhost:3000/api/whatsapp/test", {
    method: "POST",
    body: JSON.stringify({}),
  });
  const res1 = await handleTestMessage(req1);
  const data1 = await res1.json();
  console.log("HTTP Status:", res1.status, "| Code:", data1.code);
  if (res1.status !== 400 || data1.code !== "MISSING_PHONE") {
    throw new Error("API test 1 failed");
  }
  console.log(">>> PASS: Correct 400 on missing phone.\n");

  // 2. Test /api/whatsapp/test - Invalid phone
  console.log("2. Testing POST /api/whatsapp/test (Invalid phone)...");
  const req2 = new NextRequest("http://localhost:3000/api/whatsapp/test", {
    method: "POST",
    body: JSON.stringify({ phone: "abcdef" }),
  });
  const res2 = await handleTestMessage(req2);
  const data2 = await res2.json();
  console.log("HTTP Status:", res2.status, "| Code:", data2.code);
  if (res2.status !== 400 || data2.code !== "INVALID_PHONE_NUMBER") {
    throw new Error("API test 2 failed");
  }
  console.log(">>> PASS: Correct 400 on invalid phone.\n");

  // 3. Test /api/whatsapp/send-reminder - Consent missing
  console.log("3. Testing POST /api/whatsapp/send-reminder (Consent = false)...");
  const req3 = new NextRequest("http://localhost:3000/api/whatsapp/send-reminder", {
    method: "POST",
    body: JSON.stringify({
      phone: "+919876543210",
      medicationName: "Metformin",
      dosage: "500mg",
      consent: false,
    }),
  });
  const res3 = await handleSendReminder(req3);
  const data3 = await res3.json();
  console.log("HTTP Status:", res3.status, "| Code:", data3.code);
  if (res3.status !== 403 || data3.code !== "CONSENT_REQUIRED") {
    throw new Error("API test 3 failed");
  }
  console.log(">>> PASS: Correct 403 on missing consent.\n");

  // 4. Test /api/whatsapp/send-reminder - Missing parameters
  console.log("4. Testing POST /api/whatsapp/send-reminder (Missing required fields)...");
  const req4 = new NextRequest("http://localhost:3000/api/whatsapp/send-reminder", {
    method: "POST",
    body: JSON.stringify({ phone: "+919876543210" }),
  });
  const res4 = await handleSendReminder(req4);
  const data4 = await res4.json();
  console.log("HTTP Status:", res4.status, "| Code:", data4.code);
  if (res4.status !== 400) {
    throw new Error("API test 4 failed");
  }
  console.log(">>> PASS: Correct 400 on missing parameters.\n");

  // 5. Test /api/whatsapp/scheduler - Register schedule
  console.log("5. Testing POST /api/whatsapp/scheduler (action = register)...");
  const req5 = new NextRequest("http://localhost:3000/api/whatsapp/scheduler", {
    method: "POST",
    body: JSON.stringify({
      action: "register",
      patientName: "Kavitha Sundaram",
      patientPhone: "+919444155678",
      medicationName: "Amlodipine",
      dosage: "5mg",
      durationDays: 5,
      timings: [{ hour: 8, minute: 0, label: "Morning" }],
      consentGiven: true,
    }),
  });
  const res5 = await handleSchedulerPost(req5);
  const data5 = await res5.json();
  console.log("HTTP Status:", res5.status, "| Code:", data5.code, "| Schedule ID:", data5.schedule?.id);
  if (res5.status !== 200 || data5.code !== "SCHEDULE_REGISTERED") {
    throw new Error("API test 5 failed");
  }
  console.log(">>> PASS: Schedule registered.\n");

  // 6. Test /api/whatsapp/scheduler - GET status
  console.log("6. Testing GET /api/whatsapp/scheduler...");
  const res6 = await handleSchedulerGet();
  const data6 = await res6.json();
  console.log("HTTP Status:", res6.status, "| Active Schedules:", data6.activeSchedulesCount, "| Total Logs:", data6.logsCount);
  if (res6.status !== 200 || data6.activeSchedulesCount < 1) {
    throw new Error("API test 6 failed");
  }
  console.log(">>> PASS: Scheduler GET returned schedules and audit logs.\n");

  console.log("=================================================");
  console.log("     ALL API ROUTE INTEGRATIONS PASSED!          ");
  console.log("=================================================");
}

testApiRoutes().catch((err) => {
  console.error("FATAL ERROR IN API TESTS:", err);
  process.exit(1);
});
