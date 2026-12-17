import { notFound } from "next/navigation";
import { PickerView } from "@/components/PickerView";
import { parsePlateKey } from "@/lib/catalog";

export default async function Page({ params, searchParams }: { params: Promise<{ plate: string }>; searchParams: Promise<{ d?: string }> }) {
  const { plate } = await params;
  const { d } = await searchParams;
  if (!parsePlateKey(plate)) notFound();
  return <PickerView plateKey={plate} date={typeof d === "string" ? d : undefined} />;
}