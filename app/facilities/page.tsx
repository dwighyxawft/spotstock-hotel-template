import { Suspense } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Pagination from "@/components/Pagination";
import { siteImages } from "@/lib/site-images";
import { listFacilities } from "@/lib/spotstock";
import { isProviderOutage, UNAVAILABLE_MESSAGE } from "@/lib/spotstock-errors";
import { ConciergeBell } from "lucide-react";

interface PageProps {
  searchParams: Record<string, string | string[] | undefined>;
}

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function FacilitiesSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="bg-charcoal-900 border border-charcoal-800 rounded-xl p-8 text-center animate-pulse">
          <div className="mx-auto mb-4 h-16 w-16 rounded-lg bg-charcoal-800" />
          <div className="h-5 bg-charcoal-800 rounded w-2/3 mx-auto" />
        </div>
      ))}
    </div>
  );
}

async function FacilitiesList({ searchParams }: PageProps) {
  const page = Math.max(1, Number(firstParam(searchParams.page)) || 1);

  try {
    const facilitiesPage = await listFacilities({ page, perPage: 12 });

    if (facilitiesPage.items.length === 0) {
      return (
        <div className="text-center py-20">
          <span className="text-5xl mb-4 block text-gold-500">&#127968;</span>
          <p className="text-cream-400 text-lg">No facilities are published yet</p>
        </div>
      );
    }

    return (
      <>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {facilitiesPage.items.map((facility) => (
            <div
              key={facility.id}
              className="bg-charcoal-900 border border-charcoal-800 rounded-xl p-8 text-center hover:border-gold-500/40 transition-all duration-300"
            >
              <div className="flex justify-center mb-4">
                <div className="p-4 bg-gold-500/10 rounded-lg">
                  <ConciergeBell className="w-8 h-8 text-gold-500" />
                </div>
              </div>
              <h3 className="text-xl font-semibold text-cream-100">{facility.name}</h3>
            </div>
          ))}
        </div>
        <Pagination
          page={facilitiesPage.page}
          hasMore={facilitiesPage.hasMore}
          hrefFor={(p) => `/facilities?page=${p}`}
        />
      </>
    );
  } catch (error) {
    if (isProviderOutage(error)) {
      console.error("Facilities listing failed:", (error as any).status);
    } else {
      console.error("Facilities listing failed unexpectedly:", error);
    }
    return (
      <div className="text-center py-20">
        <p className="text-cream-400 text-lg">{UNAVAILABLE_MESSAGE}</p>
      </div>
    );
  }
}

export default function FacilitiesPage({ searchParams }: PageProps) {
  return (
    <main className="bg-charcoal-950 min-h-screen">
      <Header />

      <section className="relative h-[40vh] min-h-[320px] flex items-center justify-center pt-28">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${siteImages.poolOutdoor})` }} />
        <div className="absolute inset-0 bg-charcoal-950/70" />
        <div className="relative z-10 text-center px-4">
          <div className="gold-divider mb-6" />
          <h1 className="text-5xl md:text-7xl font-bold text-cream-100 mb-4">Facilities</h1>
          <p className="text-xl md:text-2xl text-cream-300 max-w-2xl mx-auto">
            Everything you need for a memorable stay
          </p>
        </div>
      </section>

      <section className="py-24 bg-charcoal-950">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <Suspense fallback={<FacilitiesSkeleton />}>
            <FacilitiesList searchParams={searchParams} />
          </Suspense>
        </div>
      </section>

      <Footer />
    </main>
  );
}
