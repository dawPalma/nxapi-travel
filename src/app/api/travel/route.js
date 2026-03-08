import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";

export async function GET(request) {
    const offset = +request.nextUrl.searchParams.get("offset") || 0;
    const limit = +request.nextUrl.searchParams.get("limit") || 10;

    const select = {
        id: true,
        destination: true,
        price: true,
        description: true,
        slug: true,
        duration: true,
        departure: true,
        tags: true,
        images: { select: { url: true } },
        user: {
            select: {
                id: true,
                email: true,
                fullName: true,
            },
        },
    };

    try {
        const travels = await prisma.travel.findMany({
            select,
            take: limit,
            skip: offset,
            orderBy: { departure: 'asc' }
        });

        const formattedTravels = travels.map(travel => ({
            ...travel,
            images: travel.images.map(image => image.url),
        }));

        return NextResponse.json(formattedTravels, { status: 200 });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

export async function POST(request) {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader) {
        return NextResponse.json({ error: "Unauthorized. Token missing." }, { status: 401 });
    }

    const token = authHeader.split(' ')[1] || authHeader;

    try {
        const { id } = jwt.verify(token, process.env.JWT_SECRET);
        const user = await prisma.user.findUnique({ where: { id } });

        if (!user) {
            return NextResponse.json({ error: "Unauthorized. User not found." }, { status: 401 });
        }

        let body;
        try {
            body = await request.json();
        } catch (e) {
            return NextResponse.json({ error: "Invalid JSON format in request body" }, { status: 400 });
        }

        const { destination, price, description, slug, duration, departure, tags, images } = body;

        if (!destination || price === undefined || !slug || !duration) {
            return NextResponse.json({ error: "Missing required data: destination, price, slug, duration" }, { status: 400 });
        }

        const travel = await prisma.travel.create({
            data: {
                destination,
                price,
                description,
                slug,
                duration,
                departure: departure ? new Date(departure) : undefined,
                tags: tags || [],
                images: images && images.length > 0 ? {
                    create: images.map(url => ({ url }))
                } : undefined,
                userId: id,
            },
            include: { images: true }
        });

        return NextResponse.json(travel, { status: 201 });
    } catch (error) {
        console.error(error);
        if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
            return NextResponse.json({ error: "Unauthorized. Token invalid or expired." }, { status: 401 });
        }
        if (error.code === 'P2002') {
            const field = error.meta?.target?.[0] || 'field';
            let message = `${field} already exists`;
            if (field === 'url') message = "One of the provided image URLs is already in use by another travel";

            return NextResponse.json({ error: message, target: error.meta?.target }, { status: 409 });
        }
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
