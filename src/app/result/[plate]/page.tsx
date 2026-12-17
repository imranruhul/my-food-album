import { notFound } from "next/navigation";
import { ResultView } from "@/components/ResultView";
import { parsePlateKey } from "@/lib/catalog";

export default async function Page({ params, searchParams }: { params: Promise<{ plate: string }>; searchParams: Promise<{ d?: string }> }) {
  const { plate } = await params;
  const { d } = await searchParams;
  if (!parsePlateKey(plate)) notFound();
  return <ResultView plateKey={plate} date={typeof d === "string" ? d : undefined} />;
}