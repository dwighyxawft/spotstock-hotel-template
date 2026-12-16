import { Suspense } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Pagination from "@/components/Pagination";
import { siteImages } from "@/lib/site-images";
import { listServices } from "@/lib/spotstock";
import { formatMoney } from "@/lib/format";
import { isProviderOutage, UNAVAILABLE_MESSAGE } from "@/lib/spotstock-errors";
import { Sparkles } from "lucide-react";

interface PageProps {
  searchParams: Record<string, string | string[] | undefined>;
}

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function ServicesSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="bg-charcoal-900 border border-charcoal-800 rounded-xl p-6 animate-pulse">
          <div className="h-5 bg-charcoal-800 rounded w-2/3 mb-3" />
          <div className="h-4 bg-charcoal-800 rounded w-1/3" />
        </div>
      ))}
    </div>
  );
}

async function ServicesList({ searchParams }: PageProps) {
  const page = Math.max(1, Number(firstParam(searchParams.page)) || 1);

  try {
    const servicesPage = await listServices({ page, perPage: 12 });

    if (servicesPage.items.length === 0) {
      return (
        <div className="text-center py-20">
          <span className="text-5xl mb-4 block text-gold-500">&#128736;</span>
          <p className="text-cream-400 text-lg">No services are published yet</p>
        </div>
      );
    }

    return (
      <>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {servicesPage.items.map((serviceItem) => (
            <div
              key={serviceItem.id}
              className="bg-charcoal-900 border border-charcoal-800 rounded-xl p-6 flex items-start justify-between gap-4 hover:border-gold-500/40 transition-all duration-300"
            >
              <div className="flex items-start gap-3">
                <div className="p-2.5 bg-gold-500/10 rounded-lg shrink-0">
                  <Sparkles className="w-5 h-5 text-gold-500" />
                </div>
                <h3 className="text-lg font-semibold text-cream-100 pt-1">{serviceItem.name}</h3>
              </div>
              <p className="text-gold-400 font-bold whitespace-nowrap pt-1">
                {formatMoney(serviceItem.price, servicesPage.currency ?? "NGN")}
              </p>
            </div>
          ))}
        </div>
        <Pagination
          page={servicesPage.page}
          hasMore={servicesPage.hasMore}
          hrefFor={(p) => `/services?page=${p}`}
        />
      </>
    );
  } catch (error) {
    if (isProviderOutage(error)) {
      console.error("Services listing failed:", (error as any).status);
    } else {
      console.error("Services listing failed unexpectedly:", error);
    }
    return (
      <div className="text-center py-20">
        <p className="text-cream-400 text-lg">{UNAVAILABLE_MESSAGE}</p>
      </div>
    );
  }
}

export default function ServicesPage({ searchParams }: PageProps) {
  return (
    <main className="bg-charcoal-950 min-h-screen">
      <Header />

      <section className="relative h-[40vh] min-h-[320px] flex items-center justify-center pt-28">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${siteImages.hotelLobby || siteImages.poolOutdoor})` }} />
        <div className="absolute inset-0 bg-charcoal-950/70" />
        <div className="relative z-10 text-center px-4">
          <div className="gold-divider mb-6" />
          <h1 className="text-5xl md:text-7xl font-bold text-cream-100 mb-4">Our Services</h1>
          <p className="text-xl md:text-2xl text-cream-300 max-w-2xl mx-auto">
            Thoughtful touches, at your service
          </p>
        </div>
      </section>

      <section className="py-24 bg-charcoal-950">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <Suspense fallback={<ServicesSkeleton />}>
            <ServicesList searchParams={searchParams} />
          </Suspense>
        </div>
      </section>

      <Footer />
    </main>
  );
}
