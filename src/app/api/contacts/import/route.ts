import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { parseLinkedInCSV, parseGenericCSV } from "@/lib/csv-import";
import { z } from "zod";

const schema = z.object({
  csvContent: z.string().min(1),
  type: z.enum(["linkedin_csv", "company_csv"]),
});

export async function POST(req: NextRequest) {
  const authResult = await requireUserId();
  if (authResult.error) return authResult.error;

  try {
    const body = await req.json();
    const { csvContent, type } = schema.parse(body);

    let contacts;
    if (type === "linkedin_csv") {
      contacts = parseLinkedInCSV(csvContent);
    } else {
      contacts = parseGenericCSV(csvContent);
    }

    // Upsert contacts
    let imported = 0;
    let updated = 0;

    for (const contact of contacts) {
      const existing = await prisma.contact.findFirst({
        where: {
          userId: authResult.userId,
          fullName: contact.fullName,
          normalizedCompany: contact.normalizedCompany,
        },
      });

      if (existing) {
        await prisma.contact.update({
          where: { id: existing.id },
          data: {
            title: contact.title || existing.title,
            email: contact.email || existing.email,
            linkedinUrl: ("linkedinUrl" in contact ? contact.linkedinUrl : "") || existing.linkedinUrl,
            source: type,
          },
        });
        updated++;
      } else {
        await prisma.contact.create({
          data: {
            userId: authResult.userId,
            firstName: contact.firstName,
            lastName: contact.lastName,
            fullName: contact.fullName,
            title: contact.title,
            company: contact.company,
            normalizedCompany: contact.normalizedCompany,
            email: contact.email || null,
            linkedinUrl: "linkedinUrl" in contact ? contact.linkedinUrl : null,
            source: type,
          },
        });
        imported++;
      }
    }

    return NextResponse.json({
      total: contacts.length,
      imported,
      updated,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error("CSV import error:", error);
    return NextResponse.json(
      { error: "Failed to import contacts" },
      { status: 500 }
    );
  }
}
