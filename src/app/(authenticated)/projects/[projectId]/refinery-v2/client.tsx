"use client";
import React, { useEffect, useMemo, useState } from "react";
import type { Project } from "@/types/project";
import type { Album } from "@/types/album";
import EditorV2 from "./editor-v2";
import type { V2Tab } from "./top-panel-v2";
import { hydrateRemotionStateWithRemoteUrls } from "./hydrate-remotion";
import type { UndoableState } from "@/components/nle-editor/editor/state/types";

export default function V2Client({
  project,
  folder,
}: {
  project: Project;
  folder: Album;
}) {
  const [bootstrapped, setBootstrapped] = useState(false);
  const [active, setActive] = useState<V2Tab>("editor");

  const encodeToBase64 = (str: string): string => {
    const bytes = new TextEncoder().encode(str);
    const chunkSize = 8192;
    let binary = "";
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const chunk = bytes.slice(i, i + chunkSize);
      binary += String.fromCharCode(...chunk);
    }
    return btoa(binary);
  };

  const stateString = useMemo(() => {
    const raw = project.remotion_metadata as UndoableState | undefined;
    if (!raw) return "";
    try {
      const hydrated = hydrateRemotionStateWithRemoteUrls(project, raw);
      return encodeToBase64(JSON.stringify(hydrated.state));
    } catch {
      return encodeToBase64(JSON.stringify(raw));
    }
  }, [project]);

  useEffect(() => {
    if (stateString) {
      // Load state from URL hash so the editor picks it up
      const current = window.location.hash;
      const next = `#state=${stateString}`;
      if (current !== next) {
        window.location.hash = next;
      }
    }
    setBootstrapped(true);
    // Only run once for the computed stateString on initial render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return bootstrapped ? (
    <EditorV2
      active={active}
      onChange={setActive}
      folder={folder}
      project={project}
    />
  ) : null;
}
