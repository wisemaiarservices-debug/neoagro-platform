export type NovaCoreInsight = {
  connected: boolean;
  catalogueCount: number | null;
  catalogueStatus: string;
  recommendation: {
    title: string;
    explanation: string;
    confidence: number | null;
  };
};

const unavailableInsight: NovaCoreInsight = {
  connected: false,
  catalogueCount: null,
  catalogueStatus: "unavailable",
  recommendation: {
    title: "Awaiting verified site observations",
    explanation: "NOVA Core has not returned a live dataset catalogue. No site-specific recommendation is issued.",
    confidence: null,
  },
};

export async function getNovaCoreInsight(): Promise<NovaCoreInsight> {
  const baseUrl = (
    process.env.NOVA_CORE_API_URL ||
    process.env.NEXT_PUBLIC_NOVA_CORE_API_URL ||
    "https://nova-core-api.neohaven.workers.dev"
  );
  const normalizedBaseUrl = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;

  try {
    const [healthResponse, catalogueResponse] = await Promise.all([
      fetch(`${normalizedBaseUrl}/health`, { cache: "no-store" }),
      fetch(`${normalizedBaseUrl}/api/v1/data/catalogue`, { cache: "no-store" }),
    ]);

    if (!healthResponse.ok) return unavailableInsight;
    const health = await healthResponse.json();
    if (health.status !== "ok") return unavailableInsight;

    let catalogueCount: number | null = null;
    let catalogueStatus = "unavailable";
    if (catalogueResponse.ok) {
      const catalogue = await catalogueResponse.json();
      if (typeof catalogue.returned === "number") {
        catalogueCount = catalogue.returned;
        catalogueStatus = String(catalogue.status || "available");
      }
    } else {
      catalogueStatus = `HTTP ${catalogueResponse.status}`;
    }

    return {
      connected: true,
      catalogueCount,
      catalogueStatus,
      recommendation: {
        title: "Awaiting verified site observations",
        explanation: "NOVA Core is reachable. It has not received verified site measurements for this dashboard, so no forecast, impact estimate, or site-specific recommendation is fabricated.",
        confidence: null,
      },
    };
  } catch {
    return unavailableInsight;
  }
}
