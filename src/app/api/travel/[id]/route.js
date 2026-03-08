import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";

async function checkAuth(request) {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader) return null;
    const token = authHeader.split(' ')[1] || authHeader;
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await prisma.user.findUnique({ where: { id: decoded.id } });
        return user ? decoded.id : null;
    } catch {
        return null;
    }
}

export async function GET(request, { params }) {
    const { id } = await params;
    try {
        const travel = await prisma.travel.findUnique({
            where: { id },
            include: {
                images: { select: { url: true } },
                user: { select: { fullName: true, email: true } }
            }
        });

        if (!travel) return NextResponse.json({ error: "Travel not found" }, { status: 404 });

        const formatted = {
            ...travel,
            images: travel.images.map(img => img.url)
        };

        return NextResponse.json(formatted, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

export async function PUT(request, { params }) {
    const { id: travelId } = await params;
    const userId = await checkAuth(request);

    if (!userId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const existingTravel = await prisma.travel.findUnique({ where: { id: travelId } });
        if (!existingTravel) return NextResponse.json({ error: "Travel not found" }, { status: 404 });

        const body = await request.json();
        const { destination, price, description, slug, duration, departure, tags, images } = body;

        // Simple protection: only the creator (or an admin, but keeping it simple as requested) can edit
        if (existingTravel.userId !== userId) {
            return NextResponse.json({ error: "Forbidden. You are not the owner of this travel." }, { status: 403 });
        }

        const updatedTravel = await prisma.travel.update({
            where: { id: travelId },
            data: {
                destination,
                price,
                description,
                slug,
                duration,
                departure: departure ? new Date(departure) : undefined,
                tags,
                images: (images && Array.isArray(images)) ? {
                    deleteMany: {},
                    create: images.map(url => ({ url }))
                } : undefined
            },
            include: { images: true }
        });

        return NextResponse.json(updatedTravel, { status: 200 });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

export async function DELETE(request, { params }) {
    const { id: travelId } = await params;
    const userId = await checkAuth(request);

    if (!userId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const existingTravel = await prisma.travel.findUnique({ where: { id: travelId } });
        if (!existingTravel) return NextResponse.json({ error: "Travel not found" }, { status: 404 });

        if (existingTravel.userId !== userId) {
            return NextResponse.json({ error: "Forbidden. You are not the owner of this travel." }, { status: 403 });
        }

        await prisma.travel.delete({ where: { id: travelId } });
        return NextResponse.json({ message: "Travel deleted successfully" }, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
