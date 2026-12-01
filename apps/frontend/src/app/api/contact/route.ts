import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";

// in-memory rate limiter: 5 requests per 15 minutes per IP
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW = 15 * 60 * 1000; // 15 minutes

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || now > entry.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return false;
  }

  entry.count++;
  return entry.count > RATE_LIMIT_MAX;
}

// Longest accepted value for each field, so the form can't be used to send huge emails.
const LIMITS = { name: 100, email: 254, subject: 120, message: 5000 };

// Form text goes into an HTML email, so it is escaped first.
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";

  if (isRateLimited(ip)) {
    return NextResponse.json({ message: "Too many requests. Please try again later." }, { status: 429 });
  }

  try {
    const body = await req.json();
    if (!body || typeof body !== "object") {
      return NextResponse.json({ message: "All fields are required" }, { status: 400 });
    }
    const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
    // The redesigned form sends one "name" and a "subject"; last year's form
    // sent firstName and lastName.
    const fullName = text(body.name) || `${text(body.firstName)} ${text(body.lastName)}`.trim();
    const subject = text(body.subject);
    const email = text(body.email);
    const message = text(body.message);

    // Basic validation
    if (!fullName || !email || !message) {
      return NextResponse.json({ message: "All fields are required" }, { status: 400 });
    }

    if (
      fullName.length > LIMITS.name ||
      email.length > LIMITS.email ||
      subject.length > LIMITS.subject ||
      message.length > LIMITS.message
    ) {
      return NextResponse.json({ message: "One of the fields is too long" }, { status: 400 });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json({ message: "Invalid email address" }, { status: 400 });
    }

    // Send email using Resend
    if (process.env.RESEND_API_KEY) {
      const resend = new Resend(process.env.RESEND_API_KEY);

      try {
        await resend.emails.send({
          from: "Contact Form <onboarding@resend.dev>", // Replace with your verified domain
          to: [process.env.MAIN_ADMIN_EMAIL || "h4imuchhope@gmail.com"], // Use admin email from env
          subject: `[Much Hope]: ${subject ? `${subject} - ` : ""}Submission from ${fullName}`.replace(/[\r\n]+/g, " "),
          html: `
            <h2>Much Hope Contact Form Submission</h2>
            <p><strong>Name:</strong> ${escapeHtml(fullName)}</p>
            <p><strong>Email:</strong> ${escapeHtml(email)}</p>
            ${subject ? `<p><strong>Subject:</strong> ${escapeHtml(subject)}</p>` : ""}
            <p><strong>Message:</strong></p>
            <p>${escapeHtml(message).replace(/\n/g, "<br>")}</p>
            <hr>
            <p><em>Sent at: ${new Date().toLocaleString()}</em></p>
          `,
        });
      } catch (emailError) {
        console.error("Failed to send email:", emailError);
        // Continue with success response even if email fails
        // You might want to handle this differently in production
      }
    }

    return NextResponse.json({ message: "Message sent successfully" }, { status: 200 });
  } catch (error) {
    console.error("Contact form error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
