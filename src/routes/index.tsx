import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ServiceProgressScreen } from "@/components/service-progress-screen";
import { fetchServiceJob, trackingParams } from "@/lib/service-progress";
import { exampleService } from "@/lib/example-service";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Workroo | Your Vehicle Service Progress" },
    { name: "description", content: "Follow your vehicle’s service, see technician updates and inspection photos, and check its collection status with Workroo." },
    { property: "og:title", content: "Workroo | Your Vehicle Service Progress" },
    { property: "og:description", content: "Your service, at a glance. Vehicle progress and updates from your workshop." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});

function Index() {
  const [params, setParams] = useState<{ code: string; tenant: string } | null>(null);
  useEffect(() => { setParams(trackingParams(window.location.search)); }, []);
  const query = useQuery({
    queryKey: ["service-progress", params?.code, params?.tenant],
    queryFn: ({ signal }) => fetchServiceJob(params?.code ?? "", params?.tenant ?? "", signal),
    enabled: Boolean(params?.code), retry: false, refetchInterval: 60_000, refetchOnWindowFocus: true,
  });
  const demo = params !== null && !params.code;
  const job = demo ? exampleService : query.data ?? null;
  return <ServiceProgressScreen key={job?.code ?? "loading"} job={job} demo={demo} loading={params === null || Boolean(params.code && query.isPending)} error={query.isError ? query.error.message : null} refreshing={query.isFetching} onRefresh={() => { void query.refetch(); }} />;
}
