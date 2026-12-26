import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { fail, ok } from "@/lib/api";
import { requireApiSession } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

const patchSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().uuid(),
        selected: z.boolean(),
      }),
    )
    .optional(),
});

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiSession(request);
  if (!auth.session) {
    return auth.unauthorized;
  }
  const { id } = await context.params;
  const collection = await prisma.collection.findFirst({
    where: { id, userId: auth.session.user.id },
    include: { items: { orderBy: { position: "asc" } } },
  });
  if (!collection) {
    return NextResponse.json(
      fail(
        {
          code: "AUTHORIZATION",
          message: "Collection not found.",
          diagnosticId: auth.requestId,
        },
        auth.requestId,
      ),
      { status: 404 },
    );
  }
  return NextResponse.json(ok(collection, auth.requestId));
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiSession(request);
  if (!auth.session) {
    return auth.unauthorized;
  }
  const { id } = await context.params;
  const collection = await prisma.collection.findFirst({
    where: { id, userId: auth.session.user.id },
  });
  if (!collection) {
    return NextResponse.json(
      fail(
        {
          code: "AUTHORIZATION",
          message: "Collection not found.",
          diagnosticId: auth.requestId,
        },
        auth.requestId,
      ),
      { status: 404 },
    );
  }

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      fail(
        {
          code: "VALIDATION",
          message: "Provide collection item selection updates.",
          diagnosticId: auth.requestId,
        },
        auth.requestId,
      ),
      { status: 400 },
    );
  }

  if (parsed.data.items) {
    await prisma.$transaction(
      parsed.data.items.map((item) =>
        prisma.collectionItem.updateMany({
          where: { id: item.id, collectionId: collection.id },
          data: { selected: item.selected },
        }),
      ),
    );
  }

  const updated = await prisma.collection.findFirst({
    where: { id: collection.id },
    include: { items: { orderBy: { position: "asc" } } },
  });
  return NextResponse.json(ok(updated, auth.requestId));
}
