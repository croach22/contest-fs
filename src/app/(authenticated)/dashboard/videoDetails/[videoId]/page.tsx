"use client";

import AssetDetailsModal from "@/components/asset-details/asset-details-modal";
import { useParams, useRouter } from "next/navigation";

export default function VideoDetailsPage() {
  const params = useParams<{ videoId: string }>();
  const router = useRouter();
  const assetId = Number(params.videoId);
  const resolvedAssetId = Number.isFinite(assetId) ? assetId : null;

  return (
    <div className="min-h-screen bg-neutral-900">
      <AssetDetailsModal
        assetId={resolvedAssetId}
        open={true}
        onOpenChange={(open) => {
          if (!open) {
            router.back();
          }
        }}
      />
    </div>
  );
}
