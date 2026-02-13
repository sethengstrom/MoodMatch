import { NextResponse } from "next/server";

interface ZippopotamPlace {
  "place name": string;
  "state abbreviation": string;
  latitude: string;
  longitude: string;
}

interface ZippopotamResponse {
  "post code": string;
  country: string;
  places: ZippopotamPlace[];
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ zip: string }> }
) {
  const { zip } = await params;

  if (!zip || !/^\d{5}(-\d{4})?$/.test(zip.replace(/\s/g, ""))) {
    return NextResponse.json(
      { error: "Invalid ZIP code format" },
      { status: 400 }
    );
  }

  const cleanZip = zip.replace(/\s/g, "").slice(0, 5);

  try {
    const res = await fetch(
      `https://api.zippopotam.us/us/${cleanZip}`,
      { next: { revalidate: 86400 } } // cache 24h
    );

    if (!res.ok) {
      if (res.status === 404) {
        return NextResponse.json(
          { error: "ZIP code not found" },
          { status: 404 }
        );
      }
      throw new Error("Zip lookup failed");
    }

    const data: ZippopotamResponse = await res.json();
    const place = data.places?.[0];

    if (!place) {
      return NextResponse.json(
        { error: "No location data for ZIP" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      zip: cleanZip,
      city: place["place name"],
      state: place["state abbreviation"],
    });
  } catch (err) {
    console.error("Zip lookup error:", err);
    return NextResponse.json(
      { error: "Could not look up ZIP code" },
      { status: 500 }
    );
  }
}
