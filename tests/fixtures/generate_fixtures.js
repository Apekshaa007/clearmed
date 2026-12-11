const fs = require("fs");
const path = require("path");
const { createCanvas } = require("@napi-rs/canvas");

const FIXTURES_DIR = path.join(__dirname);
if (!fs.existsSync(FIXTURES_DIR)) {
  fs.mkdirSync(FIXTURES_DIR, { recursive: true });
}

// 1. Generate Realistic Prescription JPG Image
function generatePrescriptionJpg() {
  const canvas = createCanvas(800, 600);
  const ctx = canvas.getContext("2d");

  // White paper background
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 800, 600);

  // Clinic Header
  ctx.fillStyle = "#1e583c";
  ctx.font = "bold 26px sans-serif";
  ctx.fillText("APOLLO HEALTHCARE & OUTPATIENT CLINIC", 50, 60);

  ctx.fillStyle = "#333333";
  ctx.font = "14px sans-serif";
  ctx.fillText("Dr. A. K. Sharma, MD (Medicine) | Reg No: MCI-2014-98213", 50, 90);
  ctx.fillText("Phone: +91 11 2345 6789 | New Delhi, India", 50, 110);

  // Separator Line
  ctx.strokeStyle = "#1e583c";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(50, 130);
  ctx.lineTo(750, 130);
  ctx.stroke();

  // Patient Info
  ctx.fillStyle = "#222222";
  ctx.font = "bold 15px sans-serif";
  ctx.fillText("Patient: Ramesh Kumar", 50, 160);
  ctx.font = "14px sans-serif";
  ctx.fillText("Age/Gender: 54 / M", 350, 160);
  ctx.fillText("Date: 18-Nov-2026", 600, 160);

  // Rx Symbol
  ctx.fillStyle = "#1e583c";
  ctx.font = "bold 32px serif";
  ctx.fillText("Rx", 50, 215);

  // Medications
  ctx.fillStyle = "#111111";
  ctx.font = "17px sans-serif";
  ctx.fillText("1. Tab. Metformin Hydrochloride 500mg", 70, 260);
  ctx.font = "14px sans-serif";
  ctx.fillText("   Dosage: 1 tab twice daily (PO BID) after meals - 14 days", 70, 285);

  ctx.font = "17px sans-serif";
  ctx.fillText("2. Tab. Pantoprazole 40mg", 70, 330);
  ctx.font = "14px sans-serif";
  ctx.fillText("   Dosage: 1 tab once daily in morning before breakfast - 7 days", 70, 355);

  ctx.font = "17px sans-serif";
  ctx.fillText("3. Tab. Atorvastatin 20mg", 70, 400);
  ctx.font = "14px sans-serif";
  ctx.fillText("   Dosage: 1 tab at bedtime (QHS) - 30 days", 70, 425);

  // Doctor Signature
  ctx.fillStyle = "#444444";
  ctx.font = "italic 16px serif";
  ctx.fillText("Dr. A. K. Sharma", 600, 520);
  ctx.font = "12px sans-serif";
  ctx.fillText("Authorized Physician Signature", 580, 540);

  const buffer = canvas.toBuffer("image/jpeg");
  const filePath = path.join(FIXTURES_DIR, "sample_prescription.jpg");
  fs.writeFileSync(filePath, buffer);
  console.log("Created sample_prescription.jpg:", buffer.length, "bytes");
}

// 2. Generate Multi-Page Sample Prescription PDF
function generatePrescriptionPdf() {
  // Construct a standard compliant multi-page PDF in binary format
  // Page 1: Prescription Details
  // Page 2: Clinical Instructions & Follow-up
  const pdfContent = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R 6 0 R] /Count 2 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length 380 >> stream
BT
/F1 20 Tf
50 720 Td (CITY GENERAL HOSPITAL - OUTPATIENT PRESCRIPTION) Tj
/F1 12 Tf
0 -30 Td (Doctor: Dr. Sunita Mehra, MD | Date: 18-Nov-2026) Tj
0 -20 Td (Patient: Kavitha Sundaram | Age: 48 | Female) Tj
/F1 16 Tf
0 -40 Td (Rx Prescribed Medications:) Tj
/F1 13 Tf
0 -30 Td (1. Tab. Amoxicillin 500mg - 1 capsule three times daily for 7 days) Tj
0 -25 Td (2. Tab. Paracetamol 650mg - 1 tablet as needed for fever every 8 hours) Tj
0 -25 Td (3. Tab. Cetirizine 10mg - 1 tablet at night for 5 days) Tj
ET
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
6 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 7 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
7 0 obj << /Length 260 >> stream
BT
/F1 18 Tf
50 720 Td (Page 2: Patient Discharge & Recovery Instructions) Tj
/F1 12 Tf
0 -35 Td (Instructions: Complete full antibiotic course even if feeling recovered.) Tj
0 -25 Td (Hydration: Drink at least 2.5 liters of lukewarm water daily.) Tj
0 -25 Td (Follow-up: Review in Outpatient Clinic after 7 days if symptoms persist.) Tj
0 -40 Td (Emergency: Report immediately if temperature exceeds 102F or severe rash occurs.) Tj
ET
endstream endobj
xref
0 8
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000121 00000 n 
0000000250 00000 n 
0000000684 00000 n 
0000000755 00000 n 
0000000884 00000 n 
trailer << /Size 8 /Root 1 0 R >>
startxref
1198
%%EOF`;

  const filePath = path.join(FIXTURES_DIR, "sample_prescription.pdf");
  fs.writeFileSync(filePath, Buffer.from(pdfContent));
  console.log("Created sample_prescription.pdf:", Buffer.from(pdfContent).length, "bytes");
}

generatePrescriptionJpg();
generatePrescriptionPdf();
console.log("All sample fixtures successfully generated.");
