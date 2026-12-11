import Handlebars from "handlebars";
import fs from "fs";
import path from "path";

const BREVO_API_KEY = process.env.BREVO_API_KEY;
const BREVO_SENDER_EMAIL = process.env.BREVO_SENDER_EMAIL || "decrab.empire@gmail.com";
const BREVO_SENDER_NAME = process.env.BREVO_SENDER_NAME || "De Crab Hotel & Suites";

function getTemplate(templateName: string): string {
  try {
    const templatePath = path.join(process.cwd(), "lib", "email-templates", `${templateName}.hbs`);
    return fs.readFileSync(templatePath, "utf-8");
  } catch {
    return "";
  }
}

export async function sendHtmlEmail(
  to: string,
  subject: string,
  templateName: string,
  context: Record<string, any>,
  attachments?: { name: string; content: string; contentType: string }[]
): Promise<void> {
  const templateSource = getTemplate(templateName);
  const template = Handlebars.compile(templateSource);
  const htmlContent = template(context);

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": BREVO_API_KEY!,
    },
    body: JSON.stringify({
      sender: { name: BREVO_SENDER_NAME, email: BREVO_SENDER_EMAIL },
      to: [{ email: to }],
      subject,
      htmlContent,
      attachment: attachments,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to send email: ${error}`);
  }
}

export async function sendTextEmail(
  to: string,
  subject: string,
  text: string
): Promise<void> {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": BREVO_API_KEY!,
    },
    body: JSON.stringify({
      sender: { name: BREVO_SENDER_NAME, email: BREVO_SENDER_EMAIL },
      to: [{ email: to }],
      subject,
      textContent: text,
    }),
  });

  if (!response.ok) {
    throw new Error("Failed to send email");
  }
}
